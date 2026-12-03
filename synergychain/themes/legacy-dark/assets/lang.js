/* Локальный языковой слой legacy-страницы ai-recycling.
   Полный перевод обеспечивается общим assets/portal-language.js. */
(function () {
  'use strict';
  if (window.SynergyPortalLanguage) return;
  var s = document.createElement('script');
  s.src = (location.pathname.indexOf('/synergy.github.io/synergychain/themes/legacy-dark/') !== -1 ? '../../assets/' : '../assets/') + 'portal-language.js';
  s.defer = true;
  document.head.appendChild(s);
})();
