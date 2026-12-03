(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.SYNERGY_CFO_FUNNEL = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const goals = [
    {
      id: 'statement', label: 'Разобрать выписку', hint: 'Покажу главные цифры и объясню, что они значат.',
      question: 'Что нужно узнать из выписки?',
      options: [
        { id: 'summary', label: 'Доходы, расходы и итог', hint: 'Добавьте выписку, если ещё не прикрепили.', prompt: 'Разбери прикреплённую выписку: покажи доходы, расходы и итог за период. Отдели факты из документа от предположений.' },
        { id: 'compare', label: 'Сравнить два периода', hint: 'Укажите периоды или приложите выписки за оба периода.', prompt: 'Сравни финансовые результаты за указанные мной периоды. Покажи изменения доходов, расходов и остатка; укажи источник каждой суммы.' },
      ],
    },
    {
      id: 'cashflow', label: 'Понять движение денег', hint: 'Разберём, откуда приходят деньги и на что они уходят.',
      question: 'Какой результат вам нужен?',
      options: [
        { id: 'inflows', label: 'Главные источники дохода', hint: 'Подготовлю сводку по данным выписки.', prompt: 'По прикреплённой выписке покажи основные источники поступлений и их доли. Если данных недостаточно, перечисли, чего не хватает.' },
        { id: 'outflows', label: 'Крупные статьи расходов', hint: 'Покажу основные направления расходов.', prompt: 'По прикреплённой выписке сгруппируй основные расходы, покажи суммы и укажи исходные операции. Не делай выводов, которых нет в данных.' },
      ],
    },
    {
      id: 'audit', label: 'Проверить операции', hint: 'Найду совпадения и необычные суммы для вашей проверки.',
      question: 'Что именно проверить?',
      options: [
        { id: 'duplicates', label: 'Возможные дубли', hint: 'Покажу похожие операции, решение останется за вами.', prompt: 'Проверь прикреплённую выписку на возможные дубли. Для каждой пары покажи дату, сумму, описание и объясни, почему операции похожи. Не удаляй и не меняй записи.' },
        { id: 'unusual', label: 'Необычные операции', hint: 'Обосную каждую отметку конкретной строкой выписки.', prompt: 'Отметь необычные операции в прикреплённой выписке и объясни каждый сигнал по дате, сумме или описанию. Называй их сигналами для ручной проверки, не подтверждённым мошенничеством.' },
      ],
    },
    {
      id: 'forecast', label: 'Спланировать денежный поток', hint: 'Сценарный расчёт отдельно покажет исходные данные и допущения.',
      question: 'На какой срок подготовить сценарий?',
      options: [
        { id: 'three-months', label: 'На 3 месяца', prompt: 'Подготовь осторожный прогноз денежного потока на 3 месяца по прикреплённым данным. Отдельно покажи факты и допущения; не представляй прогноз как гарантию.' },
        { id: 'six-months', label: 'На 6 месяцев', prompt: 'Подготовь осторожный прогноз денежного потока на 6 месяцев по прикреплённым данным. Отдельно покажи факты и допущения; не представляй прогноз как гарантию.' },
      ],
    },
    {
      id: 'scenario', label: 'Оценить финансовый вариант', hint: 'Расчёт опирается на параметры, которые зададите вы.',
      question: 'Какой вариант посчитать?',
      options: [
        { id: 'tax', label: 'Прикинуть налог', hint: 'Понадобятся страна и ставка, заданные вами.', prompt: 'Помоги выполнить ориентировочный расчёт налога. Сначала запроси страну, налоговую базу и ставку, если их нет в моём сообщении. Не выбирай ставку самостоятельно и не представляй результат как налоговую консультацию.' },
        { id: 'creditor', label: 'Подготовить письмо кредитору', hint: 'Подготовлю черновик; отправки не будет.', prompt: 'Подготовь вежливый черновик письма кредитору по ситуации, которую я опишу. Сначала уточни кредитора, сумму и желаемую просьбу, если этих сведений нет. Ничего не отправляй.' },
      ],
    },
    {
      id: 'document', label: 'Подготовить финансовый документ', hint: 'Помогу составить пояснение по данным, которые вы предоставите.',
      question: 'Какой документ подготовить?',
      options: [
        { id: 'report', label: 'Пояснительный отчёт', hint: 'Покажу итоги и отмечу недостающие данные.', prompt: 'Подготовь пояснительный финансовый отчёт по прикреплённой выписке. Для каждого вывода укажи данные-основание и отдельно отметь пробелы.' },
        { id: 'creditor-letter', label: 'Черновик письма кредитору', hint: 'Текст останется черновиком для вашей проверки.', prompt: 'Подготовь черновик письма кредитору по описанной мной ситуации. Сначала уточни обязательные детали; не отправляй письмо.' },
      ],
    },
  ];

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  function begin() {
    return { stage: 'goal', question: 'С чего начнём?', options: goals.map(({ id, label, hint }) => ({ id, label, hint })), selectedGoal: null };
  }
  function choose(state, id) {
    if (!state || !['goal', 'details'].includes(state.stage)) return state;
    const chosen = (state.options || []).find((item) => item.id === id);
    if (!chosen) return state;
    if (state.stage === 'goal') {
      const goal = goals.find((item) => item.id === chosen.id);
      if (!goal) return state;
      return { stage: 'details', question: goal.question, options: goal.options.map((item) => ({ ...item })), selectedGoal: goal.id, goalLabel: goal.label };
    }
    return {
      stage: 'ready', question: 'Проверьте запрос перед отправкой', options: [], selectedGoal: state.selectedGoal,
      goalLabel: state.goalLabel, choiceLabel: chosen.label, hint: chosen.hint || '', prompt: chosen.prompt,
      requiresUserSubmit: true,
    };
  }
  function back(state) {
    if (!state) return begin();
    if (state.stage === 'ready') return choose(begin(), state.selectedGoal);
    if (state.stage === 'details') return begin();
    return state;
  }
  function restart() { return begin(); }
  function isVisible(state, { hasMessages = false, draft = '', applied = false } = {}) {
    return Boolean(state) && !hasMessages && (!String(draft).trim() || applied);
  }
  function render(state) {
    if (!state) state = begin();
    const options = (state.options || []).map((item) => `<button type="button" class="funnel-choice" data-funnel-choice="${escapeHtml(item.id)}"><span aria-hidden="true">→</span><b>${escapeHtml(item.label)}</b>${item.hint ? `<small>${escapeHtml(item.hint)}</small>` : ''}</button>`).join('');
    const back = state.stage !== 'goal' ? '<button type="button" class="funnel-back" data-funnel-back>← Назад</button>' : '';
    const restart = state.stage === 'goal' ? '' : '<button type="button" class="funnel-back" data-funnel-restart>Начать заново</button>';
    const body = state.stage === 'ready'
      ? `<p class="funnel-note">${escapeHtml(state.hint || 'Запрос будет отправлен только после вашего нажатия кнопки отправки.')}</p><div class="cfo-funnel-preview">${escapeHtml(state.prompt)}</div><button type="button" class="funnel-use" data-funnel-apply>Перенести запрос в поле ввода</button>`
      : `<div class="funnel-grid" role="group" aria-label="${escapeHtml(state.question)}">${options}</div>`;
    return `<article class="message assistant welcome-message cfo-funnel-message"><span class="msg-avatar"><img src="../assets/synergy-logo.webp" alt="" width="22" height="22"></span><div class="message-main"><div class="speaker">ИИ ФИНАНСИСТ</div><div class="msg-text">${escapeHtml(state.question)}</div>${body}<div class="cfo-funnel-actions">${back}${restart}</div></div></article>`;
  }

  return { begin, choose, back, restart, isVisible, render };
});
