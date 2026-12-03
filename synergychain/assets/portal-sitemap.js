/* Единая карта сайта SYNERGY: все сервисы и все страницы, кликабельно.
   Внедряется в нижнюю часть любой страницы; работает и на legacy-поверхности. */
(function () {
  'use strict';
  var marker = 'synergy-global-sitemap';
  if (document.getElementById(marker)) return;

  var script = document.currentScript;
  var baseUrl = script && script.src
    ? new URL(script.src)
    : new URL('assets/portal-sitemap.js', location.href);
  var cssUrl = new URL('portal-sitemap.css', baseUrl);

  function base() {
    return location.pathname.indexOf('/synergy.github.io/synergychain/') === 0 ? '/synergy.github.io/synergychain/' : '/synergy.github.io/synergychain/';
  }
  function href(path) { return base() + path.replace(/^\/+/, ''); }

  var GROUPS = [
    { title: 'Начало и единый вход', links: [
      ['Единая главная', 'index.html'], ['Стартовая SYNERGY_PORTAL', 'themes/legacy-dark/sinergy_portal.html'],
      ['Архивная стартовая', 'legacy-dark/index.html'], ['Как открыть систему', 'start.html'],
      ['Первый маршрут', 'welcome.html'], ['Единый вход', 'enter/index.html'],
      ['Аккаунт · 7 дней', 'auth/index.html'], ['Каталог продуктов', 'portal/index.html'],
      ['Экосистема', 'ecosystem/index.html'], ['Решения', 'solutions/index.html'],
      ['Тарифы и опции', 'pricing/index.html'], ['Архитектура связей', 'ecosystem/architecture.html'],
    ]},
    { title: 'AI и автоматизация', links: [
      ['ИИ СММ', 'smm/index.html'], ['SMM в экосистеме', 'legacy-dark/smm/'],
      ['ИИ Авито', 'avito/index.html'], ['ИИ Рабочее пространство', 'workspace/index.html'],
      ['AI META-API-MCP', 'meta-api/index.html'], ['AI Intelligence', 'ai/index.html'],
      ['Автопилот', 'legacy-dark/autopilot/'], ['Продажи', 'legacy-dark/sales/'],
      ['Реклама', 'advert/index.html'], ['Affiliate', 'legacy-dark/affiliate/'],
      ['AI Code', 'legacy-dark/ai-code/'], ['AI Chat', 'legacy-dark/sinergy-chat/'],
      ['Приложение', 'legacy-dark/sinergy-app/'], ['ShtencoOS', 'legacy-dark/shtencoos/'],
    ]},
    { title: 'Финансы и капитал', links: [
      ['ИИ Финансист', 'cfo/index.html'], ['ИИ Кэшбэк', 'solutions/cashback/'],
      ['Контроль рисков', 'riskguard/index.html'], ['Портфель инвестора', 'investor-folio/index.html'],
      ['Инвесторский центр', 'investor/index.html'], ['Рынок', 'market/index.html'],
      ['Платежи', 'pay/index.html'], ['MetaPay', 'legacy-dark/metapay/'],
      ['MetaBroker', 'legacy-dark/metabroker/'], ['Экономика', 'legacy-dark/economy/'],
      ['Инвесторы', 'legacy-dark/investors/'], ['Бюджет', 'legacy-dark/budget/'],
      ['Владение', 'legacy-dark/ownership/'], ['Экономика DAO', 'legacy-dark/dao-economy/'],
      ['DAO инвестиции', 'legacy-dark/dao-investment-economy/'],
      ['Коллективные инвестиции', 'legacy-dark/collective-ai-dao-investment/'],
      ['SOTA DAO', 'legacy-dark/sota-dao/'],
    ]},
    { title: 'Технологии и инфраструктура', links: [
      ['MIDAS / AI блокчейн', 'legacy-dark/ai-blockchain/'], ['AGI / RAG', 'legacy-dark/rag/'],
      ['DeepCompress', 'legacy-dark/deepcompress/'], ['PostQuantum', 'legacy-dark/postquantum/'],
      ['PQ Messenger', 'legacy-dark/pqmessenger/'], ['Чипы', 'legacy-dark/chips/'],
      ['HyperVRAM', 'legacy-dark/hypervram/'], ['BioNeuroCompute', 'legacy-dark/bioneuro-compute/'],
      ['Electro', 'legacy-dark/electro/'], ['LENR / Металлургия', 'legacy-dark/ai-lenr-metallurgy/'],
      ['AI Agro', 'legacy-dark/ai-agro/'], ['Переработка', 'legacy-dark/ai-recycling/'],
      ['AI Science', 'legacy-dark/ai-science/'], ['Turbo Mesh', 'legacy-dark/turbomesh/'],
      ['Обзор системы', 'nexus/index.html'], ['Broker Mesh', 'broker-mesh/index.html'],
      ['Ателье', 'atelier/index.html'], ['Видео', 'video/index.html'], ['API', 'legacy-dark/api/'],
    ]},
    { title: 'Экосистема и сообщество', links: [
      ['DAO', 'legacy-dark/dao/'], ['Смарт-контракты', 'legacy-dark/smart-contracts/'],
      ['MetaShield', 'legacy-dark/metashield/'], ['Соответствие', 'legacy-dark/compliance/'],
      ['Degov', 'legacy-dark/degov/'], ['Desoci', 'legacy-dark/desoci/'],
      ['Дорожная карта', 'legacy-dark/roadmap/'], ['Мечта основателя', 'legacy-dark/founders-dream/'],
      ['Путь к благополучию', 'legacy-dark/home/'], ['MVP', 'legacy-dark/mvp/'],
      ['MVP Prime', 'legacy-dark/mvp-prime/'], ['MVP Suite', 'legacy-dark/mvp-suite/'],
      ['Navmax Dashboard', 'legacy-dark/navmax-dashboard/'], ['Архиватор', 'archiver.html'],
    ]},
    { title: 'Кабинеты и рабочие инструменты', links: [
      ['SMM Workspaces', 'smm/workspaces.html'], ['SMM Control Center', 'smm/control-center.html'],
      ['SMM Parsing', 'smm/parsing.html'], ['Lead Agent', 'smm/lead-agent.html'],
      ['SMM Cabinet', 'legacy-dark/smm/cabinet.html'], ['SMM Telegram', 'legacy-dark/smm/telegram.html'],
      ['Sinergy API', 'legacy-dark/sinergy-api/'], ['Meta API', 'legacy-dark/meta-api/'],
      ['Главная legacy', 'themes/legacy-dark/index.html'],
    ]},
  ];

  function ensureCss() {
    var exists = [].slice.call(document.querySelectorAll('link[rel="stylesheet"]'))
      .some(function (l) { return l.href === cssUrl.href; });
    if (!exists) {
      var link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = cssUrl.href;
      document.head.appendChild(link);
    }
  }

  function render() {
    var root = document.createElement('footer');
    root.id = marker;
    root.dataset.collapsed = String(location.pathname !== '/synergy.github.io/synergychain/' && location.pathname !== '/synergy.github.io/synergychain/index.html');
    var html = '<div class="sitemap-inner"><div class="sitemap-head"><h2>Карта экосистемы SYNERGY<small>Все сервисы · все страницы · legacy и новый портал</small></h2>' +
      '<input class="sitemap-search" type="search" placeholder="Найти сервис или страницу…" aria-label="Поиск по карте сайта">' +
      '<button class="sitemap-toggle" type="button">' + (root.dataset.collapsed === 'true' ? 'Показать всё' : 'Свернуть') + '</button></div><div class="sitemap-grid">';
    GROUPS.forEach(function (group) {
      html += '<div class="sitemap-group"><h3>' + group.title + '</h3><ul>';
      group.links.forEach(function (item) {
        html += '<li><a href="' + href(item[1]) + '" data-label="' + item[0].toLowerCase() + '">' + item[0] + '</a></li>';
      });
      html += '</ul></div>';
    });
    html += '</div><div class="sitemap-foot">© 2026 SYNERGY · единая навигация по новому порталу и архиву SYNERGY_PORTAL</div></div>';
    root.innerHTML = html;
    return root;
  }

  function mount() {
    if (document.getElementById(marker) || !document.body) return;
    ensureCss();
    document.body.appendChild(render());
    var root = document.getElementById(marker);
    root.querySelector('.sitemap-toggle').addEventListener('click', function () {
      var collapsed = root.dataset.collapsed !== 'true';
      root.dataset.collapsed = String(collapsed);
      this.textContent = collapsed ? 'Показать всё' : 'Свернуть';
    });
    root.querySelector('.sitemap-search').addEventListener('input', function () {
      var q = this.value.trim().toLowerCase();
      root.dataset.collapsed = 'false';
      root.querySelectorAll('.sitemap-group a').forEach(function (a) {
        a.hidden = !!q && a.dataset.label.indexOf(q) === -1;
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
  window.SynergySitemap = Object.freeze({ groups: GROUPS, href: href });
})();
