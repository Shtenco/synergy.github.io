/* Browser bridge from SMM / ИИ Лид-Радар into the account-scoped ИИ CRM. */
(function (window) {
  'use strict';

  function text(value) {
    if (Array.isArray(value)) return value.map(text).filter(Boolean).join(' · ');
    if (value && typeof value === 'object') return JSON.stringify(value);
    return String(value == null ? '' : value).trim();
  }

  async function stableId(source, value) {
    const input = `${source}\n${value}`;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
      return Array.from(new Uint8Array(digest).slice(0, 12), b => b.toString(16).padStart(2, '0')).join('');
    }
    let hash = 2166136261;
    for (let i = 0; i < input.length; i++) hash = Math.imul(hash ^ input.charCodeAt(i), 16777619);
    return (hash >>> 0).toString(16);
  }

  async function normalizeLead(input, source, index) {
    const row = input && typeof input === 'object' ? input : { text: input };
    const quote = text(row.quote_used || row.text || row.comment || row.post_text || row.summary || row.message);
    const sourceUrl = text(row.source_url || row.post_url || row.permalink || row.url);
    const profile = text(row.profile || row.profile_url || row.author_url || row.vk_url || '');
    const authorId = text(row.vk_id || row.author_id || row.user_id || row.owner_id || '');
    if (!quote && !sourceUrl && !profile && !authorId) return null;
    const key = text(authorId || profile || row.id || row.lead_id || sourceUrl || quote);
    const id = `lead-${await stableId('synergy-lead', key)}`;
    const score = Number(row.score ?? row.priority_score ?? row.intent_score ?? 0);
    const segment = text(row.segment || row.verdict || row.label || 'RADAR').toUpperCase().slice(0, 32);
    const profileLink = profile || (authorId && /^[0-9]+$/.test(authorId) ? `https://vk.com/id${authorId}` : '');
    const reason = text(row.signals || row.reasons || row.reason || '');

    return {
      id,
      name: text(row.name || row.author_name || row.full_name || `Кандидат ${source} ${index + 1}`),
      first_name: text(row.first_name || ''),
      vk_id: authorId,
      profile: profileLink,
      source_url: sourceUrl,
      platform: text(row.platform || row.network || 'unknown').toLowerCase(),
      source_group: text(row.source_group || row.group_name || source),
      source_system: text(source),
      segment,
      segment_ru: text(row.segment_ru || row.verdict || row.label || 'Сигнал спроса'),
      score: Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : 0,
      quote_used: (quote || `Карточка импортирована из ${source} без текста публикации.`).slice(0, 6000),
      signals: reason.slice(0, 1600),
      message: text(row.personalized_message || row.message_draft || row.suggested_reply || ''),
      lead_date: text(row.lead_date || new Date().toISOString().slice(0, 10)),
      stage: 'new'
    };
  }

  async function saveLeads(items, source) {
    const batch = [];
    for (let i = 0; i < (items || []).length && batch.length < 300; i++) {
      const row = await normalizeLead(items[i], source || 'SMM', i);
      if (row) batch.push(row);
    }
    if (!batch.length) throw new Error('В результате нет карточек с текстом или ссылкой для сохранения.');
    const response = await fetch('/synergy.github.io/synergychain/api/full/crm/leads', {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leads: batch })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401) throw new Error('Войдите в единый аккаунт сайта, затем повторите сохранение.');
      throw new Error(result.error || result.detail || `CRM ответила HTTP ${response.status}`);
    }
    return { count: Number(result.count || batch.length), leads: batch };
  }

  window.SynergyCRMBridge = { saveLeads, normalizeLead };
})(window);
