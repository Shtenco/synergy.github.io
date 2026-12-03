/* ============================================================================
   SYNERGY · FLAGSHIP HOMEPAGE MODULE
   Добавляет на главную полный контур сервисов и фактов обеих версий портала —
   legacy SYNERGY_PORTAL и нового INDEX — в едином премиальном оформлении.
   Не меняет существующие маршруты, формы и калькуляторы.
   ============================================================================ */
(function () {
  'use strict';

  var RU = {
    'unified.stack.eyebrow': 'ЕДИНАЯ ЭКОСИСТЕМА · ВСЕ СЕРВИСЫ',
    'unified.stack.title': 'Один контур. Все сервисы SYNERGY.',
    'unified.stack.lead': 'От привлечения клиентов до цифровых прав и капитала — каждое решение связано в одну архитектуру.',
    'unified.s1.t': 'MIDAS', 'unified.s1.d': 'AI-трейдинг, риск-менеджмент, оптимизация портфеля и data intelligence.',
    'unified.s2.t': 'MetaPay', 'unified.s2.d': 'Платежи, escrow, подписки и выплаты партнёрам внутри экосистемы.',
    'unified.s3.t': 'SINERGY SHIELD', 'unified.s3.d': 'Защита сайтов, ПК и смартфонов: Zero Trust, туннели, аудит.',
    'unified.s4.t': 'SuperApp', 'unified.s4.d': 'Единая точка доступа к продуктам и платёжным маршрутам SYNA.',
    'unified.s5.t': 'SALES / ADVERT', 'unified.s5.d': 'AI-продажи и реклама: B2B-подписки, внедрения и growth-контур.',
    'unified.s6.t': 'POSTQUANTUM L1', 'unified.s6.d': 'Реестр прав, vesting, lockups, голосований и аудитируемых событий.',
    'unified.s7.t': 'DEEPCOMPRESS', 'unified.s7.d': 'Сжатие данных и моделей, снижение энтропии, IP для AI-инфраструктуры.',
    'unified.s8.t': 'TURBO MESH', 'unified.s8.d': 'Mesh/radio/blockchain-интернет, экономика узлов и кредиты трафика.',
    'unified.s9.t': 'DEEPTECH R&D', 'unified.s9.d': 'Energy, Electro, Chips и BioCompute — через лаборатории, патенты и аудит.',

    'unified.own.eyebrow': 'SYNA · ЦФА · DAO',
    'unified.own.title': 'Владение, которое можно проверить.',
    'unified.own.lead': 'Неважно, размер входа — $50 или $50M: у каждого свой уровень доступа, прав и участия в росте экосистемы.',
    'unified.o1.t': 'SYNA', 'unified.o1.d': 'Utility / access / governance-токен: доступ, лимиты, голосование и репутация.',
    'unified.o2.t': 'ЦФА / DFA', 'unified.o2.d': 'Регулируемые цифровые права на технологии, потоки, SPV и лицензии.',
    'unified.o3.t': 'DAO', 'unified.o3.d': 'Коллективное управление, консорциумы, grants и прозрачные решения.',
    'unified.o4.t': 'IP REGISTRY', 'unified.o4.d': 'Реестр технологий, версий, лицензий и прав с аудируемым следом.',
    'unified.o5.t': '10B', 'unified.o5.d': 'Иллюстративная модель Total Supply SYNA',
    'unified.o6.t': '28 / 22 / 16%', 'unified.o6.d': 'Community · Treasury · Founders — распределение supply',
    'unified.o7.t': '12–24 / 48–60', 'unified.o7.d': 'Месяцы cliff и vesting для основателей и команды',

    'unified.entry.eyebrow': 'ТОЧКИ ВХОДА',
    'unified.entry.title': 'Войдите в систему так, как вам подходит.',
    'unified.e1.t': 'ПОЛЬЗОВАТЕЛЬ', 'unified.e1.d': 'AI CFO, SMM, Sales, Advert, Shield и SuperApp для ежедневной работы.',
    'unified.e2.t': 'БИЗНЕС', 'unified.e2.d': 'Автоматизация, MetaPay, защита, CRM и AI-аналитика.',
    'unified.e3.t': 'УЧАСТНИК', 'unified.e3.d': 'DAO, ЦФА, Crypto SYNA и токенизированные технологии.',
    'unified.e4.t': 'ПАРТНЁР', 'unified.e4.d': 'Внедрения, affiliate, R&D и региональные ячейки.',

    'unified.facts.eyebrow': 'ФАКТЫ И ЦИФРЫ',
    'unified.facts.title': 'Масштаб и дисциплина системы.',
    'unified.f1.t': '27', 'unified.f1.d': 'направлений в каталоге продуктов',
    'unified.f2.t': '7 дней', 'unified.f2.d': 'пробный доступ без банковской карты',
    'unified.f3.t': '6', 'unified.f3.d': 'аудиторий и персональных маршрутов',
    'unified.f4.t': '5', 'unified.f4.d': 'шагов от клиента до планирования капитала',
    'unified.f5.t': '3 000', 'unified.f5.d': 'прогонов Монте-Карло по умолчанию',
    'unified.f6.t': '6', 'unified.f6.d': 'портфельных стратегий в сравнении',
    'unified.f7.t': '$50 — $50M', 'unified.f7.d': 'диапазон размера входа в экосистему',
    'unified.f8.t': '0.01%', 'unified.f8.d': 'механизм сжигания в блоке (демо-модель)',

    'unified.mani.eyebrow': 'АРХИВ SYNERGY_PORTAL · МОДЕЛЬНЫЕ ПОКАЗАТЕЛИ',
    'unified.mani.title': 'Масштаб замысла — в цифрах.',
    'unified.mani.lead': 'Исторические показатели манифета основателя. Это архитектурная модель, а не обещание доходности или подтверждённый финансовый результат.',
    'unified.m1.t': '27×', 'unified.m1.d': 'синергетический эффект от связи сервисов',
    'unified.m2.t': '$4.08B+', 'unified.m2.d': 'заявленный IP-портфель: 3 готовые и 36 технологий',
    'unified.m3.t': '1M', 'unified.m3.d': 'цель по числу участников экосистемы',
    'unified.m4.t': '1.8M+', 'unified.m4.d': 'строк кода в инженерной базе проекта',
    'unified.m5.t': '19', 'unified.m5.d': 'аналитических модулей в консенсусе MIDAS',
    'unified.m6.t': '220 / 28', 'unified.m6.d': 'стран и валютных пар в модели MIDAS',
    'unified.m7.t': '115,000×', 'unified.m7.d': 'коэффициент сжатия логов в DEEPCOMPRESS',
    'unified.m8.t': '2^4096', 'unified.m8.d': 'постквантовая стойкость примитивов L1',
    'unified.m9.t': '10+1', 'unified.m9.d': 'ячейка DAO: десять участников и координатор',
    'unified.m10.t': '95%', 'unified.m10.d': 'целевая доля рутинных задач Autopilot',
    'unified.m11.t': '1 + 1 = 11', 'unified.m11.d': 'формула синергии из манифеста',
    'unified.m12.t': '3T₽ / год', 'unified.m12.d': 'модельный контур коллективной экономики',

    'unified.free.eyebrow': 'ПУТЬ 10 ЛЕТ · АРХИВ SYNERGY_PORTAL',
    'unified.free.title': 'От выживания — к свободе',
    'unified.free.lead': 'Десятилетний маршрут из манифеста основателя: от порядка в финансах к коллективной экономике и финансовой свободе.',
    'unified.free.s1.t': 'ГОД 1–3', 'unified.free.s1.h': 'Накопление и оптимизация',
    'unified.free.s1.d': 'ИИ-инструменты увеличивают дельту. 5–20% идёт в токены. Образование +30% к доходу. Первые дивиденды к концу 3 года.',
    'unified.free.s2.t': 'ГОД 4–7', 'unified.free.s2.h': 'Геометрический рост',
    'unified.free.s2.d': 'Токены растут с ростом экосистемы. Дивиденды нарастают. К году 7: пассивный доход = 1.5× расходы.',
    'unified.free.s3.t': 'ГОД 8–10', 'unified.free.s3.h': 'Финансовая свобода',
    'unified.free.s3.d': 'Пассивный доход = 7.7× расходы. Работаешь только если хочешь. Живёшь по зову сердца, а не по необходимости.',
    'unified.free.f1.t': '638K', 'unified.free.f1.d': 'новых рабочих мест',
    'unified.free.f2.t': '75%', 'unified.free.f2.d': 'импортозамещение',
    'unified.free.f3.t': '15T₽', 'unified.free.f3.d': 'капитализация 2035',
    'unified.free.f4.t': '1,336×', 'unified.free.f4.d': 'ROI для инвесторов',
    'unified.free.note': 'Показатели десятилетнего плана приведены как архивная модельная гипотеза манифеста. Это не прогноз и не обещание доходности.',

    'unified.tech.eyebrow': 'ТЕХНОЛОГИЧЕСКИЙ ПОРТФЕЛЬ',
    'unified.tech.title': 'Не набор обещаний. Карта технологий.',
    'unified.tech.lead': 'Полный перечень направлений из архива SYNERGY_PORTAL — от AI и финансов до deeptech и инфраструктуры.',
    'unified.disclaimer': 'Показатели и оценки манифета приведены как архивная модель. Они не являются доказанной доходностью, офертой или инвестиционной рекомендацией.',

    'unified.quote.text': 'Смысл владения в SINERGY — не в том, чтобы спрятать контроль. Смысл — в том, чтобы ни один центр давления не мог захватить всю систему.',
    'unified.quote.by': 'Архитектура распределённого владения · SYNERGY',
    'unified.note': 'Описание архитектуры и использования. Не инвестиционная рекомендация; параметры токеномики иллюстративны и требуют юридического аудита.',

    'unified.cta.eyebrow': 'ЕДИНАЯ ТОЧКА ВХОДА',
    'unified.cta.title': 'Вся экосистема. Один безопасный вход.',
    'unified.cta.body': 'Подтвердите почту — и получите семь дней для работы с аналитикой, AI-инструментами и продуктовыми кабинетами.',
    'unified.cta.btn': 'Войти в экосистему',
    'unified.cta.archive': 'Архив SYNERGY_PORTAL',
  };

  var EN = {
    'unified.stack.eyebrow': 'ONE ECOSYSTEM · EVERY SERVICE',
    'unified.stack.title': 'One contour. All SYNERGY services.',
    'unified.stack.lead': 'From client acquisition to digital rights and capital — every decision is connected in one architecture.',
    'unified.s1.t': 'MIDAS', 'unified.s1.d': 'AI trading, risk management, portfolio optimization and data intelligence.',
    'unified.s2.t': 'MetaPay', 'unified.s2.d': 'Payments, escrow, subscriptions and partner payouts inside the ecosystem.',
    'unified.s3.t': 'SINERGY SHIELD', 'unified.s3.d': 'Protection for sites, PCs and phones: Zero Trust, tunnels, audits.',
    'unified.s4.t': 'SuperApp', 'unified.s4.d': 'One access point to SYNA products and payment rails.',
    'unified.s5.t': 'SALES / ADVERT', 'unified.s5.d': 'AI sales and advertising: B2B subscriptions, deployments, growth loop.',
    'unified.s6.t': 'POSTQUANTUM L1', 'unified.s6.d': 'Registry of rights, vesting, lockups, voting and auditable events.',
    'unified.s7.t': 'DEEPCOMPRESS', 'unified.s7.d': 'Data and model compression, entropy reduction, AI infrastructure IP.',
    'unified.s8.t': 'TURBO MESH', 'unified.s8.d': 'Mesh/radio/blockchain internet, node economics and bandwidth credits.',
    'unified.s9.t': 'DEEPTECH R&D', 'unified.s9.d': 'Energy, Electro, Chips and BioCompute — via labs, patents and audit.',
    'unified.own.eyebrow': 'SYNA · DFA · DAO',
    'unified.own.title': 'Ownership you can verify.',
    'unified.own.lead': 'Whether the entry is $50 or $50M — everyone gets their own level of access, rights and participation in ecosystem growth.',
    'unified.o1.t': 'SYNA', 'unified.o1.d': 'Utility / access / governance token: access, limits, voting and reputation.',
    'unified.o2.t': 'DFA', 'unified.o2.d': 'Regulated digital rights for technologies, streams, SPVs and licences.',
    'unified.o3.t': 'DAO', 'unified.o3.d': 'Collective governance, consortia, grants and transparent decisions.',
    'unified.o4.t': 'IP REGISTRY', 'unified.o4.d': 'Registry of technologies, versions, licences and rights with an audit trail.',
    'unified.o5.t': '10B', 'unified.o5.d': 'Illustrative SYNA total supply model',
    'unified.o6.t': '28 / 22 / 16%', 'unified.o6.d': 'Community · Treasury · Founders — supply allocation',
    'unified.o7.t': '12–24 / 48–60', 'unified.o7.d': 'Cliff and vesting months for founders and team',
    'unified.entry.eyebrow': 'ENTRY POINTS',
    'unified.entry.title': 'Enter the system the way that fits you.',
    'unified.e1.t': 'USER', 'unified.e1.d': 'AI CFO, SMM, Sales, Advert, Shield and SuperApp for daily work.',
    'unified.e2.t': 'BUSINESS', 'unified.e2.d': 'Automation, MetaPay, protection, CRM and AI analytics.',
    'unified.e3.t': 'MEMBER', 'unified.e3.d': 'DAO, digital financial assets, Crypto SYNA and tokenized technologies.',
    'unified.e4.t': 'PARTNER', 'unified.e4.d': 'Deployments, affiliate, R&D and regional cells.',
    'unified.facts.eyebrow': 'FACTS AND FIGURES',
    'unified.facts.title': 'The scale and discipline of the system.',
    'unified.f1.t': '27', 'unified.f1.d': 'directions in the product catalog',
    'unified.f2.t': '7 days', 'unified.f2.d': 'trial access with no bank card',
    'unified.f3.t': '6', 'unified.f3.d': 'audiences and personal routes',
    'unified.f4.t': '5', 'unified.f4.d': 'steps from client to capital planning',
    'unified.f5.t': '3,000', 'unified.f5.d': 'Monte Carlo runs by default',
    'unified.f6.t': '6', 'unified.f6.d': 'portfolio strategies compared',
    'unified.f7.t': '$50 — $50M', 'unified.f7.d': 'range of entry sizes into the ecosystem',
    'unified.f8.t': '0.01%', 'unified.f8.d': 'block burn in the demo token model',
    'unified.mani.eyebrow': 'SYNERGY_PORTAL ARCHIVE · MODEL FIGURES',
    'unified.mani.title': 'The scale of the vision, in numbers.',
    'unified.mani.lead': 'Historical figures from the founder manifesto. An architectural model, not a promise of returns or a confirmed financial result.',
    'unified.m1.t': '27×', 'unified.m1.d': 'synergy effect from connected services',
    'unified.m2.t': '$4.08B+', 'unified.m2.d': 'stated IP portfolio: 3 ready and 36 technologies',
    'unified.m3.t': '1M', 'unified.m3.d': 'target number of ecosystem participants',
    'unified.m4.t': '1.8M+', 'unified.m4.d': 'lines of code in the engineering base',
    'unified.m5.t': '19', 'unified.m5.d': 'analytical modules in the MIDAS consensus',
    'unified.m6.t': '220 / 28', 'unified.m6.d': 'countries and currency pairs in the model',
    'unified.m7.t': '115,000×', 'unified.m7.d': 'log compression ratio in DEEPCOMPRESS',
    'unified.m8.t': '2^4096', 'unified.m8.d': 'post-quantum strength of L1 primitives',
    'unified.m9.t': '10+1', 'unified.m9.d': 'DAO cell: ten members and a coordinator',
    'unified.m10.t': '95%', 'unified.m10.d': 'target share of routine Autopilot tasks',
    'unified.m11.t': '1 + 1 = 11', 'unified.m11.d': 'synergy formula from the manifesto',
    'unified.m12.t': '3T₽ / year', 'unified.m12.d': 'model contour of the collective economy',

    'unified.free.eyebrow': 'THE 10-YEAR PATH · SYNERGY_PORTAL ARCHIVE',
    'unified.free.title': 'From survival — to freedom',
    'unified.free.lead': 'The ten-year route from the founder manifesto: from financial order to the collective economy and financial freedom.',
    'unified.free.s1.t': 'YEAR 1–3', 'unified.free.s1.h': 'Accumulation and optimization',
    'unified.free.s1.d': 'AI tools increase the delta. 5–20% goes into tokens. Education adds +30% to income. First dividends by the end of year 3.',
    'unified.free.s2.t': 'YEAR 4–7', 'unified.free.s2.h': 'Geometric growth',
    'unified.free.s2.d': 'Tokens grow with the ecosystem. Dividends accumulate. By year 7: passive income = 1.5× expenses.',
    'unified.free.s3.t': 'YEAR 8–10', 'unified.free.s3.h': 'Financial freedom',
    'unified.free.s3.d': 'Passive income = 7.7× expenses. You work only if you want to. You live by calling, not by necessity.',
    'unified.free.f1.t': '638K', 'unified.free.f1.d': 'new jobs',
    'unified.free.f2.t': '75%', 'unified.free.f2.d': 'import substitution',
    'unified.free.f3.t': '15T₽', 'unified.free.f3.d': 'capitalization by 2035',
    'unified.free.f4.t': '1,336×', 'unified.free.f4.d': 'ROI for investors',
    'unified.free.note': 'The ten-year plan figures are shown as an archival model hypothesis from the manifesto. Not a forecast or a promise of returns.',

    'unified.tech.eyebrow': 'TECHNOLOGY PORTFOLIO',
    'unified.tech.title': 'Not a set of promises. A map of technologies.',
    'unified.tech.lead': 'The complete list of directions from the SYNERGY_PORTAL archive — from AI and finance to deeptech and infrastructure.',
    'unified.disclaimer': 'Manifesto figures are shown as an archival model. They are not proven returns, an offer, or investment advice.',

    'unified.quote.text': 'The point of ownership in SINERGY is not to hide control. It is to make sure no single centre of pressure can capture the whole system.',
    'unified.quote.by': 'Distributed ownership architecture · SYNERGY',
    'unified.note': 'Architecture and utility description. Not investment advice; tokenomics parameters are illustrative and require legal review.',
    'unified.cta.eyebrow': 'ONE ENTRY POINT',
    'unified.cta.title': 'The whole ecosystem. One secure sign-in.',
    'unified.cta.body': 'Verify your email and get seven days with analytics, AI tools and product workspaces.',
    'unified.cta.btn': 'Enter the ecosystem',
    'unified.cta.archive': 'SYNERGY_PORTAL archive',
  };

  // Короткие локализации для заголовков и CTA; остальной текст наследует EN.
  var PARTIAL = {
    uk: {'unified.stack.title':'Один контур. Усі сервіси SYNERGY.','unified.own.title':'Власність, яку можна перевірити.','unified.entry.title':'Увійдіть так, як вам підходить.','unified.facts.title':'Масштаб і дисципліна системи.','unified.cta.title':'Вся екосистема. Один безпечний вхід.','unified.cta.btn':'Увійти в екосистему','unified.cta.archive':'Архів SYNERGY_PORTAL'},
    be: {'unified.stack.title':'Адзін контур. Усе сэрвісы SYNERGY.','unified.own.title':'Уласнасць, якую можна праверыць.','unified.entry.title':'Увайдзіце так, як вам падыходзіць.','unified.facts.title':'Маштаб і дысцыпліна сістэмы.','unified.cta.title':'Уся экасістэма. Адзін бяспечны ўваход.','unified.cta.btn':'Увайсці ў экасістэму','unified.cta.archive':'Архіў SYNERGY_PORTAL'},
    kk: {'unified.stack.title':'Бір контур. SYNERGY-дің барлық қызметі.','unified.own.title':'Тексеруге болатын иелік.','unified.entry.title':'Жүйеге өзіңізге ыңғайлы кіріңіз.','unified.facts.title':'Жүйенің ауқымы мен тәртібі.','unified.cta.title':'Бүкіл экожүйе. Бір қауіпсіз кіру.','unified.cta.btn':'Экожүйеге кіру','unified.cta.archive':'SYNERGY_PORTAL архиві'},
    ky: {'unified.stack.title':'Бир контур. SYNERGYнин бардык кызматы.','unified.own.title':'Текшерилүүчү менчик.','unified.entry.title':'Системага өзүңүзгө ылайык кириңиз.','unified.facts.title':'Системанын масштабы жана тартиби.','unified.cta.title':'Бүт экосистема. Бир коопсуз кирүү.','unified.cta.btn':'Экосистемага кирүү','unified.cta.archive':'SYNERGY_PORTAL архиви'},
    uz: {'unified.stack.title':'Yagona kontur. SYNERGYning barcha xizmati.','unified.own.title':'Tekshirish mumkin bo‘lgan egalik.','unified.entry.title':'Tizimga o‘zingizga mos tarzda kiring.','unified.facts.title':'Tizim ko‘lami va tartibi.','unified.cta.title':'Butun ekotizim. Bitta xavfsiz kirish.','unified.cta.btn':'Ekotizimga kirish','unified.cta.archive':'SYNERGY_PORTAL arxivi'},
    tg: {'unified.stack.title':'Як контур. Ҳама хидматҳои SYNERGY.','unified.own.title':'Моликияти санҷидашаванда.','unified.entry.title':'Бо тарзи мувофиқи худ ворид шавед.','unified.facts.title':'Миқёс ва интизоми низом.','unified.cta.title':'Тамоми экосистема. Як воридшавии бехатар.','unified.cta.btn':'Ворид шудан ба экосистема','unified.cta.archive':'Бойгони SYNERGY_PORTAL'},
    hy: {'unified.stack.title':'Մեկ կոնտուր։ SYNERGY-ի բոլոր ծառայությունները։','unified.own.title':'Ստուգելի սեփականություն։','unified.entry.title':'Մուտք գործեք ձեզ հարմար եղանակով։','unified.facts.title':'Համակարգի մասշտաբն ու կարգապահությունը։','unified.cta.title':'Ամբողջ էկոհամակարգը։ Մեկ անվտանգ մուտք։','unified.cta.btn':'Մուտք գործել էկոհամակարգ','unified.cta.archive':'SYNERGY_PORTAL արխիվը'},
  };

  var MANI_PARTIAL = {
    uk: {'unified.mani.title':'Масштаб задуму — у цифрах.','unified.tech.title':'Не набір обіцянок. Карта технологій.','unified.mani.eyebrow':'АРХІВ SYNERGY_PORTAL · МОДЕЛЬНІ ПОКАЗНИКИ','unified.tech.eyebrow':'ТЕХНОЛОГІЧНИЙ ПОРТФЕЛЬ','unified.free.title':'Від виживання — до свободи','unified.free.eyebrow':'ШЛЯХ 10 РОКІВ · АРХІВ SYNERGY_PORTAL'},
    be: {'unified.mani.title':'Маштаб задумы — у лічбах.','unified.tech.title':'Не набор абяцанняў. Карта тэхналогій.','unified.mani.eyebrow':'АРХІЎ SYNERGY_PORTAL · МАДЭЛЬНЫЯ ПАКАЗНІКІ','unified.tech.eyebrow':'ТЭХНАЛАГІЧНЫ ПАРТФЕЛЬ'},
    kk: {'unified.mani.title':'Жоба ауқымы — сандарда.','unified.tech.title':'Уәделер жиынтығы емес. Технологиялар картасы.','unified.mani.eyebrow':'SYNERGY_PORTAL ARCHIVE · МОДЕЛЬДІК КӨРСЕТКІШТЕР','unified.tech.eyebrow':'ТЕХНОЛОГИЯЛЫҚ ПОРТФЕЛЬ'},
    ky: {'unified.mani.title':'Жобанын масштабы — сандарда.','unified.tech.title':'Убадалар жыйнагы эмес. Технологиялар картасы.','unified.mani.eyebrow':'SYNERGY_PORTAL ARCHIVE · МОДЕЛДИК КӨРСӨТКҮЧТӨР','unified.tech.eyebrow':'ТЕХНОЛОГИЯЛЫК ПОРТФЕЛЬ'},
    uz: {'unified.mani.title':'G‘oya ko‘lami — raqamlarda.','unified.tech.title':'Va’dalar to‘plami emas. Texnologiyalar xaritasi.','unified.mani.eyebrow':'SYNERGY_PORTAL ARCHIVE · MODELLI KO‘RSATKICHLAR','unified.tech.eyebrow':'TEXNOLOGIYA PORTFELI'},
    tg: {'unified.mani.title':'Миқёси ният — дар рақамҳо.','unified.tech.title':'Маҷмӯи ваъдаҳо нест. Харитаи технологияҳо.','unified.mani.eyebrow':'SYNERGY_PORTAL ARCHIVE · НИШОНДИҲОИ МОДЕЛӢ','unified.tech.eyebrow':'ПОРТФЕЛИ ТЕХНОЛОГИЯҲО'},
    hy: {'unified.mani.title':'Գաղափարի մասշտաբը՝ թվերով։','unified.tech.title':'Ոչ թե խոստումների հավաքածու։ Տեխնոլոգիաների քարտեզ։','unified.mani.eyebrow':'SYNERGY_PORTAL ARCHIVE · ՄОДԵԼԱՅԻՆ ՑՈՒՑԱՆԻՇՆԵՐ','unified.tech.eyebrow':'ՏԵԽՆՈԼՈԳԻԱԿԱՆ ՊՈՐՏՖԵԼ'},
  };
  var FREE_PARTIAL = {
    uk: {'unified.free.title':'Від виживання — до свободи','unified.free.eyebrow':'ШЛЯХ 10 РОКІВ · АРХІВ SYNERGY_PORTAL'},
    be: {'unified.free.title':'Ад выжывання — да свабоды','unified.free.eyebrow':'ШЛЯХ 10 ГАДОЎ · АРХІЎ SYNERGY_PORTAL'},
    kk: {'unified.free.title':'Өмір сүруден — бостандыққа','unified.free.eyebrow':'10 ЖЫЛДЫҚ ЖОЛ · SYNERGY_PORTAL ARCHIVE'},
    ky: {'unified.free.title':'Жашоодон — эркиндикке','unified.free.eyebrow':'10 ЖЫЛДЫК ЖОЛ · SYNERGY_PORTAL ARCHIVE'},
    uz: {'unified.free.title':'Tirik qolishdan — erkinlikka','unified.free.eyebrow':'10 YILLIK YO‘L · SYNERGY_PORTAL ARCHIVE'},
    tg: {'unified.free.title':'Аз зиндагӣ — то озодӣ','unified.free.eyebrow':'РОҲИ 10 СОЛА · ARCHIVE SYNERGY_PORTAL'},
    hy: {'unified.free.title':'Գոյատևումից — դեպի ազատություն','unified.free.eyebrow':'10 ՏԱՐՎԱ ՃԱՆԱՊԱՐՀ · SYNERGY_PORTAL ARCHIVE'},
  };
  Object.keys(MANI_PARTIAL).forEach(function (locale) {
    Object.assign(PARTIAL[locale] || (PARTIAL[locale] = {}), MANI_PARTIAL[locale]);
  });
  Object.keys(FREE_PARTIAL).forEach(function (locale) {
    Object.assign(PARTIAL[locale] || (PARTIAL[locale] = {}), FREE_PARTIAL[locale]);
  });

  var API = null;
  function waitForApi(attempt) {
    API = window.SynergyPortalLanguage;
    if (API && typeof API.registerMessages === 'function') {
      apply(API.locale() || 'ru');
      window.addEventListener('synergy:localechange', function () {
        apply(API.locale() || 'ru');
      });
      mount();
      return;
    }
    if (attempt < 120) window.setTimeout(function () { waitForApi(attempt + 1); }, 50);
    else mount();
  }
  function apply(locale) {
    if (!API) return;
    if (locale === 'ru') { API.registerMessages(RU); return; }
    API.registerMessages(EN);
    if (PARTIAL[locale]) API.registerMessages(PARTIAL[locale]);
  }

  function span(key, fallback) {
    return '<span data-i18n="' + key + '">' + fallback + '</span>';
  }
  function card(no, tk, dk, tf, df, feature) {
    return '<article class="fx-item' + (feature ? ' fx-feature' : '') + '">' +
      '<span class="fx-no" data-i18n="' + no + '">01</span>' +
      '<h3>' + span(tk, tf) + '</h3><p>' + span(dk, df) + '</p></article>';
  }

  function markup() {
    var s = '';
    s += '<div class="flagship" id="unified-flagship">';

    s += '<section class="fx-section" id="unified-stack"><div class="wrap">' +
      '<div class="fx-head">' + span('unified.stack.eyebrow','ЕДИНАЯ ЭКОСИСТЕМА · ВСЕ СЕРВИСЫ') +
      '<h2>' + span('unified.stack.title','Один контур. Все сервисы SYNERGY.') + '</h2>' +
      '<p>' + span('unified.stack.lead','От привлечения клиентов до цифровых прав и капитала — каждое решение связано в одну архитектуру.') + '</p></div>' +
      '<div class="fx-grid-3">' +
      card('unified.n1','unified.s1.t','unified.s1.d','MIDAS','AI trading and risk intelligence.') +
      card('unified.n2','unified.s2.t','unified.s2.d','MetaPay','Payments, escrow and subscriptions.') +
      card('unified.n3','unified.s3.t','unified.s3.d','SINERGY SHIELD','Zero Trust protection and audits.') +
      card('unified.n4','unified.s4.t','unified.s4.d','SuperApp','One access point to SYNA services.') +
      card('unified.n5','unified.s5.t','unified.s5.d','SALES / ADVERT','AI sales, advertising and growth.') +
      card('unified.n6','unified.s6.t','unified.s6.d','POSTQUANTUM L1','Registry, vesting and governance.') +
      card('unified.n7','unified.s7.t','unified.s7.d','DEEPCOMPRESS','Compression and AI infrastructure IP.') +
      card('unified.n8','unified.s8.t','unified.s8.d','TURBO MESH','Mesh internet and node economics.') +
      card('unified.n9','unified.s9.t','unified.s9.d','DEEPTECH R&amp;D','Energy, Electro, Chips, BioCompute.') +
      '</div></div></section>';

    s += '<section class="fx-section alt" id="unified-ownership"><div class="wrap">' +
      '<div class="fx-head">' + span('unified.own.eyebrow','SYNA · ЦФА · DAO') +
      '<h2>' + span('unified.own.title','Владение, которое можно проверить.') + '</h2>' +
      '<p>' + span('unified.own.lead','Неважно, размер входа — $50 или $50M: у каждого свой уровень доступа, прав и участия в росте экосистемы.') + '</p></div>' +
      '<div class="fx-grid-4">' +
      card('unified.n10','unified.o1.t','unified.o1.d','SYNA','Utility and governance token.', true) +
      card('unified.n11','unified.o2.t','unified.o2.d','ЦФА / DFA','Regulated digital rights.') +
      card('unified.n12','unified.o3.t','unified.o3.d','DAO','Collective governance.') +
      card('unified.n13','unified.o4.t','unified.o4.d','IP REGISTRY','Auditable technology registry.') +
      '</div>' +
      '<div class="fx-facts" style="margin-top:18px">' +
      '<div class="fx-fact"><b>' + span('unified.o5.t','10B') + '</b><span>' + span('unified.o5.d','Illustrative total supply') + '</span></div>' +
      '<div class="fx-fact"><b>' + span('unified.o6.t','28 / 22 / 16%') + '</b><span>' + span('unified.o6.d','Community · Treasury · Founders') + '</span></div>' +
      '<div class="fx-fact"><b>' + span('unified.o7.t','12–24 / 48–60') + '</b><span>' + span('unified.o7.d','Cliff and vesting months') + '</span></div>' +
      '</div></div></section>';

    s += '<section class="fx-section" id="unified-entry"><div class="wrap">' +
      '<div class="fx-head">' + span('unified.entry.eyebrow','ТОЧКИ ВХОДА') +
      '<h2>' + span('unified.entry.title','Войдите в систему так, как вам подходит.') + '</h2></div>' +
      '<div class="fx-grid-4">' +
      card('unified.n14','unified.e1.t','unified.e1.d','ПОЛЬЗОВАТЕЛЬ','AI CFO, SMM, Sales and more.') +
      card('unified.n15','unified.e2.t','unified.e2.d','БИЗНЕС','Automation, MetaPay, CRM.') +
      card('unified.n16','unified.e3.t','unified.e3.d','УЧАСТНИК','DAO, DFA, Crypto SYNA.') +
      card('unified.n17','unified.e4.t','unified.e4.d','ПАРТНЁР','Deployments, affiliate, R&D.') +
      '</div></div></section>';

    s += '<section class="fx-section alt" id="unified-freedom"><div class="wrap">' +
      '<div class="fx-head">' + span('unified.free.eyebrow','ПУТЬ 10 ЛЕТ · АРХИВ SYNERGY_PORTAL') +
      '<h2>' + span('unified.free.title','От выживания — к свободе') + '</h2>' +
      '<p>' + span('unified.free.lead','Десятилетний маршрут из манифеста основателя: от порядка в финансах к финансовой свободе.') + '</p></div>' +
      '<div class="fx-grid-3">' +
      card('unified.fs1','unified.free.s1.t','unified.free.s1.h','ГОД 1–3','Накопление') +
      card('unified.fs2','unified.free.s2.t','unified.free.s2.h','ГОД 4–7','Рост') +
      card('unified.fs3','unified.free.s3.t','unified.free.s3.h','ГОД 8–10','Свобода', true) +
      '</div>' +
      '<div class="fx-grid-3" style="margin-top:14px">' +
      card('unified.fd1','unified.free.s1.h','unified.free.s1.d','Накопление и оптимизация','5–20% в токены') +
      card('unified.fd2','unified.free.s2.h','unified.free.s2.d','Геометрический рост','1.5× расходы') +
      card('unified.fd3','unified.free.s3.h','unified.free.s3.d','Финансовая свобода','7.7× расходы') +
      '</div>' +
      '<div class="fx-facts" style="margin-top:18px">' +
      fact('unified.free.f1','638K','новых рабочих мест') + fact('unified.free.f2','75%','импортозамещение') +
      fact('unified.free.f3','15T₽','капитализация 2035') + fact('unified.free.f4','1,336×','ROI для инвесторов') +
      '</div>' +
      '<p style="margin-top:18px;color:var(--sc-muted)"><small>' + span('unified.free.note','Архивная модельная гипотеза, не обещание доходности.') + '</small></p>' +
      '</div></section>';

    s += '<section class="fx-section" id="unified-manifesto"><div class="wrap">' +
      '<div class="fx-head">' + span('unified.mani.eyebrow','АРХИВ SYNERGY_PORTAL · МОДЕЛЬНЫЕ ПОКАЗАТЕЛИ') +
      '<h2>' + span('unified.mani.title','Масштаб замысла — в цифрах.') + '</h2>' +
      '<p>' + span('unified.mani.lead','Исторические показатели манифета основателя. Это архитектурная модель, а не обещание доходности.') + '</p></div>' +
      '<div class="fx-facts">' +
      fact('unified.m1','27×','синергия') + fact('unified.m2','$4.08B+','IP-портфель') +
      fact('unified.m3','1M','участников') + fact('unified.m4','1.8M+','строк кода') +
      fact('unified.m5','19','модулей MIDAS') + fact('unified.m6','220 / 28','стран и пар') +
      fact('unified.m7','115,000×','сжатие') + fact('unified.m8','2^4096','постквант L1') +
      fact('unified.m9','10+1','ячейка DAO') + fact('unified.m10','95%','рутинных задач') +
      fact('unified.m11','1 + 1 = 11','формула синергии') + fact('unified.m12','3T₽ / год','модельный контур') +
      '</div></div></section>';

    var tech = ['MIDAS','MetaPay','MetaBroker','AGI OLGA','DeepCompress','PostQuantum Blockchain',
      'Graphene Photonic Chip','HyperVRAM','BioNeuroCompute','SINERGY ELECTRO','LENR','Turbo Mesh',
      'SHTENCO OS','Blockchain Budget','SOTA DAO','AI CFO','AI SMM','AI Sales','AI Advert',
      'AI Affiliate','SHTENCOCODE','SINERGY AUTOPILOT','SinergiaDAO','Smart Contracts',
      'PQ Messenger','SINERGY SHIELD','SuperApp','SYNA / ЦФА','CASSANDRA','AI Lawyer','AI HR',
      'AI RAG','AI Аватар','AI Голосовой обзвон','QuantumRAM','Virtual Qubit Core'];
    s += '<section class="fx-section alt" id="unified-tech"><div class="wrap">' +
      '<div class="fx-head">' + span('unified.tech.eyebrow','ТЕХНОЛОГИЧЕСКИЙ ПОРТФЕЛЬ') +
      '<h2>' + span('unified.tech.title','Не набор обещаний. Карта технологий.') + '</h2>' +
      '<p>' + span('unified.tech.lead','Полный перечень направлений из архива SYNERGY_PORTAL — от AI и финансов до deeptech и инфраструктуры.') + '</p></div>' +
      '<div class="fx-band">' + tech.map(function (name) {
        return '<span class="fx-chip">' + name + '</span>';
      }).join('') + '</div>' +
      '<p style="margin-top:20px;color:var(--sc-muted)"><small>' + span('unified.disclaimer','Показатели манифета приведены как архивная модель. Не обещание доходности.') + '</small></p>' +
      '</div></section>';

    s += '<section class="fx-section alt" id="unified-facts"><div class="wrap">' +
      '<div class="fx-head">' + span('unified.facts.eyebrow','ФАКТЫ И ЦИФРЫ') +
      '<h2>' + span('unified.facts.title','Масштаб и дисциплина системы.') + '</h2></div>' +
      '<div class="fx-facts">' +
      fact('unified.f1','27','направлений в каталоге') + fact('unified.f2','7 дней','пробный доступ') +
      fact('unified.f3','6','аудиторий') + fact('unified.f4','5','шагов к капиталу') +
      fact('unified.f5','3 000','прогонов Монте-Карло') + fact('unified.f6','6','портфельных стратегий') +
      fact('unified.f7','$50 — $50M','диапазон входа') + fact('unified.f8','0.01%','сжигание в блоке') +
      '</div>' +
      '<div class="fx-quote" style="margin-top:26px"><p>' + span('unified.quote.text','Смысл владения в SINERGY — не в том, чтобы спрятать контроль. Смысл — в том, чтобы ни один центр давления не мог захватить всю систему.') + '</p><small>' + span('unified.quote.by','Архитектура распределённого владения · SYNERGY') + '</small></div>' +
      '<p style="margin-top:18px;color:var(--sc-muted)"><small>' + span('unified.note','Описание архитектуры. Не инвестиционная рекомендация.') + '</small></p>' +
      '</div></section>';

    s += '<section class="fx-section"><div class="wrap"><div class="fx-cta"><div>' +
      span('unified.cta.eyebrow','ЕДИНАЯ ТОЧКА ВХОДА') +
      '<h2>' + span('unified.cta.title','Вся экосистема. Один безопасный вход.') + '</h2>' +
      '<p>' + span('unified.cta.body','Подтвердите почту — и получите семь дней для работы с экосистемой.') + '</p></div>' +
      '<div class="fx-actions"><a class="btn btn-primary" href="/synergy.github.io/synergychain/enter/">' + span('unified.cta.btn','Войти в экосистему') + ' →</a>' +
      '<a class="fx-chip" href="/synergy.github.io/synergychain/themes/legacy-dark/">' + span('unified.cta.archive','Архив SYNERGY_PORTAL') + '</a></div>' +
      '</div></div></section>';

    s += '</div>';
    return s;
  }
  function fact(prefix, tv, dv) {
    return '<div class="fx-fact"><b>' + span(prefix + '.t', tv) + '</b><span>' + span(prefix + '.d', dv) + '</span></div>';
  }

  function ribbonHref(path) {
    var b = location.pathname.indexOf('/synergy.github.io/synergychain/') === 0 ? '/synergy.github.io/synergychain/' : '/synergy.github.io/synergychain/';
    return b + path.replace(/^\/+/, '');
  }
  function mountRibbons() {
    if (document.getElementById('legacy-ribbons')) return;
    var flagScript = document.querySelector('script[src*="portal-flagship.js"]');
    var ribbonCss = new URL('legacy-redesign.css', flagScript ? flagScript.src : new URL('assets/portal-flagship.js', location.href));
    if (![...document.querySelectorAll('link[rel="stylesheet"]')].some(function (l) { return l.href === ribbonCss.href; })) {
      var link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = ribbonCss.href;
      document.head.appendChild(link);
    }
    var services = ['AI CFO', 'SMM', 'SALES', 'ADVERT', 'MIDAS', 'METAPAY', 'AGI OLGA', 'DEEPCOMPRESS',
      'POSTQUANTUM', 'SHIELD', 'TURBO MESH', 'AUTOPILOT', 'SYNA / ЦФА', 'DAO', 'SOTA DAO'];
    var pages = [['Каталог', 'portal/'], ['SMM', 'smm/'], ['Авито', 'avito/'], ['Workspace', 'workspace/'],
      ['Финансист', 'cfo/'], ['Кэшбэк', 'solutions/cashback/'], ['Риски', 'riskguard/'], ['Портфель', 'investor-folio/'],
      ['Архив SYNERGY_PORTAL', 'themes/legacy-dark/index.html'], ['Манифест', 'themes/legacy-dark/sinergy_portal.html']];
    function row(items, alt) {
      var track = document.createElement('div');
      track.className = 'lg-ribbon-track';
      items.concat(items).forEach(function (item) {
        var a = document.createElement('a');
        var label = typeof item === 'string' ? item : item[0];
        var path = typeof item === 'string' ? 'themes/legacy-dark/index.html' : item[1];
        a.textContent = label; a.href = ribbonHref(path);
        track.appendChild(a);
      });
      var r = document.createElement('div');
      r.className = 'lg-ribbon' + (alt ? ' alt' : '');
      r.appendChild(track);
      return r;
    }
    var wrap = document.createElement('div');
    wrap.id = 'legacy-ribbons';
    wrap.appendChild(row(services, false));
    wrap.appendChild(row(pages, true));
    document.body.insertBefore(wrap, document.body.firstChild);
  }

  function mount() {
    if (document.getElementById('unified-flagship')) return;
    var target = document.getElementById('start') || document.querySelector('footer');
    if (!target) return;
    target.insertAdjacentHTML('beforebegin', markup());
    mountRibbons();
    if (API && typeof API.translate === 'function') API.translate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { waitForApi(0); }, { once: true });
  } else {
    waitForApi(0);
  }
})();
