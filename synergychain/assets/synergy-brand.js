(function () {
  'use strict';
  const primary = 'SYNERGY - СИНЕРГИЯ';
  const subtitle = 'ИИ БЛОКЧЕЙН СИНЕРГИЯ - SYNERGY AI BLOCKCHAIN';
  const productCopy = window.SYNERGY_PRODUCT_COPY || {};

  function setText(node, value) {
    if (node) node.textContent = value;
  }

  function normalizeBrand(brand) {
    if (brand.dataset.synergyBrandReady === 'true') return;
    const logo = brand.querySelector('img, .brand-logo, .brand-mark');
    const lockup = document.createElement('span');
    lockup.className = 'synergy-brand-lockup';
    lockup.dataset.synergyBrandReady = 'true';
    const main = document.createElement('span');
    main.className = 'synergy-brand-primary';
    main.textContent = primary;
    const sub = document.createElement('small');
    sub.className = 'synergy-brand-subtitle';
    sub.textContent = subtitle;
    lockup.append(main, sub);
    let existing = brand.querySelector('.brand-word, .sl-brand > span:not(.brand-mark)');
    if (!existing) existing = Array.from(brand.children).find((child) => child.tagName === 'SPAN' && !child.classList.contains('brand-mark'));
    if (existing) existing.replaceWith(lockup);
    else brand.append(lockup);
    brand.dataset.synergyBrandReady = 'true';
    brand.setAttribute('aria-label', primary);
    if (logo && logo.tagName === 'IMG') logo.setAttribute('alt', primary + ' logo');
  }

  function normalizeProducts() {
    const byName = {};
    Object.keys(productCopy).forEach((id) => {
      const item = productCopy[id];
      byName[item.ru] = item.en + ' / ' + item.ru;
    });
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const value = node.nodeValue.trim();
      if (!value || node.parentElement.closest('script,style,noscript')) return;
      if (byName[value]) node.nodeValue = node.nodeValue.replace(value, byName[value]);
      else if (value === 'ИИ И БИЗНЕС') node.nodeValue = node.nodeValue.replace(value, 'ВЕДЕНИЕ БИЗНЕСА');
    });
  }

  function init() {
    document.querySelectorAll('.brand, .sl-brand, [data-synergy-brand]').forEach(normalizeBrand);
    normalizeProducts();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
