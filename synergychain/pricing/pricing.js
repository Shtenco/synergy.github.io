document.addEventListener('DOMContentLoaded', async () => {
  const target = document.getElementById('pricing-products');
  const included = document.getElementById('included-products');
  const plansTarget = document.getElementById('pricing-plans');
  if (!target) return;
  const language = window.SynergyPortalLanguage;
  const tr = (key, fallback, params) => {
    if (language && typeof language.t === 'function') {
      const value = language.t(key, params);
      if (value !== key) return value;
    }
    return fallback.replace(/\{count\}/g, String(params?.count ?? '{count}'));
  };
  let loadedCatalog = null;
  const renderCatalog = (catalog) => {
    const locale = language && typeof language.locale === 'function' ? language.locale() : 'ru';
    const products = Array.isArray(catalog.products) ? catalog.products : [];
    const plans = Array.isArray(catalog.plans) ? catalog.plans : [];
    const monthly = products.filter((product) =>
      product.price_status === 'display_only'
      && Number.isFinite(product.monthly_price_rub)
      && product.monthly_price_rub > 0,
    );
    const rubles = new Intl.NumberFormat(locale);

    target.replaceChildren(...monthly.map((product) => {
      const card = document.createElement('article');
      card.className = 'pricing-card';
      const title = document.createElement('h2');
      title.textContent = product.name;
      const price = document.createElement('p');
      price.className = 'pricing-amount';
      price.textContent = `${rubles.format(product.monthly_price_rub)} ₽`;
      const period = document.createElement('span');
      period.textContent = tr('pricing.dynamic.period', ' / месяц');
      price.append(period);
      const note = document.createElement('p');
      note.className = 'pricing-note';
      note.textContent = tr('pricing.dynamic.card_note', 'Цена за один аккаунт. Оплата на сайте пока недоступна.');
      card.append(title, price, note);
      return card;
    }));

    if (included) {
      included.replaceChildren(...products.filter((product) => product.price_status === 'included').map((product) => {
        const item = document.createElement('article');
        item.className = 'included-card';
        const title = document.createElement('b');
        title.textContent = product.name;
        const label = document.createElement('span');
        label.textContent = tr('pricing.dynamic.included', 'Включено в соответствующий продукт');
        item.append(title, label);
        return item;
      }));
    }
    if (plansTarget) {
      plansTarget.replaceChildren(...plans.map((plan) => {
        const card = document.createElement('article');
        card.className = 'plan-card';
        const title = document.createElement('h3');
        title.textContent = plan.name;
        const daily = document.createElement('p');
        daily.className = 'plan-limit';
        daily.textContent = tr('pricing.dynamic.daily', '{count} токенов ИИ в день', {count: rubles.format(plan.daily_tokens)});
        const monthly = document.createElement('p');
        monthly.className = 'plan-limit';
        monthly.textContent = tr('pricing.dynamic.monthly', '{count} токенов ИИ в месяц', {count: rubles.format(plan.monthly_tokens)});
        const description = document.createElement('p');
        description.className = 'pricing-note';
        description.textContent = plan.price_status === 'not_configured'
          ? tr('pricing.dynamic.plan_unavailable', 'Покупка этого плана на сайте пока недоступна.')
          : plan.description;
        card.append(title, daily, monthly, description);
        return card;
      }));
    }
    if (!monthly.length) target.textContent = tr('pricing.dynamic.prices_unavailable', 'Список цен сейчас недоступен.');
  };
  window.addEventListener('synergy:localechange', () => {
    if (loadedCatalog) renderCatalog(loadedCatalog);
  });

  try {
    if (language && typeof language.ready === 'function') await language.ready();
    const response = await fetch('/synergy.github.io/synergychain/api/v1/customer/tariffs', {credentials: 'same-origin'});
    if (!response.ok) throw new Error('catalog_unavailable');
    loadedCatalog = await response.json();
    renderCatalog(loadedCatalog);
  } catch {
    target.textContent = tr('pricing.dynamic.prices_error', 'Не удалось загрузить список цен. Попробуйте позже.');
    if (included) included.replaceChildren();
    if (plansTarget) plansTarget.textContent = tr('pricing.dynamic.limits_error', 'Не удалось загрузить лимиты. Попробуйте позже.');
  }
});
