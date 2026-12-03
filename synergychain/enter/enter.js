(function () {
  'use strict';
  var api = window.SynergyPortalLanguage;
  if (!api || typeof api.registerMessages !== 'function') return;

  var ru = {
    'enter.tag': 'SINERGY · ЕДИНАЯ ТОЧКА ВХОДА',
    'enter.formula': 'ДОХОДЫ − РАСХОДЫ = Δ → ИНВЕСТИЦИИ → АКТИВЫ',
    'enter.points.title': 'Точки входа в экосистему',
    'enter.point.1': 'как пользователь: AI CFO, SMM, Sales, Advert, Shield, SuperApp',
    'enter.point.2': 'как бизнес: автоматизация, MetaPay, защита, CRM и AI-аналитика',
    'enter.point.3': 'как участник: DAO, ЦФА, Crypto SYNA, токенизированные технологии',
    'enter.point.4': 'как партнёр: внедрения, affiliate, R&D и региональные ячейки',
    'enter.archive': 'Архив SYNERGY_PORTAL',
    'enter.classic': 'Базовая форма входа',
  };
  var en = {
    'enter.tag': 'SINERGY · ONE ENTRY POINT',
    'enter.formula': 'REVENUE − EXPENSES = Δ → INVESTMENT → ASSETS',
    'enter.points.title': 'Entry points into the ecosystem',
    'enter.point.1': 'as a user: AI CFO, SMM, Sales, Advert, Shield, SuperApp',
    'enter.point.2': 'as a business: automation, MetaPay, protection, CRM and AI analytics',
    'enter.point.3': 'as a member: DAO, digital financial assets, Crypto SYNA, tokenized technologies',
    'enter.point.4': 'as a partner: deployments, affiliate, R&D and regional cells',
    'enter.archive': 'SYNERGY_PORTAL archive',
    'enter.classic': 'Basic sign-in form',
  };
  var uk = {
    'enter.tag': 'SINERGY · ЄДИНА ТОЧКА ВХОДУ',
    'enter.formula': 'ДОХОДИ − ВИТРАТИ = Δ → ІНВЕСТИЦІЇ → АКТИВИ',
    'enter.points.title': 'Точки входу в екосистему',
    'enter.point.1': 'як користувач: AI CFO, SMM, Sales, Advert, Shield, SuperApp',
    'enter.point.2': 'як бізнес: автоматизація, MetaPay, захист, CRM та AI-аналітика',
    'enter.point.3': 'як учасник: DAO, ЦФА, Crypto SYNA, токенізовані технології',
    'enter.point.4': 'як партнер: впровадження, affiliate, R&D та регіональні осередки',
    'enter.archive': 'Архів SYNERGY_PORTAL',
    'enter.classic': 'Базова форма входу',
  };
  var be = {
    'enter.tag': 'SINERGY · АДЗІНАЯ КРОПКА ЎХОДУ',
    'enter.formula': 'ДАХОДЫ − ВЫДАТКІ = Δ → ІНВЕСТЫЦЫІ → АКТЫВЫ',
    'enter.points.title': 'Кропкі ўходу ў экасістэму',
    'enter.point.1': 'як карыстальнік: AI CFO, SMM, Sales, Advert, Shield, SuperApp',
    'enter.point.2': 'як бізнес: аўтаматызацыя, MetaPay, ахова, CRM і AI-аналітыка',
    'enter.point.3': 'як удзельнік: DAO, ЦФА, Crypto SYNA, токенізаваныя тэхналогіі',
    'enter.point.4': 'як партнёр: укараненні, affiliate, R&D і рэгіянальныя ячэйкі',
    'enter.archive': 'Архіў SYNERGY_PORTAL',
    'enter.classic': 'Базавая форма ўходу',
  };
  var kk = {
    'enter.tag': 'SINERGY · БІРІКТІРІЛГЕН КІРУ НҮКТЕСІ',
    'enter.formula': 'КІРІС − ШЫҒЫС = Δ → ИНВЕСТИЦИЯ → АКТИВ',
    'enter.points.title': 'Экожүйеге кіру нүктелері',
    'enter.point.1': 'пайдаланушы ретінде: AI CFO, SMM, Sales, Advert, Shield, SuperApp',
    'enter.point.2': 'бизнес ретінде: автоматика, MetaPay, қорғау, CRM және AI аналитика',
    'enter.point.3': 'қатысушы ретінде: DAO, ЦФА, Crypto SYNA, токенизацияланған технологиялар',
    'enter.point.4': 'серіктес ретінде: енгізу, affiliate, R&D және аймақтық ұяшықтар',
    'enter.archive': 'SYNERGY_PORTAL архиві',
    'enter.classic': 'Негізгі кіру формасы',
  };
  var ky = {
    'enter.tag': 'SINERGY · БИРДИК КИРҮҮ ЧЕКИ',
    'enter.formula': 'КИРЕШЕ − ЧЫГЫМ = Δ → ИНВЕСТИЦИЯ → АКТИВ',
    'enter.points.title': 'Экосистемага кирүү чекиттери',
    'enter.point.1': 'колдонуучу катары: AI CFO, SMM, Sales, Advert, Shield, SuperApp',
    'enter.point.2': 'бизнес катары: автоматташтыруу, MetaPay, коргоо, CRM жана AI аналитика',
    'enter.point.3': 'катышуучу катары: DAO, ЦФА, Crypto SYNA, токендештирилген технологиялар',
    'enter.point.4': 'өнөктөш катары: киргизүү, affiliate, R&D жана аймактык ячейкалар',
    'enter.archive': 'SYNERGY_PORTAL архиви',
    'enter.classic': 'Негизги кирүү формасы',
  };
  var uz = {
    'enter.tag': 'SINERGY · YAGONA KIRISH NUQTASI',
    'enter.formula': 'DAROMAD − XARAJAT = Δ → INVESTITSIYA → AKTIV',
    'enter.points.title': 'Ekotizimga kirish nuqtalari',
    'enter.point.1': 'foydalanuvchi sifatida: AI CFO, SMM, Sales, Advert, Shield, SuperApp',
    'enter.point.2': 'biznes sifatida: avtomatlashtirish, MetaPay, himoya, CRM va AI analitika',
    'enter.point.3': 'ishtirokchi sifatida: DAO, ЦФА, Crypto SYNA, tokenlashtirilgan texnologiyalar',
    'enter.point.4': 'hamkor sifatida: joriy etish, affiliate, R&D va mintaqaviy hujayralar',
    'enter.archive': 'SYNERGY_PORTAL arxivi',
    'enter.classic': 'Asosiy kirish formasi',
  };
  var tg = {
    'enter.tag': 'SINERGY · НУҚТАИ ЯГОНАИ ВОРИД',
    'enter.formula': 'ДАРОМАД − ХАРОҶОТ = Δ → САРМОЯ → ДОРОИҲО',
    'enter.points.title': 'Нуқтаҳои ворид шудан ба экосистема',
    'enter.point.1': 'ҳамчун корбар: AI CFO, SMM, Sales, Advert, Shield, SuperApp',
    'enter.point.2': 'ҳамчун тиҷорат: автоматизатсия, MetaPay, ҳифозат, CRM ва таҳлили AI',
    'enter.point.3': 'ҳамчун иштирокчӣ: DAO, ЦФА, Crypto SYNA, технологияҳои токенизшуда',
    'enter.point.4': 'ҳамчун шарик: ҷорӣ намудан, affiliate, R&D ва ҳуҷайраҳои минтақавӣ',
    'enter.archive': 'Бойгони SYNERGY_PORTAL',
    'enter.classic': 'Шакли асосии воридшавӣ',
  };
  var hy = {
    'enter.tag': 'SINERGY · ՄԻԱՍԿԱՆ ՄՈՒՏՔԻ ԿԵՏ',
    'enter.formula': 'ԵԿԱՄՈՒՏ − ԾԱԽՍ = Δ → ՆԵՐԴՐՈՒՄ → ԱԿՏԻՎ',
    'enter.points.title': 'Էկոհամակարգ մուտքի կետերը',
    'enter.point.1': 'որպես օգտատեր. AI CFO, SMM, Sales, Advert, Shield, SuperApp',
    'enter.point.2': 'որպես բիզնես. ավտոմատացում, MetaPay, պաշտպանություն, CRM և AI վերլուծություն',
    'enter.point.3': 'որպես մասնակից. DAO, ЦФА, Crypto SYNA, tokenized տեխնոլոգիաներ',
    'enter.point.4': 'որպես գործընկեր. ներդրում, affiliate, R&D և տարածաշրջանային բջիջներ',
    'enter.archive': 'SYNERGY_PORTAL արխիվը',
    'enter.classic': 'Հիմնական մուտքի ձև',
  };

  var catalogs = { ru: ru, en: en, kk: kk, be: be, uk: uk, hy: hy, ky: ky, uz: uz, tg: tg };

  // registerMessages принимает плоский словарь активной локали.
  function apply() {
    var locale = api.locale() || 'ru';
    api.registerMessages(catalogs[locale] || catalogs.ru);
  }
  apply();
  window.addEventListener('synergy:localechange', apply);
})();
