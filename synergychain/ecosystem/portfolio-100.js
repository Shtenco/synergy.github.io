(() => {
  'use strict';
  const search = document.getElementById('p100-search');
  const domainFilter = document.getElementById('p100-domain');
  const waveFilter = document.getElementById('p100-wave');
  const reset = document.getElementById('p100-reset');
  const grid = document.getElementById('p100-results');
  const status = document.getElementById('p100-status');
  const count = document.getElementById('p100-total');
  const pageRoot = new URL('../', window.location.href);

  const samePortalRoute = (raw) => {
    try {
      const url = new URL(raw, window.location.href);
      return url.origin === pageRoot.origin && url.pathname.startsWith(pageRoot.pathname);
    } catch {
      return false;
    }
  };
  const approvedGitHubRepo = (raw, repo) => {
    if (!/^[A-Za-z0-9_.-]+$/.test(String(repo || ''))) return false;
    try {
      const url = new URL(raw);
      return url.protocol === 'https:' && url.hostname === 'github.com' && url.pathname === `/Shtenco/${repo}`;
    } catch {
      return false;
    }
  };
  const text = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value;
    return node;
  };
  const option = (select, value) => {
    const item = document.createElement('option');
    item.value = value;
    item.textContent = value;
    select.append(item);
  };
  const componentLabels = [
    ['value', 'Польза'],
    ['source_readiness', 'Готовность исходника'],
    ['ecosystem_fit', 'Связь с экосистемой'],
    ['buildability', 'Простота реализации'],
    ['risk_manageability', 'Управляемость риска'],
  ];

  fetch('./portfolio-100.json', { credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then((response) => {
      if (!response.ok) throw new Error('catalog unavailable');
      return response.json();
    })
    .then((catalog) => {
      if (!Array.isArray(catalog.products) || catalog.products.length !== 100) throw new Error('catalog format invalid');
      const products = catalog.products;
      count.textContent = String(products.length);
      [...new Set(products.map((item) => item.domain))].sort((a, b) => a.localeCompare(b, 'ru')).forEach((value) => option(domainFilter, value));
      [...new Set(products.map((item) => item.wave))].sort((a, b) => a.localeCompare(b, 'ru')).forEach((value) => option(waveFilter, value));

      const render = () => {
        const query = search.value.trim().toLocaleLowerCase('ru-RU');
        const filtered = products.filter((product) => {
          const matchesQuery = !query || `${product.title} ${product.repo} ${product.domain} ${product.evidence}`.toLocaleLowerCase('ru-RU').includes(query);
          return matchesQuery && (!domainFilter.value || product.domain === domainFilter.value) && (!waveFilter.value || product.wave === waveFilter.value);
        });
        status.dataset.kind = '';
        status.textContent = `Показано ${filtered.length} из ${products.length}. Рейтинг: эвристика, не подтверждение спроса.`;
        grid.replaceChildren();
        if (!filtered.length) {
          grid.append(text('p', 'p100-empty', 'По выбранным условиям проектов нет. Измените поиск или фильтры.'));
          return;
        }
        const fragment = document.createDocumentFragment();
        for (const product of filtered) {
          const card = document.createElement('article');
          card.className = `p100-card${product.rank <= 10 ? ' p100-card--top' : ''}`;
          const cardHead = document.createElement('div');
          cardHead.className = 'p100-card-head';
          cardHead.append(
            text('span', `p100-rank${product.rank <= 10 ? ' p100-rank--top' : ''}`, `№ ${product.rank}${product.rank <= 10 ? ' · ПЕРВАЯ ДЕСЯТКА' : ''}`),
            text('span', 'p100-score', `${product.score}/100`),
          );
          const title = text('h3', '', product.title);
          const repo = text('div', 'p100-repo', `Shtenco/${product.repo}`);
          const evidence = text('p', '', product.evidence || 'Основание приоритета уточняется.');
          const meta = document.createElement('div');
          meta.className = 'p100-card-meta';
          meta.append(text('span', 'p100-domain', product.domain), text('span', 'p100-wave', product.wave));
          const breakdown = document.createElement('details');
          breakdown.className = 'p100-score-details';
          breakdown.append(text('summary', '', 'Компоненты оценки'));
          const breakdownList = document.createElement('dl');
          breakdownList.className = 'p100-score-list';
          for (const [key, label] of componentLabels) {
            const row = document.createElement('div');
            const term = text('dt', '', label);
            const value = text('dd', '', `${product.score_components?.[key] ?? '—'} / 5`);
            row.append(term, value);
            breakdownList.append(row);
          }
          breakdown.append(breakdownList);
          const links = document.createElement('div');
          links.className = 'p100-card-links';
          if (approvedGitHubRepo(product.github_url, product.repo)) {
            const source = document.createElement('a');
            source.href = product.github_url;
            source.target = '_blank';
            source.rel = 'noopener noreferrer';
            source.textContent = 'GitHub ↗';
            links.append(source);
          }
          if (samePortalRoute(product.architecture_url)) {
            const architecture = document.createElement('a');
            architecture.href = new URL(product.architecture_url, window.location.href).href;
            architecture.textContent = 'Архитектурная карточка →';
            links.append(architecture);
          }
          if (product.product_url && samePortalRoute(product.product_url)) {
            const productLink = document.createElement('a');
            productLink.href = new URL(product.product_url, window.location.href).href;
            productLink.textContent = 'Интерфейс продукта →';
            links.append(productLink);
          }
          card.append(cardHead, title, repo, evidence, meta, breakdown, links);
          fragment.append(card);
        }
        grid.append(fragment);
      };

      search.addEventListener('input', render);
      domainFilter.addEventListener('change', render);
      waveFilter.addEventListener('change', render);
      reset.addEventListener('click', () => {
        search.value = '';
        domainFilter.value = '';
        waveFilter.value = '';
        render();
        search.focus();
      });
      render();
    })
    .catch(() => {
      status.dataset.kind = 'error';
      status.textContent = 'Не удалось загрузить каталог. Исходный список и пояснение доступны в docs/app-portfolio-100/. ';
      grid.replaceChildren(text('p', 'p100-empty', 'Каталог недоступен. Обновите страницу позже.'));
    });
})();
