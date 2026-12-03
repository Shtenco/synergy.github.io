(() => {
  'use strict';
  const qs=(s,r=document)=>r.querySelector(s);
  const qsa=(s,r=document)=>[...r.querySelectorAll(s)];
  const esc=v=>String(v??'').replace(/[&<>'"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
  const api=()=>window.SinergyApp;
  const core=()=>window.SinergyFinanceCore;
  const state=()=>api().getState();
  const money=(...args)=>api().money(...args);
  const num=v=>Number.isFinite(Number(v))?Number(v):0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const palette=['#00ef73','#aaff4b','#4be1ff','#a78bfa','#ffcf5b','#ff9948','#ff6b76','#66ffa8','#c7ffef','#6ca8ff','#e783ff','#f6ff7a'];
  let taxonomyTab='expense';
  let currentArticleId='';

  const articles=[
    {id:'operating-system',order:1,section:'foundation',icon:'◈',title:'Финансовая операционная система',lead:'Три формулы, которые превращают хаос денег в управляемый механизм.',minutes:8,content:`
      <h2>Деньги становятся системой, когда каждое число имеет роль</h2>
      <p class="article-lead">Финансовая свобода начинается не с высокой зарплаты, а с положительной и повторяемой архитектуры решений.</p>
      <div class="knowledge-formula"><b>ДОХОДЫ − РАСХОДЫ = ДЕЛЬТА</b><span>Дельта показывает, сколько топлива вы создаёте каждый месяц.</span></div>
      <div class="knowledge-formula"><b>АКТИВЫ − ПАССИВЫ = БАЛАНС</b><span>Баланс показывает накопленную финансовую силу.</span></div>
      <div class="knowledge-formula"><b>БАЛАНС × ВРЕМЯ × РЕИНВЕСТИРОВАНИЕ = КАПИТАЛ</b><span>Капитал возникает, когда положительная дельта регулярно превращается в активы.</span></div>
      <h3>Рабочий цикл</h3><ol><li>Зафиксируйте все счета и обязательства.</li><li>Сделайте дельту положительной.</li><li>Создайте резерв.</li><li>Уничтожьте дорогие долги.</li><li>Автоматически направляйте часть дельты в активы.</li><li>Не изымайте весь результат — реинвестируйте.</li></ol>
      <blockquote>Цель учёта — не смотреть назад. Цель — каждый месяц принимать решение, усиливающее следующий месяц.</blockquote>`},
    {id:'zero-to-capital',order:2,section:'capital',icon:'↑',title:'Капитал с абсолютного нуля',lead:'Пошаговый маршрут, когда стартовый баланс равен нулю или отрицателен.',minutes:10,content:`
      <h2>Ноль — это координата, а не приговор</h2><p>Первый капитал создаётся не доходностью рынка, а контролируемой дельтой. Даже небольшая сумма важна, если она повторяется каждый месяц.</p>
      <h3>Пять фаз</h3><ol><li><b>Стабилизация:</b> остановите новые просрочки и хаотичные комиссии.</li><li><b>Мини-резерв:</b> соберите сумму, способную погасить один типичный бытовой удар.</li><li><b>Долговая атака:</b> направьте максимум свободного потока в наиболее опасное обязательство.</li><li><b>Защитный резерв:</b> доведите его до нескольких месяцев базовых расходов.</li><li><b>Накопление активов:</b> инвестируйте регулярно, а не только в «идеальный момент».</li></ol>
      <div class="action-box"><b>Действие сегодня</b><span>Найдите одну повторяемую экономию и один дополнительный источник дохода. Их сумма — ваша стартовая инвестиционная дельта.</span></div>`},
    {id:'debt-freedom',order:3,section:'debt',icon:'⚔',title:'Кампания выхода из долгов',lead:'Как превратить долговое давление в конечный проект с датой завершения.',minutes:11,content:`
      <h2>Долг должен иметь план уничтожения</h2><p>Минимальные платежи поддерживают договор, но не всегда создают быстрое освобождение. Нужна выбранная стратегия и дополнительный платёж.</p>
      <h3>Лавина</h3><p>Сначала погашается долг с самой высокой эффективной ставкой. Обычно это математически снижает общую переплату.</p>
      <h3>Снежный ком</h3><p>Сначала закрывается самый маленький долг. Быстрые победы освобождают платежи и поддерживают мотивацию.</p>
      <h3>Правила кампании</h3><ul><li>Не создавайте новый дорогой долг во время атаки.</li><li>После закрытия обязательства переносите весь освободившийся платёж на следующий долг.</li><li>Сохраняйте небольшой резерв, чтобы авария не вернула вас к займу.</li><li>Проверяйте комиссии за досрочное погашение и условия договора.</li></ul>
      <blockquote>Каждый закрытый долг — это не только уменьшение пассива. Это высвобождённый будущий денежный поток.</blockquote>`},
    {id:'cash-reserve',order:4,section:'foundation',icon:'▰',title:'Резерв как финансовая броня',lead:'Зачем хранить ликвидность, даже когда инвестиции кажутся выгоднее.',minutes:7,content:`
      <h2>Резерв покупает время и право не продавать активы в плохой момент</h2><p>Его задача — не максимальная доходность, а доступность, устойчивость и снижение вероятности нового долга.</p>
      <h3>Три уровня</h3><ol><li>Мини-резерв на мелкий кризис.</li><li>Один месяц обязательных расходов.</li><li>Несколько месяцев базовой жизни с учётом стабильности дохода и состава семьи.</li></ol>
      <p>Резерв лучше разделить: часть мгновенно доступна, часть может находиться на надёжном накопительном счёте или коротком депозите с понятными условиями.</p>`},
    {id:'compound-interest',order:5,section:'capital',icon:'∞',title:'Сложный процент и реинвестирование',lead:'Почему время, регулярность и повторное вложение результата важнее одной удачной сделки.',minutes:9,content:`
      <h2>Доход начинает приносить новый доход</h2><p>При реинвестировании база расчёта постепенно растёт. Чем длиннее горизонт, тем заметнее отличие от простого накопления.</p>
      <div class="knowledge-formula"><b>FV = P × (1 + r)ⁿ + регулярные пополнения</b><span>P — стартовый капитал, r — ставка периода, n — число периодов.</span></div>
      <h3>Главные ускорители</h3><ul><li>Начать раньше.</li><li>Пополнять регулярно.</li><li>Не прерывать процесс из-за шума рынка.</li><li>Снижать комиссии и налоги законными способами.</li><li>Реинвестировать дивиденды, купоны и проценты.</li></ul>
      <p>Сложный процент часто называют «восьмым чудом света». Фраза популярна и часто приписывается Альберту Эйнштейну, но надёжного подтверждения авторства нет. Сила самой идеи от этого не меняется.</p>
      <div class="action-box"><b>Принцип</b><span>Не гонитесь за фантастической ставкой. Устойчивые пополнения, разумный риск и длинный срок часто сильнее редких спекулятивных побед.</span></div>`},
    {id:'income-engine',order:6,section:'capital',icon:'✧',title:'Двигатель роста дохода',lead:'Капитал строится быстрее, когда оптимизация расходов дополняется ростом ценности труда.',minutes:9,content:`
      <h2>Экономия имеет предел, рост дохода — более широкий горизонт</h2><p>Сокращение утечек освобождает дельту быстро. Рост профессиональной ценности увеличивает её надолго.</p>
      <h3>Четыре рычага</h3><ol><li>Повышение ставки за единицу времени.</li><li>Увеличение количества качественных заказов.</li><li>Продуктизация навыка: шаблон, сервис, лицензия, подписка.</li><li>Создание активов, приносящих повторяемый доход.</li></ol>
      <p>Каждый доходный квест должен иметь конкретный следующий шаг, срок, ожидаемый результат и критерий завершения.</p>`},
    {id:'investing-foundation',order:7,section:'investing',icon:'△',title:'Инвестирование без магии',lead:'Доходность — плата за риск, время и терпение, а не гарантированная награда.',minutes:12,content:`
      <h2>Сначала цель и риск, затем инструмент</h2><p>Выбор инвестиции зависит от горизонта, валюты будущих расходов, допустимой просадки, ликвидности и способности продолжать пополнения.</p>
      <h3>Базовые классы</h3><ul><li><b>Денежные инструменты:</b> высокая ликвидность, обычно меньший риск и потенциал.</li><li><b>Облигации:</b> долговые инструменты с кредитным и процентным риском.</li><li><b>Акции:</b> доля в бизнесе, высокая неопределённость и долгосрочный потенциал.</li><li><b>Недвижимость и бизнес:</b> могут создавать поток, но требуют управления и менее ликвидны.</li><li><b>Альтернативные активы:</b> требуют особенно строгого контроля размера позиции.</li></ul>
      <p>Диверсификация не устраняет убытки, но снижает зависимость результата от одного эмитента, сектора или сценария.</p>`},
    {id:'risk-management',order:8,section:'investing',icon:'◫',title:'Риск-менеджмент капитала',lead:'Как не проиграть всю систему одной идеей, кредитным плечом или концентрацией.',minutes:10,content:`
      <h2>Главная задача инвестора — оставаться в игре</h2><ul><li>Не инвестируйте резерв в высоковолатильные инструменты.</li><li>Не используйте плечо, последствия которого не можете покрыть.</li><li>Ограничивайте долю одной идеи.</li><li>Разделяйте инвестицию и спекуляцию.</li><li>Проверяйте ликвидность, комиссии, налоги и контрагентский риск.</li><li>Заранее определяйте, при каких изменениях исходная идея перестаёт быть верной.</li></ul>
      <blockquote>Высокая потенциальная прибыль без оценки вероятности потери — не стратегия, а неполное описание риска.</blockquote>`},
    {id:'fire',order:9,section:'fire',icon:'F',title:'Движение F.I.R.E.',lead:'Финансовая независимость через высокую норму сбережений, инвестиции и осознанный образ жизни.',minutes:10,content:`
      <h2>Financial Independence, Retire Early</h2><p>Суть F.I.R.E. не обязательно в раннем прекращении работы. Главная цель — накопить капитал, который даёт свободу выбирать работу, проекты и ритм жизни.</p>
      <h3>Основные идеи</h3><ul><li>Повышать норму сбережений без разрушения здоровья и отношений.</li><li>Снижать постоянные обязательства.</li><li>Инвестировать системно и диверсифицированно.</li><li>Оценивать необходимый капитал через годовые расходы и осторожный ориентир изъятия.</li><li>Учитывать инфляцию, налоги, медицинские расходы и риск плохой последовательности доходностей.</li></ul>
      <div class="knowledge-formula"><b>FIRE-ОРИЕНТИР = ГОДОВЫЕ РАСХОДЫ ÷ ДОЛЯ ИЗЪЯТИЯ</b><span>Это сценарный ориентир, а не обещание безопасности.</span></div>`},
    {id:'behavior',order:10,section:'psychology',icon:'◎',title:'Психология финансовых решений',lead:'Почему знания не работают без среды, автоматизации и защиты от импульсов.',minutes:9,content:`
      <h2>Поведение часто важнее формулы</h2><p>Человек переоценивает недавние события, избегает признания убытков, следует толпе и принимает решения под влиянием стресса.</p>
      <h3>Защитные механизмы</h3><ul><li>Автоматический перевод денег в резерв и инвестиции после дохода.</li><li>Пауза перед крупной необязательной покупкой.</li><li>Письменные правила риска.</li><li>Разделение счетов по целям.</li><li>Регулярный обзор вместо постоянного наблюдения за ценами.</li></ul>`},
    {id:'buffett',order:11,section:'stories',icon:'B',title:'Уроки Уоррена Баффетта',lead:'Долгий горизонт, качество бизнеса, дисциплина и сила накопления.',minutes:8,content:`
      <h2>История не для копирования сделок, а для понимания принципов</h2><p>Подход Баффетта обычно связывают с покупкой понятных качественных бизнесов по разумной цене, долгим удержанием и осторожностью к постоянному долгу.</p>
      <h3>Что можно перенести в личные финансы</h3><ul><li>Не инвестировать в то, чего не понимаете.</li><li>Ценить устойчивость и качество денежного потока.</li><li>Давать времени работать.</li><li>Избегать решений, способных уничтожить капитал без возможности восстановления.</li></ul>
      <p>Результаты известного инвестора нельзя механически переносить на частного человека: условия, доступ к сделкам, налоги, масштаб и опыт различаются.</p>`},
    {id:'bogle',order:12,section:'stories',icon:'J',title:'Уроки Джона Богла',lead:'Низкие издержки, широкая диверсификация и отказ от лишней суеты.',minutes:7,content:`
      <h2>Инвестор получает то, что остаётся после расходов</h2><p>Философия Богла подчёркивает важность широкого рынка, низких комиссий и долгосрочной дисциплины вместо бесконечной попытки угадать следующего победителя.</p>
      <h3>Практический вывод</h3><ul><li>Сравнивайте полную стоимость продукта.</li><li>Не усложняйте портфель без измеримой причины.</li><li>Смотрите на результат после комиссий, налогов и инфляции.</li><li>Регулярность часто важнее частоты решений.</li></ul>`},
    {id:'graham',order:13,section:'stories',icon:'G',title:'Уроки Бенджамина Грэма',lead:'Запас прочности и различие между ценой и внутренней ценностью.',minutes:8,content:`
      <h2>Будущее неопределённо, поэтому нужен запас прочности</h2><p>Грэм развивал идею покупки с дисконтом к консервативно оценённой стоимости. В личных финансах этот принцип шире фондового рынка.</p>
      <ul><li>Планируйте расходы с запасом.</li><li>Не стройте долговой план на максимально оптимистичном доходе.</li><li>Не покупайте актив только потому, что его цена выросла.</li><li>Разделяйте анализ и настроение толпы.</li></ul>`},
    {id:'lynch',order:14,section:'stories',icon:'L',title:'Уроки Питера Линча',lead:'Наблюдать реальную экономику, но проверять цифры и не путать знакомый бренд с хорошей инвестицией.',minutes:7,content:`
      <h2>Повседневные наблюдения могут дать идею, но не заменяют анализ</h2><p>Линча часто связывают с вниманием к понятным компаниям и тщательным исследованием их роста, баланса и перспектив.</p>
      <p>Пользоваться продуктом компании недостаточно. Нужны оценка цены, долгов, конкуренции и устойчивости прибыли.</p>`},
    {id:'fraud-defense',order:15,section:'investing',icon:'!',title:'Защита от финансовых ловушек',lead:'Красные флаги обещаний гарантированной высокой доходности и давления на срочное решение.',minutes:8,content:`
      <h2>Чем сильнее обещание, тем строже проверка</h2><ul><li>Гарантированная высокая доходность без ясного источника риска.</li><li>Запрет или затруднение вывода средств.</li><li>Просьба передать пароль, SMS-код, seed-фразу или удалённый доступ.</li><li>Давление «решить сейчас».</li><li>Непрозрачная юридическая структура.</li><li>Доход участников главным образом из привлечения новых участников.</li></ul>
      <div class="action-box"><b>Правило безопасности</b><span>Никому не передавайте банковские пароли, CVV, одноразовые коды и seed-фразы. Проверяйте лицензии и документы через официальные источники.</span></div>`},
    {id:'thirty-day',order:16,section:'foundation',icon:'30',title:'План финансового перезапуска на 30 дней',lead:'Короткая программа, которая переводит знания в измеримые действия.',minutes:12,content:`
      <h2>Четыре недели — четыре слоя системы</h2>
      <h3>Неделя 1: карта</h3><p>Добавьте счета, остатки, долги, обязательные платежи и категории. Уберите неизвестность.</p>
      <h3>Неделя 2: дельта</h3><p>Найдите три утечки, создайте лимиты и выполните один квест роста дохода.</p>
      <h3>Неделя 3: защита</h3><p>Создайте мини-резерв и выберите стратегию долгов.</p>
      <h3>Неделя 4: капитал</h3><p>Настройте автоматическое распределение положительной дельты и изучите подходящий класс активов.</p>
      <blockquote>Через 30 дней важен не идеальный баланс. Важна работающая система, которую можно повторить ещё 30 дней.</blockquote>`}
    ,{id:'budget-methods',order:17,section:'foundation',icon:'▦',title:'Бюджет: 50/30/20, zero-based и конверты',lead:'Как выбрать метод бюджетирования под нестабильный доход, семью и долги.',minutes:11,content:`<h2>Бюджет — это заранее принятое решение</h2><p>Метод 50/30/20 делит чистый доход на базовые потребности, желания и финансовые цели. Zero-based бюджет распределяет каждый доступный рубль или тенге до нуля. Метод конвертов ограничивает отдельные категории.</p><h3>Как выбрать</h3><ul><li>При стабильном доходе удобны проценты.</li><li>При нестабильном — приоритеты и минимальный обязательный бюджет.</li><li>При импульсивных расходах — жёсткие лимиты категорий.</li><li>При долгах — отдельная строка ускоренного погашения.</li></ul><div class="action-box"><b>Практика</b><span>Создайте базовый бюджет выживания, нормальный бюджет и бюджет хорошего месяца.</span></div>`},
    {id:'multi-currency',order:18,section:'foundation',icon:'¤',title:'Личные финансы в нескольких валютах',lead:'Как учитывать счета, доходы, долги и цели в KZT, RUB, USD, EUR и криптовалютах.',minutes:12,content:`<h2>Валюта счёта и валюта отчётности — разные понятия</h2><p>Остаток хранится в нативной валюте счёта, а общий капитал пересчитывается в основную валюту по выбранному курсу. Это позволяет не смешивать реальные единицы и видеть совокупный риск.</p><h3>Правила</h3><ul><li>Фиксируйте курс операции, если нужна историческая точность.</li><li>Сопоставляйте валюту будущих расходов с валютой активов.</li><li>Не считайте валютную переоценку гарантированным доходом.</li><li>Отделяйте резерв от спекулятивной валютной позиции.</li></ul>`},
    {id:'asset-allocation',order:19,section:'investing',icon:'◬',title:'Распределение активов',lead:'Почему соотношение классов активов часто важнее выбора одной бумаги.',minutes:13,content:`<h2>Портфель должен соответствовать задаче</h2><p>Распределение между ликвидностью, облигациями, акциями, недвижимостью и альтернативами определяет диапазон возможных результатов.</p><h3>Факторы</h3><ul><li>Горизонт и дата цели.</li><li>Допустимая просадка.</li><li>Стабильность дохода и размер резерва.</li><li>Валюта обязательств.</li><li>Налоги, комиссии и ликвидность.</li></ul><blockquote>Портфель, который невозможно выдержать психологически, не является подходящим, даже если он красив в таблице.</blockquote>`},
    {id:'index-etf',order:20,section:'investing',icon:'▥',title:'Индексные фонды и ETF',lead:'Диверсификация, tracking error, комиссии и риски структуры фонда.',minutes:13,content:`<h2>Фонд — оболочка, а не гарантия</h2><p>Нужно понимать индекс, метод репликации, юрисдикцию, валюту фонда, ликвидность, комиссию и налоговый режим.</p><ul><li>Сравнивайте полную стоимость владения, а не только TER.</li><li>Проверяйте концентрацию крупнейших позиций.</li><li>Различайте валюту торгов и валютный риск активов внутри.</li><li>Учитывайте риск провайдера и структуру хранения.</li></ul>`},
    {id:'bonds',order:21,section:'investing',icon:'▤',title:'Облигации без иллюзии безрисковости',lead:'Доходность к погашению, дюрация, кредитный риск и реинвестирование.',minutes:14,content:`<h2>Фиксированный купон не означает фиксированный результат</h2><p>Цена облигации меняется вместе со ставками и оценкой риска эмитента. Продажа до погашения может дать убыток.</p><h3>Проверьте</h3><ul><li>Кредитоспособность эмитента.</li><li>Дюрацию и чувствительность к ставке.</li><li>Оферты, амортизацию и субординацию.</li><li>Ликвидность и налоги.</li><li>Валюту купона и погашения.</li></ul>`},
    {id:'equity-analysis',order:22,section:'investing',icon:'△',title:'Основы анализа акций',lead:'Бизнес-модель, денежный поток, долг, оценка и запас прочности.',minutes:15,content:`<h2>Акция — доля в бизнесе</h2><p>Цена может расти без улучшения бизнеса и падать при хороших результатах. Анализ соединяет качество, цену и риск.</p><ul><li>Понимайте источник выручки и конкурентное преимущество.</li><li>Смотрите на свободный денежный поток, а не только прибыль.</li><li>Оценивайте долг и потребность в новом капитале.</li><li>Сравнивайте несколько сценариев, а не одну целевую цену.</li></ul>`},
    {id:'crypto-custody',order:23,section:'investing',icon:'⬡',title:'Некастодиальный криптокошелёк',lead:'Seed-фраза, private key, аппаратная защита, разрешения токенов и риск потери.',minutes:14,content:`<h2>Кто контролирует ключ — тот контролирует актив</h2><p>Некастодиальный кошелёк устраняет риск хранения средств биржей, но переносит ответственность на владельца.</p><h3>Минимальная гигиена</h3><ul><li>Храните seed офлайн в нескольких защищённых местах.</li><li>Никогда не вводите seed по ссылке из сообщения.</li><li>Проверяйте адрес, сеть и контракт токена.</li><li>Ограничивайте approvals и периодически отзывайте лишние.</li><li>Для крупных сумм используйте аппаратный кошелёк или multisig.</li></ul>`},
    {id:'defi-risk',order:24,section:'investing',icon:'⌁',title:'DeFi: доходность и скрытые риски',lead:'Smart-contract risk, oracle risk, impermanent loss, bridge и ликвидации.',minutes:15,content:`<h2>Высокий APY — не полное описание сделки</h2><p>Доход может компенсировать эмиссию токена, кредитное плечо, риск контракта или недостаточную ликвидность.</p><ul><li>Проверяйте аудит, но не считайте его гарантией.</li><li>Изучайте админ-ключи и возможность обновления.</li><li>Оценивайте риск стейблкоина и моста.</li><li>Моделируйте ликвидацию и потерю ликвидности.</li><li>Не размещайте весь резерв в одном протоколе.</li></ul>`},
    {id:'fire-variants',order:25,section:'fire',icon:'F',title:'Lean FIRE, Fat FIRE, Coast FIRE и Barista FIRE',lead:'Разные маршруты к независимости для разных расходов и отношения к работе.',minutes:12,content:`<h2>FIRE — не один стандарт</h2><ul><li><b>Lean FIRE:</b> минималистичный бюджет.</li><li><b>Fat FIRE:</b> высокий уровень расходов и больший запас.</li><li><b>Coast FIRE:</b> капитал уже может вырасти к цели без новых крупных взносов.</li><li><b>Barista FIRE:</b> частичная занятость покрывает часть расходов.</li></ul><p>Выбирайте модель по реальной жизни, здоровью, семье и желаемому труду, а не по модному ярлыку.</p>`},
    {id:'withdrawal-rate',order:26,section:'fire',icon:'%',title:'Безопасная ставка изъятия',lead:'Почему правило 4% — отправная точка исследования, а не вечная гарантия.',minutes:14,content:`<h2>Изъятия зависят от рынка, инфляции и горизонта</h2><p>Исторические исследования не обещают повторения будущего. Налоги, комиссии, структура портфеля и продолжительность периода меняют результат.</p><ul><li>Используйте диапазон сценариев.</li><li>Рассмотрите динамические изъятия.</li><li>Сохраняйте запас гибкости расходов.</li><li>Планируйте медицинские и крупные нерегулярные траты.</li></ul>`},
    {id:'sequence-risk',order:27,section:'fire',icon:'↯',title:'Риск последовательности доходностей',lead:'Почему первые годы после выхода на капитал особенно важны.',minutes:12,content:`<h2>Одинаковая средняя доходность может дать разный исход</h2><p>Сильное падение в начале периода вместе с изъятиями уменьшает базу, способную восстановиться.</p><h3>Защита</h3><ul><li>Резерв ликвидности.</li><li>Гибкое снижение изъятий в плохие годы.</li><li>Диверсификация и ребалансировка.</li><li>Дополнительный доход или перенос крупных расходов.</li></ul>`},
    {id:'rebalancing',order:28,section:'investing',icon:'⇄',title:'Ребалансировка портфеля',lead:'Как возвращать риск к плану без попытки угадать рынок.',minutes:11,content:`<h2>Ребалансировка продаёт часть выросшего и докупает отставшее</h2><p>Она не гарантирует прибыль, но поддерживает выбранный риск.</p><ul><li>По календарю: например, раз в год.</li><li>По коридорам: при отклонении доли на заданную величину.</li><li>Новыми взносами: без лишних продаж и налогов.</li></ul>`},
    {id:'investment-policy',order:29,section:'investing',icon:'✎',title:'Личная инвестиционная декларация',lead:'Документ, который фиксирует цель, риск и правила до эмоционального решения.',minutes:12,content:`<h2>Напишите правила заранее</h2><ul><li>Цели и горизонты.</li><li>Целевая структура активов.</li><li>Допустимые инструменты и максимальные доли.</li><li>Порядок пополнений и ребалансировки.</li><li>Условия пересмотра стратегии.</li><li>Запреты: плечо, непонятные продукты, использование резерва.</li></ul>`},
    {id:'fees-taxes',order:30,section:'investing',icon:'%',title:'Комиссии, налоги и реальная доходность',lead:'Незаметные проценты, которые годами уменьшают сложный рост.',minutes:11,content:`<h2>Считайте результат после всех издержек</h2><p>Брокерские комиссии, спред, управление фондом, хранение, конвертация, налоги и инфляция уменьшают итог.</p><div class="knowledge-formula"><b>РЕАЛЬНЫЙ РЕЗУЛЬТАТ = ДОХОДНОСТЬ − КОМИССИИ − НАЛОГИ − ИНФЛЯЦИЯ</b><span>Формула упрощена, но заставляет считать то, что действительно остаётся.</span></div>`},
    {id:'family-finance',order:31,section:'psychology',icon:'♡',title:'Семейная финансовая система',lead:'Общие цели, личные деньги, прозрачность и правила крупных решений.',minutes:12,content:`<h2>Совместный бюджет не требует полного растворения личной автономии</h2><ul><li>Определите общие обязательства.</li><li>Согласуйте личные суммы без отчётности.</li><li>Установите порог совместного решения.</li><li>Проводите короткую финансовую встречу раз в неделю или месяц.</li><li>Документируйте долги, цели и доступ к резерву.</li></ul>`},
    {id:'scam-playbook',order:32,section:'psychology',icon:'⚠',title:'Антифрод-плейбук',lead:'Алгоритм остановки, когда вас торопят перевести деньги или раскрыть доступ.',minutes:10,content:`<h2>Срочность — главный инструмент мошенника</h2><ol><li>Остановите разговор.</li><li>Не переходите по ссылке.</li><li>Перезвоните по официальному номеру.</li><li>Не сообщайте коды, seed, PIN и данные удалённого доступа.</li><li>При компрометации немедленно блокируйте доступ и фиксируйте доказательства.</li></ol><blockquote>Настоящая служба безопасности не просит перевести деньги на «безопасный счёт».</blockquote>`}

  ];
  articles.push(...(window.SinergyLibraryV82Articles||[]));

  function categoryName(id){return api().categoryMap[id]?.name||id||'Без категории'}
  function analyticsPeriodSpec(){const p=state().profile.analyticsPeriod||'month',today=api().isoDate();if(p==='custom'){return{from:state().profile.analyticsFrom||today,to:state().profile.analyticsTo||today,key:p}}if(p==='all'){const dates=[...state().transactions.map(t=>t.date),...state().historySnapshots.map(x=>x.date)].filter(Boolean).sort();return{from:dates[0]||today,to:today,key:p}}if(p==='year')return{from:`${new Date().getFullYear()}-01-01`,to:today,key:p};return{from:`${today.slice(0,7)}-01`,to:today,key:'month'}}
  function renderDonut(type,period){
    const totals=core().categoryTotals(state().transactions,type,period);
    const total=totals.reduce((a,x)=>a+x.value,0);
    const donut=qs(type==='income'?'#incomeDonut':'#expenseDonut');
    const legend=qs(type==='income'?'#incomeLegend':'#expenseLegend');
    const label=qs(type==='income'?'#incomePieTotal':'#expensePieTotal');
    label.textContent=money(total);
    const unit=money(0).replace(/[\d\s\u00a0\u202f.,+\-]/g,'').trim();
    const shortTotal=Math.abs(total)>=10000?`${new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1}).format(total/(Math.abs(total)>=1e9?1e9:Math.abs(total)>=1e6?1e6:1e3))} ${Math.abs(total)>=1e9?'млрд':Math.abs(total)>=1e6?'млн':'тыс.'}${unit?' '+unit:''}`:money(total,true);
    donut.querySelector('strong').textContent=shortTotal;donut.title=money(total);
    if(!total){donut.style.background='conic-gradient(rgba(255,255,255,.08) 0 360deg)';legend.innerHTML='<div class="empty mini"><b>Нет данных</b><span>Добавьте операции за выбранный период.</span></div>';return}
    const rows=totals.length>8?[...totals.slice(0,7),{category:'__other__',value:totals.slice(7).reduce((a,x)=>a+x.value,0)}]:totals;
    let acc=0;const stops=[];
    rows.forEach((x,i)=>{const start=acc;acc+=x.value/total*360;stops.push(`${palette[i%palette.length]} ${start}deg ${acc}deg`)});
    donut.style.background=`conic-gradient(${stops.join(',')})`;
    legend.innerHTML=rows.map((x,i)=>`<div><i style="--legend:${palette[i%palette.length]}"></i><span>${esc(x.category==='__other__'?'Прочее':categoryName(x.category))}</span><b>${money(x.value)}</b><small>${(x.value/total*100).toFixed(1)}%</small></div>`).join('');
  }

  function niceMetricAxis(values,targetTicks=5){
    let lo=Math.min(...values.map(num)),hi=Math.max(...values.map(num));
    if(!Number.isFinite(lo)||!Number.isFinite(hi))return{min:0,max:1,ticks:[1,0]};
    if(lo===hi){const bump=Math.max(1,Math.abs(hi)*.1);lo-=bump;hi+=bump}
    const raw=(hi-lo)/Math.max(2,targetTicks-1),pow=Math.pow(10,Math.floor(Math.log10(Math.max(raw,1e-9)))),n=raw/pow;
    const mult=n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10,step=mult*pow;
    const min=Math.floor(lo/step)*step,max=Math.ceil(hi/step)*step,ticks=[];
    for(let v=max,i=0;v>=min-step*.25&&i<12;v-=step,i++)ticks.push(Math.abs(v)<step*1e-9?0:v);
    return{min,max,ticks,step};
  }
  function analyticsIsoParts(value){
    const m=String(value||'').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m?{y:+m[1],m:+m[2],d:+m[3]}:null;
  }
  function analyticsSpanDays(period){
    const a=analyticsIsoParts(period?.from),b=analyticsIsoParts(period?.to);if(!a||!b)return 0;
    const ms=Date.UTC(b.y,b.m-1,b.d)-Date.UTC(a.y,a.m-1,a.d);return Math.max(0,Math.round(ms/86400000));
  }
  function analyticsDateLabel(row,period){
    const span=analyticsSpanDays(period),parts=analyticsIsoParts(row?.to||row?.from||row?.key);if(!parts)return String(row?.label||'');
    const months=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
    if(span>900)return String(parts.y);
    if(span>80)return `${months[parts.m-1]} ${String(parts.y).slice(-2)}`;
    return `${String(parts.d).padStart(2,'0')} ${months[parts.m-1]}`;
  }
  function withAnalyticsDateLabels(series,period){return (series||[]).map(row=>({...row,label:analyticsDateLabel(row,period)}))}
  function svgChart(series,keys,options={}){
    if(!series.length)return '<div class="chart-empty">Недостаточно истории для графика</div>';
    const width=920,height=265,left=12,right=12,top=14,bottom=14,plotW=width-left-right,plotH=height-top-bottom;
    const vals=series.flatMap(x=>keys.map(k=>num(x[k])));if(options.zero)vals.push(0);
    const axis=niceMetricAxis(vals,6),min=axis.min,max=axis.max,span=max-min||1;
    const epoch=row=>{const d=analyticsIsoParts(row?.to||row?.from||row?.key);return d?Date.UTC(d.y,d.m-1,d.d):NaN};
    const stamps=series.map(epoch),dated=stamps.every(Number.isFinite),start=dated?Math.min(...stamps):0,end=dated?Math.max(...stamps):0,spanTime=end-start;
    const x=i=>left+(series.length===1?plotW/2:dated&&spanTime>0?(stamps[i]-start)/spanTime*plotW:i/(series.length-1)*plotW),y=v=>top+(max-v)/span*plotH;
    const grid=axis.ticks.map(v=>`<line x1="${left}" x2="${width-right}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`).join('');
    const yScale=axis.ticks.map(v=>`<span class="chart-y-label" style="top:${(y(v)/height*100).toFixed(2)}%">${esc(money(v))}</span>`).join('');
    const labelIdx=[...new Set([0,Math.floor((series.length-1)*.25),Math.floor((series.length-1)*.5),Math.floor((series.length-1)*.75),series.length-1])].filter(i=>i>=0);
    const xScale=Array.from({length:5},(_,i)=>{
      const t=start+(end-start)*i/4,d=new Date(t),lab=dated&&spanTime>0?analyticsDateLabel({to:d.toISOString().slice(0,10)}, {from:series[0]?.from||series[0]?.key||d.toISOString().slice(0,10),to:series.at(-1)?.to||d.toISOString().slice(0,10)}):(series[Math.round((series.length-1)*i/4)]?.label||'');
      return `<span>${esc(lab)}</span>`;
    }).join('');
    const defs=keys.map((key,ki)=>`<linearGradient id="metric_${key}_${series.length}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${palette[ki]}" stop-opacity=".20"/><stop offset="1" stop-color="${palette[ki]}" stop-opacity="0"/></linearGradient>`).join('');
    const plots=keys.map((key,ki)=>{const d=series.map((row,i)=>`${i?'L':'M'}${x(i).toFixed(1)} ${y(row[key]).toFixed(1)}`).join(' ');const area=keys.length===1?`<path class="metric-area" d="${d} L${x(series.length-1).toFixed(1)} ${top+plotH} L${x(0).toFixed(1)} ${top+plotH} Z" fill="url(#metric_${key}_${series.length})"/>`:'';const sample=[...new Set([...labelIdx,series.length-1])];const dots=sample.map(i=>`<circle class="metric-dot" cx="${x(i).toFixed(1)}" cy="${y(series[i][key]).toFixed(1)}" r="4.5" style="--dot:${palette[ki]}"><title>${esc(series[i].label||'')} · ${esc(money(series[i][key]))}</title></circle>`).join('');return `${area}<path class="metric-line" d="${d}" style="--series:${palette[ki]}"/>${dots}`}).join('');
    const first=series[0],last=series.at(-1);const summary=keys.map((k,i)=>{const delta=num(last[k])-num(first[k]);return `<span><i style="--legend:${palette[i]}"></i><b>${k==='income'?'Доходы':k==='expense'?'Расходы':k==='capital'?'Капитал':k==='assets'?'Активы':k==='debts'?'Долги':esc(k)}</b><em>${money(last[k])}</em>${keys.length===1?`<small class="${delta>=0?'up':'down'}">${delta>=0?'+':''}${money(delta)}</small>`:''}</span>`}).join('');
    return `<div class="chart-statline">${summary}</div><div class="metric-plot-shell"><div class="metric-y-scale" aria-label="Шкала значений">${yScale}</div><div class="metric-svg-pane"><svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none"><defs>${defs}</defs><g class="chart-grid">${grid}</g>${plots}</svg></div><div class="metric-x-scale" aria-label="Даты">${xScale}</div></div>`;
  }

  function renderAnalytics(){
    const periodKey=state().profile.analyticsPeriod||'month',period=analyticsPeriodSpec();
    qsa('#analyticsPeriod button').forEach(b=>b.classList.toggle('active',b.dataset.period===periodKey));
    qs('#analyticsCustomRange')?.classList.toggle('hidden',periodKey!=='custom');if(qs('#analyticsFrom'))qs('#analyticsFrom').value=state().profile.analyticsFrom||period.from;if(qs('#analyticsTo'))qs('#analyticsTo').value=state().profile.analyticsTo||period.to;
    renderDonut('income',period);renderDonut('expense',period);
    const series=withAnalyticsDateLabels(core().historicalSeries(state(),period),period);
    const first=series[0]||{},last=series.at(-1)||{};
    const income=series.reduce((a,x)=>a+x.income,0),expense=series.reduce((a,x)=>a+x.expense,0),delta=income-expense;
    qs('#analyticsKpis').innerHTML=[['Доходы',money(income),`${series.length} периодов`],['Расходы',money(expense),expense?`${(expense/Math.max(1,income)*100).toFixed(0)}% дохода`:'нет списаний'],['Дельта',money(delta),delta>=0?'капитал получает топливо':'нужна стабилизация'],['Чистый капитал',money(last.capital||0),`активы ${money(last.assets||0)}`]].map(([a,b,c])=>`<article><span>${a}</span><strong>${b}</strong><small>${c}</small></article>`).join('');
    qs('#capitalHistoryChart').innerHTML=svgChart(series,['capital']);
    qs('#assetsHistoryChart').innerHTML=svgChart(series,['assets']);
    qs('#debtsHistoryChart').innerHTML=svgChart(series,['debts']);
    qs('#flowHistoryChart').innerHTML=svgChart(series,['income','expense'],{zero:true});
    const capDelta=num(last.capital)-num(first.capital);
    qs('#capitalChartDelta').textContent=`${capDelta>=0?'+':''}${money(capDelta)}`;
    qs('#assetsChartValue').textContent=money(last.assets||0);
    qs('#debtsChartValue').textContent=money(last.debts||0);
  }

  function renderMoneyTaxonomy(){
    const list=qs('#taxonomyList');if(!list)return;
    qsa('[data-taxonomy-tab]').forEach(b=>b.classList.toggle('active',b.dataset.taxonomyTab===taxonomyTab));
    let rows=[];
    if(taxonomyTab==='asset')rows=Object.entries(api().assetTypes).map(([id,name])=>({id,name,icon:state().customCategories.find(c=>c.id===id)?.icon||'◇',custom:state().customCategories.some(c=>c.id===id)}));
    else rows=api().categories.filter(c=>c.type===taxonomyTab);
    list.innerHTML=`<div class="taxonomy-count">${rows.length} категорий · ${rows.filter(x=>x.custom).length} пользовательских</div>`+rows.map(c=>`<div class="taxonomy-row"><i style="--cat:${c.color||'#00ef73'}">${esc(c.icon||'◇')}</i><div><b>${esc(c.name)}</b><small>${c.custom?'Настраиваемая':'Встроенная'}${c.keywords?.length?` · ${c.keywords.slice(0,3).map(esc).join(', ')}`:''}</small></div>${c.custom?`<button data-edit-category="${c.id}">✎</button><button class="delete" data-delete-category="${c.id}">×</button>`:'<span class="locked">CORE</span>'}</div>`).join('');
  }

  function renderLibrary(){
    const progress=state().libraryProgress||{completed:[],favorites:[]};
    const completed=new Set(progress.completed||[]),favorites=new Set(progress.favorites||[]);
    const percent=Math.round(completed.size/articles.length*100);
    qs('#academyProgressValue').textContent=`${percent}%`;
    qs('#academyProgressBar').style.width=`${percent}%`;
    qs('#academyProgressText').textContent=completed.size?`${completed.size} из ${articles.length} модулей изучено`:'Начните с фундаментального модуля';
    const moduleCount=qs('#libraryModuleCount'),hours=qs('#libraryHours'),tracks=qs('#libraryTrackCount');if(moduleCount)moduleCount.textContent=articles.length;if(hours)hours.textContent=`${Math.round(articles.reduce((a,x)=>a+num(x.minutes),0)/60)} ч`;if(tracks)tracks.textContent=new Set(articles.map(x=>x.section)).size;
    const search=(qs('#librarySearch')?.value||'').trim().toLowerCase();const filter=qs('#libraryFilter')?.value||'all';
    const visible=articles.filter(a=>(filter==='all'||a.section===filter)&&(!search||`${a.title} ${a.lead} ${a.content.replace(/<[^>]+>/g,' ')}`.toLowerCase().includes(search)));
    const visibleCount=qs('#libraryVisibleCount');if(visibleCount)visibleCount.textContent=visible.length;
    qs('#libraryGrid').innerHTML=visible.length?visible.map(a=>`<article class="knowledge-card ${completed.has(a.id)?'completed':''}" data-article="${a.id}"><header><i>${esc(a.icon)}</i><span>${a.minutes} мин.</span>${favorites.has(a.id)?'<em>★</em>':''}</header><small>${esc(a.section.toUpperCase())} · МОДУЛЬ ${String(a.order).padStart(3,'0')}</small><h3>${esc(a.title)}</h3><p>${esc(a.lead)}</p><footer><span>${completed.has(a.id)?'ИЗУЧЕНО ✓':'ОТКРЫТЬ МОДУЛЬ'}</span><b>→</b></footer></article>`).join(''):'<div class="empty"><b>Ничего не найдено</b><span>Измените запрос или раздел.</span></div>';
    const pathIds=['operating-system','zero-to-capital','budget-methods','cash-reserve','debt-freedom','income-engine','compound-interest','investing-foundation','risk-management','asset-allocation','index-etf','bonds','equity-analysis','rebalancing','investment-policy','fees-taxes','behavior','family-finance','fraud-defense','fire','withdrawal-rate','sequence-risk','v82-capital-82','v82-risk-169'];const path=pathIds.map(id=>articles.find(a=>a.id===id)).filter(Boolean);qs('#learningPath').innerHTML=path.map((a,i)=>`<button data-article="${a.id}" class="${completed.has(a.id)?'done':''}"><i>${completed.has(a.id)?'✓':i+1}</i><span><b>${esc(a.title)}</b><small>${esc(a.section.toUpperCase())}</small></span></button>`).join('');
    renderCalculators();
  }

  function renderCalculators(){
    const compound=core().compoundInterest({principal:num(qs('#compoundPrincipal')?.value),monthly:num(qs('#compoundMonthly')?.value),annualRate:num(qs('#compoundRate')?.value),years:num(qs('#compoundYears')?.value)});
    if(qs('#compoundResult'))qs('#compoundResult').innerHTML=`<span>Будущая стоимость</span><strong>${money(compound.futureValue)}</strong><div><b>Внесено ${money(compound.contributed)}</b><b>Рост ${money(compound.interest)}</b></div>`;
    const annual=num(qs('#fireExpenses')?.value)*12,rate=num(qs('#fireRate')?.value)||4,target=core().fireNumber(annual,rate);
    if(qs('#fireResult'))qs('#fireResult').innerHTML=`<span>Сценарный FIRE-капитал</span><strong>${money(target)}</strong><div><b>${money(annual)} расходов в год</b><b>${rate.toFixed(1)}% ориентир</b></div>`;
  }

  function openArticle(id){
    const a=articles.find(x=>x.id===id);if(!a)return;currentArticleId=id;
    const done=(state().libraryProgress.completed||[]).includes(id),fav=(state().libraryProgress.favorites||[]).includes(id);
    qs('#articleModalContent').innerHTML=`<article class="article-content"><div class="article-meta"><span>МОДУЛЬ ${String(a.order).padStart(2,'0')}</span><span>${a.minutes} МИНУТ</span></div><h1>${esc(a.title)}</h1><p class="article-intro">${esc(a.lead)}</p>${a.content}<div class="article-disclaimer"><b>ВАЖНО</b><span>Материал носит образовательный характер и не является индивидуальной инвестиционной рекомендацией. Любая доходность связана с риском.</span></div></article>`;
    qs('#completeArticle').textContent=done?'Изучено ✓':'Изучено · +30 XP';qs('#completeArticle').disabled=done;
    qs('#favoriteArticle').textContent=fav?'★ В избранном':'☆ В избранное';
    qs('#articleModal').showModal();
  }

  function prepareCategory(item=null){
    const form=qs('#categoryForm');form.reset();form.elements.id.value=item?.id||'';form.elements.type.value=item?.type||taxonomyTab;form.elements.icon.value=item?.icon||'◇';form.elements.name.value=item?.name||'';form.elements.color.value=/^#[0-9a-f]{6}$/i.test(item?.color||'')?item.color:'#00ef73';form.elements.keywords.value=(item?.keywords||[]).join(', ');
  }
  function prepareGroup(item=null){const form=qs('#accountGroupForm');form.reset();form.elements.id.value=item?.id||'';form.elements.name.value=item?.name||'';form.elements.icon.value=item?.icon||'◫';form.elements.accent.value=item?.accent||'green'}

  function handleCategorySubmit(e){
    e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));let item;try{item=core().sanitizeCategory(data)}catch(err){return api().toast(err.message,'error')}
    const index=state().customCategories.findIndex(c=>c.id===item.id);if(index>=0)state().customCategories[index]=item;else state().customCategories.push(item);
    e.currentTarget.closest('dialog').close();api().saveState();api().toast(index>=0?'Категория обновлена':'Категория создана');
  }
  function deleteCategory(id){
    const item=state().customCategories.find(c=>c.id===id);if(!item)return;
    state().customCategories=state().customCategories.filter(c=>c.id!==id);
    if(item.type==='asset')state().assets.forEach(a=>{if(a.type===id)a.type='other'});
    else{const fallback=item.type==='income'?'other_income':'other_expense';state().transactions.forEach(t=>{if(t.category===id)t.category=fallback});state().recurring.forEach(r=>{if(r.category===id)r.category=fallback});state().budgets.forEach(b=>{if(b.category===id)b.category='other_expense'})}
    api().saveState();api().toast('Категория удалена, данные перенесены в «Прочее»');
  }
  function handleGroupSubmit(e){e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));const item={id:data.id||api().uid('group'),name:data.name.trim(),icon:data.icon.trim()||'◫',accent:data.accent};const idx=state().accountGroups.findIndex(g=>g.id===item.id);if(idx>=0)state().accountGroups[idx]=item;else state().accountGroups.push(item);e.currentTarget.closest('dialog').close();api().saveState();api().toast('Группа счетов сохранена')}
  function deleteGroup(id){if(state().accountGroups.length<=1)return api().toast('Нельзя удалить единственную группу','error');const fallback=state().accountGroups.find(g=>g.id!==id);state().accounts.forEach(a=>{if(a.groupId===id)a.groupId=fallback.id});state().accountGroups=state().accountGroups.filter(g=>g.id!==id);if(state().profile.accountGroupFilter===id)state().profile.accountGroupFilter='all';api().saveState();api().toast(`Счета перенесены в «${fallback.name}»`)}

  function bind(){
    document.addEventListener('click',e=>{
      const period=e.target.closest('#analyticsPeriod [data-period]');if(period){state().profile.analyticsPeriod=period.dataset.period;if(period.dataset.period==='custom'){const today=api().isoDate();state().profile.analyticsFrom=state().profile.analyticsFrom||`${today.slice(0,7)}-01`;state().profile.analyticsTo=state().profile.analyticsTo||today}api().saveState();return}
      const tax=e.target.closest('[data-taxonomy-tab]');if(tax){taxonomyTab=tax.dataset.taxonomyTab;renderMoneyTaxonomy();return}
      const openCategory=e.target.closest('[data-open="categoryModal"]');if(openCategory){prepareCategory();return}
      const editCategory=e.target.closest('[data-edit-category]');if(editCategory){const item=state().customCategories.find(c=>c.id===editCategory.dataset.editCategory);prepareCategory(item);qs('#categoryModal').showModal();return}
      const delCategory=e.target.closest('[data-delete-category]');if(delCategory){deleteCategory(delCategory.dataset.deleteCategory);return}
      const openGroup=e.target.closest('[data-open="accountGroupModal"]');if(openGroup){prepareGroup();return}
      const editGroup=e.target.closest('[data-edit-account-group]');if(editGroup){prepareGroup(state().accountGroups.find(g=>g.id===editGroup.dataset.editAccountGroup));qs('#accountGroupModal').showModal();return}
      const delGroup=e.target.closest('[data-delete-account-group]');if(delGroup){deleteGroup(delGroup.dataset.deleteAccountGroup);return}
      const article=e.target.closest('[data-article]');if(article){openArticle(article.dataset.article);return}
    });
    qs('#categoryForm').addEventListener('submit',handleCategorySubmit);
    qs('#accountGroupForm').addEventListener('submit',handleGroupSubmit);
    qs('#applyAnalyticsRange')?.addEventListener('click',()=>{const from=qs('#analyticsFrom').value,to=qs('#analyticsTo').value;if(!from||!to||from>to)return api().toast('Проверьте даты интервала','error');state().profile.analyticsPeriod='custom';state().profile.analyticsFrom=from;state().profile.analyticsTo=to;api().saveState()});
    qs('#librarySearch').addEventListener('input',renderLibrary);qs('#libraryFilter').addEventListener('change',renderLibrary);
    qsa('#compoundPrincipal,#compoundMonthly,#compoundRate,#compoundYears,#fireExpenses,#fireRate').forEach(x=>x.addEventListener('input',renderCalculators));
    qs('#completeArticle').addEventListener('click',()=>{if(!currentArticleId)return;const p=state().libraryProgress;if(!p.completed.includes(currentArticleId)){p.completed.push(currentArticleId);state().game.bonusXp=num(state().game.bonusXp)+30;api().toast('+30 XP за изученный модуль')}qs('#articleModal').close();api().saveState()});
    qs('#favoriteArticle').addEventListener('click',()=>{if(!currentArticleId)return;const arr=state().libraryProgress.favorites;state().libraryProgress.favorites=arr.includes(currentArticleId)?arr.filter(x=>x!==currentArticleId):[...arr,currentArticleId];api().saveState(false);qs('#favoriteArticle').textContent=state().libraryProgress.favorites.includes(currentArticleId)?'★ В избранном':'☆ В избранное';renderLibrary()});
    document.addEventListener('sinergy:render',()=>{renderAnalytics();renderMoneyTaxonomy();renderLibrary()});
  }

  function init(){
    if(!state().profile.analyticsPeriod)state().profile.analyticsPeriod='month';
    bind();renderAnalytics();renderMoneyTaxonomy();renderLibrary();
    window.SinergyV21={articles,renderAnalytics,renderLibrary,renderMoneyTaxonomy,openArticle,deleteCategory,deleteGroup};
  }
  document.addEventListener('DOMContentLoaded',init);
})();
