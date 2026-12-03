(function () {
  'use strict';
  function initializeAuth() {

  const tr = (key, source) => { const full = `auth.runtime.${key}`; const value = window.SynergyPortalLanguage?.t?.(full); return value && value !== full ? value : source; };
  const A = window.SYNERGY_ACCOUNT;
  const $ = (selector) => document.querySelector(selector);
  const params = new URLSearchParams(location.search);
  const next = A.safeNext(params.get('next') || '/synergy.github.io/synergychain/welcome.html');
  const notice = $('#notice');
  const forms = {
    register: $('#register-form'),
    login: $('#login-form'),
    'login-2fa': $('#login-2fa-form'),
    reset: $('#reset-form'),
  };
  const registerButton = forms.register.querySelector('[type=submit]');
  const resendButton = $('[data-action=resend]');
  const passwordToggle = $('[data-action=toggle-password]');
  const unavailableMessage = tr('registration.unavailable', 'Регистрация временно недоступна: почтовый сервис ещё подключается. Вход для существующих аккаунтов работает.');
  let registrationAvailable = null;

  registerButton.disabled = true;
  resendButton.disabled = true;

  if (passwordToggle) passwordToggle.onclick = () => {
    const input = $('#login-password');
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    passwordToggle.textContent = visible ? tr('password.hide', 'Скрыть пароль') : tr('password.show', 'Показать пароль');
    passwordToggle.setAttribute('aria-pressed', String(visible));
    input.focus();
  };

  function show(message, error = false) {
    notice.textContent = message;
    notice.className = message ? 'show' + (error ? ' error' : '') : '';
  }

  function tab(name) {
    Object.entries(forms).forEach(([key, form]) => {
      form.hidden = key !== name;
    });
    document.querySelectorAll('[data-tab]').forEach((item) => {
      item.classList.toggle('active', item.dataset.tab === (name === 'login-2fa' ? 'login' : name));
    });
    if (name === 'register' && registrationAvailable === false) show(unavailableMessage, true);
    if (name !== 'register' && notice.textContent === unavailableMessage) show('');
  }

  function setRegistrationAvailable(available) {
    registrationAvailable = available;
    registerButton.disabled = !available;
    resendButton.disabled = !available;
    if (available && notice.textContent === unavailableMessage) show('');
    if (!available && !forms.register.hidden) show(unavailableMessage, true);
  }

  async function submit(form, path, payload, done) {
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    try {
      const result = await A.request(path, {method: 'POST', body: JSON.stringify(payload)});
      done(result);
    } catch (error) {
      show(error.message, true);
    } finally {
      button.disabled = form === forms.register ? !registrationAvailable : false;
    }
  }

  document.querySelectorAll('[data-tab]').forEach((item) => {
    item.onclick = () => tab(item.dataset.tab);
  });

  forms.register.onsubmit = (event) => {
    event.preventDefault();
    if (registrationAvailable !== true) return show(
      registrationAvailable === null ? tr('registration.checking', 'Проверяем доступность регистрации. Повторите через секунду.') : unavailableMessage,
      true
    );
    const form = event.currentTarget;
    const data = new FormData(form);
    A.sendEvent('registration_submitted', 'portal');
    submit(form, '/synergy.github.io/synergychain/api/v1/customer/register', {
      name: data.get('name'),
      email: data.get('email'),
      password: data.get('password'),
      terms_accepted: data.get('terms_accepted') === 'on',
    }, () => {
      show(tr('registration.emailSent', 'Письмо отправлено. Откройте его и подтвердите адрес — только после этого начнутся 7 дней.'));
      form.reset();
    });
  };

  forms.login.onsubmit = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    submit(event.currentTarget, '/synergy.github.io/synergychain/api/v1/customer/login', {
      email: data.get('email'),
      password: data.get('password'),
    }, (result) => {
      if (result.requires_2fa && result.challenge_id) {
        forms['login-2fa'].elements.challenge_id.value = result.challenge_id;
        tab('login-2fa');
        show(tr('login.checkEmailForCode', 'Проверьте почту и введите одноразовый код.'));
        forms['login-2fa'].elements.code.focus();
        return;
      }
      A.sendEvent('login', 'portal');
      location.assign(next);
    });
  };

  forms['login-2fa'].onsubmit = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    submit(event.currentTarget, '/synergy.github.io/synergychain/api/v1/customer/login/verify', {
      challenge_id: data.get('challenge_id'), code: data.get('code'),
    }, () => {
      A.sendEvent('login', 'portal');
      location.assign(next);
    });
  };
  $('[data-action=back-to-login]').onclick = () => { tab('login'); show(''); };

  resendButton.onclick = () => {
    if (!registrationAvailable) return show(unavailableMessage, true);
    const email = forms.register.elements.email.value;
    if (!email) return show(tr('email.required', 'Сначала укажите почту.'), true);
    submit(forms.register, '/synergy.github.io/synergychain/api/v1/customer/resend', {email}, () => {
      show(tr('registration.resendSent', 'Если адрес ожидает подтверждения, новое письмо отправлено.'));
    });
  };

  $('[data-action=forgot]').onclick = () => {
    const email = forms.login.elements.email.value;
    if (!email) return show(tr('email.required', 'Сначала укажите почту.'), true);
    submit(forms.login, '/synergy.github.io/synergychain/api/v1/customer/forgot-password', {email}, () => {
      show(tr('password.resetSent', 'Если аккаунт существует, письмо для восстановления отправлено.'));
    });
  };

  forms.reset.onsubmit = (event) => {
    event.preventDefault();
    submit(event.currentTarget, '/synergy.github.io/synergychain/api/v1/customer/reset-password', {
      token: params.get('token') || '',
      password: new FormData(event.currentTarget).get('password'),
    }, () => {
      show(tr('password.changed', 'Пароль изменён. Теперь войдите.'));
      history.replaceState({}, '', `/auth/?next=${encodeURIComponent(next)}`);
      tab('login');
    });
  };

  if (params.get('mode') === 'reset' && params.get('token')) tab('reset');
  else tab(params.get('mode') === 'login' ? 'login' : 'register');
  if (params.get('logged_out') === '1') show(tr('session.loggedOut', 'Вы вышли из единого аккаунта.'));

  A.request('/synergy.github.io/synergychain/api/v1/customer/config')
    .then((config) => setRegistrationAvailable(config.registration_available === true))
    .catch(() => setRegistrationAvailable(false));
  A.request('/synergy.github.io/synergychain/api/v1/customer/session')
    .then((session) => {
      if (session.authenticated && !params.get('mode')) location.assign(next);
    })
    .catch(() => {});
  A.sendEvent('registration_started', 'portal');


  }
  const languageReady = window.SynergyPortalLanguage?.ready?.();
  if (languageReady) languageReady.then(initializeAuth); else initializeAuth();
})();
