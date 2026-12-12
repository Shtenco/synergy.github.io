(() => {
  "use strict";

  const config = window.SYNERGY_CENTER_CONFIG || {};
  const oidc = config.oidc || {};
  const apiBase = String(config.apiBase || "").trim().replace(/\/+$/, "");
  let accessToken = "";
  let identity = null;
  let assetRows = [];
  let repoRows = [];
  let repoVisible = 100;
  let alerts = [];
  let integrations = [];
  let pendingAck = [];
  let activeController = null;
  let assetLoadError = "";
  let metricLoadError = "";
  let edgeLoadError = "";
  let alertLoadError = "";
  let integrationLoadError = "";
  let auditLoadError = "";
  let ackQueueError = "";

  const $ = (id) => document.getElementById(id);
  const tokenKey = "synergy_center_pkce_verifier";
  const stateKey = "synergy_center_oauth_state";
  const nonceKey = "synergy_center_oauth_nonce";
  const labels = {
    healthy: "В норме", degraded: "Понижено", down: "Недоступно", unknown: "Неизвестно",
    verified: "Проверено", unverified: "Не подтверждено", blocked: "Заблокировано", risk_hold: "Пауза по риску",
    source_only: "Только источник", runtime_unverified: "Runtime не проверен",
    confirmed_read_only: "Подтверждено · чтение", repository: "Репозиторий", site: "Сайт",
    service: "Сервис", server: "Сервер", database: "База данных", mcp: "MCP", application: "Приложение",
    critical: "Критический", high: "Высокий", medium: "Средний", low: "Низкий",
    configured_unverified: "Конфигурация задана · связь не проверена", resource_server_configured_unverified: "Сервер настроен · публикация не проверена",
    blocked_identity_configuration: "Заблокировано настройкой OIDC", evidence_only: "Только данные снимка", catalog_only: "Только каталог",
    connected: "Подключено", unconfigured: "Не настроено", unauthorized: "Нет разрешения", unavailable: "Недоступно",
    partial: "Частичный охват", invalid_configuration: "Некорректная конфигурация", rate_limited: "Лимит API",
  };

  function text(value) { return labels[value] || String(value ?? "—").replaceAll("_", " "); }
  function cell(row, value, className = "") {
    const td = document.createElement("td");
    td.textContent = value == null || value === "" ? "—" : String(value);
    if (className) td.className = className;
    row.append(td);
    return td;
  }
  function setMessage(id, message) { $(id).textContent = message; }
  function formatAge(seconds) {
    if (!Number.isFinite(Number(seconds))) return "—";
    const n = Math.max(0, Number(seconds));
    if (n < 60) return `${Math.floor(n)} с`;
    if (n < 3600) return `${Math.floor(n / 60)} мин`;
    if (n < 86400) return `${Math.floor(n / 3600)} ч ${Math.floor(n % 3600 / 60)} мин`;
    return `${Math.floor(n / 86400)} дн`;
  }
  function apiUrl(path) {
    if (!path.startsWith("/")) throw new Error("Некорректный API path");
    const url = new URL(`${apiBase}${path}`, window.location.href);
    if (url.origin !== window.location.origin) throw new Error("API должен использовать тот же origin, чтобы не передавать bearer token стороннему серверу");
    if (window.location.protocol === "https:" && url.protocol !== "https:") throw new Error("API доступен только по HTTPS");
    if (url.username || url.password || url.search || url.hash) throw new Error("Недопустимая конфигурация API URL");
    return url.href;
  }
  async function request(path, { method = "GET", body, signal } = {}) {
    const headers = { Accept: "application/json", Authorization: `Bearer ${accessToken}` };
    const options = { method, headers, cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", signal };
    if (body !== undefined) { headers["Content-Type"] = "application/json"; options.body = JSON.stringify(body); }
    const response = await fetch(apiUrl(path), options);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }
  async function pages(path, collectionKey, totalKey, signal) {
    const rows = [];
    let offset = 0;
    let total = 0;
    do {
      const page = await request(`${path}?limit=250&offset=${offset}`, { signal });
      if (!Array.isArray(page[collectionKey]) || !Number.isInteger(page[totalKey])) throw new Error("Некорректная страница API");
      rows.push(...page[collectionKey]);
      total = page[totalKey];
      if (!page[collectionKey].length) break;
      offset += page[collectionKey].length;
    } while (offset < total);
    return rows;
  }
  async function optional(path, fallback = null) {
    try { return await request(path, { signal: activeController?.signal }); }
    catch (error) {
      if (error.message === "HTTP 401" || error.message === "HTTP 403") throw error;
      return fallback && typeof fallback === "object" ? { ...fallback, _error: error.message } : fallback;
    }
  }
  async function safePages(path, collectionKey, totalKey, signal) {
    try { return { rows: await pages(path, collectionKey, totalKey, signal), error: "" }; }
    catch (error) {
      if (error.message === "HTTP 401" || error.message === "HTTP 403") throw error;
      return { rows: [], error: error.message };
    }
  }
  function randomToken(bytes = 32) {
    const raw = crypto.getRandomValues(new Uint8Array(bytes));
    return btoa(String.fromCharCode(...raw)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  }
  async function challenge(verifier) {
    const raw = new TextEncoder().encode(verifier);
    const digest = await crypto.subtle.digest("SHA-256", raw);
    return btoa(String.fromCharCode(...new Uint8Array(digest))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  }
  function oidcReady() {
    try {
      return Boolean(oidc.issuer && oidc.clientId && oidc.redirectUri &&
        new URL(oidc.issuer).protocol === "https:" && new URL(oidc.redirectUri).origin === location.origin &&
        new URL(oidc.redirectUri).pathname === location.pathname && !new URL(oidc.redirectUri).search && !new URL(oidc.redirectUri).hash &&
        (!oidc.discoveryUrl || new URL(oidc.discoveryUrl).protocol === "https:"));
    } catch { return false; }
  }
  async function discoverOidc() {
    const issuer = String(oidc.issuer);
    const discoveryBase = issuer.replace(/\/+$/, "");
    const discoveryUrl = oidc.discoveryUrl || `${discoveryBase}/.well-known/openid-configuration`;
    if (new URL(discoveryUrl).protocol !== "https:") throw new Error("OIDC discovery должен использовать HTTPS");
    const response = await fetch(discoveryUrl, { cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error("OIDC discovery недоступен");
    const metadata = await response.json();
    if (metadata.issuer !== issuer) throw new Error("OIDC issuer discovery не совпадает с конфигурацией");
    for (const endpoint of [metadata.authorization_endpoint, metadata.token_endpoint]) {
      if (typeof endpoint !== "string" || new URL(endpoint).protocol !== "https:") throw new Error("OIDC endpoints должны использовать HTTPS");
    }
    return metadata;
  }
  async function startLogin() {
    if (!oidcReady()) { setMessage("oidc-config-status", "SSO не настроен: нужны проверенные issuer, client ID и redirect URI."); return; }
    try {
      const metadata = await discoverOidc();
      const state = randomToken();
      const nonce = randomToken();
      const verifier = randomToken(48);
      sessionStorage.setItem(stateKey, state);
      sessionStorage.setItem(nonceKey, nonce);
      sessionStorage.setItem(tokenKey, verifier);
      const url = new URL(metadata.authorization_endpoint);
      url.searchParams.set("client_id", oidc.clientId);
      url.searchParams.set("redirect_uri", oidc.redirectUri);
      url.searchParams.set("response_type", "code");
      url.searchParams.set("scope", oidc.scope || "openid profile center:admin");
      url.searchParams.set("state", state);
      url.searchParams.set("nonce", nonce);
      url.searchParams.set("code_challenge", await challenge(verifier));
      url.searchParams.set("code_challenge_method", "S256");
      if (config.resource) url.searchParams.set("resource", config.resource);
      location.assign(url.href);
    } catch (error) { setMessage("oidc-config-status", `Вход не запущен: ${error.message}`); }
  }
  async function handleCallback() {
    const params = new URLSearchParams(location.search);
    const code = params.get("code");
    const returnedState = params.get("state");
    const providerError = params.get("error_description") || params.get("error");
    if (!code && !providerError) return false;
    history.replaceState({}, document.title, location.pathname + location.hash);
    const expectedState = sessionStorage.getItem(stateKey);
    const verifier = sessionStorage.getItem(tokenKey);
    sessionStorage.removeItem(stateKey);
    sessionStorage.removeItem(tokenKey);
    sessionStorage.removeItem(nonceKey);
    if (providerError) throw new Error(`OIDC: ${providerError.slice(0, 180)}`);
    if (!code || !returnedState || !expectedState || returnedState !== expectedState || !verifier) throw new Error("OAuth state/PKCE не совпали");
    const metadata = await discoverOidc();
    const body = new URLSearchParams({
      grant_type: "authorization_code", client_id: oidc.clientId, code,
      redirect_uri: oidc.redirectUri, code_verifier: verifier,
    });
    const response = await fetch(metadata.token_endpoint, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body, cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error(`OIDC token exchange HTTP ${response.status}`);
    const tokenResponse = await response.json();
    if (typeof tokenResponse.access_token !== "string" || !tokenResponse.access_token || tokenResponse.access_token.length > 16000 || tokenResponse.token_type?.toLowerCase() !== "bearer") throw new Error("OIDC не вернул допустимый Bearer access token");
    accessToken = tokenResponse.access_token;
    await loadCenter();
    return true;
  }
  function renderRows(id, rows, emptyText, render) {
    const body = $(id);
    body.replaceChildren();
    if (!rows?.length) {
      const row = document.createElement("tr");
      const td = cell(row, emptyText, "muted");
      td.colSpan = Number(body.closest("table")?.querySelectorAll("thead th").length || 1);
      body.append(row);
      return;
    }
    for (const value of rows) body.append(render(value));
  }
  function renderAssets() {
    const query = $("search").value.trim().toLowerCase();
    const visible = assetRows.filter((item) => [item.name, item.kind, item.health_status, item.verification_status].join(" ").toLowerCase().includes(query));
    renderRows("assets", visible, assetLoadError ? `Инвентарь недоступен: ${assetLoadError}` : "Нет объектов по заданному фильтру.", (item) => {
      const row = document.createElement("tr");
      cell(row, item.name); cell(row, text(item.kind)); cell(row, `${text(item.health_status)}${item.stale ? " · устарело" : ""}`, `status status-${item.health_status}`);
      cell(row, text(item.verification_status), `status evidence-${item.verification_status}`); cell(row, item.checked_at);
      cell(row, [item.source_ref, item.revision, item.manager_state].filter(Boolean).join(" · ")); return row;
    });
  }
  function renderRepositories(result) {
    repoRows = Array.isArray(result?.repositories) ? result.repositories : [];
    repoVisible = 100;
    const count = result?.repository_count;
    $("repo-count").textContent = count == null ? String(repoRows.length || "—") : String(count);
    const state = result?.status || "unavailable";
    $("repo-status").textContent = result?._error ? `API не ответил (${result._error})` : (({ connected: "GitHub API подключён", unconfigured: "Read token не настроен", unauthorized: "Токен отклонён или не имеет scope", rate_limited: "Достигнут лимит GitHub API", partial: "Частичный результат · лимит страниц", unavailable: "GitHub API временно недоступен", misconfigured: "Конфигурация токена некорректна" })[state] || state);
    $("repo-coverage").textContent = result?._error ? "Покрытие не удалось проверить." : (count == null ? `${repoRows.length} репозиториев получено; общий охват не подтверждён.` : `По токену видно ${count} репозиториев. Это не утверждение о всех репозиториях организации.`);
    if (state === "snapshot") {
      $("repo-status").textContent = "Снимок GitHub от " + result.snapshot_date;
      $("repo-coverage").textContent = "В списке " + repoRows.length + " репозиториев. Автообновление GitHub отключено.";
    }
    $("repo-badge").textContent = state === "snapshot" ? "СНИМОК" : state.toUpperCase();
    renderRepoRows();
  }
  function renderRepoRows() {
    const shown = repoRows.slice(0, repoVisible);
    renderRows("repositories", shown, "Нет доступных репозиториев либо GitHub ещё не настроен.", (repo) => {
      const row = document.createElement("tr");
      const name = cell(row, "");
      const link = document.createElement("a");
      const parts = String(repo.full_name || "").split("/");
      link.href = `https://github.com/${parts.map(encodeURIComponent).join("/")}`;
      link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = repo.full_name || "—"; name.append(link);
      cell(row, repo.private ? "Private" : "Public"); cell(row, repo.default_branch); cell(row, repo.updated_at); return row;
    });
    if (shown.length < repoRows.length) {
      const row = document.createElement("tr"); const td = cell(row, ""); td.colSpan = 4;
      const button = document.createElement("button"); button.className = "button button-quiet"; button.type = "button"; button.textContent = `Показать ещё (${repoRows.length - shown.length})`;
      button.addEventListener("click", () => { repoVisible += 100; renderRepoRows(); }); td.append(button); $("repositories").append(row);
    }
  }
  function renderEdges(rows) {
    renderRows("edges", rows, edgeLoadError ? `Связи недоступны: ${edgeLoadError}` : "Доказательства связей не загружены.", (edge) => {
      const row = document.createElement("tr"); cell(row, edge.source_asset_id); cell(row, edge.relationship); cell(row, edge.target_asset_id);
      cell(row, `${text(edge.status)}${edge.stale ? " · устарело" : ""}`); cell(row, edge.checked_at); cell(row, edge.source_ref); return row;
    });
  }
  function renderMetrics(rows) {
    renderRows("metrics", rows, metricLoadError ? `Метрики недоступны: ${metricLoadError}` : "В снимке нет метрик.", (metric) => {
      const row = document.createElement("tr"); cell(row, metric.name); cell(row, metric.value); cell(row, metric.unit);
      cell(row, `${text(metric.verification_status)}${metric.stale ? " · устарело" : ""}`); cell(row, metric.checked_at); cell(row, metric.source_ref); return row;
    });
  }
  function renderAlerts(rows) {
    alerts = Array.isArray(rows) ? rows : [];
    $("alert-total").textContent = alertLoadError ? "—" : String(alerts.length);
    $("alert-count").textContent = alertLoadError ? "ошибка загрузки" : `${alerts.length} открыто`;
    renderRows("alerts", alerts, alertLoadError ? `Оповещения недоступны: ${alertLoadError}` : "Открытых оповещений нет.", (alert) => {
      const row = document.createElement("tr"); cell(row, text(alert.severity), `status severity-${alert.severity}`); cell(row, alert.title); cell(row, alert.asset_id); cell(row, alert.first_seen_at);
      const receipt = alert.acknowledged ? `Локально: ${alert.acknowledgement.actor_sub || alert.acknowledgement.operator_sub} · ${alert.acknowledgement.actor_at || alert.acknowledgement.operator_at}` : alert.current ? "Нет записи" : "Ожидается новое доказательство";
      cell(row, receipt); const action = cell(row, "");
      if (identity?.is_system_admin && alert.current && !alert.acknowledged && !pendingAck.some((item) => item.alert_id === alert.alert_id)) {
        const button = document.createElement("button"); button.className = "button button-quiet small-button"; button.type = "button"; button.textContent = "Подтвердить локально";
        button.addEventListener("click", () => proposeAck(alert)); action.append(button);
      } else if (pendingAck.some((item) => item.alert_id === alert.alert_id)) action.textContent = "Заявка ожидает подтверждения";
      else action.textContent = "—";
      return row;
    });
  }
  function renderAckQueue() {
    const host = $("ack-pending"); host.replaceChildren();
    if (ackQueueError) { const warning = document.createElement("p"); warning.className = "integration-pending"; warning.textContent = `Очередь локальных подтверждений недоступна: ${ackQueueError}`; host.append(warning); return; }
    if (!pendingAck.length) return;
    const title = document.createElement("h3"); title.textContent = "Подготовленные локальные подтверждения"; host.append(title);
    for (const proposal of pendingAck) {
      const line = document.createElement("div"); line.className = "approval-row";
      const detail = document.createElement("span"); detail.textContent = `Alert ${proposal.alert_id} · автор ${proposal.actor_sub || proposal.operator_sub} · истекает ${proposal.expires_at}${proposal.current ? "" : " · доказательство изменилось"}`; line.append(detail);
      if (proposal.current) {
        const button = document.createElement("button"); button.className = "button button-primary small-button"; button.type = "button"; button.textContent = "Записать acknowledge";
        button.addEventListener("click", () => confirmAck(proposal)); line.append(button);
      }
      host.append(line);
    }
  }
  function renderIntegrations(rows) {
    integrations = Array.isArray(rows) ? rows : [];
    const host = $("integration-grid"); host.replaceChildren();
    if (integrationLoadError) { const warning = document.createElement("p"); warning.className = "integration-pending"; warning.textContent = `Каталог интеграций недоступен: ${integrationLoadError}`; host.append(warning); return; }
    for (const item of integrations) {
      const card = document.createElement("article"); card.className = "integration-detail";
      const name = document.createElement("strong"); name.textContent = item.name; card.append(name);
      const badge = document.createElement("span"); badge.className = `status integration-${String(item.status || "unknown")}`; badge.textContent = text(item.status); card.append(badge);
      const caps = document.createElement("small"); caps.textContent = `Возможности: ${(item.capabilities || []).join(", ") || "не подключены"}`; card.append(caps);
      if (item.repository_count != null) { const count = document.createElement("small"); count.textContent = `Видно репозиториев: ${item.repository_count}`; card.append(count); }
      if (item.note) { const note = document.createElement("small"); note.textContent = item.note; card.append(note); }
      if (item.endpoint) { const endpoint = document.createElement("code"); endpoint.textContent = item.endpoint; card.append(endpoint); }
      host.append(card);
    }
  }
  function renderAckAudit(receipts) {
    renderRows("ack-audit", receipts, auditLoadError ? `Журнал подтверждений недоступен: ${auditLoadError}` : "Локальных подтверждений пока нет.", (receipt) => {
      const row = document.createElement("tr"); cell(row, receipt.approved_at || receipt.actor_at); cell(row, receipt.alert_id);
      cell(row, receipt.approved_by_sub || receipt.actor_sub);
      cell(row, `Предложил ${receipt.operator_sub} · основание ${String(receipt.receipt_id).slice(0, 8)}`); return row;
    });
  }
  async function reloadActionData() {
    const [ack, receipts] = await Promise.all([
      optional("/v1/center/actions/acknowledge/pending", { proposals: [] }),
      optional("/v1/center/receipts", { receipts: [] }),
    ]);
    ackQueueError = ack?._error || "";
    auditLoadError = receipts?._error || "";
    renderAckAudit(receipts.receipts || []);
    pendingAck = ack.proposals || []; renderAckQueue(); renderAlerts(alerts);
  }
  async function loadCenter() {
    if (activeController) activeController.abort();
    assetLoadError = ""; metricLoadError = ""; edgeLoadError = ""; alertLoadError = ""; integrationLoadError = "";
    activeController = new AbortController();
    const controller = activeController;
    setMessage("connection-status", "Проверяем администратора…");
    try {
      const me = await request("/v1/center/me", { signal: controller.signal });
      if (!me.is_system_admin || !me.roles.includes("system_admin")) throw new Error("403 · Доступ доступен только главному администратору");
      identity = me;
      setMessage("connection-status", `Администратор · ${me.sub}`);
      $("disconnect").disabled = false;
      const [overview, assetResult, metricResult, edgeResult, alertResult, repoResult, integrationResult] = await Promise.all([
        optional("/v1/center/overview"), safePages("/v1/center/assets", "assets", "total_matching", controller.signal),
        safePages("/v1/center/metrics", "metrics", "total", controller.signal),
        safePages("/v1/center/edges", "edges", "total", controller.signal),
        optional("/v1/center/alerts", { alerts: [] }), optional("/v1/center/repositories", { status: "unavailable", repositories: [], repository_count: null }),
        optional("/v1/center/integrations", { integrations: [] }),
      ]);
      if (controller.signal.aborted) return;
      assetRows = assetResult.rows; assetLoadError = assetResult.error; metricLoadError = metricResult.error; edgeLoadError = edgeResult.error;
      alertLoadError = alertResult?._error || ""; integrationLoadError = integrationResult?._error || "";
      renderAssets(); renderEdges(edgeResult.rows); renderMetrics(metricResult.rows); renderAlerts(alertResult.alerts || []);
      renderRepositories(repoResult); renderIntegrations(integrationResult.integrations);
      if (overview) {
        $("asset-count").textContent = String(overview.asset_count);
        $("snapshot-age").textContent = formatAge(overview.snapshot_age_seconds);
        $("snapshot-time").textContent = `Снимок: ${overview.generated_at || "—"}`;
        $("evidence-count").textContent = `${overview.metric_count} метрик · ${overview.edge_count} связей · ${Object.entries(overview.assets_by_verification_status || {}).map(([key, value]) => `${text(key)} ${value}`).join(" · ")}`;
        const breakdown = $("asset-breakdown"); breakdown.replaceChildren();
        for (const [kind, count] of Object.entries(overview.assets_by_kind || {})) { const span = document.createElement("span"); span.textContent = `${text(kind)}: ${count}`; breakdown.append(span); }
        const status = $("snapshot-status"); status.className = `snapshot-status ${overview.stale ? "warning" : "fresh"}`; status.replaceChildren();
        const content = document.createElement("div"); const strong = document.createElement("strong"); strong.textContent = overview.stale ? "Есть устаревшие данные" : "Снимок в допустимом сроке";
        const detail = document.createElement("span"); detail.textContent = `Подтверждённая идентичность: ${me.sub}. Свежесть проверяется по каждому источнику.`; content.append(strong, detail); status.append(content);
      } else {
        const status = $("snapshot-status"); status.className = "snapshot-status warning"; status.textContent = "Снимок данных не настроен или недоступен; остальные интеграции показаны независимо.";
      }
      $("last-refresh").textContent = `Проверено: ${new Date().toLocaleString("ru-RU")}`;
      await reloadActionData();
    } catch (error) {
      if (error.name === "AbortError") return;
      accessToken = ""; identity = null; $("disconnect").disabled = true;
      setMessage("connection-status", "Доступ закрыт");
      const status = $("snapshot-status"); status.className = "snapshot-status warning"; status.textContent = error.message;
      throw error;
    } finally { if (activeController === controller) activeController = null; }
  }
  async function proposeAck(alert) {
    try {
      const proposal = await request("/v1/center/actions/acknowledge/preview", { method: "POST", body: { alert_id: alert.alert_id } });
      setMessage("ack-status", `Предложение ${proposal.proposal_id} сохранено. Нажмите «Записать acknowledge» в очереди, чтобы добавить локальный actor/time.`);
      await refreshAlertsAndActions();
    } catch (error) { setMessage("ack-status", `Не удалось подготовить запись: ${error.message}`); }
  }
  async function confirmAck(proposal) {
    if (!identity?.is_system_admin || !window.confirm(`Локально записать подтверждение alert ${proposal.alert_id} от имени ${identity.sub}? Источник оповещения не меняется.`)) return;
    try {
      const result = await request("/v1/center/actions/acknowledge/confirm", { method: "POST", body: { proposal_id: proposal.proposal_id } });
      setMessage("ack-status", `Локальный receipt записан: ${result.receipt.actor_at || result.receipt.operator_at}.`);
      await refreshAlertsAndActions();
    } catch (error) { setMessage("ack-status", `Подтверждение не записано: ${error.message}`); }
  }
  async function refreshAlertsAndActions() {
    const result = await optional("/v1/center/alerts", { alerts: [] });
    alertLoadError = result?._error || "";
    renderAlerts(result.alerts || []); await reloadActionData();
  }
  function disconnect() {
    if (activeController) activeController.abort();
    accessToken = ""; identity = null; assetRows = []; repoRows = []; alerts = []; integrations = []; pendingAck = [];
    assetLoadError = ""; metricLoadError = ""; edgeLoadError = ""; alertLoadError = ""; integrationLoadError = "";
    auditLoadError = ""; ackQueueError = "";
    setMessage("connection-status", "Сеанс центра завершён"); $("disconnect").disabled = true;
    $("snapshot-status").className = "snapshot-status"; $("snapshot-status").textContent = "Access token удалён из памяти вкладки. Для повторного входа пройдите SSO.";
    for (const id of ["asset-count", "repo-count", "alert-total", "snapshot-age", "evidence-count", "repo-status", "repo-coverage", "snapshot-time"]) $(id).textContent = "—";
    $("asset-breakdown").replaceChildren(); $("verification-breakdown").textContent = "";
    for (const id of ["assets", "repositories", "alerts", "edges", "metrics", "ack-audit"]) $(id).replaceChildren();
    for (const id of ["integration-grid", "ack-pending"]) $(id).replaceChildren();
    setMessage("ack-status", "");
  }
  async function initialize() {
    const mcpBase = apiBase || location.origin;
    $("mcp-endpoint").textContent = `${mcpBase}${config.mcpPath || "/mcp"}`;
    $("mcp-metadata").textContent = `${mcpBase}/.well-known/oauth-protected-resource/mcp`;
    $("copy-mcp").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("mcp-endpoint").textContent); setMessage("mcp-copy-status", "Адрес скопирован."); } catch { setMessage("mcp-copy-status", "Скопируйте адрес вручную."); } });
    $("connect").addEventListener("click", startLogin); $("disconnect").addEventListener("click", disconnect);
    $("search").addEventListener("input", renderAssets);
    $("refresh-ack-audit").addEventListener("click", () => reloadActionData().catch((error) => setMessage("ack-status", `Не удалось обновить журнал: ${error.message}`)));
    if (!oidcReady()) setMessage("oidc-config-status", "SSO не настроен. Укажите публичные параметры OIDC; серверное разрешение уже fail-closed.");
    else setMessage("oidc-config-status", `OIDC issuer: ${oidc.issuer}`);
    try { await handleCallback(); } catch (error) { setMessage("snapshot-status", `Вход не завершён: ${error.message}`); setMessage("connection-status", "SSO не выполнен"); }
  }
  initialize();
})();
