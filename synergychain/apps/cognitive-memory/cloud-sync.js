(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const apiUrl = new URL('../../api/v1/cognitive-memory/sync', location.href);
  const apiStatus = $('cloud-status');
  const passphrase = $('cloud-passphrase');
  const saveButton = $('cloud-save');
  const restoreButton = $('cloud-restore');
  const deleteButton = $('cloud-delete');
  const refreshButton = $('cloud-refresh');
  const consent = $('cloud-consent');
  const encoder = new TextEncoder();
  let cloudState = null;
  let busy = false;

  function status(message, kind = '') {
    apiStatus.textContent = message;
    apiStatus.dataset.kind = kind;
  }

  function renderButtons() {
    const cryptoReady = Boolean(globalThis.crypto?.subtle && globalThis.isSecureContext);
    saveButton.disabled = busy || !cryptoReady || !cloudState;
    restoreButton.disabled = busy || !cryptoReady || !cloudState?.has_snapshot;
    deleteButton.disabled = busy || !cloudState?.has_snapshot;
    refreshButton.disabled = busy;
  }

  function describeError(error) {
    if (error.status === 401) return 'Нужно войти в общий аккаунт.';
    if (error.status === 403) return 'Для облачной копии требуются OIDC, MFA и entitlement Cognitive Memory.';
    if (error.status === 404) return 'Облачная копия не найдена или API не опубликован на этом маршруте.';
    if (error.status === 409) return 'Копия изменилась на другом устройстве. Проверьте облако и повторите действие.';
    if (error.status === 413) return 'Копия слишком велика. Удалите часть записей и попробуйте снова.';
    if (error.status === 503) return 'Облачное хранилище или OIDC пока не настроены.';
    return error.message || 'Облачная операция не выполнена.';
  }

  async function request(path = '', options = {}) {
    const response = await fetch(apiUrl.href.replace(/\/$/, '') + path, {
      cache: 'no-store',
      credentials: 'same-origin',
      ...options,
      headers: { ...(options.headers || {}) },
    });
    let body = null;
    try { body = await response.json(); } catch (_) {}
    if (!response.ok) {
      const error = new Error(body?.detail || `HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return body;
  }

  async function refreshCloud() {
    cloudState = await request();
    const date = cloudState.updated_at ? new Date(cloudState.updated_at).toLocaleString('ru-RU') : '';
    status(cloudState.has_snapshot
      ? `Облачная копия доступна · версия ${cloudState.revision}${date ? ` · обновлена ${date}` : ''}. Автосинхронизация выключена.`
      : 'Облачной копии нет. Текущие session records остаются только в этой вкладке.');
    renderButtons();
    return cloudState;
  }

  function toBase64Url(bytes) {
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function fromBase64Url(value, expectedBytes, maximumBytes = expectedBytes) {
    if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Неверный формат зашифрованной копии.');
    const binary = atob(value.replace(/synergy.github.io/synergychain/-/g, '+').replace(/synergy.github.io/synergychain/_/g, '/synergy.github.io/synergychain/') + '='.repeat((4 - value.length % 4) % 4));
    if (binary.length < expectedBytes || binary.length > maximumBytes) throw new Error('Размер зашифрованной копии неверен.');
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  }

  function uuidV4() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((value) => value.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  async function deriveKey(secret, salt, usage) {
    const material = await crypto.subtle.importKey('raw', encoder.encode(secret.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 600_000, hash: 'SHA-256' },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      [usage],
    );
  }

  function requirePassphrase() {
    const secret = passphrase.value;
    if (secret.length < 16) throw new Error('Введите длинную уникальную фразу-ключ не короче 16 символов.');
    if (!globalThis.crypto?.subtle || !globalThis.isSecureContext) throw new Error('Для шифрования нужна защищённая страница с поддержкой Web Crypto.');
    return secret;
  }

  function setBusy(value) {
    busy = value;
    renderButtons();
  }

  async function runCloud(action) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (error) {
      status(describeError(error), 'error');
    } finally {
      passphrase.value = '';
      setBusy(false);
    }
  }

  function validateRecords(payload) {
    if (!payload || payload.schema_version !== '1.0.0' || !Array.isArray(payload.records) || payload.records.length > 50) {
      throw new Error('Формат Cognitive Memory в копии не поддерживается.');
    }
    const allowed = new Set(['key', 'namespace', 'version', 'value', 'kind', 'trust', 'source_reference', 'source_revision', 'value_sha256', 'consented_for_current_task', 'created_at', 'expires_at']);
    const now = Date.now();
    const records = payload.records.map((record) => {
      if (!record || typeof record !== 'object' || Array.isArray(record) || Object.keys(record).some((key) => !allowed.has(key))) {
        throw new Error('Запись в копии содержит неподдерживаемые поля.');
      }
      if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,119}$/.test(record.key || '')
        || !/^[A-Z0-9][A-Z0-9._:-]{0,119}$/.test(record.namespace || '')
        || !Number.isSafeInteger(record.version) || record.version < 1
        || typeof record.value !== 'string' || !record.value.length || record.value.length > 6000
        || record.kind !== 'note' || record.trust !== 'candidate'
        || typeof record.source_reference !== 'string' || record.source_reference.length > 500
        || typeof record.source_revision !== 'string' || record.source_revision.length > 120
        || !(record.value_sha256 === null || (typeof record.value_sha256 === 'string' && /^[a-f0-9]{64}$/.test(record.value_sha256)))
        || typeof record.consented_for_current_task !== 'boolean'
        || typeof record.created_at !== 'string' || !Number.isFinite(Date.parse(record.created_at))
        || typeof record.expires_at !== 'string' || !Number.isFinite(Date.parse(record.expires_at))) {
        throw new Error('Запись в копии не прошла проверку формата.');
      }
      return { ...record, durable: false };
    }).filter((record) => Date.parse(record.expires_at) > now);
    return records;
  }

  refreshButton.addEventListener('click', () => runCloud(async () => {
    status('Проверяю OIDC-сеанс и облачное хранилище…');
    await refreshCloud();
  }));

  saveButton.addEventListener('click', () => runCloud(async () => {
    if (!consent.checked) throw new Error('Для сохранения отметьте явное согласие.');
    const secret = requirePassphrase();
    const session = window.__synergyMemorySession;
    if (!session) throw new Error('Session records недоступны. Перезагрузите страницу.');
    const records = session.getRecords();
    if (!records.length) throw new Error('Нет активных записей для сохранения.');
    const cloud = cloudState || await refreshCloud();
    const tenantBinding = cloud.tenant_binding || uuidV4();
    const plaintext = encoder.encode(JSON.stringify({ schema_version: '1.0.0', records }));
    if (plaintext.length > 500_000) throw new Error('Копия больше 500 КБ. Удалите часть записей.');
    status('Шифрую в браузере и сохраняю только ciphertext…');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(secret, salt, 'encrypt');
    const additionalData = encoder.encode(`synergy-cognitive-memory:v1:${tenantBinding}`);
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData, tagLength: 128 }, key, plaintext));
    const envelope = {
      schema_version: '1.0.0',
      algorithm: 'AES-256-GCM',
      kdf: 'PBKDF2-HMAC-SHA256',
      iterations: 600_000,
      salt: toBase64Url(salt),
      iv: toBase64Url(iv),
      ciphertext: toBase64Url(ciphertext),
    };
    await request('', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ consent: true, expected_revision: cloud.revision, tenant_binding: tenantBinding, envelope }),
    });
    consent.checked = false;
    await refreshCloud();
  }));

  restoreButton.addEventListener('click', () => runCloud(async () => {
    const secret = requirePassphrase();
    status('Загружаю ciphertext для локальной расшифровки…');
    const snapshot = await request('/synergy.github.io/synergychain/snapshot');
    if (!snapshot || typeof snapshot.tenant_binding !== 'string' || !snapshot.envelope) throw new Error('Ответ облачного API имеет неверный формат.');
    const envelope = snapshot.envelope;
    if (envelope.schema_version !== '1.0.0' || envelope.algorithm !== 'AES-256-GCM' || envelope.kdf !== 'PBKDF2-HMAC-SHA256' || envelope.iterations !== 600_000) {
      throw new Error('Версия формата или KDF облачной копии не поддерживается.');
    }
    const salt = fromBase64Url(envelope.salt, 16, 16);
    const iv = fromBase64Url(envelope.iv, 12, 12);
    const ciphertext = fromBase64Url(envelope.ciphertext, 16, 800_000);
    const key = await deriveKey(secret, salt, 'decrypt');
    const additionalData = encoder.encode(`synergy-cognitive-memory:v1:${snapshot.tenant_binding}`);
    let plaintext;
    try {
      plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData, tagLength: 128 }, key, ciphertext);
    } catch (_) {
      throw new Error('Фраза-ключ не подходит или ciphertext повреждён; текущие session records не изменены.');
    }
    const payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plaintext));
    const records = validateRecords(payload);
    window.__synergyMemorySession.replaceRecords(records);
    await refreshCloud();
    status(`Расшифровано записей: ${records.length}. Они находятся только в памяти этой вкладки и удалятся при её закрытии.`);
  }));

  deleteButton.addEventListener('click', () => runCloud(async () => {
    if (!cloudState?.has_snapshot) throw new Error('Сначала проверьте облако.');
    if (!window.confirm('Удалить зашифрованную облачную копию? Session records в этой вкладке останутся.')) return;
    await request('', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm_delete: true, expected_revision: cloudState.revision }),
    });
    await refreshCloud();
    status('Облачная копия удалена. Session records в этой вкладке не изменены.');
  }));

  renderButtons();
})();
