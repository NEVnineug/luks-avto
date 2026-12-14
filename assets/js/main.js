/* Автошкола «Люкс Авто» — інтерактивність сайту */
(function () {
  'use strict';

  var cfg = window.LUKS_CONFIG || {};
  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  /* ---------- Рік у футері ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Шапка: тінь при скролі ---------- */
  var header = $('[data-header]');
  var onScroll = function () {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Мобільне меню ---------- */
  var burger = $('[data-burger]');
  var menu = $('[data-mobile-menu]');
  function setMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
    burger.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
    menu.hidden = !open;
    body.classList.toggle('has-modal', open);
    if (open) { var first = $('a', menu); if (first) first.focus(); }
  }
  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(menu.hidden); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 1060 && !menu.hidden) setMenu(false); });
  }

  /* ---------- Поява блоків при скролі ---------- */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Маска телефону ---------- */
  // Повертає національний номер у форматі 0XXXXXXXXX (до 10 цифр)
  function phoneDigits(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (!d) return '';
    var rest;
    if (d.indexOf('380') === 0) rest = d.slice(3);       // +380XXXXXXXXX
    else if (d.indexOf('80') === 0) rest = d.slice(2);   // 80XXXXXXXXX
    else if (d.indexOf('38') === 0 && d.length <= 2) rest = '';
    else if (d[0] === '0') rest = d.slice(1);            // 0XXXXXXXXX
    else rest = d;                                       // XXXXXXXXX
    if (rest[0] === '0') rest = rest.slice(1);           // повторний 0 після автопідстановки «+38 (0»
    return ('0' + rest).slice(0, 10);
  }
  function formatPhone(d) {
    if (!d) return '';
    var out = '+38 (' + d.slice(0, 3);
    if (d.length >= 3) out += ') ' + d.slice(3, 6);
    if (d.length > 6) out += '-' + d.slice(6, 8);
    if (d.length > 8) out += '-' + d.slice(8, 10);
    return out;
  }
  $$('[data-phone]').forEach(function (input) {
    var prev = '';
    input.addEventListener('input', function (e) {
      var d = phoneDigits(input.value);
      // при видаленні роздільника (дужки, дефіса) прибираємо й попередню цифру
      if (e.inputType && e.inputType.indexOf('delete') === 0 && d === prev && d.length > 1) d = d.slice(0, -1);
      prev = d;
      input.value = formatPhone(d);
      input.setSelectionRange(input.value.length, input.value.length);
    });
    input.addEventListener('focus', function () {
      if (!input.value) { input.value = '+38 (0'; prev = '0'; }
    });
    input.addEventListener('blur', function () {
      if (phoneDigits(input.value).length <= 1) { input.value = ''; prev = ''; }
    });
  });

  /* ---------- Валідація ---------- */
  function setError(input, msg) {
    var field = input.closest('.field');
    if (!field) return;
    var err = $('.field-error', field);
    field.classList.toggle('is-invalid', !!msg);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) {
      err.textContent = msg || '';
      if (!err.id) err.id = (input.id || 'f' + Math.random().toString(36).slice(2)) + '-err';
      if (msg) input.setAttribute('aria-describedby', err.id); else input.removeAttribute('aria-describedby');
    }
  }
  function validate(form) {
    var firstBad = null;
    $$('input[required], select[required], textarea[required]', form).forEach(function (input) {
      var msg = '';
      var val = input.value.trim();
      if (input.type === 'tel' || input.hasAttribute('data-phone')) {
        if (phoneDigits(val).length !== 10) msg = 'Вкажіть номер повністю: +38 (0XX) XXX-XX-XX';
      } else if (input.type === 'email') {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) msg = 'Перевірте адресу електронної пошти';
      } else if (!val) {
        msg = 'Заповніть, будь ласка, це поле';
      } else if (input.name === 'Ім’я' && val.length < 2) {
        msg = 'Вкажіть ваше ім’я';
      }
      setError(input, msg);
      if (msg && !firstBad) firstBad = input;
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }
  doc.addEventListener('input', function (e) {
    var input = e.target;
    if (input.closest && input.closest('.field.is-invalid')) setError(input, '');
  });

  /* ---------- Відправлення заявок ---------- */
  function formToText(form) {
    var lines = [];
    var files = [];
    var fd = new FormData(form);
    fd.forEach(function (value, key) {
      if (key.charAt(0) === '_') return;
      if (typeof value !== 'string') { if (value && value.name) files.push(value.name); return; }
      if (!value) return;
      lines.push(key + ': ' + value);
    });
    if (files.length) lines.push('Документи: ' + files.join(', ') + ' (надішлю окремо)');
    return 'Заявка з сайту «Люкс Авто»\n' + lines.join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = doc.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    body.appendChild(ta); ta.select();
    try { doc.execCommand('copy'); } catch (e) { /* ignore */ }
    body.removeChild(ta);
  }

  function resultScope(form) {
    var scope = form.closest('.modal-card, .form-card, [data-form-scope]');
    if (scope && $('[data-form-success]', scope)) return { scope: scope, inModal: !!form.closest('dialog') };
    return null;
  }

  function showResult(form, kind, text) {
    var target = resultScope(form);
    var useModal = !target;
    if (useModal) {
      // форма без власного блоку результату (наприклад, у смузі на головній) — показуємо у модальному вікні
      openModal({ resultOnly: true });
      target = { scope: $('#lead-modal .modal-card'), inModal: true };
    }
    var scope = target.scope;
    var ownForm = useModal ? $('form', scope) : form;
    var head = $('.modal-head', scope);
    var success = $('[data-form-success]', scope);
    var fallback = $('[data-form-fallback]', scope);
    ownForm.hidden = true;
    if (head) head.hidden = true;
    $$('.form-card-title, .form-card-sub', scope).forEach(function (el) { el.hidden = true; });
    success.hidden = kind !== 'sent';
    fallback.hidden = kind !== 'fallback';
    var shown = kind === 'sent' ? success : fallback;
    if (kind === 'fallback') {
      $('[data-fallback-text]', fallback).textContent = text;
      var mail = $('[data-fallback-mail]', fallback);
      mail.href = 'mailto:' + (cfg.email || 'luks.avtoshkola@gmail.com') +
        '?subject=' + encodeURIComponent('Заявка з сайту') + '&body=' + encodeURIComponent(text);
      var copyBtn = $('[data-fallback-copy]', fallback);
      copyBtn.onclick = function () {
        copyText(text);
        copyBtn.lastChild.textContent = 'Скопійовано';
      };
      copyText(text);
    }
    if (!useModal && !target.inModal) shown.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    shown.focus({ preventScroll: true });
  }

  function resetScope(scope) {
    if (!scope) return;
    var form = $('form', scope);
    if (form) { form.hidden = false; }
    $$('.modal-head, .form-card-title, .form-card-sub', scope).forEach(function (el) { el.hidden = false; });
    $$('[data-form-success], [data-form-fallback]', scope).forEach(function (el) { el.hidden = true; });
  }

  function submitForm(form) {
    var btn = $('button[type="submit"]', form);
    var label = btn ? $('span', btn) : null;
    var text = formToText(form);
    if (!cfg.formEndpoint) { finish('fallback'); return; }

    var fd = new FormData(form);
    fd.append('Сторінка', location.href);
    Object.keys(cfg.extraFields || {}).forEach(function (k) { fd.append(k, cfg.extraFields[k]); });
    if (btn) { btn.disabled = true; btn.classList.add('is-loading'); }
    var prev = label ? label.textContent : '';
    if (label) label.textContent = 'Надсилаємо…';

    fetch(cfg.formEndpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); finish('sent'); })
      .catch(function () { finish('fallback'); })
      .then(function () {
        if (btn) { btn.disabled = false; btn.classList.remove('is-loading'); }
        if (label) label.textContent = prev;
      });

    function finish(kind) {
      showResult(form, kind, text);
      if (kind === 'sent') {
        form.reset();
        if (window.dataLayer) window.dataLayer.push({ event: 'lead_submit', form: form.getAttribute('data-form-name') || 'lead' });
      }
    }
  }
  // fallback також повертає дані форми — не очищаємо поля, щоб людина могла повернутися

  $$('[data-lead-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(form)) return;
      submitForm(form);
    });
  });

  /* ---------- Модальне вікно заявки ---------- */
  var modal = $('[data-lead-modal]');
  var lastTrigger = null;
  var defaultTitle = modal ? $('[data-modal-title]', modal).textContent : '';

  function openModal(opts) {
    if (!modal) return;
    opts = opts || {};
    var card = $('.modal-card', modal);
    if (!opts.resultOnly) {
      resetScope(card);
      $('[data-modal-title]', modal).textContent = opts.title || defaultTitle;
      var sel = $('[data-program-field]', modal);
      if (sel) {
        sel.selectedIndex = 0;
        if (opts.program) {
          for (var i = 0; i < sel.options.length; i++) {
            if (sel.options[i].value === opts.program) { sel.selectedIndex = i; break; }
          }
        }
      }
      var src = $('[data-source-field]', modal);
      if (src) src.value = opts.source || '';
      $$('.field', modal).forEach(function (f) {
        var inp = $('input, select', f); if (inp) setError(inp, '');
      });
    }
    if (!modal.open) {
      if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
      body.classList.add('has-modal');
    }
    if (!opts.resultOnly) {
      var first = $('input:not([type="hidden"])', modal);
      if (first) setTimeout(function () { first.focus(); }, 60);
    }
  }
  function closeModal(dlg) {
    if (dlg.open) { if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open'); }
  }

  if (modal) {
    doc.addEventListener('click', function (e) {
      var trigger = e.target.closest('[data-modal="lead"]');
      if (!trigger) return;
      e.preventDefault();
      lastTrigger = trigger;
      openModal({
        title: trigger.getAttribute('data-title'),
        program: trigger.getAttribute('data-program'),
        source: trigger.getAttribute('data-source') || trigger.textContent.trim()
      });
    });
    modal.addEventListener('close', function () {
      body.classList.remove('has-modal');
      if (lastTrigger) lastTrigger.focus();
    });
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.closest('[data-close]')) closeModal(modal);
    });
  }

  /* ---------- Галерея / лайтбокс ---------- */
  var lb = $('[data-lightbox]');
  var lbItems = [];
  var lbIndex = 0;
  var lbTrigger = null;
  function lbShow(i) {
    lbIndex = (i + lbItems.length) % lbItems.length;
    var it = lbItems[lbIndex];
    var img = $('[data-lb-img]', lb);
    img.src = it.getAttribute('data-full');
    img.alt = it.getAttribute('data-alt') || '';
    $('[data-lb-caption]', lb).textContent = (it.getAttribute('data-alt') || '') + ' · ' + (lbIndex + 1) + ' / ' + lbItems.length;
  }
  if (lb) {
    doc.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-full]');
      if (!btn) return;
      var gallery = btn.closest('[data-gallery]');
      lbItems = gallery ? $$('[data-full]', gallery) : [btn];
      lbTrigger = btn;
      lbShow(lbItems.indexOf(btn));
      lb.showModal();
      body.classList.add('has-modal');
    });
    $('[data-lb-prev]', lb).addEventListener('click', function () { lbShow(lbIndex - 1); });
    $('[data-lb-next]', lb).addEventListener('click', function () { lbShow(lbIndex + 1); });
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.closest('[data-close]')) closeModal(lb);
    });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') lbShow(lbIndex - 1);
      if (e.key === 'ArrowRight') lbShow(lbIndex + 1);
    });
    lb.addEventListener('close', function () {
      body.classList.remove('has-modal');
      if (lbTrigger) lbTrigger.focus();
    });
    var touchX = null;
    lb.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) lbShow(lbIndex + (dx < 0 ? 1 : -1));
      touchX = null;
    });
  }

  /* ---------- Завантаження файлів (онлайн-запис) ---------- */
  $$('[data-dropzone]').forEach(function (zone) {
    var input = $('input[type="file"]', zone);
    var list = $('[data-file-list]', zone.parentNode);
    ['dragenter', 'dragover'].forEach(function (ev) { zone.addEventListener(ev, function () { zone.classList.add('is-over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { zone.addEventListener(ev, function () { zone.classList.remove('is-over'); }); });
    input.addEventListener('change', function () {
      list.innerHTML = '';
      var tooBig = false;
      Array.prototype.forEach.call(input.files, function (f) {
        if (f.size > 10 * 1024 * 1024) tooBig = true;
        var li = doc.createElement('li');
        li.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>';
        li.appendChild(doc.createTextNode(f.name + ' · ' + Math.max(1, Math.round(f.size / 1024)) + ' КБ'));
        list.appendChild(li);
      });
      if (tooBig) {
        var warn = doc.createElement('li');
        warn.style.color = 'var(--danger)';
        warn.textContent = 'Деякі файли більші за 10 МБ — надішліть їх, будь ласка, у месенджер.';
        list.appendChild(warn);
      }
    });
  });

  /* ---------- Карти: завантаження за кліком ---------- */
  $$('[data-map]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var wrap = btn.closest('.branch-map');
      var iframe = doc.createElement('iframe');
      iframe.src = 'https://www.google.com/maps?q=' + encodeURIComponent(btn.getAttribute('data-map')) + '&output=embed';
      iframe.title = 'Карта: ' + btn.getAttribute('data-map');
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      wrap.appendChild(iframe);
      btn.parentNode.remove();
    });
  });

  /* ---------- Мобільна панель: ховаємо над формами ---------- */
  var bar = $('.mobile-bar');
  var formZones = $$('.form-card, .enrol-form, .site-footer');
  if (bar && formZones.length && 'IntersectionObserver' in window) {
    var visible = new Set();
    var barIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) visible.add(en.target); else visible.delete(en.target); });
      bar.classList.toggle('is-hidden', visible.size > 0);
    }, { threshold: 0.15 });
    formZones.forEach(function (z) { barIo.observe(z); });
  }
})();
