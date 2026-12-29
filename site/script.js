/* ============================================================
   IMPULSE PROJECT — интерактивный лендинг
   ============================================================ */
(function () {
  'use strict';

  var EMAIL = 'hello@impulseproject.by';   // ← адрес для заявок
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ------------ шапка: фон при скролле ------------ */
  var header = $('#siteHeader');
  function onScroll() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ------------ окно продукта: вкладки ------------ */
  var appRoot = $('#appDemo');
  if (appRoot) {
    var tabBtns = $$('[data-app-tab]', appRoot);
    var panels = $$('[data-app-panel]', appRoot);
    var AUTO_MS = 4200;
    var timer = null;
    var userTouched = false;
    var current = 0;

    function showTab(id, focus) {
      tabBtns.forEach(function (b) {
        b.setAttribute('aria-selected', String(b.getAttribute('data-app-tab') === id));
      });
      panels.forEach(function (p) {
        p.classList.toggle('active', p.getAttribute('data-app-panel') === id);
      });
      if (focus) $('[data-app-tab="' + id + '"]', appRoot).focus();
      for (var i = 0; i < tabBtns.length; i++) {
        if (tabBtns[i].getAttribute('data-app-tab') === id) { current = i; break; }
      }
    }

    function nextTab() {
      if (userTouched || document.hidden) return;
      var next = tabBtns[(current + 1) % tabBtns.length];
      showTab(next.getAttribute('data-app-tab'));
    }

    function startAuto() {
      if (reduce || timer) return;
      timer = setInterval(nextTab, AUTO_MS);
    }
    function stopAuto() { clearInterval(timer); timer = null; }

    tabBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        userTouched = true;
        stopAuto();
        showTab(b.getAttribute('data-app-tab'));
      });
      b.addEventListener('keydown', function (e) {
        var idx = tabBtns.indexOf(b);
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); tabBtns[(idx + 1) % tabBtns.length].focus(); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); tabBtns[(idx - 1 + tabBtns.length) % tabBtns.length].focus(); }
      });
    });

    appRoot.addEventListener('mouseenter', stopAuto);
    appRoot.addEventListener('mouseleave', function () { if (!userTouched) startAuto(); });
    appRoot.addEventListener('focusin', stopAuto);
    startAuto();

    /* лёгкий наклон окна за курсором */
    var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fine && !reduce) {
      var appCard = appRoot;
      appCard.addEventListener('mousemove', function (e) {
        var r = appCard.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        appCard.style.transition = 'transform .12s linear';
        appCard.style.transform = 'perspective(1100px) rotateY(' + (x * 4).toFixed(2) + 'deg) rotateX(' + (-y * 4).toFixed(2) + 'deg)';
      });
      appCard.addEventListener('mouseleave', function () {
        appCard.style.transition = 'transform .5s cubic-bezier(.23,1,.32,1)';
        appCard.style.transform = '';
      });
    }
  }

  /* ------------ вкладки «Подробнее о продукте» ------------ */
  var detailWrap = $('#productTabs');
  var detailTabs = $$('[data-detail-tab]');
  var detailPanels = $$('[data-detail-panel]');
  if (detailTabs.length && detailPanels.length) {
    var TAB_FIRST_ID = { features: 'what', help: 'help', how: 'problem', interface: 'interface', calc: 'calc', pricing: 'pricing', faq: 'faq', pilot: 'pilot' };
    var ID_TO_TAB = { what: 'features', help: 'help', problem: 'how', solution: 'how', interface: 'interface', calc: 'calc', pricing: 'pricing', faq: 'faq', pilot: 'pilot' };
    function revealPanel(panel) {
      if (!panel) return;
      $$('[data-reveal]', panel).forEach(function (el) { el.classList.add('in'); });
    }
    function showDetailTab(id, opts) {
      opts = opts || {};
      var found = false;
      detailTabs.forEach(function (b) {
        var on = b.getAttribute('data-detail-tab') === id;
        b.setAttribute('aria-selected', String(on));
        b.setAttribute('tabindex', on ? '0' : '-1');
        if (on) found = true;
      });
      if (!found) return;
      detailPanels.forEach(function (p) {
        var on = p.getAttribute('data-detail-panel') === id;
        p.classList.toggle('active', on);
        if (on) { p.removeAttribute('hidden'); revealPanel(p); } else { p.setAttribute('hidden', ''); }
      });
      if (opts.hash && history.replaceState) history.replaceState(null, '', '#' + (TAB_FIRST_ID[id] || 'what'));
      if (opts.focus) { var btn = $('[data-detail-tab="' + id + '"]'); if (btn) btn.focus(); }
    }
    function tabForHash(hash) { return ID_TO_TAB[String(hash || '').replace(/^#/, '')] || ''; }
    function scrollToAnchor(hash) {
      var el = document.getElementById(String(hash || '').replace(/^#/, ''));
      if (!el) return;
      var go = function () {
        try { el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
        catch (e) { window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 88); }
      };
      window.setTimeout(go, 50);
    }
    function activateFromHash(hash, scroll) {
      var tab = tabForHash(hash);
      if (!tab) return false;
      showDetailTab(tab);
      if (scroll) scrollToAnchor(hash);
      return true;
    }
    detailTabs.forEach(function (b, idx) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-detail-tab');
        showDetailTab(id, { hash: true });
        if (detailWrap) {
          var top = detailWrap.getBoundingClientRect().top + window.scrollY;
          if (window.scrollY > top - 20) window.scrollTo({ top: Math.max(0, top - 84), behavior: reduce ? 'auto' : 'smooth' });
        }
      });
      b.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
        e.preventDefault();
        var n = idx;
        if (e.key === 'ArrowRight') n = (idx + 1) % detailTabs.length;
        if (e.key === 'ArrowLeft') n = (idx - 1 + detailTabs.length) % detailTabs.length;
        if (e.key === 'Home') n = 0;
        if (e.key === 'End') n = detailTabs.length - 1;
        var next = detailTabs[n];
        showDetailTab(next.getAttribute('data-detail-tab'), { hash: true });
        next.focus();
      });
    });
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var href = a.getAttribute('href');
      if (!href || href === '#' || href.length < 2) return;
      var el = document.getElementById(href.slice(1));
      if (!el) return;
      var tab = tabForHash(href);
      if (!tab) return;
      e.preventDefault();
      showDetailTab(tab);
      if (history.pushState) history.pushState(null, '', href);
      scrollToAnchor(href);
    });
    window.addEventListener('hashchange', function () { activateFromHash(location.hash, true); });
    if (!activateFromHash(location.hash, true)) showDetailTab('features');
  }

  /* ------------ свечение карточек за курсором ------------ */
  if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.bcard').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ------------ появление при прокрутке ------------ */
  var reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ------------ калькулятор ------------ */
  var cObj = $('#c_obj'), cCheck = $('#c_check'), cLoss = $('#c_loss'), cPrice = $('#c_price');
  var oLoss = $('#o_loss'), oSave = $('#o_save'), oCost = $('#o_cost'), oNet = $('#o_net'), oRoi = $('#o_roi');
  var vObj = $('#v_obj'), vCheck = $('#v_check'), vLoss = $('#v_loss'), vPrice = $('#v_price');

  function num(v) { var x = parseFloat(v); return isFinite(x) ? x : 0; }
  function fmt(v) { return Math.round(num(v)).toLocaleString('ru-RU').replace(/\u00A0/g, '\u2009') + '\u00A0BYN'; }
  function fmtPlain(v) { return Math.round(num(v)).toLocaleString('ru-RU').replace(/\u00A0/g, '\u2009'); }

  var lastVals = { loss: 0, save: 0, cost: 0, net: 0 };
  function animateTo(el, from, to, formatter) {
    if (reduce) { el.textContent = formatter(to); return; }
    var start = null, dur = 260;
    function step(ts) {
      if (start === null) start = ts;
      var k = Math.max(0, Math.min(1, (ts - start) / dur));
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = formatter(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
      else el.textContent = formatter(to);
    }
    requestAnimationFrame(step);
  }

  function calc() {
    if (!cObj || !oLoss) return;
    var objects = num(cObj.value);
    var check = num(cCheck.value);
    var lossPct = num(cLoss.value) / 100;
    var price = num(cPrice.value);

    var lossYear = objects * check * lossPct;
    var saved = lossYear * 0.5;
    var costYear = price * 12;
    var net = saved - costYear;
    var roi = costYear > 0 ? saved / costYear : 0;

    if (vObj) vObj.textContent = fmtPlain(objects);
    if (vCheck) vCheck.textContent = fmtPlain(check) + '\u00A0BYN';
    if (vLoss) vLoss.textContent = String(lossPct * 100).replace('.', ',') + '%';
    if (vPrice) vPrice.textContent = fmtPlain(price) + '\u00A0BYN';

    animateTo(oLoss, lastVals.loss, lossYear, fmt);
    animateTo(oSave, lastVals.save, saved, fmt);
    animateTo(oCost, lastVals.cost, costYear, fmt);
    animateTo(oNet, lastVals.net, net, fmt);
    oNet.style.color = net >= 0 ? 'var(--ok)' : 'var(--red)';
    lastVals = { loss: lossYear, save: saved, cost: costYear, net: net };

    if (oRoi) {
      if (saved > 0 && roi > 0) {
        oRoi.textContent = 'Система окупается в ' + roi.toFixed(1).replace('.', ',') + ' раза';
      } else {
        oRoi.textContent = 'Задайте параметры, чтобы увидеть окупаемость';
      }
    }
  }

  [cObj, cCheck, cLoss, cPrice].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', calc);
  });

  /* ------------ тарифы: месяц / год ------------ */
  var periodBtns = $$('[data-period]');
  periodBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var period = btn.getAttribute('data-period');
      periodBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      $$('.pv-num').forEach(function (el) {
        var v = el.getAttribute(period === 'year' ? 'data-y' : 'data-m');
        if (v) el.textContent = String(v).replace('.', ',');
      });
      var note = $('#priceNote');
      if (note) {
        note.textContent = period === 'year'
          ? 'Цены указаны за месяц при годовой оплате — скидка 20% уже учтена.'
          : 'Цены за месяц. При годовой оплате — скидка 20%.';
      }
    });
  });

  /* ------------ форма заявки ------------ */
  var form = $('#lead');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var name = (fd.get('name') || '').toString().trim();
      var company = (fd.get('company') || '').toString().trim();
      var contact = (fd.get('contact') || '').toString().trim();
      var scale = (fd.get('scale') || '').toString();
      var note = $('#leadNote');
      var btn = form.querySelector('button[type="submit"]');

      var body = 'Заявка с сайта Impulse Project\n\n' +
        'Имя: ' + name + '\n' +
        'Компания: ' + company + '\n' +
        'Контакт: ' + contact + '\n' +
        'Объектов сейчас: ' + scale + '\n' +
        'Дата: ' + new Date().toLocaleString('ru-RU');

      try {
        var saved = JSON.parse(localStorage.getItem('impulse_leads') || '[]');
        saved.push({ name: name, company: company, contact: contact, scale: scale, at: Date.now() });
        localStorage.setItem('impulse_leads', JSON.stringify(saved));
      } catch (err) { /* приватный режим */ }

      if (btn) btn.disabled = true;

      fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, company: company, contact: contact, scale: scale, source: location.pathname })
      }).then(function (r) {
        if (!r.ok) throw new Error('bad');
        return r.json();
      }).then(function () {
        form.reset();
        if (note) { note.textContent = 'Заявка отправлена. Свяжемся с вами в течение рабочего дня.'; note.classList.add('ok'); }
        if (btn) btn.disabled = false;
      }).catch(function () {
        if (note) note.textContent = 'Открываем почту — останется нажать «Отправить». Если не открылась, напишите на ' + EMAIL;
        if (btn) btn.disabled = false;
        window.location.href = 'mailto:' + EMAIL +
          '?subject=' + encodeURIComponent('Заявка на демо — ' + company) +
          '&body=' + encodeURIComponent(body);
      });
    });
  }

  /* ------------ роли: переключатель ------------ */
  var rolesRoot = $('#roles');
  if (rolesRoot) {
    var roleBtns = $$('.role-btn', rolesRoot);
    var rolePanels = $$('.role-panel', rolesRoot);
    function showRole(id) {
      roleBtns.forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-role') === id)); });
      rolePanels.forEach(function (p) { p.classList.toggle('active', p.getAttribute('data-role-panel') === id); });
    }
    roleBtns.forEach(function (b, idx) {
      b.addEventListener('click', function () { showRole(b.getAttribute('data-role')); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); roleBtns[(idx + 1) % roleBtns.length].focus(); roleBtns[(idx + 1) % roleBtns.length].click(); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); roleBtns[(idx - 1 + roleBtns.length) % roleBtns.length].focus(); roleBtns[(idx - 1 + roleBtns.length) % roleBtns.length].click(); }
      });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showRole(b.getAttribute('data-role')); }
      });
    });
  }

  /* ------------ старт ------------ */
  document.documentElement.classList.add('js');
  calc();
})();
