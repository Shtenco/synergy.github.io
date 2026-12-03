(() => {
  'use strict';

  const script = document.currentScript;
  const sourceId = script?.dataset.productId;
  if (!sourceId) return;
  const trigger = script.dataset.trigger || 'manual-navigation';
  const targetLinkId = script.dataset.targetLinkId;
  const fallbackId = script.dataset.fallbackId;

  const base = new URL('../manifests/product-catalog.v1.json', script.src);
  const scriptPath = new URL(script.src).pathname;
  const assetsSegment = scriptPath.lastIndexOf('/synergy.github.io/synergychain/assets/');
  const allowedPrefix = assetsSegment >= 0 ? scriptPath.slice(0, assetsSegment + 1) : '/synergy.github.io/synergychain/';
  const isPortalUrl = (value) => {
    try {
      const url = new URL(value, base);
      const secureOrLocal = url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
      return secureOrLocal && url.origin === base.origin && url.pathname.startsWith(allowedPrefix);
    } catch {
      return false;
    }
  };

  if (!targetLinkId) {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('product-cross-sell.css', script.src).href;
    document.head.append(stylesheet);
  }

  fetch(base, { credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then((response) => {
      if (!response.ok) throw new Error('catalog unavailable');
      return response.json();
    })
    .then((catalog) => {
      const products = new Map([...(catalog.products || []), ...(catalog.related_products || [])].map((product) => [product.id, product]));
      const edges = (catalog.cross_sell || []).filter((edge) => edge.from === sourceId && edge.trigger === trigger && edge.data_transfer === 'none');
      const recommendations = edges.map((edge) => products.get(edge.to)).filter((product) => product && typeof product.website_path === 'string' && isPortalUrl(product.website_path));
      if (!recommendations.length) return;

      if (fallbackId) document.getElementById(fallbackId)?.remove();

      if (targetLinkId) {
        const link = document.getElementById(targetLinkId);
        if (!link || link.tagName !== 'A') return;
        const product = recommendations[0];
        link.href = new URL(product.website_path, base).href;
        link.textContent = `${product.name} →`;
        return;
      }

      const section = document.createElement('section');
      section.id = 'synergy-related-products';
      section.className = 'synergy-related-products';
      section.setAttribute('aria-labelledby', 'synergy-related-products-title');
      const header = document.createElement('header');
      header.className = 'synergy-related-products__header';
      const eyebrow = document.createElement('p');
      eyebrow.className = 'synergy-related-products__eyebrow';
      eyebrow.textContent = 'SYNERGY · СВЯЗАННЫЕ ПРОДУКТЫ';
      const title = document.createElement('h2');
      title.id = 'synergy-related-products-title';
      title.textContent = 'Продолжить работу в экосистеме';
      const note = document.createElement('p');
      note.className = 'synergy-related-products__note';
      note.textContent = 'Выберите связанный инструмент вручную. Переход открывает отдельный продукт и не передаёт ему ваши данные или права доступа.';
      header.append(eyebrow, title, note);

      const grid = document.createElement('div');
      grid.className = 'synergy-related-products__grid';
      for (const product of recommendations) {
        const url = new URL(product.website_path, base);
        const link = document.createElement('a');
        link.className = 'synergy-related-products__card';
        link.href = url.href;
        link.setAttribute('aria-label', `Открыть ${product.name}`);
        const name = document.createElement('strong');
        name.textContent = product.name;
        const description = document.createElement('span');
        description.textContent = product.capability || 'Связанный продукт экосистемы SYNERGY.';
        const action = document.createElement('em');
        action.textContent = 'Открыть продукт →';
        link.append(name, description, action);
        grid.append(link);
      }
      section.append(header, grid);
      const footer = document.querySelector('footer');
      if (footer?.parentElement) footer.before(section);
      else document.body.append(section);
    })
    .catch(() => { /* Keep the product page usable when the public catalog is offline. */ });
})();
