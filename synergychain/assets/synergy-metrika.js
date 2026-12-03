/* Shared Yandex Metrica counter for all public SYNERGY pages. */
(function (window, document) {
  'use strict';

  // Keep editable and customer-derived content out of Webvisor recordings.
  const inputSelector = 'input, textarea, select';
  const privateSelector = [
    '[data-private-content]', '.syn-crm-wrap', '#syn-crm-mount', '#crmDrawerContainer',
    '.syn-crm-drawer', '.ap-conversation', '.ap-message', '#radar-results', '#lead-result',
    '.p13-overflow', '#candidate-list', '#case-list', '.caseflow-list', '.lead-list'
  ].join(',');

  function mark(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.matches(inputSelector)) node.classList.add('ym-disable-keys');
    if (node.matches(privateSelector)) node.classList.add('ym-hide-content');
    if (node.querySelectorAll) {
      node.querySelectorAll(inputSelector).forEach(el => el.classList.add('ym-disable-keys'));
      node.querySelectorAll(privateSelector).forEach(el => el.classList.add('ym-hide-content'));
    }
  }

  mark(document.documentElement);
  if (window.MutationObserver && document.documentElement) {
    new MutationObserver(records => records.forEach(record =>
      record.addedNodes.forEach(mark)
    )).observe(document.documentElement, { childList: true, subtree: true });
  }

  // Do not send session tokens, auth codes, or secrets in page/referrer URLs.
  function safeUrl(value) {
    try {
      const url = new URL(value, window.location.href);
      ['token', 'access_token', 'refresh_token', 'session', 'session_token', 'code', 'password', 'secret', 'api_key', 'apikey', 'authorization']
        .forEach(key => url.searchParams.delete(key));
      if (/synergy.github.io/synergychain/token|session|code|password|secret|authorization/i.test(url.hash)) url.hash = '';
      return url.href;
    } catch (_) {
      return '';
    }
  }

  const tagUrl = 'https://mc.yandex.ru/metrika/tag.js?id=114129748';
  for (let j = 0; j < document.scripts.length; j++) {
    if (document.scripts[j].src === tagUrl) return;
  }

  (function (m, e, t, r, i) {
    m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
    m[i].l = 1 * new Date();
    function loadTag() {
      if (e.getElementById('ym-counter-tag')) return;
      var k = e.createElement(t);
      k.id = 'ym-counter-tag';
      k.async = 1;
      k.src = r;
      (e.head || e.body).appendChild(k);
    }
    // Внешний тег подключается ТОЛЬКО после события load: при отсутствии сети
    // он не должен блокировать открытие страницы и событие load навигации.
    if (e.readyState === 'complete') loadTag();
    else window.addEventListener('load', loadTag, { once: true });
  })(window, document, 'script', tagUrl, 'ym');

  window.ym(114129748, 'init', {
    ssr: true,
    webvisor: true,
    clickmap: true,
    ecommerce: 'dataLayer',
    referrer: safeUrl(document.referrer),
    url: safeUrl(window.location.href),
    accurateTrackBounce: true,
    trackLinks: true
  });
})(window, document);
