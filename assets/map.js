/* Paris by night: a small pan-and-zoom map. No library, no tracking. */
(function () {
  'use strict';
  var root = document.getElementById('pm'); if (!root) return;
  var D = JSON.parse(document.getElementById('pm-data').textContent);
  var W = 2440, H = 1776, T = 1024 / 3, TILES = D.tiles, UP = D.up || '';
  var view = root.querySelector('.pm-view'), world = root.querySelector('.pm-world'), layer = root.querySelector('.pm-lights');
  var panel = root.querySelector('.pm-p'), rail = root.querySelector('.pm-r'), eb = [].slice.call(root.querySelectorAll('.pm-e button'));
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var s = 1, x = 0, y = 0, vw = 0, vh = 0, min = .3, MAX = 3.4, era = '', cur = -1, raf = 0, loaded = {}, moved = false;
  var els = [];
  function both(a) { return '<span data-l="en">' + a[0] + '</span><span data-l="fr">' + a[1] + '</span>'; }

  D.places.forEach(function (p, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'lt' + (p.far ? ' far' : ''); b.id = 'l-' + p.id;
    b.innerHTML = '<i></i><b>' + (p.m || both(p.n)) + (p.km ? '<small>' + p.km + ' km</small>' : '') + '</b>';
    b.addEventListener('click', function () { if (!moved) open(i, true); });
    b.addEventListener('focus', function () { if (b.matches(':focus-visible')) reveal(p); });
    layer.appendChild(b); els.push(b);
  });

  function mobile() { return vw <= 760; }
  function pad() {               // room taken by the title, the rail and the open panel
    var o = panel.classList.contains('open');
    return mobile() ? { l: 26, r: 26, t: 96, b: o ? panel.offsetHeight + 24 : 96 } : { l: 60, r: o ? panel.offsetWidth + 70 : 60, t: 44, b: 158 };
  }
  function clamp() {
    var p = pad(); s = Math.max(min, Math.min(MAX, s));
    var cx = (vw + p.l - p.r) / 2, cy = (vh + p.t - p.b) / 2;
    x = Math.min(cx, Math.max(cx - W * s, x)); y = Math.min(cy, Math.max(cy - H * s, y));
  }
  function draw() {
    raf = 0;
    world.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + s.toFixed(4) + ')';
    for (var i = 0; i < els.length; i++) { var p = D.places[i]; els[i].style.transform = 'translate(' + (x + p.x * s).toFixed(1) + 'px,' + (y + p.y * s).toFixed(1) + 'px)'; }
    root.classList.toggle('far-out', s <= 1.05); root.classList.toggle('near', s > (era ? 1.05 : 2.1));   // names appear once there is room for them
    if (s * (window.devicePixelRatio || 1) > 1.15) tiles();
  }
  function ask() { if (!raf) raf = requestAnimationFrame(draw); }
  function tiles() {
    var a = Math.floor(-x / s / T), b = Math.floor((vw - x) / s / T), c = Math.floor(-y / s / T), d = Math.floor((vh - y) / s / T);
    for (var j = c; j <= d; j++) for (var i = a; i <= b; i++) {
      var k = i + '-' + j; if (loaded[k] || TILES.indexOf(k) < 0) continue; loaded[k] = 1;
      var im = new Image(); im.className = 'tile'; im.alt = ''; im.decoding = 'async';
      im.style.cssText = 'left:' + i * T + 'px;top:' + j * T + 'px;width:' + (T + .4) + 'px';
      im.onload = function () { this.style.height = 'auto'; this.classList.add('in'); };
      if (i === 7) im.style.width = (W - 7 * T) + 'px';
      im.src = UP + 'assets/map/t' + k + '.webp'; world.appendChild(im);
    }
  }
  var fly = 0;
  function go(ns, wx, wy, now) { // bring world point (wx,wy) to the middle of the free area
    cancelAnimationFrame(fly);
    var p = pad(), cx = (vw + p.l - p.r) / 2, cy = (vh + p.t - p.b) / 2;
    ns = Math.max(min, Math.min(MAX, ns));
    var s0 = s, ax = (cx - x) / s, ay = (cy - y) / s, t0 = performance.now(), ms = 850;
    if (now || still) { s = ns; x = cx - wx * s; y = cy - wy * s; clamp(); draw(); return; }
    (function step(t) {
      var k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      s = s0 * Math.pow(ns / s0, e); var qx = ax + (wx - ax) * e, qy = ay + (wy - ay) * e;
      x = cx - qx * s; y = cy - qy * s; draw(); if (k < 1) fly = requestAnimationFrame(step);
    })(t0);
  }
  function fit(list, now, cap) {
    var a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    list.forEach(function (p) { a = Math.min(a, p.x); c = Math.max(c, p.x); b = Math.min(b, p.y); d = Math.max(d, p.y); });
    var p = pad(), w = Math.max(60, vw - p.l - p.r), h = Math.max(60, vh - p.t - p.b);
    go(Math.min(w / Math.max(80, c - a), h / Math.max(80, d - b), cap || 1.5), (a + c) / 2, (b + d) / 2, now);
  }
  function city(now) { fit(mobile() ? [{ x: 750, y: 420 }, { x: 1800, y: 1300 }] : [{ x: 372, y: 175 }, { x: 2170, y: 1590 }], now); }
  function reveal(p) {
    var X = x + p.x * s, Y = y + p.y * s, q = pad();
    if (X < q.l || X > vw - q.r || Y < q.t || Y > vh - q.b) go(s, p.x, p.y);
  }
  function light() { els.forEach(function (b, i) { b.classList.toggle('on', !era || D.places[i].e === era); }); }
  function setEra(k, quiet) {
    era = D.eras[k]; rail.value = k; light();
    eb.forEach(function (b, i) { b.setAttribute('aria-pressed', i === k); });
    rail.setAttribute('aria-valuetext', eb[k].textContent.trim());
    if (quiet) return; close();
    if (!era) city(); else fit(D.places.filter(function (p) { return p.e === era && !p.far; }), false, 1.7);
  }
  function order() { return D.places.map(function (p, i) { return i; }).filter(function (i) { return !era || D.places[i].e === era; }); }
  function open(i, focus) {
    var p = D.places[i]; if (cur >= 0) els[cur].classList.remove('sel');
    cur = i; els[i].classList.add('sel');
    if (era && p.e !== era) setEra(0, true);
    panel.querySelector('.in').innerHTML =
      '<div class="yr">' + both(p.y4) + '</div><h2 id="pm-pt">' + both(p.n) + '</h2><p>' + both(p.s) + '</p>' +
      '<blockquote lang="en">' + p.q + '</blockquote>' + (p.t ? '<p class="td"><strong>' + both(['Today.', "Aujourd'hui."]) + '</strong> ' + both(p.t) + '</p>' : '') +
      '<div class="pm-b"><a href="' + UP + 'book/' + p.b + '.html" tabindex="-1" aria-hidden="true">' + p.c + '</a><div><a class="bt" href="' + UP + 'book/' + p.b + '.html">' + p.bt + '</a><span class="ba">' + both(p.ba) + '</span><a class="lk" href="' + UP + 'book/' + p.b + '.html">' + both(p.go) + '</a></div></div>';
    panel.classList.add('open'); root.classList.add('reading'); panel.querySelector('.in').scrollTop = 0; if (focus) panel.focus({ preventScroll: true });
    go(p.far ? Math.max(min, .62) : Math.max(1.55, Math.min(s, 2.2)), p.x, p.y);
    try { history.replaceState(null, '', '#' + p.id); } catch (e) {}
  }
  function close() {
    if (cur >= 0) els[cur].classList.remove('sel'); cur = -1; panel.classList.remove('open'); root.classList.remove('reading');
    try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  function step(d) { var o = order(), k = o.indexOf(cur); open(o[(k + d + o.length) % o.length], false); }

  function size(first) {
    vw = view.clientWidth; vh = view.clientHeight;
    min = Math.min(vw / W, vh / H) * (mobile() ? 1.12 : .98);
    if (first) { city(true); } else { clamp(); draw(); }
  }

  // pointers: drag to move, pinch to zoom
  var pt = {}, n = 0, last = null;
  view.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button) return; cancelAnimationFrame(fly);
    pt[e.pointerId] = [e.clientX, e.clientY]; n = Object.keys(pt).length; last = null; moved = false;
    if (e.target.closest && !e.target.closest('.lt')) view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', function (e) {
    var o = pt[e.pointerId]; if (!o) return; var X = e.clientX, Y = e.clientY;
    if (!moved && Math.abs(X - o[0]) + Math.abs(Y - o[1]) < 5) return;
    if (!moved) { moved = true; view.classList.add('drag'); }
    if (n === 1) { x += X - o[0]; y += Y - o[1]; pt[e.pointerId] = [X, Y]; clamp(); ask(); return; }
    pt[e.pointerId] = [X, Y]; var k = Object.keys(pt), a = pt[k[0]], b = pt[k[1]], r = view.getBoundingClientRect();
    var now = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2 - r.left, y: (a[1] + b[1]) / 2 - r.top };
    if (last) { x += now.x - last.x; y += now.y - last.y; zoom(now.d / last.d, now.x, now.y); }
    last = now;
  });
  function up(e) { delete pt[e.pointerId]; n = Object.keys(pt).length; last = null; if (!n) { view.classList.remove('drag'); setTimeout(function () { moved = false; }, 0); } }
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  function zoom(f, px, py) { var o = s; s = Math.max(min, Math.min(MAX, s * f)); f = s / o; x = px - (px - x) * f; y = py - (py - y) * f; clamp(); ask(); }
  // the wheel scrolls the page; Ctrl + wheel, or a trackpad pinch, zooms the map
  view.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); var r = view.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .008)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  view.addEventListener('dblclick', function (e) { if (e.target.closest('.lt')) return; var r = view.getBoundingClientRect(); zoom(1.7, e.clientX - r.left, e.clientY - r.top); });
  view.addEventListener('keydown', function (e) {
    if (e.target !== view) return; var k = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[e.key];
    if (k) { x += k[0]; y += k[1]; clamp(); ask(); e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(1.3, vw / 2, vh / 2); else if (e.key === '-') zoom(1 / 1.3, vw / 2, vh / 2);
  });
  root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cur >= 0) { var b = els[cur]; close(); b.focus(); } });
  root.querySelector('.zi').onclick = function () { zoom(1.5, vw / 2, vh / 2); };
  root.querySelector('.zo').onclick = function () { zoom(1 / 1.5, vw / 2, vh / 2); };
  root.querySelector('.zc').onclick = function () { close(); city(); };
  panel.querySelector('.x').onclick = function () { var b = els[cur]; close(); if (b) b.focus({ preventScroll: true }); };
  panel.querySelector('.pv').onclick = function () { step(-1); };
  panel.querySelector('.nx').onclick = function () { step(1); };
  rail.addEventListener('input', function () { if (D.eras[+rail.value] !== era) setEra(+rail.value); });
  eb.forEach(function (b, i) { b.onclick = function () { setEra(i); }; });
  [].forEach.call(document.querySelectorAll('[data-light]'), function (a) {
    a.addEventListener('click', function (e) { var i = D.places.findIndex(function (p) { return p.id === a.getAttribute('data-light'); }); if (i < 0) return; e.preventDefault(); root.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); open(i, true); });
  });
  if ('ResizeObserver' in window) new ResizeObserver(function () { size(false); }).observe(view); else addEventListener('resize', function () { size(false); });

  size(true);
  var h = decodeURIComponent(location.hash.slice(1)), i0 = D.places.findIndex(function (p) { return p.id === h; }), q = (location.search.match(/[?&]e=(\w)/) || [])[1];
  if (i0 >= 0) { setEra(0, true); open(i0, false); }
  else if (q && D.eras.indexOf(q) > 0) setEra(D.eras.indexOf(q));
  else if (still) setEra(0, true);
  else { eb[0].setAttribute('aria-pressed', 'true'); els.forEach(function (b, i) { setTimeout(function () { if (!era) b.classList.add('on'); }, 250 + i * 55); }); }
})();
