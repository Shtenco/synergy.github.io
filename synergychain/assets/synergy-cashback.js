/* ИИ Кэшбэк landing: browser-only savings illustration and role tabs. */
(() => {
  'use strict';

  const SYMBOL = { KZT: '₸', RUB: '₽', USD: '$', EUR: '€' };
  document.documentElement.classList.add('cb-js');
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const money = (value, currency) => {
    const rounded = Math.round(value);
    return rounded.toLocaleString('ru-RU', { maximumFractionDigits: 0 }) + '\u00A0' + (SYMBOL[currency] || '');
  };

  const percent = (value) => value.toLocaleString('ru-RU', {
    maximumFractionDigits: 1
  }) + '%';

  const fill = (input) => {
    const min = Number(input.min) || 0;
    const max = Number(input.max) || 100;
    const value = Number(input.value) || 0;
    const ratio = max > min ? ((value - min) / (max - min)) * 100 : 0;
    input.style.setProperty('--p', Math.min(100, Math.max(0, ratio)) + '%');
  };

  const mountLiveSearch = () => {
    if (document.getElementById('cb-live-search')) return;
    const section = document.createElement('section');
    section.id = 'cb-live-search';
    section.className = 'cb-section cb-live-search';
    section.innerHTML = '<div class="cb-wrap"><span class="cb-eyebrow">ПОИСК ПРЕДЛОЖЕНИЙ</span><h2 class="cb-h2">Найдите товар.<br><span class="cb-accent">Сравните предложения.</span></h2><p class="cb-intro">Сравнивайте цену и известные условия. Доставку, налоги и возврат можно сопоставить только если источник передал эти данные.</p><div id="cb-coverage" class="cb-coverage" aria-live="polite"></div><form id="cb-live-form" class="cb-live-form"><label>Товар, бренд, модель или артикул<input name="q" required minlength="2" maxlength="200" placeholder="Например, ноутбук Lenovo IdeaPad"></label><label>Страна<select name="country"><option value="RU">Россия</option><option value="KZ">Казахстан</option></select></label><label>Маркетплейс<select name="marketplace"><option value="">Все доступные</option><option value="ozon">Ozon</option><option value="wildberries">Wildberries</option><option value="yandex_market">Яндекс Маркет</option><option value="megamarket">Мегамаркет</option><option value="aliexpress">AliExpress</option><option value="avito">Авито</option><option value="kaspi">Kaspi Магазин</option><option value="halyk_market">Halyk Market</option><option value="satu">Satu.kz</option><option value="joom">Joom</option></select></label><label>Магазин<select name="store_id"><option value="">Все доступные магазины</option></select></label><label>Цена до<input name="max_price" type="number" min="0" step="1" placeholder="Без ограничения"></label><label>Показать<select name="limit"><option>10</option><option>20</option><option>30</option></select></label><button class="cb-btn cb-btn-gold" type="submit" disabled>Найти предложения</button></form><p id="cb-live-status" role="status" class="cb-live-status">ЗАГРУЖАЮ МАГАЗИНЫ…</p><div id="cb-live-results" class="cb-live-results" aria-live="polite"></div><div id="cb-live-promos" class="cb-live-promos"></div></div>';
    const hero = document.querySelector('.cb-hero');
    if (hero) hero.insertAdjacentElement('afterend', section);
    const form = section.querySelector('#cb-live-form');
    const status = section.querySelector('#cb-live-status');
    const results = section.querySelector('#cb-live-results');
    const searchButton = form.querySelector('button[type="submit"]');
    const card = (offer) => {
      const node = document.createElement('article'); node.className = 'cb-live-card';
      const title = document.createElement('h3'); title.textContent = offer.title;
      const store = document.createElement('p'); store.textContent = `${offer.store} · ${offer.marketplace || 'площадка'}`;
      const currency = SYMBOL[offer.currency] || (offer.currency === 'UNKNOWN' ? '· валюта уточняется' : offer.currency);
      const price = document.createElement('strong'); price.textContent = `${Number(offer.price).toLocaleString('ru-RU')} ${currency}`;
      node.append(title, store, price);
      if (offer.regular_price && offer.merchant_discount) { const saving = document.createElement('span'); saving.className = 'cb-offer-saving'; saving.textContent = `Скидка источника: −${Number(offer.merchant_discount).toLocaleString('ru-RU')} ${currency}`; node.append(saving); }
      const total = document.createElement('p'); total.className = 'cb-offer-breakdown';
      total.textContent = offer.landed_cost != null ? `Цена + доставка + налог: ${Number(offer.landed_cost).toLocaleString('ru-RU')} ${currency}` : `Цена с доставкой и налогами: уточните у продавца · доставка ${offer.shipping == null ? 'уточняется' : Number(offer.shipping).toLocaleString('ru-RU') + ' ' + currency} · налоги ${offer.taxes == null ? 'уточняются' : Number(offer.taxes).toLocaleString('ru-RU') + ' ' + currency}`;
      node.append(total);
      if (offer.customer_cashback != null) { const cashback = document.createElement('p'); cashback.className = 'cb-offer-cashback'; cashback.textContent = `Возможный кэшбэк: ${Number(offer.customer_cashback).toLocaleString('ru-RU')} ${currency} · ${offer.cashback_eligibility}`; node.append(cashback); }
      else { const unknown = document.createElement('small'); unknown.textContent = 'Размер возврата зависит от условий магазина. Проверьте сумму и способ начисления у продавца.'; node.append(unknown); }
      if (offer.coupon || offer.bonus) { const extra = document.createElement('p'); extra.textContent = `Промокод: ${offer.coupon || 'нет'} · Бонус: ${offer.bonus || 'нет'}`; node.append(extra); }
      const freshness = offer.source_updated_at ? `Обновлено: ${offer.source_updated_at}` : `Получено: ${new Date(offer.observed_at).toLocaleString('ru-RU')}`;
      const notes = document.createElement('small'); notes.textContent = `Источник: ${offer.source} · ${freshness} · ${offer.available ? 'есть в наличии по данным источника' : 'наличие уточните у магазина'}`;
      node.append(notes);
      if (offer.url && /^https:\/\//i.test(offer.url)) { const a = document.createElement('a'); a.href = offer.url; a.target = '_blank'; a.rel = 'noopener noreferrer sponsored'; a.textContent = 'Открыть предложение ↗'; node.append(a); }
      if (offer.legal_text) { const legal = document.createElement('small'); legal.textContent = offer.legal_text; node.append(legal); }
      return node;
    };
    const coveragePanel = section.querySelector('#cb-coverage');
    const storeSelect = form.elements.store_id;
    const marketplaceSelect = form.elements.marketplace;
    const countrySelect = form.elements.country;
    let marketplaceCatalog = [];
    let shopCatalog = [];
    let sessionReady = false;
    let searchAccess = true;
    const updateMarketplaceOptions = () => {
      Array.from(marketplaceSelect.options).forEach((option) => {
        if (!option.value) return;
        const item = marketplaceCatalog.find((entry) => entry.id === option.value);
        const availableCountry = item && (item.countries || []).includes(countrySelect.value);
        const connected = item?.status === 'connected' && availableCountry;
        option.hidden = !connected;
        option.disabled = !connected;
        const base = option.dataset.baseLabel || option.textContent.replace(/ · (подключён|не подключён|недоступен в регионе)$/, '');
        option.dataset.baseLabel = base;
        option.textContent = base;
        if (!connected && option.selected) marketplaceSelect.value = '';
      });
    };
    const updateStoreOptions = () => {
      const previous = storeSelect.value;
      storeSelect.replaceChildren(new Option('Все доступные магазины', ''));
      shopCatalog.filter((item) => item.status === 'connected' && item.country === countrySelect.value).forEach((item) => {
        storeSelect.append(new Option(item.name, item.id));
      });
      storeSelect.value = Array.from(storeSelect.options).some((option) => option.value === previous) ? previous : '';
    };
    const updateSearchAvailability = (updateStatus = true) => {
      const country = countrySelect.value;
      const connectedCount = Number(shopCatalog.some((item) => item.status === 'connected' && item.country === country))
        + Number(marketplaceCatalog.some((item) => item.status === 'connected' && (item.countries || []).includes(country)));
      const available = Boolean(sessionReady && searchAccess && connectedCount);
      searchButton.disabled = !available;
      if(updateStatus){
        status.textContent = !sessionReady ? 'Войдите в общий аккаунт, чтобы проверить доступность поиска.'
          : !searchAccess ? 'Для поиска откройте ИИ КЭШБЭК в своём кабинете.'
            : !connectedCount ? 'Источники товаров для выбранной страны пока не подключены. Поиск временно недоступен.'
              : 'Введите название товара — покажем предложения из подключённых каталогов.';
      }
      return available;
    };
    countrySelect.addEventListener('change', () => { updateMarketplaceOptions(); updateStoreOptions(); updateSearchAvailability(); });
    fetch('/synergy.github.io/synergychain/api/v1/cashback/status', { credentials: 'include' }).then(async (r) => {
      if (r.status === 401) {
        sessionReady = false;searchButton.disabled = true;status.textContent = 'Войдите в общий аккаунт, чтобы проверить доступность магазинов.';
        const login = document.createElement('a');login.href = '/synergy.github.io/synergychain/auth/?next=%2Fsolutions%2Fcashback%2F';login.textContent = 'Войти в общий аккаунт →';coveragePanel.replaceChildren(login);
        const feedStatus = document.getElementById('cb-product-feed-status');if (feedStatus) feedStatus.textContent = 'Войдите в общий аккаунт, чтобы проверить подключённые источники.';return;
      }
      if (!r.ok) throw new Error('Не удалось проверить каталоги');
      const data = await r.json();
      sessionReady = true;
      const cov = data.coverage || {};
      marketplaceCatalog = (cov.catalog || []).filter((item) => item.kind === 'marketplace');
      shopCatalog = (cov.catalog || []).filter((item) => item.kind === 'shop');
      updateMarketplaceOptions();
      updateStoreOptions();
      const feedStatus = document.getElementById('cb-product-feed-status');
      const connectedProviders = Object.values(data.providers || {}).filter((provider) => provider.configured && provider.ready_for_comparison !== false).map((provider) => provider.name);
      if (feedStatus) feedStatus.textContent = connectedProviders.length
        ? `Подключены источники: ${connectedProviders.join(', ')}. Выберите страну и условия поиска.`
        : 'Каталоги товаров пока не подключены. Поиск и сравнение временно недоступны.';
      const badges = document.createDocumentFragment();
      [[`${cov.shops_connected || 0} / ${cov.shops_target || 40} магазинов`, 'Магазины'], [`${cov.marketplaces_connected || 0} / ${cov.marketplaces_target || 10} маркетплейсов`, 'Маркетплейсы']].forEach(([value, label]) => { const b = document.createElement('span'); b.className = 'cb-coverage-badge'; b.textContent = `${label}: ${Number(String(value).split('/synergy.github.io/synergychain/')[0]) || 0}`; badges.append(b); });
      Object.values(data.providers || {}).filter((provider) => provider.configured && provider.ready_for_comparison !== false).forEach((provider) => { const b = document.createElement('span'); b.className = 'cb-coverage-badge connected'; b.textContent = provider.name; badges.append(b); });
      coveragePanel.replaceChildren(badges);
      updateSearchAvailability();
    }).catch(() => { sessionReady = false;searchButton.disabled = true;status.textContent = 'Не удалось проверить подключённые каталоги. Обновите страницу.'; });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();results.replaceChildren();if(!updateSearchAvailability())return;searchButton.disabled=true;status.textContent='Ищем предложения…';
      const data = new FormData(form); const params = new URLSearchParams({ q: data.get('q'), country: data.get('country'), marketplace: data.get('marketplace'), store_id: data.get('store_id'), max_price: data.get('max_price'), limit: data.get('limit') });
      ['marketplace', 'store_id', 'max_price'].forEach((key) => { if (!params.get(key)) params.delete(key); });
      try {
        const response = await fetch(`/api/v1/cashback/search?${params}`, { credentials: 'include' });
        const payload = await response.json();
        if (!response.ok) { const error = new Error(payload.detail || 'Request failed'); error.status = response.status; throw error; }
        status.textContent = payload.count ? `${payload.count} ПРЕДЛОЖЕНИЙ · ${payload.ranking_basis}` : 'Предложения не найдены. Измените запрос, магазин или регион.';
        results.replaceChildren(...payload.offers.map(card));
        const promoHost = section.querySelector('#cb-live-promos');
        promoHost.replaceChildren(...(payload.promotions || []).map((promo) => { const p = document.createElement('p'); p.textContent = `${promo.title}${promo.code ? ` · промокод ${promo.code}` : ''}${promo.store ? ` · ${promo.store}` : ''}${promo.valid_until ? ` · до ${promo.valid_until}` : ''} · ${promo.eligibility}`; return p; }));
      } catch (error) {
        if(error.status===401){sessionReady=false;status.textContent='Войдите в общий аккаунт.';}
        else if(error.status===403){searchAccess=false;status.textContent='Для поиска откройте ИИ КЭШБЭК в своём кабинете.';}
        else status.textContent=error.status===503?'Источники товаров для выбранной страны пока не подключены.':'Не удалось выполнить поиск. Проверьте запрос и попробуйте снова.';
      } finally {updateSearchAvailability(false);}
    });
  };
  mountLiveSearch();

  const form = document.getElementById('cb-calc-form');
  if (form) {
    const spend = document.getElementById('cb-spend');
    const rate = document.getElementById('cb-rate');
    const share = document.getElementById('cb-share');
    const currency = document.getElementById('cb-currency');
    const years = document.getElementById('cb-years');
    const spendOut = document.getElementById('cb-spend-out');
    const rateOut = document.getElementById('cb-rate-out');
    const shareOut = document.getElementById('cb-share-out');
    const annualOut = document.getElementById('cb-annual');
    const monthlyOut = document.getElementById('cb-monthly');
    const discountOut = document.getElementById('cb-discount');
    const totalOut = document.getElementById('cb-total');
    const dailyOut = document.getElementById('cb-daily');
    const splitFill = document.getElementById('cb-split-fill');
    const splitLeft = document.getElementById('cb-split-left');
    const splitRight = document.getElementById('cb-split-right');

    const update = () => {
      const monthlySpend = Number(spend.value);
      const cashbackRate = Number(rate.value);
      const coveredShare = Number(share.value);
      const horizon = Number(years.value);
      const code = currency.value;

      fill(spend);
      fill(rate);
      fill(share);

      const annual = monthlySpend * 12 * (coveredShare / 100) * (cashbackRate / 100);
      const monthly = annual / 12;
      const total = annual * horizon;
      const effectiveDiscount = cashbackRate * (coveredShare / 100);

      spendOut.textContent = money(monthlySpend, code);
      rateOut.textContent = percent(cashbackRate);
      shareOut.textContent = percent(coveredShare);

      annualOut.textContent = money(annual, code);
      monthlyOut.textContent = money(monthly, code);
      discountOut.textContent = percent(effectiveDiscount);
      totalOut.textContent = money(total, code);
      dailyOut.textContent = money(annual / 365, code);

      splitFill.style.width = coveredShare + '%';
      splitLeft.textContent = percent(coveredShare);
      splitRight.textContent = percent(100 - coveredShare);
    };

    form.addEventListener('input', update);
    form.addEventListener('change', update);
    update();
  }

  const tabs = Array.from(document.querySelectorAll('[data-cb-tab]'));
  if (tabs.length) {
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    const select = (index, focus) => {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        if (panels[i]) panels[i].hidden = !active;
      });
      if (focus) tabs[index].focus();
    };

    tabs.forEach((tab, index) => {
      tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
      tab.addEventListener('click', () => select(index, false));
      tab.addEventListener('keydown', (event) => {
        const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        event.preventDefault();
        select((index + step + tabs.length) % tabs.length, true);
      });
    });
  }

  const reveal = Array.from(document.querySelectorAll('.cb-reveal'));
  if (reveal.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      reveal.forEach((node) => node.classList.add('is-in'));
    } else {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.15 });
      reveal.forEach((node) => observer.observe(node));
    }
  }
})();
