// Small progressive enhancements; every page works without this file.
(function () {
  // Confirm before submitting forms (or buttons) marked with data-confirm.
  document.addEventListener('submit', function (e) {
    var btn = e.submitter;
    var msg = (btn && btn.getAttribute('data-confirm-btn')) || e.target.getAttribute('data-confirm');
    if (msg && !window.confirm(msg)) e.preventDefault();
  });

  // Select the whole API key on focus; copy button.
  document.querySelectorAll('[data-select-on-focus]').forEach(function (el) {
    el.addEventListener('focus', function () { el.select(); });
  });
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = document.getElementById(btn.getAttribute('data-copy'));
      if (!input) return;
      input.select();
      var done = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy'; }, 2000); };
      if (navigator.clipboard) navigator.clipboard.writeText(input.value).then(done, function () { document.execCommand('copy'); done(); });
      else { document.execCommand('copy'); done(); }
    });
  });

  // Sidebar drawer on small screens.
  var menuBtn = document.querySelector('.menu-btn');
  var sidebar = document.getElementById('sidebar');
  var scrim = document.querySelector('.scrim');
  function setMenu(open) {
    if (!sidebar) return;
    sidebar.classList.toggle('open', open);
    if (scrim) scrim.hidden = !open;
    if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!sidebar.classList.contains('open')); });
  if (scrim) scrim.addEventListener('click', function () { setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // Chart tooltips: one tooltip element, shown on hover and keyboard focus. Text is set with textContent.
  var tip = null;
  function showTip(el) {
    var text = el.getAttribute('data-tip');
    if (!text) return;
    if (!tip) { tip = document.createElement('div'); tip.className = 'tooltip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
    tip.textContent = text;
    var r = el.getBoundingClientRect();
    tip.style.left = (r.left + r.width / 2) + 'px';
    tip.style.top = (r.top - 8) + 'px';
    tip.hidden = false;
  }
  function hideTip() { if (tip) tip.hidden = true; }
  document.querySelectorAll('[data-tip]').forEach(function (el) {
    el.addEventListener('mouseenter', function () { showTip(el); });
    el.addEventListener('focus', function () { showTip(el); });
    el.addEventListener('mouseleave', hideTip);
    el.addEventListener('blur', hideTip);
  });
  window.addEventListener('scroll', hideTip, { passive: true });

  // "Rows per page" selects: each option's value is the URL to open.
  document.querySelectorAll('[data-nav-select]').forEach(function (sel) {
    sel.addEventListener('change', function () { if (sel.value) window.location.href = sel.value; });
  });

  // Close open dropdowns when clicking elsewhere or pressing Escape.
  document.addEventListener('click', function (e) {
    document.querySelectorAll('details.dd[open]').forEach(function (d) { if (!d.contains(e.target)) d.open = false; });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') document.querySelectorAll('details.dd[open]').forEach(function (d) { d.open = false; });
  });

  // ---------- live notifications for new website bookings ----------
  var bell = document.querySelector('[data-notif]');
  if (!bell) return;
  var counts = document.querySelectorAll('[data-notif-count]');
  var list = bell.querySelector('[data-notif-list]');
  var toasts = document.querySelector('[data-toasts]');
  var csrf = bell.getAttribute('data-csrf');
  var baseTitle = document.title.replace(/^\(\d+\+?\) /, '');
  var latestId = null, timer = null, lastItems = [];
  var POLL_MS = 20000;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function icon(id) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg'); svg.setAttribute('class', 'i');
    var use = document.createElementNS(ns, 'use'); use.setAttribute('href', '#' + id); svg.appendChild(use);
    return svg;
  }

  function setCount(n) {
    var label = n > 99 ? '99+' : String(n);
    counts.forEach(function (c) {
      var grew = !c.hidden && +c.textContent < n;
      c.textContent = label; c.hidden = n === 0;
      if (grew && c.classList.contains('bell-count')) { c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse'); }
    });
    document.title = (n ? '(' + label + ') ' : '') + baseTitle;
  }

  function render(items) {
    lastItems = items;
    list.textContent = '';
    if (!items.length) { list.appendChild(el('p', 'muted notif-empty', 'No website bookings yet.')); return; }
    items.forEach(function (it) {
      var a = el('a', 'notif-item' + (it.unread ? ' unread' : '')); a.href = it.url;
      a.appendChild(el('span', 'avatar', it.initials));
      var t = el('span', 't');
      t.appendChild(el('b', null, it.name));
      t.appendChild(el('small', null, it.when + ' · ' + it.centre));
      t.appendChild(el('span', 'ago', 'Booked ' + it.created));
      a.appendChild(t);
      a.appendChild(it.unread ? el('span', 'unread-dot') : el('span'));
      list.appendChild(a);
    });
  }

  function chime() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
      var ctx = chime.ctx || (chime.ctx = new Ctx());
      [880, 1175].forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime + i * 0.16;
        o.frequency.value = f; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
        o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + 0.4);
      });
    } catch (_) {}
  }

  function announce(it) {
    if (toasts) {
      var pop = el('div', 'pop'); pop.setAttribute('role', 'status');
      var ic = el('span', 'pop-icon'); ic.appendChild(icon('i-bell')); pop.appendChild(ic);
      var body = el('div', 'pop-body');
      body.appendChild(el('b', null, 'New appointment from the website'));
      body.appendChild(el('span', null, it.name));
      body.appendChild(el('small', null, it.when + ' · ' + it.centre));
      var open = el('a', null, 'Open booking →'); open.href = it.url; body.appendChild(open);
      pop.appendChild(body);
      var x = el('button', 'icon-btn'); x.type = 'button'; x.setAttribute('aria-label', 'Dismiss'); x.appendChild(icon('i-x'));
      x.addEventListener('click', function () { pop.remove(); });
      pop.appendChild(x);
      toasts.appendChild(pop);
      setTimeout(function () { pop.remove(); }, 15000);
    }
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        var n = new Notification('New appointment: ' + it.name, { body: it.when + ' · ' + it.centre, tag: 'odc-' + it.id });
        n.onclick = function () { window.focus(); window.location.href = it.url; };
      } catch (_) {}
    }
  }

  function poll() {
    var url = '/admin/notifications.json' + (latestId !== null ? '?after=' + latestId : '');
    fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(function (r) {
        var json = (r.headers.get('content-type') || '').indexOf('application/json') > -1;
        if (!r.ok || !json) throw new Error('logged out');
        return r.json();
      })
      .then(function (j) {
        setCount(j.unread);
        if (bell.open || list.getAttribute('data-loaded')) render(j.items);
        if (latestId !== null && j['new'] && j['new'].length) { j['new'].forEach(announce); chime(); }
        latestId = j.latest_id;
      })
      .catch(function () { if (timer) { clearInterval(timer); timer = null; } });
  }

  bell.addEventListener('toggle', function () {
    if (bell.open) { list.setAttribute('data-loaded', '1'); render(lastItems); poll(); }
  });

  bell.querySelector('[data-notif-read]').addEventListener('submit', function (e) {
    e.preventDefault();
    var body = new URLSearchParams(); body.append('_csrf', csrf);
    fetch('/admin/notifications/read', { method: 'POST', body: body, credentials: 'same-origin' })
      .then(function () { setCount(0); render(lastItems.map(function (it) { it.unread = false; return it; })); })
      .catch(function () {});
  });

  // Desktop alerts need the user's permission once.
  document.querySelectorAll('[data-desktop-alerts]').forEach(function (b) {
    if (!('Notification' in window) || Notification.permission !== 'default') return;
    b.hidden = false;
    b.addEventListener('click', function () {
      Notification.requestPermission().then(function (p) {
        document.querySelectorAll('[data-desktop-alerts]').forEach(function (x) { x.hidden = true; });
        if (p === 'granted') new Notification('Desktop alerts are on', { body: 'You will be alerted when a patient books on the website.' });
      });
    });
  });

  poll();
  timer = setInterval(poll, POLL_MS);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && timer) poll(); });
})();
