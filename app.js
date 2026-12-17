/* ==========================================================================
   app.js — interactions
   1) header / progress / active nav   2) scroll-linked background motion
   3) reveal + count-up                4) pointer tilt & spotlight
   5) project modal + lightbox         6) refund simulator
   7) career accordion / archive tabs  8) copy to clipboard + toast
   ========================================================================== */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var fmt = function (n) { return Math.round(n).toLocaleString('ko-KR'); };

  /* ─────────────── 1. header · progress · active nav ─────────────── */
  var head = $('#head');
  var progressBar = $('.progress i');
  var navLinks = $$('.nav a');
  var sections = navLinks.map(function (a) { return document.getElementById(a.getAttribute('data-nav')); }).filter(Boolean);

  var deco = $('#bgDeco');
  var heroEl = document.querySelector('.hero');
  var scrollY = 0, ticking = false;

  function onFrame() {
    ticking = false;
    if (head) head.classList.toggle('is-scrolled', scrollY > 24);
    if (deco) deco.style.setProperty('--sy', scrollY.toFixed(1));
    if (heroEl) heroEl.style.setProperty('--hsy', Math.min(scrollY, 1100).toFixed(0));
    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.width = (max > 0 ? Math.min(100, (scrollY / max) * 100) : 0) + '%';
    }
  }
  function requestTick() {
    scrollY = window.scrollY || document.documentElement.scrollTop;
    if (!ticking) { ticking = true; requestAnimationFrame(onFrame); }
  }
  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick, { passive: true });
  requestTick();

  if ('IntersectionObserver' in window) {
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('data-nav') === e.target.id);
        });
      });
    }, { rootMargin: '-46% 0px -50% 0px' });
    sections.forEach(function (s) { navIO.observe(s); });
  }

  /* drawer */
  var burger = $('#burger'), drawer = $('#drawer');
  function closeDrawer() {
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', '메뉴 열기');
  }
  if (burger && drawer) {
    burger.addEventListener('click', function () {
      var open = drawer.hidden;
      drawer.hidden = !open;
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', closeDrawer); });
  }

  /* smooth anchor with header offset */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var target = document.querySelector(id);
      if (!target) return;
      ev.preventDefault();
      closeDrawer();
      var top = target.getBoundingClientRect().top + window.scrollY - (id === '#top' ? 0 : (head ? head.offsetHeight + 10 : 74));
      window.scrollTo({ top: top, behavior: reduced ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  /* ─────────────── 2. pointer motion : glow · hero spotlight · tilt ─────────────── */
  var glow = $('#cursorGlow');
  var pointer = { x: window.innerWidth * 0.72, y: window.innerHeight * 0.28 };
  var glowPos = { x: pointer.x, y: pointer.y };

  if (finePointer && !reduced && glow) {
    document.body.classList.add('has-pointer');
    window.addEventListener('pointermove', function (e) {
      pointer.x = e.clientX; pointer.y = e.clientY;
    }, { passive: true });

    (function loop() {
      glowPos.x += (pointer.x - glowPos.x) * 0.08;
      glowPos.y += (pointer.y - glowPos.y) * 0.08;
      glow.style.transform = 'translate3d(' + glowPos.x.toFixed(1) + 'px,' + glowPos.y.toFixed(1) + 'px,0)';
      requestAnimationFrame(loop);
    })();
  }

  var hero = $('.hero');
  if (hero && finePointer && !reduced) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(2) + '%');
      hero.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 100).toFixed(2) + '%');
    }, { passive: true });
  }

  function bindTilt(el, max, vars) {
    if (!el || !finePointer || reduced) return;
    var raf = 0;
    el.addEventListener('pointermove', function (e) {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        el.style.transition = 'transform .14s linear, border-color .4s, box-shadow .6s';
        el.style.setProperty(vars.ry, ((px - 0.5) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty(vars.rx, (-(py - 0.5) * max * 2).toFixed(2) + 'deg');
        if (vars.cx) {
          el.style.setProperty(vars.cx, (px * 100).toFixed(1) + '%');
          el.style.setProperty(vars.cy, (py * 100).toFixed(1) + '%');
        }
      });
    }, { passive: true });
    el.addEventListener('pointerleave', function () {
      el.style.transition = '';
      el.style.setProperty(vars.ry, '0deg');
      el.style.setProperty(vars.rx, '0deg');
      if (vars.cx) { el.style.setProperty(vars.cx, '50%'); el.style.setProperty(vars.cy, '50%'); }
    });
  }
  bindTilt($('.portrait'), 4.5, { rx: '--tiltX', ry: '--tiltY' });
  $$('.pcard').forEach(function (card) { bindTilt(card, 3, { rx: '--rx', ry: '--ry', cx: '--cx', cy: '--cy' }); });
  $$('.card:not(.pcard)').forEach(function (card) { bindTilt(card, 0.9, { rx: '--rx', ry: '--ry', cx: '--cx', cy: '--cy' }); });

  /* ─────────────── 3. reveal on scroll + count-up ─────────────── */
  var reveals = $$('.reveal, .timeline');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;
    if (reduced) { el.textContent = fmt(target); return; }
    var dur = 1500, start = null;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * eased);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = fmt(target);
    }
    requestAnimationFrame(step);
  }
  var stats = $('#stats');
  if (stats) {
    var runStats = function () { $$('[data-count]', stats).forEach(countUp); };
    if ('IntersectionObserver' in window) {
      var sIO = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { runStats(); sIO.disconnect(); }
      }, { threshold: 0.3 });
      sIO.observe(stats);
    } else { runStats(); }
  }

  /* ─────────────── 4. project modal ─────────────── */
  var modal = $('#modal');
  var modalBody = $('#modalBody');
  var modalClose = $('#modalClose');
  var lastFocus = null;
  var barData = [['경기', 1887002], ['서울', 1281945], ['인천', 413838], ['부산', 335873], ['대구', 194989],
                 ['광주', 147217], ['대전', 124336], ['울산', 59214], ['강원', 34294], ['세종', 23809]];

  function renderBars(scope) {
    var host = $('#bars', scope);
    if (!host || host.dataset.done) return;
    host.dataset.done = '1';
    var max = barData[0][1];
    barData.forEach(function (row) {
      var el = document.createElement('div');
      el.className = 'brow';
      el.innerHTML = '<span>' + row[0] + '</span><div class="btrack"><i class="bfill"></i></div><b>' + fmt(row[1]) + '</b>';
      host.appendChild(el);
    });
    requestAnimationFrame(function () {
      $$('.bfill', host).forEach(function (f, i) {
        f.style.width = Math.max(3, (barData[i][1] / max) * 100).toFixed(1) + '%';
        f.style.transitionDelay = (i * 45) + 'ms';
      });
    });
  }

  function openModal(card) {
    var tpl = card.querySelector('template.pmodal');
    if (!tpl || !modal) return;
    lastFocus = document.activeElement;
    modalBody.innerHTML = '';
    modalBody.scrollTop = 0;
    modalBody.appendChild(tpl.content.cloneNode(true));
    var h2 = modalBody.querySelector('.m-head h2');
    if (h2) h2.id = 'modalTitle';
    renderBars(modalBody);
    bindGallery(modalBody);
    modal.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(function () { modal.classList.add('is-open'); });
    modalClose.focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    document.documentElement.style.overflow = '';
    modalBody.scrollTop = 0;
    setTimeout(function () {
      modal.hidden = true;
      modalBody.innerHTML = '';
    }, 380);
    if (lastFocus) lastFocus.focus();
  }

  $$('.pcard').forEach(function (card) {
    card.addEventListener('click', function () { openModal(card); });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); openModal(card); }
    });
  });
  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-close')) closeModal();
    });
  }

  /* ─────────────── 5. lightbox ─────────────── */
  var lb = $('#lb'), lbImg = $('#lbImg'), lbCap = $('#lbCap'), lbPrev = $('#lbPrev'), lbNext = $('#lbNext');
  var gallery = [], galIndex = 0;

  function bindGallery(scope) {
    var items = $$('.gal-item', scope);
    gallery = items.map(function (fig) {
      var img = fig.querySelector('img');
      var cap = fig.querySelector('figcaption');
      return { src: img.getAttribute('src'), alt: img.getAttribute('alt') || '', cap: cap ? cap.innerHTML : '' };
    });
    items.forEach(function (fig, i) {
      fig.addEventListener('click', function () { openLB(i); });
    });
  }

  function openLB(i) {
    if (!gallery.length || !lb) return;
    galIndex = (i + gallery.length) % gallery.length;
    var item = gallery[galIndex];
    lbImg.src = item.src;
    lbImg.alt = item.alt;
    lbCap.innerHTML = item.cap;
    lb.hidden = false;
    if (lbPrev) lbPrev.style.display = gallery.length > 1 ? '' : 'none';
    if (lbNext) lbNext.style.display = gallery.length > 1 ? '' : 'none';
    document.documentElement.style.overflow = 'hidden';
    $('#lbClose').focus();
  }
  function closeLB() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    lbImg.src = '';
    document.documentElement.style.overflow = modal && !modal.hidden ? 'hidden' : '';
  }
  function stepLB(d) { if (!lb.hidden) openLB(galIndex + d); }

  if ($('#lbClose')) $('#lbClose').addEventListener('click', closeLB);
  if (lbPrev) lbPrev.addEventListener('click', function () { stepLB(-1); });
  if (lbNext) lbNext.addEventListener('click', function () { stepLB(1); });
  if (lb) lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });

  /* focus trap + keys */
  function trapFocus(container, e) {
    var f = $$('a[href], button:not([disabled]), select, input, [tabindex]:not([tabindex="-1"])', container)
      .filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  document.addEventListener('keydown', function (e) {
    if (!lb.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeLB(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepLB(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepLB(1); }
      else if (e.key === 'Tab') trapFocus(lb, e);
      return;
    }
    if (modal && !modal.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
      else if (e.key === 'Tab') trapFocus(modal, e);
      return;
    }
    if (e.key === 'Escape') closeDrawer();
  });

  /* ─────────────── 6. refund simulator ─────────────── */
  var RATES = { general: 20, teen: 30, youth: 30, two: 30, senior: 30, three: 50, low: 53.3 };
  var TIER = { general: 'general', teen: 'youth', youth: 'youth', two: 'other', senior: 'other', three: 'other', low: 'other' };
  /* 정액권 금액 [일반형, 플러스형] — 모두의카드 환급 기준표 (단위 원) */
  var PASS = {
    metro:    { general: [62000, 100000], youth: [55000, 90000], other: [45000, 80000] },
    local:    { general: [55000, 95000],  youth: [50000, 85000], other: [40000, 75000] },
    priority: { general: [50000, 90000],  youth: [45000, 80000], other: [35000, 70000] },
    special:  { general: [45000, 85000],  youth: [40000, 75000], other: [30000, 65000] }
  };
  var NAMES = { basic: '기본형', general: '일반형', plus: '플러스형' };

  var groupsEl = $('#groups'), amountEl = $('#amount'), localEl = $('#local'), regionEl = $('#region');
  var state = { group: 'general', region: 'metro' };

  function setRangeFill(input) {
    var min = +input.min || 0, max = +input.max || 100;
    input.style.setProperty('--p', (((+input.value - min) / (max - min)) * 100).toFixed(1) + '%');
  }

  function compute() {
    if (!amountEl) return;
    var amount = +amountEl.value;
    var local = +localEl.value;
    var rate = RATES[state.group];
    var pass = PASS[state.region][TIER[state.group]];
    var basic = Math.floor(amount * rate / 100);
    var general = Math.max(0, amount - pass[0]);
    var plus = Math.max(0, amount - pass[1]);
    var vals = [basic, general, plus];
    var keys = ['basic', 'general', 'plus'];
    var winIdx = 0;
    for (var i = 1; i < vals.length; i++) { if (vals[i] > vals[winIdx]) winIdx = i; }
    var maxVal = vals[winIdx];
    var total = maxVal + local;
    var top = Math.max.apply(null, vals) || 1;

    $('#amountOut').textContent = fmt(amount);
    $('#localOut').textContent = fmt(local);
    $('#rateTag').innerHTML = '기본형 환급률 <b>' + rate + '%</b>';
    $('#basicFormula').textContent = '(' + fmt(amount) + ' × ' + rate + '%)';
    $('#passGeneral').textContent = fmt(pass[0]);
    $('#passPlus').textContent = fmt(pass[1]);
    $('#valBasic').textContent = fmt(basic);
    $('#valGeneral').textContent = fmt(general);
    $('#valPlus').textContent = fmt(plus);
    $('#valMax').innerHTML = fmt(maxVal) + '<i>원</i>';
    $('#maxName').textContent = NAMES[keys[winIdx]];
    $('#valLocal').innerHTML = fmt(local) + '<i>원</i>';
    $('#valTotal').innerHTML = fmt(total) + '<i>원</i>';

    keys.forEach(function (k, i) {
      var card = document.querySelector('.method[data-m="' + k + '"]');
      if (!card) return;
      card.classList.toggle('is-win', i === winIdx);
      card.classList.toggle('is-out', i !== winIdx && vals[i] === 0);
      var tr = $('#track' + k.charAt(0).toUpperCase() + k.slice(1));
      if (tr) tr.style.width = Math.max(vals[i] > 0 ? 4 : 0, (vals[i] / top) * 100) + '%';
    });

    var total2 = fmt(total);
    var note = $('#simNote');
    if (maxVal === 0) {
      note.innerHTML = '이용금액이 정액권 금액보다 적어 정액형은 환급 대상이 아닙니다. 이 조건에서는 지급액이 <b>0원</b>입니다.';
    } else if (vals.filter(function (v) { return v === maxVal; }).length > 1) {
      note.innerHTML = '세 방식 중 가장 큰 금액 <b>' + fmt(maxVal) + '원</b>(' + NAMES[keys[winIdx]] + ')이 자동 채택됩니다. 지자체 추가 환급금까지 더해 최종 <b>' + total2 + '원</b>입니다.';
    } else {
      note.innerHTML = '세 방식 중 가장 큰 금액 <b>' + fmt(maxVal) + '원</b>(' + NAMES[keys[winIdx]] + ')이 자동 채택됩니다. 지자체 추가 환급금까지 더해 최종 <b>' + total2 + '원</b>입니다.';
    }
    setRangeFill(amountEl);
    setRangeFill(localEl);
  }

  if (amountEl) {
    $$('.pill', groupsEl).forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.classList.contains('is-on') ? 'true' : 'false');
      btn.addEventListener('click', function () {
        $$('.pill', groupsEl).forEach(function (b) {
          b.classList.remove('is-on');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('is-on');
        btn.setAttribute('aria-pressed', 'true');
        state.group = btn.getAttribute('data-group');
        compute();
      });
    });
    if (regionEl) {
      regionEl.addEventListener('change', function () { state.region = regionEl.value; compute(); });
    }
    amountEl.addEventListener('input', compute);
    localEl.addEventListener('input', compute);
    compute();
  }

  /* ─────────────── 7. accordion · tabs ─────────────── */
  $$('.acc-item').forEach(function (item) {
    var btn = $('.acc-head', item);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var isOpen = item.classList.contains('is-open');
      $$('.acc-item').forEach(function (o) {
        o.classList.remove('is-open');
        var b = $('.acc-head', o);
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  var tabs = $$('.tabs [role="tab"]');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) {
        t.classList.remove('is-on');
        t.setAttribute('aria-selected', 'false');
        var p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) p.classList.remove('is-on');
      });
      tab.classList.add('is-on');
      tab.setAttribute('aria-selected', 'true');
      var pane = document.getElementById(tab.getAttribute('aria-controls'));
      if (pane) pane.classList.add('is-on');
    });
  });

  /* ─────────────── 8. toast · copy ─────────────── */
  var toast = $('#toast'), toastTimer = 0;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); resolve(); } catch (err) { reject(err); }
      document.body.removeChild(ta);
    });
  }

  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      copyText(text).then(function () {
        showToast(text + ' 복사했습니다');
      }).catch(function () {
        showToast('복사가 막혀 있습니다 · ' + text);
      });
    });
  });

  /* keep the year copy fresh on the footer line */
  var foot = $('.foot span');
  if (foot && new Date().getFullYear() > 2026) { /* no-op: portfolio is dated 2026.12 */ }
})();
