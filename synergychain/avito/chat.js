(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const list = $('avito-thread-list');
  const messages = $('avito-messages');
  const form = $('avito-chat-form');
  const input = $('avito-chat-input');
  const status = $('avito-chat-status');
  const usage = $('avito-chat-usage');
  const chatSection = document.querySelector('#workbench') || document.querySelector('#ai-chat');
  const localizedCopy = new Map();
  const copy = (key, fallback, params = {}) => {
    const translated = window.SynergyPortalLanguage?.t(key, params);
    if (typeof translated === 'string' && translated !== key) return translated;
    return fallback.replace(/\{([A-Za-z0-9_.-]+)\}/g, (_, name) => String(params[name] ?? `{${name}}`));
  };
  function setCopy(element, key, fallback, params = {}) {
    if (!element) return;
    localizedCopy.set(element, { key, fallback, params });
    element.textContent = copy(key, fallback, params);
  }
  function updateLocalizedCopy() {
    for (const [element, state] of localizedCopy) {
      if (element.isConnected) element.textContent = copy(state.key, state.fallback, state.params);
    }
    document.querySelectorAll('[data-avito-prompt-key]').forEach((button) => {
      button.dataset.avitoPrompt = copy(button.dataset.avitoPromptKey, button.dataset.avitoPromptFallback || '');
    });
  }
  window.addEventListener('synergy:localechange', updateLocalizedCopy);
  window.SynergyPortalLanguage?.ready?.().then(updateLocalizedCopy);
  let connectionPanel = $('avito-connection-panel');
  if (!connectionPanel && chatSection) {
    connectionPanel = document.createElement('section');
    connectionPanel.id = 'avito-connection-panel';
    connectionPanel.className = 'avito-connection-panel';
    connectionPanel.innerHTML = '<div><b data-i18n="avito.runtime.connect.heading">Подключение аккаунта Авито</b><p><span data-i18n="avito.runtime.connect.intro">Понадобятся ID приложения и секретный ключ из </span><a href="https://developers.avito.ru/api-catalog/auth/documentation" target="_blank" rel="noopener noreferrer" data-i18n="avito.runtime.connect.docs">кабинета разработчика Авито</a><span data-i18n="avito.runtime.connect.storage">. Они передаются серверу сайта и хранятся в зашифрованном виде.</span></p></div><form id="avito-connect-form"><label><span data-i18n="avito.runtime.connect.clientId">ID приложения</span><input name="client_id" autocomplete="off" required minlength="3"></label><label><span data-i18n="avito.runtime.connect.secret">Секретный ключ приложения</span><input name="client_secret" type="password" autocomplete="new-password" required minlength="8"></label><button type="submit" data-i18n="avito.runtime.connect.submit">ПОДКЛЮЧИТЬ АВИТО</button></form><p id="avito-connection-status" role="status"></p><div class="avito-connection-actions"><button type="button" data-avito-read="items" data-i18n="avito.runtime.read.items">Объявления</button><button type="button" data-avito-read="chats" data-i18n="avito.runtime.read.chats">Диалоги</button><button type="button" id="avito-disconnect" data-i18n="avito.runtime.disconnect">Отключить</button></div><pre id="avito-read-results" hidden></pre><div class="avito-memory"><b data-i18n="avito.runtime.memory.heading">Память ИИ АВИТО</b><p data-i18n="avito.runtime.memory.description">Сохраните сведения о товарах, доставке, ценах и правилах вашей работы. Их видит только ваш аккаунт.</p><form id="avito-memory-form"><input name="body" minlength="3" maxlength="1200" required placeholder="Например: доставка по городу занимает 1–2 дня" data-i18n-placeholder="avito.runtime.memory.placeholder"><button data-i18n="avito.runtime.memory.submit">СОХРАНИТЬ В ПАМЯТЬ</button></form><ul id="avito-memory-list"></ul></div>';
    chatSection.prepend(connectionPanel);
  }
  if (!list || !messages || !form || !input || !status) return;
  let threadId = null;
  let busy = false;

  async function api(url, options = {}) {
    const response = await fetch(url, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(body.detail || `HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return body;
  }

  function line(role, text) {
    const item = document.createElement('article');
    item.className = `avito-message avito-message-${role}`;
    const who = document.createElement('b');
    who.textContent = role === 'assistant' ? 'ИИ АВИТО' : 'ВЫ';
    const body = document.createElement('p');
    body.textContent = text;
    item.append(who, body);
    messages.append(item);
  }

  function showLogin() {
    status.replaceChildren();
    const text = document.createElement('span');
    text.textContent = 'Войдите в общий аккаунт, чтобы сохранить личные диалоги.';
    text.dataset.i18n = 'avito.runtime.login.text';
    const link = document.createElement('a');
    link.href = '../auth/?next=%2Favito%2F';
    link.textContent = 'ВОЙТИ В АККАУНТ ↗';
    link.dataset.i18n = 'avito.runtime.login.link';
    status.append(text, link);
  }

  function showError(error) {
    if (error.status === 401) {
      showLogin();
      return;
    }
    if (error.message) status.textContent = error.message;
    else setCopy(status, 'avito.runtime.error.generic', 'Не удалось связаться с ИИ.');
  }

  async function refreshThreads() {
    const data = await api('/synergy.github.io/synergychain/api/v1/avito/chats');
    list.replaceChildren();
    data.chats.forEach((chat) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `avito-thread${chat.id === threadId ? ' active' : ''}`;
      button.textContent = chat.title || copy('avito.runtime.chat.new', 'Новый диалог');
      button.addEventListener('click', () => openThread(chat.id));
      list.append(button);
    });
  }

  const connectionStatus = $('avito-connection-status');
  const connectionForm = $('avito-connect-form');
  async function refreshAvitoConnection() {
    try {
      const data = await api('/synergy.github.io/synergychain/api/v1/avito/connection');
      if (connectionStatus) {
        if (data.connected) setCopy(connectionStatus, 'avito.runtime.connection.connected', 'ПОДКЛЮЧЕНО · аккаунт {account}', { account: data.account_id });
        else setCopy(connectionStatus, 'avito.runtime.connection.missing', 'Добавьте ключи приложения, чтобы просматривать данные Авито.');
      }
      const controls = connectionPanel?.querySelector('.avito-connection-actions');
      if (controls) controls.hidden = !data.connected;
    } catch (error) { if (connectionStatus && error.status !== 401) connectionStatus.textContent = error.message; }
  }
  connectionForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = connectionForm.querySelector('button[type="submit"]');
    button.disabled = true;
    if (connectionStatus) setCopy(connectionStatus, 'avito.runtime.connection.checking', 'ПРОВЕРЯЮ ПОДКЛЮЧЕНИЕ АВИТО…');
    try {
      const values = Object.fromEntries(new FormData(connectionForm).entries());
      const data = await api('/synergy.github.io/synergychain/api/v1/avito/connection', { method: 'POST', body: JSON.stringify(values) });
      connectionForm.reset();
      if (connectionStatus) setCopy(connectionStatus, 'avito.runtime.connection.connected', 'ПОДКЛЮЧЕНО · аккаунт {account}', { account: data.account_id });
      await refreshAvitoConnection();
    } catch (error) { if (connectionStatus) connectionStatus.textContent = error.message; }
    finally { button.disabled = false; }
  });
  $('avito-disconnect')?.addEventListener('click', async () => {
    try { await api('/synergy.github.io/synergychain/api/v1/avito/connection', { method: 'DELETE' }); await refreshAvitoConnection(); }
    catch (error) { if (connectionStatus) connectionStatus.textContent = error.message; }
  });
  connectionPanel?.querySelectorAll('[data-avito-read]').forEach((button) => button.addEventListener('click', async () => {
    const target = $('avito-read-results');
    if (!target) return;
    target.hidden = false; setCopy(target, 'avito.runtime.read.loading', 'ЗАГРУЖАЮ…');
    try {
      const url = button.dataset.avitoRead === 'items' ? '/synergy.github.io/synergychain/api/v1/avito/account/items' : '/synergy.github.io/synergychain/api/v1/avito/account/chats';
      const data = await api(url);
      target.textContent = JSON.stringify(data, null, 2);
    } catch (error) { target.textContent = error.message; }
  }));
  document.querySelectorAll('#task-results [data-task]').forEach((button) => button.addEventListener('click', () => {
    const detail = $('task-detail');
    const task = button.dataset.task;
    if (task === 'draft') {
      $('ai-chat')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      input.focus();
      if (detail) setCopy(detail, 'avito.runtime.task.draft', 'Опишите товар или вопрос покупателя — ИИ подготовит черновик ответа.');
      return;
    }
    if (task === 'memory') {
      const memory = connectionPanel?.querySelector('.avito-memory');
      memory?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      memoryForm?.elements.body?.focus();
      if (detail) setCopy(detail, 'avito.runtime.task.memory', 'Добавьте правила доставки, цены или особенности товара — ИИ учтёт их в следующих ответах.');
      return;
    }
    const controls = connectionPanel?.querySelector('.avito-connection-actions');
    const readButton = controls?.querySelector(`[data-avito-read="${task}"]`);
    if (controls && !controls.hidden && readButton) {
      readButton.click();
      $('avito-read-results')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (detail) setCopy(detail, task === 'items' ? 'avito.runtime.task.loadingItems' : 'avito.runtime.task.loadingChats', task === 'items' ? 'Загружаю объявления вашего аккаунта.' : 'Загружаю список диалогов вашего аккаунта.');
      return;
    }
    connectionPanel?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    connectionForm?.elements.client_id?.focus();
    if (detail) setCopy(detail, 'avito.runtime.task.connectFirst', 'Сначала войдите в аккаунт SYNERGY и подключите приложение Авито.');
  }));
  $('avito-connect-form') && refreshAvitoConnection();
  const memoryForm = $('avito-memory-form');
  const memoryList = $('avito-memory-list');
  async function refreshMemory() {
    if (!memoryList) return;
    try {
      const data = await api('/synergy.github.io/synergychain/api/v1/avito/memory');
      memoryList.replaceChildren(...data.items.map((item) => {
        const li = document.createElement('li'); const text = document.createElement('span'); text.textContent = item.body;
        const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = copy('avito.runtime.memory.delete', 'Удалить');
        remove.dataset.i18n = 'avito.runtime.memory.delete';
        remove.addEventListener('click', async () => { await api(`/api/v1/avito/memory/${item.id}`, { method: 'DELETE' }); refreshMemory(); });
        li.append(text, remove); return li;
      }));
    } catch (_) { /* signed-out or product access unavailable */ }
  }
  memoryForm?.addEventListener('submit', async (event) => {
    event.preventDefault(); const field = memoryForm.elements.body; const button = memoryForm.querySelector('button'); button.disabled = true;
    try { await api('/synergy.github.io/synergychain/api/v1/avito/memory', { method: 'POST', body: JSON.stringify({ body: field.value }) }); memoryForm.reset(); await refreshMemory(); }
    catch (error) { if (connectionStatus) connectionStatus.textContent = error.message; }
    finally { button.disabled = false; }
  });
  if (memoryForm) refreshMemory();

  async function openThread(id) {
    try {
      const data = await api(`/api/v1/avito/chats/${encodeURIComponent(id)}`);
      threadId = id;
      messages.replaceChildren();
      data.messages.forEach((message) => line(message.role, message.text));
      await refreshThreads();
      messages.scrollTop = messages.scrollHeight;
    } catch (error) { showError(error); }
  }

  document.querySelectorAll('[data-avito-prompt]').forEach((button) => {
    button.addEventListener('click', () => {
      input.value = button.dataset.avitoPrompt || '';
      input.focus();
    });
  });
  $('avito-new-chat')?.addEventListener('click', () => {
    threadId = null;
    messages.replaceChildren();
    line('assistant', 'Здравствуйте! Опишите, что продаёте или какой вопрос получил покупатель. Подготовлю понятный совет или черновик ответа.');
    refreshThreads().catch(showError);
    input.focus();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || busy) return;
    busy = true;
    setCopy(status, 'avito.runtime.chat.preparing', 'ГОТОВЛЮ ОТВЕТ…');
    line('user', message);
    input.value = '';
    form.querySelector('button[type="submit"]').disabled = true;
    try {
      const requestId = globalThis.crypto?.randomUUID?.() || `avito-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      const data = await api('/synergy.github.io/synergychain/api/v1/avito/chat', {
        method: 'POST',
        body: JSON.stringify({ message, request_id: requestId, thread_id: threadId }),
      });
      threadId = data.thread_id;
      line('assistant', data.answer);
      setCopy(status, data.sent_to_avito === false ? 'avito.runtime.chat.draftReady' : 'avito.runtime.chat.done', data.sent_to_avito === false ? 'ЧЕРНОВИК ГОТОВ · В АВИТО НЕ ОТПРАВЛЯЛСЯ' : 'ГОТОВО');
      if (data.ai_usage && usage) setCopy(usage, 'avito.runtime.usage.remaining', 'ОСТАТОК: {count} токенов сегодня', { count: data.ai_usage.daily_remaining });
      await refreshThreads();
      messages.scrollTop = messages.scrollHeight;
    } catch (error) {
      showError(error);
      if (error.status === 401) return;
    } finally {
      busy = false;
      form.querySelector('button[type="submit"]').disabled = false;
    }
  });

  api('/synergy.github.io/synergychain/api/v1/customer/ai/usage').then((data) => {
    if (usage) setCopy(usage, 'avito.runtime.usage.remaining', 'ОСТАТОК: {count} токенов сегодня', { count: data.daily_remaining });
  }).catch(showError);
  refreshThreads().catch(showError);
})();
