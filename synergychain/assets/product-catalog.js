(() => {
  'use strict';

  const grid = document.querySelector('#first-ten .portfolio-grid');
  const scriptUrl = document.currentScript?.src || new URL('/synergy.github.io/synergychain/assets/product-catalog.js', location.href).href;
  const manifestUrl = new URL('../manifests/product-catalog.v1.json', scriptUrl);
  if (!grid) return;

  fetch(manifestUrl, { credentials: 'omit', cache: 'no-cache' })
    .then((response) => {
      if (!response.ok) throw new Error('Catalog unavailable');
      return response.json();
    })
    .then((manifest) => {
      if (manifest.manifest_id !== 'synergy.product-catalog' || manifest.schema_version !== '1.0.0' || !Array.isArray(manifest.products)) return;
      const byId = new Map(manifest.products.map((product) => [product.id, product]));
      grid.querySelectorAll('[data-product-id]').forEach((card) => {
        const product = byId.get(card.dataset.productId);
        if (!product) return;
        const repository = String(product.github || '').trim();
        const links = card.querySelector('.portfolio-links');
        if (links && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
          let sourceLink = links.querySelector('[data-catalog-github]');
          if (!sourceLink) {
            sourceLink = [...links.querySelectorAll('a')]
              .find((link) => link.hostname === 'github.com' && link.pathname.slice(1).toLowerCase() === repository.toLowerCase());
          }
          if (!sourceLink) {
            sourceLink = document.createElement('a');
            links.append(sourceLink);
          }
          sourceLink.dataset.catalogGithub = 'true';
          sourceLink.href = `https://github.com/${repository}`;
          sourceLink.target = '_blank';
          sourceLink.rel = 'noopener noreferrer';
          sourceLink.textContent = `GitHub: ${repository} ↗`;
        }
        const state = manifest.readiness_states?.[product.state];
        const badge = card.querySelector('.portfolio-state');
        if (badge && state) badge.textContent = state;
        const portfolio = product.portfolio;
        if (portfolio && Number.isFinite(portfolio.score)) {
          let priority = card.querySelector('.portfolio-priority');
          if (!priority) {
            priority = document.createElement('span');
            priority.className = 'portfolio-priority';
            card.insertBefore(priority, card.querySelector('h3'));
          }
          priority.textContent = `Портфельный приоритет #${product.rank} · эвристика ${portfolio.score}/100`;
        }
        card.dataset.readiness = product.state;
        const scoreLabel = portfolio && Number.isFinite(portfolio.score) ? ` Портфельный приоритет ${portfolio.score} из 100.` : '';
        card.setAttribute('aria-label', `${product.rank}. ${product.name}.${scoreLabel} ${state || product.state}`);
      });

      const list = document.querySelector('[data-cross-sell-list]');
      if (list && Array.isArray(manifest.cross_sell)) {
        const allProducts = new Map([
          ...manifest.products,
          ...(Array.isArray(manifest.related_products) ? manifest.related_products : []),
        ].map((product) => [product.id, product]));
        const items = manifest.cross_sell.filter((edge) => edge.data_transfer === 'none')
          .map((edge) => ({ edge, source: allProducts.get(edge.from), target: allProducts.get(edge.to) }))
          .filter(({ source, target }) => source && target && target.website_path);
        const fragment = document.createDocumentFragment();
        for (const { edge, source, target } of items) {
          const url = new URL(target.website_path, location.href);
          if (url.origin !== location.origin || !['http:', 'https:'].includes(url.protocol)) continue;
          const item = document.createElement('li');
          const link = document.createElement('a');
          link.href = url.href;
          link.textContent = `${source.name} → ${target.name}`;
          const note = document.createElement('small');
          note.textContent = edge.trigger === 'after-human-review' ? 'После ручной проверки · без передачи данных' : 'Ручной переход · без передачи данных';
          item.append(link, note);
          fragment.append(item);
        }
        list.replaceChildren(fragment);
      }
    })
    .catch(() => {
      // Static card copy remains available when the optional catalog file is offline.
    });
})();
