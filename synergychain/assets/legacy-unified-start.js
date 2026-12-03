/* Полное объединение стартовых:legacy-стартовая остаётся как первый блок,
   под ней органично продолжается нынешняя стартовая с блоком
   «От выживания — к свободе» и общим входом в экосистему. */
(function () {
  'use strict';
  var path = location.pathname;
  var isStart = /\/(legacy-dark|themes\/legacy-dark)\/(index\.html|sinergy_portal\.html)?$/.test(path)
    || /\/sinergy_portal\.html$/.test(path);
  if (!isStart || document.getElementById('legacy-unified-start')) return;

  var script = document.currentScript;
  var baseUrl = script && script.src ? new URL(script.src) : new URL('assets/legacy-unified-start.js', location.href);
  var cssUrl = new URL('legacy-unified-start.css', baseUrl);

  var RU = {
    'lun.eyebrow': 'ЕДИНАЯ ЭКОСИСТЕМА · СЛЕДУЮЩАЯ ГЛАВА',
    'lun.title1': 'От наследия —',
    'lun.title2': 'к единой системе.',
    'lun.lead': 'Тот же путь, та же логика роста — теперь собранные в одну стартовую страницу. Ниже продолжается маршрут из архива SYNERGY_PORTAL: от выживания к свободе.',
    'lun.free.eyebrow': 'ПУТЬ 10 ЛЕТ · АРХИВ SYNERGY_PORTAL',
    'lun.free.title': 'От выживания — к свободе',
    'lun.s1.t': 'ГОД 1–3', 'lun.s1.h': 'Накопление и оптимизация',
    'lun.s1.d': 'ИИ-инструменты увеличивают дельту. 5–20% идёт в токены. Образование +30% к доходу. Первые дивиденды к концу 3 года.',
    'lun.s2.t': 'ГОД 4–7', 'lun.s2.h': 'Геометрический рост',
    'lun.s2.d': 'Токены растут с ростом экосистемы. Дивиденды нарастают. К году 7: пассивный доход = 1.5× расходы.',
    'lun.s3.t': 'ГОД 8–10', 'lun.s3.h': 'Финансовая свобода',
    'lun.s3.d': 'Пассивный доход = 7.7× расходы. Работаешь только если хочешь. Живёшь по зову сердца, а не по необходимости.',
    'lun.f1.t': '638K', 'lun.f1.d': 'Новых рабочих мест',
    'lun.f2.t': '75%', 'lun.f2.d': 'Импортозамещение',
    'lun.f3.t': '15T₽', 'lun.f3.d': 'Капитализация 2035',
    'lun.f4.t': '1,336×', 'lun.f4.d': 'ROI для инвесторов',
    'lun.services.eyebrow': 'ВСЕ СЕРВИСЫ ЕДИНОЙ ЭКОСИСТЕМЫ',
    'lun.services.title': 'От одной задачи — до полного контура.',
    'lun.svc1.t': 'ИИ СММ', 'lun.svc1.d': 'Контент, аудитории, обращения и маркетинговые задачи.', 'lun.svc1.href': 'smm/index.html',
    'lun.svc2.t': 'ИИ АВИТО', 'lun.svc2.d': 'Объявления, лиды, черновики ответов и продажи.', 'lun.svc2.href': 'avito/index.html',
    'lun.svc3.t': 'РАБОЧЕЕ ПРОСТРАНСТВО', 'lun.svc3.d': 'Задачи, агенты, согласования и рабочие процессы.', 'lun.svc3.href': 'workspace/index.html',
    'lun.svc4.t': 'META-API-MCP', 'lun.svc4.d': 'Каталог API, политики доступа и управляемые workflows.', 'lun.svc4.href': 'meta-api/index.html',
    'lun.svc5.t': 'ИИ ФИНАНСИСТ', 'lun.svc5.d': 'Доходы, расходы, структура затрат и свободная дельта.', 'lun.svc5.href': 'cfo/index.html',
    'lun.svc6.t': 'ИИ КЭШБЭК', 'lun.svc6.d': 'Сравнение стоимости, промокоды, возврат расходов.', 'lun.svc6.href': 'solutions/cashback/',
    'lun.svc7.t': 'КОНТРОЛЬ РИСКОВ', 'lun.svc7.d': 'Лимиты, сценарии, чувствительность и риск.', 'lun.svc7.href': 'riskguard/index.html',
    'lun.svc8.t': 'ПОРТФЕЛЬ ИНВЕСТОРА', 'lun.svc8.d': 'Портфели, сценарии и дисциплина решений.', 'lun.svc8.href': 'investor-folio/index.html',
    'lun.svc9.t': 'ОБЗОР СИСТЕМЫ', 'lun.svc9.d': 'Инфраструктура, интеграции и компоненты.', 'lun.svc9.href': 'nexus/index.html',
    'lun.svc10.t': 'AI INTELLIGENCE', 'lun.svc10.d': 'AI-ассистент и инструменты исследования моделей.', 'lun.svc10.href': 'ai/index.html',

    'lun.bridge.title': 'Вся экосистема. Один безопасный вход.',
    'lun.bridge.body': 'Продуктыlegacy и нового портала собраны в единую карту. Начните с единой точки входа — дальше маршрут построится сам.',
    'lun.cta1': 'Войти в экосистему',
    'lun.cta2': 'Открыть единую главную',
    'lun.note': 'Показатели десятилетнего плана — архивная модельная гипотеза манифеста, а не прогноз и не обещание доходности.',
  };
  var EN = {
    'lun.eyebrow': 'ONE ECOSYSTEM · THE NEXT CHAPTER',
    'lun.title1': 'From legacy —',
    'lun.title2': 'to one system.',
    'lun.lead': 'The same path and the same growth logic — now collected in a single start page. Below, the route from the SYNERGY_PORTAL archive continues: from survival to freedom.',
    'lun.free.eyebrow': 'THE 10-YEAR PATH · SYNERGY_PORTAL ARCHIVE',
    'lun.free.title': 'From survival — to freedom',
    'lun.s1.t': 'YEAR 1–3', 'lun.s1.h': 'Accumulation and optimization',
    'lun.s1.d': 'AI tools increase the delta. 5–20% goes into tokens. Education adds +30% to income. First dividends by the end of year 3.',
    'lun.s2.t': 'YEAR 4–7', 'lun.s2.h': 'Geometric growth',
    'lun.s2.d': 'Tokens grow with the ecosystem. Dividends accumulate. By year 7: passive income = 1.5× expenses.',
    'lun.s3.t': 'YEAR 8–10', 'lun.s3.h': 'Financial freedom',
    'lun.s3.d': 'Passive income = 7.7× expenses. You work only if you want to. You live by calling, not by necessity.',
    'lun.f1.t': '638K', 'lun.f1.d': 'new jobs', 'lun.f2.t': '75%', 'lun.f2.d': 'import substitution',
    'lun.f3.t': '15T₽', 'lun.f3.d': 'capitalization by 2035', 'lun.f4.t': '1,336×', 'lun.f4.d': 'ROI for investors',
    'lun.services.eyebrow': 'EVERY SERVICE OF ONE ECOSYSTEM',
    'lun.services.title': 'From one task — to the full contour.',
    'lun.svc1.t': 'AI SMM', 'lun.svc1.d': 'Content, audiences, requests and marketing tasks.', 'lun.svc1.href': 'smm/index.html',
    'lun.svc2.t': 'AI AVITO', 'lun.svc2.d': 'Listings, leads, reply drafts and sales.', 'lun.svc2.href': 'avito/index.html',
    'lun.svc3.t': 'WORKSPACE', 'lun.svc3.d': 'Tasks, agents, approvals and workflows.', 'lun.svc3.href': 'workspace/index.html',
    'lun.svc4.t': 'META-API-MCP', 'lun.svc4.d': 'API catalog, access policies and controlled workflows.', 'lun.svc4.href': 'meta-api/index.html',
    'lun.svc5.t': 'AI CFO', 'lun.svc5.d': 'Income, expenses, cost structure and free delta.', 'lun.svc5.href': 'cfo/index.html',
    'lun.svc6.t': 'AI CASHBACK', 'lun.svc6.d': 'Price comparison, promo codes, returned spending.', 'lun.svc6.href': 'solutions/cashback/',
    'lun.svc7.t': 'RISK CONTROL', 'lun.svc7.d': 'Limits, scenarios, sensitivity and risk.', 'lun.svc7.href': 'riskguard/index.html',
    'lun.svc8.t': 'INVESTOR FOLIO', 'lun.svc8.d': 'Portfolios, scenarios and disciplined decisions.', 'lun.svc8.href': 'investor-folio/index.html',
    'lun.svc9.t': 'SYSTEM OVERVIEW', 'lun.svc9.d': 'Infrastructure, integrations and components.', 'lun.svc9.href': 'nexus/index.html',
    'lun.svc10.t': 'AI INTELLIGENCE', 'lun.svc10.d': 'AI assistant and model research tools.', 'lun.svc10.href': 'ai/index.html',

    'lun.bridge.title': 'The whole ecosystem. One secure sign-in.',
    'lun.bridge.body': 'Legacy and current products are collected in one map. Start at the single entry point — the route builds itself from there.',
    'lun.cta1': 'Enter the ecosystem', 'lun.cta2': 'Open the unified home',
    'lun.note': 'The ten-year plan figures are an archival model hypothesis from the manifesto, not a forecast or a promise of returns.',
  };
  var PARTIAL = {
    uk: {'lun.free.title':'Від виживання — до свободи','lun.bridge.title':'Вся екосистема. Один безпечний вхід.','lun.cta1':'Увійти в екосистему','lun.cta2':'Відкрити єдину головну'},
    be: {'lun.free.title':'Ад выжывання — да свабоды','lun.bridge.title':'Уся экасістэма. Адзін бяспечны ўваход.','lun.cta1':'Увайсці ў экасістэму','lun.cta2':'Адкрыць адзіную галоўную'},
    kk: {'lun.free.title':'Өмір сүруден — бостандыққа','lun.bridge.title':'Бүкіл экожүйе. Бір қауіпсіз кіру.','lun.cta1':'Экожүйеге кіру','lun.cta2':'Бірыңғай басты бетті ашу'},
    ky: {'lun.free.title':'Жашоодон — эркиндикке','lun.bridge.title':'Бүт экосистема. Бир коопсуз кирүү.','lun.cta1':'Экосистемага кирүү','lun.cta2':'Бирдиктүү башкы бетти ачуу'},
    uz: {'lun.free.title':'Tirik qolishdan — erkinlikka','lun.bridge.title':'Butun ekotizim. Bitta xavfsiz kirish.','lun.cta1':'Ekotizimga kirish','lun.cta2':'Yagona bosh sahifani ochish'},
    tg: {'lun.free.title':'Аз зиндагӣ — то озодӣ','lun.bridge.title':'Тамоми экосистема. Як воридшавии бехатар.','lun.cta1':'Ворид шудан ба экосистема','lun.cta2':'Кушодани саҳифаи ягона'},
    hy: {'lun.free.title':'Գոյատևումից — դեպի ազատություն','lun.bridge.title':'Ամբողջ էկոհամակարգը։ Մեկ անվտանգ մուտք։','lun.cta1':'Մուտք գործել էկոհամակարգ','lun.cta2':'Բացել միասնական գլխավորը'},
  };

  function span(key, text) { return '<span data-i18n="' + key + '">' + text + '</span>'; }
  function href(p) {
    var b = location.pathname.indexOf('/synergy.github.io/synergychain/') === 0 ? '/synergy.github.io/synergychain/' : '/synergy.github.io/synergychain/';
    return b + p.replace(/^\/+/, '');
  }
  function markup() {
    return '<section id="legacy-unified-start"><div class="lus-wrap">' +
      '<div class="lus-label">' + span('lun.eyebrow', 'ЕДИНАЯ ЭКОСИСТЕМА · СЛЕДУЮЩАЯ ГЛАВА') + '</div>' +
      '<h2>' + span('lun.title1', 'От наследия —') + '<br><em>' + span('lun.title2', 'к единой системе.') + '</em></h2>' +
      '<p class="lus-lead">' + span('lun.lead', 'Тот же путь, та же логика роста — теперь собранные в одну стартовую страницу.') + '</p>' +

      '<div class="lus-label" style="margin-top:46px">' + span('lun.free.eyebrow', 'ПУТЬ 10 ЛЕТ · АРХИВ SYNERGY_PORTAL') + '</div>' +
      '<h2 style="font-size:clamp(30px,4vw,56px)">' + span('lun.free.title', 'От выживания — к свободе') + '</h2>' +
      '<div class="lus-stages">' +
      stage('lun.s1', 'ГОД 1–3', 'Накопление и оптимизация', 'ИИ-инструменты увеличивают дельту. 5–20% идёт в токены. Образование +30% к доходу. Первые дивиденды к концу 3 года.') +
      stage('lun.s2', 'ГОД 4–7', 'Геометрический рост', 'Токены растут с ростом экосистемы. Дивиденды нарастают. К году 7: пассивный доход = 1.5× расходы.') +
      stage('lun.s3', 'ГОД 8–10', 'Финансовая свобода', 'Пассивный доход = 7.7× расходы. Работаешь только если хочешь. Живёшь по зову сердца, а не по необходимости.') +
      '</div>' +
      '<div class="lus-facts">' +
      fact('lun.f1', '638K', 'Новых рабочих мест') + fact('lun.f2', '75%', 'Импортозамещение') +
      fact('lun.f3', '15T₽', 'Капитализация 2035') + fact('lun.f4', '1,336×', 'ROI для инвесторов') +
      '</div>' +

      '<div class="lus-label" style="margin-top:52px">' + span('lun.services.eyebrow', 'ВСЕ СЕРВИСЫ ЕДИНОЙ ЭКОСИСТЕМЫ') + '</div>' +
      '<h2 style="font-size:clamp(30px,4vw,56px)">' + span('lun.services.title', 'От одной задачи — до полного контура.') + '</h2>' +
      '<div class="lus-stages">' +
      svc(1, 'ИИ СММ', 'Контент, аудитории, обращения и маркетинговые задачи.', 'smm/index.html') +
      svc(2, 'ИИ АВИТО', 'Объявления, лиды, черновики ответов и продажи.', 'avito/index.html') +
      svc(3, 'РАБОЧЕЕ ПРОСТРАНСТВО', 'Задачи, агенты, согласования и рабочие процессы.', 'workspace/index.html') +
      svc(4, 'META-API-MCP', 'Каталог API, политики доступа и управляемые workflows.', 'meta-api/index.html') +
      svc(5, 'ИИ ФИНАНСИСТ', 'Доходы, расходы, структура затрат и свободная дельта.', 'cfo/index.html') +
      svc(6, 'ИИ КЭШБЭК', 'Сравнение стоимости, промокоды, возврат расходов.', 'solutions/cashback/') +
      svc(7, 'КОНТРОЛЬ РИСКОВ', 'Лимиты, сценарии, чувствительность и риск.', 'riskguard/index.html') +
      svc(8, 'ПОРТФЕЛЬ ИНВЕСТОРА', 'Портфели, сценарии и дисциплина решений.', 'investor-folio/index.html') +
      svc(9, 'ОБЗОР СИСТЕМЫ', 'Инфраструктура, интеграции и компоненты.', 'nexus/index.html') +
      svc(10, 'AI INTELLIGENCE', 'AI-ассистент и инструменты исследования моделей.', 'ai/index.html') +
      '</div>' +

      '<div class="lus-bridge"><div><strong>' + span('lun.bridge.title', 'Вся экосистема. Один безопасный вход.') + '</strong>' +
      '<small>' + span('lun.bridge.body', 'Продукты legacy и нового портала собраны в единую карту.') + '</small></div>' +
      '<div class="lus-actions"><a href="' + href('enter/index.html') + '">' + span('lun.cta1', 'Войти в экосистему') + ' →</a>' +
      '<a class="secondary" href="' + href('index.html') + '">' + span('lun.cta2', 'Открыть единую главную') + ' →</a></div></div>' +
      '<p class="lus-note">' + span('lun.note', 'Показатели десятилетнего плана — архивная модельная гипотеза, а не обещание доходности.') + '</p>' +
      '</div></section>';
  }
  function stage(p, t, h, d) {
    return '<article class="lus-stage"><b>' + span(p + '.t', t) + '</b><h3>' + span(p + '.h', h) + '</h3><p>' + span(p + '.d', d) + '</p></article>';
  }
  function fact(p, t, d) {
    return '<div class="lus-fact"><b>' + span(p + '.t', t) + '</b><span>' + span(p + '.d', d) + '</span></div>';
  }
  function svc(n, t, d, p) {
    return '<article class="lus-stage"><b>0' + n + '</b><h3>' + span('lun.svc' + n + '.t', t) + '</h3><p>' + span('lun.svc' + n + '.d', d) + '</p>' +
      '<a class="lus-link" href="' + href(p) + '">Открыть →</a></article>';
  }

  function ensureCss() {
    var exists = [].slice.call(document.querySelectorAll('link[rel="stylesheet"]'))
      .some(function (l) { return l.href === cssUrl.href; });
    if (!exists) {
      var link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = cssUrl.href;
      document.head.appendChild(link);
    }
  }
  function apply(locale) {
    var api = window.SynergyPortalLanguage;
    if (!api || typeof api.registerMessages !== 'function') return false;
    if (locale === 'ru') api.registerMessages(RU);
    else { api.registerMessages(EN); if (PARTIAL[locale]) api.registerMessages(PARTIAL[locale]); }
    return true;
  }
  function mount() {
    ensureCss();
    var node = document.createElement('div');
    node.innerHTML = markup();
    var section = node.firstElementChild;
    document.body.appendChild(section);
    var api = window.SynergyPortalLanguage;
    if (api && typeof api.translate === 'function') api.translate();
  }
  function ready() {
    var api = window.SynergyPortalLanguage;
    if (api && typeof api.registerMessages === 'function') {
      apply(api.locale() || 'ru');
      window.addEventListener('synergy:localechange', function () { apply(api.locale() || 'ru'); });
      mount();
      return;
    }
    setTimeout(ready, 100);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready, { once: true });
  } else {
    ready();
  }
})();
