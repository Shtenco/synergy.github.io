(() => {
  'use strict';

  const STORAGE_KEY = 'sinergy_finance_state_v1';
  const SYNCED_REVISION_KEY = 'sinergy_finance_cloud_revision_v1';
  const MAX_BYTES = 1_000_000;
  const status = document.getElementById('financeCloudStatus');
  const consent = document.getElementById('financeCloudConsent');
  const saveButton = document.getElementById('financeCloudSave');
  const restoreButton = document.getElementById('financeCloudRestore');
  const revokeButton = document.getElementById('financeCloudRevoke');
  if (!status || !consent || !saveButton || !restoreButton || !revokeButton) return;

  const secretField = /(?:token|secret|password|api.?key|credential|authorization|account.?number|iban|routing.?number)/i;

  const embeddedWithoutCloudIdentity = location.protocol === 'file:' || location.hostname === 'appassets.androidplatform.net';

  function show(message, error = false) {
    status.textContent = message;
    status.dataset.state = error ? 'error' : 'ok';
  }

  function sanitize(value) {
    if (Array.isArray(value)) return value.map(sanitize);
    if (!value || typeof value !== 'object') return value;
    const result = {};
    for (const [key, child] of Object.entries(value)) {
      if (secretField.test(key)) continue;
      result[key] = sanitize(child);
    }
    return result;
  }

  function localSnapshot() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) throw new Error('На этом устройстве пока нет сохранённых данных Finance.');
    const state = JSON.parse(raw);
    const allowed = ['schema', 'profile', 'household', 'scenario', 'intelligence', 'accounts', 'transactions',
      'assets', 'debts', 'investments', 'budgets', 'goals', 'game', 'meta', 'recurring', 'receiptScans',
      'growthQuests', 'customCategories', 'accountGroups', 'historySnapshots', 'libraryProgress'];
    const snapshot = {};
    for (const key of allowed) {
      if (Object.hasOwn(state, key)) snapshot[key] = sanitize(state[key]);
    }
    const bytes = new TextEncoder().encode(JSON.stringify(snapshot)).length;
    if (bytes > MAX_BYTES) throw new Error('Копия превышает лимит 1 МБ. Сначала экспортируйте её локально.');
    return snapshot;
  }

  async function api(path = '', options = {}) {
    const response = await fetch(`/api/v1/finance/sync${path}`, {
      credentials: 'same-origin', cache: 'no-store', redirect: 'error',
      headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
      ...options
    });
    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try { detail = (await response.json()).detail || detail; } catch (_) { /* keep status */ }
      throw new Error(detail);
    }
    return response.status === 204 ? null : response.json();
  }

  async function refreshStatus() {
    if (embeddedWithoutCloudIdentity) {
      saveButton.disabled = true;
      restoreButton.disabled = true;
      revokeButton.disabled = true;
      show('Облачная синхронизация для этого установленного приложения пока не подключена. Локальные данные остаются на устройстве.', true);
      return;
    }
    try {
      const remote = await api();
      if (remote.consented) {
        show(`Зашифрованная копия: версия ${remote.revision}. Автоматическая синхронизация выключена.`);
        restoreButton.disabled = false;
        revokeButton.disabled = false;
      } else {
        show('Облачной копии нет. Согласие запрашивается только при ручном сохранении.');
        restoreButton.disabled = true;
        revokeButton.disabled = true;
      }
    } catch (error) {
      show(`Облако недоступно: ${error.message}. Локальные данные не изменены.`, true);
      restoreButton.disabled = true;
      revokeButton.disabled = true;
    }
  }

  saveButton.addEventListener('click', async () => {
    if (!consent.checked) return show('Поставьте отметку согласия перед отправкой копии.', true);
    saveButton.disabled = true;
    try {
      const snapshot = localSnapshot();
      const remote = await api();
      let expected = 0;
      const knownRevision = Number(localStorage.getItem(SYNCED_REVISION_KEY) || 0);
      if (remote.consented && remote.revision !== knownRevision) {
        const overwrite = window.confirm(`В облаке есть версия ${remote.revision}. Заменить её текущими данными этого устройства?`);
        if (!overwrite) return show('Сохранение отменено. Выберите восстановление копии, чтобы загрузить данные из облака.');
        expected = remote.revision;
      } else if (remote.consented) {
        expected = remote.revision;
      }
      const result = await api('', { method: 'PUT', body: JSON.stringify({ consent: true, expected_revision: expected, snapshot }) });
      localStorage.setItem(SYNCED_REVISION_KEY, String(result.revision));
      consent.checked = false;
      show(`Копия зашифрована и сохранена вручную. Версия ${result.revision}.`);
      restoreButton.disabled = false;
      revokeButton.disabled = false;
    } catch (error) {
      show(`Не удалось сохранить копию: ${error.message}`, true);
    } finally {
      saveButton.disabled = false;
    }
  });

  restoreButton.addEventListener('click', async () => {
    if (!window.confirm('Заменить локальные данные копией из облака? Перед восстановлением скачайте резервную копию, если хотите сохранить текущую версию.')) return;
    restoreButton.disabled = true;
    try {
      const result = await api('/synergy.github.io/synergychain/snapshot');
      const bytes = new TextEncoder().encode(JSON.stringify(result.snapshot)).length;
      if (bytes > MAX_BYTES) throw new Error('Облачная копия превышает допустимый размер.');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(result.snapshot));
      localStorage.setItem(SYNCED_REVISION_KEY, String(result.revision));
      show(`Версия ${result.revision} восстановлена. Перезапускаю Finance…`);
      location.reload();
    } catch (error) {
      show(`Не удалось восстановить копию: ${error.message}`, true);
      restoreButton.disabled = false;
    }
  });

  revokeButton.addEventListener('click', async () => {
    if (!window.confirm('Отозвать облачное согласие и удалить зашифрованную копию с сервера? Локальные данные останутся на устройстве.')) return;
    revokeButton.disabled = true;
    try {
      await api('', { method: 'DELETE' });
      localStorage.removeItem(SYNCED_REVISION_KEY);
      show('Согласие отозвано, облачная копия удалена. Локальные данные сохранены.');
      restoreButton.disabled = true;
    } catch (error) {
      show(`Не удалось удалить облачную копию: ${error.message}`, true);
      revokeButton.disabled = false;
    }
  });

  refreshStatus();
})();
