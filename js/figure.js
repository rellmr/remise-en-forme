/* Figure animée : squelette SVG piloté par angles (cinématique directe).
   Convention d'angle (degrés) : 0 = vers le bas, 90 = vers la droite (avant),
   180 = vers le haut, -90 = vers la gauche. Les angles sont absolus. */
(function (g) {
  'use strict';

  var LEN = { t1: 24, t2: 24, neck: 13, ua: 24, fa: 22, th: 33, sh: 32, ft: 11 };
  var GROUND = 186;
  var HEAD_R = 9.5;
  var DEF = { t1: 180, t2: 180, aL1: 8, aL2: 14, aR1: -6, aR2: 0, lL1: 2, lL2: -1, lR1: -2, lR2: -3, sL: 1, sR: 1 };
  var ANG = ['t1', 't2', 'h', 'aL1', 'aL2', 'aR1', 'aR2', 'lL1', 'lL2', 'lR1', 'lR2', 'fL', 'fR', 'sL', 'sR'];
  var SVGNS = 'http://www.w3.org/2000/svg';

  function rad(d) { return d * Math.PI / 180; }
  function V(len, a) { return [Math.sin(rad(a)) * len, Math.cos(rad(a)) * len]; }
  function add(p, v) { return [p[0] + v[0], p[1] + v[1]]; }
  function lerp(a, b, e) { return a + (b - a) * e; }
  function ease(u) { return (1 - Math.cos(Math.PI * u)) / 2; }

  function full(p) {
    var o = {}, k;
    for (k in DEF) o[k] = DEF[k];
    for (k in p) o[k] = p[k];
    if (o.h == null) o.h = o.t2;
    if (o.fL == null) o.fL = o.lL2 + 90;
    if (o.fR == null) o.fR = o.lR2 + 90;
    if (o.ax == null) o.ax = 'hip';
    if (o.x == null) o.x = 100;
    if (o.gy == null) o.gy = GROUND;
    return o;
  }

  function fk(p, view, pin) {
    var front = view === 'front';
    var ws = front ? 11 : 0, wh = front ? 7 : 0;
    var j = {};
    j.hip = [0, 0];
    j.mid = add(j.hip, V(LEN.t1, p.t1));
    j.neck = add(j.mid, V(LEN.t2, p.t2));
    j.head = add(j.neck, V(LEN.neck, p.h));
    var sh = add(j.neck, V(3, p.t2 + 180));
    j.shL = add(sh, V(ws, p.t2 + 90));
    j.shR = add(sh, V(ws, p.t2 - 90));
    j.hpL = add(j.hip, V(wh, p.t1 + 90));
    j.hpR = add(j.hip, V(wh, p.t1 - 90));
    // sL/sR : raccourci du bras (coude qui vient vers nous) ; pin : main posée sur la tête
    j.eL = add(j.shL, V(LEN.ua * p.sL, p.aL1)); j.hL = add(j.eL, V(LEN.fa, p.aL2));
    j.eR = add(j.shR, V(LEN.ua * p.sR, p.aR1)); j.hR = add(j.eR, V(LEN.fa, p.aR2));
    if (pin && pin.hL === 'head') j.hL = add(j.head, V(HEAD_R * 0.6, p.h + 90));
    if (pin && pin.hR === 'head') j.hR = add(j.head, V(HEAD_R * 0.6, p.h + 90));
    j.kL = add(j.hpL, V(LEN.th, p.lL1)); j.ftL = add(j.kL, V(LEN.sh, p.lL2));
    j.kR = add(j.hpR, V(LEN.th, p.lR1)); j.ftR = add(j.kR, V(LEN.sh, p.lR2));
    var fl = front ? 5 : LEN.ft;
    j.toeL = add(j.ftL, V(fl, p.fL)); j.toeR = add(j.ftR, V(fl, p.fR));
    j.heelL = add(j.ftL, V(front ? 0 : 3, p.fL + 180)); j.heelR = add(j.ftR, V(front ? 0 : 3, p.fR + 180));
    return j;
  }

  function lowest(j) {
    var m = j.head[1] + HEAD_R, k;
    for (k in j) if (k !== 'head' && j[k][1] > m) m = j[k][1];
    return m + 3.5; // demi-épaisseur du trait
  }

  // Prépare une animation : complète les poses, calcule les poids temporels.
  var cache = {};
  function prepare(id) {
    if (cache[id]) return cache[id];
    var a = g.ANIMS[id];
    if (!a) throw new Error('Animation inconnue : ' + id);
    var keys = a.keys.map(full);
    var n = keys.length;
    var segs = [];
    var total = 0;
    var count = a.restart ? n - 1 : n;
    for (var i = 0; i < n; i++) {
      var hold = a.keys[i].hold || 0;
      if (hold) { segs.push({ from: i, to: i, w: hold, start: total }); total += hold; }
      if (i < count) {
        var w = a.keys[i].d || 1;
        segs.push({ from: i, to: (i + 1) % n, w: w, start: total });
        total += w;
      }
    }
    var prep = { a: a, keys: keys, segs: segs, total: total, view: a.view || 'side' };
    cache[id] = prep;
    return prep;
  }

  function poseAt(id, t) {
    var P = prepare(id);
    var period = P.a.period || 2;
    var phase = (((t % period) + period) % period) / period;
    var u = n1(phase) * P.total;
    var s = P.segs[0];
    for (var i = 0; i < P.segs.length; i++) {
      if (u >= P.segs[i].start) s = P.segs[i];
    }
    var local = s.w ? (u - s.start) / s.w : 0;
    var e = s.from === s.to ? 0 : ease(Math.min(1, Math.max(0, local)));
    var A = P.keys[s.from], B = P.keys[s.to];
    var p = {};
    for (var k = 0; k < ANG.length; k++) {
      var key = ANG[k];
      p[key] = lerp(A[key], B[key], e);
    }
    var j = fk(p, P.view, P.a.pin);
    var txA = A.x - j[A.ax][0], txB = B.x - j[B.ax][0];
    var tx = lerp(txA, txB, e);
    var ty = lerp(A.gy, B.gy, e) - lowest(j);
    for (var name in j) j[name] = [j[name][0] + tx, j[name][1] + ty];
    return j;
  }
  function n1(x) { return x >= 1 ? 0 : x; }

  // ---------- Rendu SVG ----------
  function el(name, attrs, parent) {
    var e = document.createElementNS(SVGNS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function pts(list) { return list.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }

  function staticProps(id, svgGroup) {
    var P = prepare(id);
    var props = P.a.props || [];
    var j0 = poseAt(id, 0);
    props.forEach(function (pr) {
      if (pr.type === 'mat') {
        el('rect', { x: pr.x1 || 14, y: GROUND - 1, width: (pr.x2 || 186) - (pr.x1 || 14), height: 5, rx: 2.5, 'class': 'fig-mat' }, svgGroup);
      } else if (pr.type === 'bench') {
        var hp = j0[pr.at || 'hL'];
        var top = hp[1] + 4.5, w = pr.w || 44;
        var x = hp[0] - w / 2 + (pr.dx || 0);
        el('rect', { x: x, y: top, width: w, height: 7, rx: 2, 'class': 'fig-prop' }, svgGroup);
        el('line', { x1: x + 5, y1: top + 6, x2: x + 5, y2: GROUND + 2, 'class': 'fig-prop-line' }, svgGroup);
        el('line', { x1: x + w - 5, y1: top + 6, x2: x + w - 5, y2: GROUND + 2, 'class': 'fig-prop-line' }, svgGroup);
      } else if (pr.type === 'step') {
        el('rect', { x: pr.x1, y: GROUND - pr.h, width: pr.x2 - pr.x1, height: pr.h + 2, rx: 2, 'class': 'fig-prop' }, svgGroup);
      } else if (pr.type === 'wall') {
        el('rect', { x: pr.x - 6, y: 30, width: 6, height: GROUND - 28, 'class': 'fig-prop' }, svgGroup);
      } else if (pr.type === 'anchor') {
        el('rect', { x: pr.x, y: 30, width: 6, height: GROUND - 28, 'class': 'fig-prop' }, svgGroup);
        el('circle', { cx: pr.x, cy: pr.y, r: 3, 'class': 'fig-band-knot' }, svgGroup);
      }
    });
  }

  // Cadrage : boîte englobante de l'animation (24 instants), carrée, sol visible.
  var vbCache = {};
  function viewBox(id, mirror) {
    var key = id + (mirror ? '|m' : '');
    if (vbCache[key]) return vbCache[key];
    var P = prepare(id), per = P.a.period || 2;
    var x0 = 1e9, x1 = -1e9, y0 = 1e9;
    for (var i = 0; i < 24; i++) {
      var j = poseAt(id, per * i / 24);
      for (var k in j) {
        var r = k === 'head' ? HEAD_R + 1 : 5;
        x0 = Math.min(x0, j[k][0] - r); x1 = Math.max(x1, j[k][0] + r); y0 = Math.min(y0, j[k][1] - r);
      }
    }
    (P.a.props || []).forEach(function (pr) {
      if (pr.type === 'wall') { x0 = Math.min(x0, pr.x - 8); x1 = Math.max(x1, pr.x + 2); y0 = Math.min(y0, 40); }
      if (pr.type === 'anchor') { x1 = Math.max(x1, pr.x + 8); }
      if (pr.type === 'step') { x0 = Math.min(x0, pr.x1 - 4); x1 = Math.max(x1, pr.x2 + 4); }
      if (pr.type === 'bench') { x1 = Math.max(x1, x1 + 14); }
    });
    var bottom = GROUND + 10;
    var h = bottom - y0 + 8, w = x1 - x0 + 16;
    var size = Math.max(110, h, w);
    var cx = (x0 + x1) / 2;
    if (mirror) cx = 200 - cx;
    var vb = (cx - size / 2).toFixed(1) + ' ' + (bottom - size).toFixed(1) + ' ' + size.toFixed(1) + ' ' + size.toFixed(1);
    vbCache[key] = vb;
    return vb;
  }

  function Figure(container, id, opts) {
    opts = opts || {};
    this.container = container;
    this.paused = false;
    this.t0 = performance.now();
    this.offset = 0;
    var svg = el('svg', { viewBox: '0 0 200 200', 'class': 'fig', role: 'img', 'aria-label': opts.label || 'Figure animée' });
    this.svg = svg;
    container.innerHTML = '';
    container.appendChild(svg);
    this.set(id, opts.mirror);
    registry.push(this);
    ensureLoop();
  }
  Figure.prototype.set = function (id, mirror) {
    if (this.id === id && this.mirror === !!mirror) return;
    this.id = id; this.mirror = !!mirror;
    var svg = this.svg;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var P = prepare(id);
    svg.setAttribute('viewBox', viewBox(id, !!mirror));
    var root = el('g', mirror ? { transform: 'translate(200,0) scale(-1,1)' } : {}, svg);
    el('line', { x1: -200, y1: GROUND + 1.5, x2: 400, y2: GROUND + 1.5, 'class': 'fig-ground' }, root);
    staticProps(id, root);
    var front = P.view === 'front';
    var farCls = front ? 'fig-limb' : 'fig-limb fig-far';
    this.nodes = {
      bands: (P.a.props || []).filter(function (p) { return p.type === 'anchor'; }).map(function (p) {
        return { p: p, l1: el('line', { 'class': 'fig-band' }, root), l2: el('line', { 'class': 'fig-band' }, root) };
      }),
      armR: el('polyline', { 'class': farCls }, root),
      handR: el('circle', { r: 5.6, 'class': front ? 'fig-hand' : 'fig-hand fig-far-fill' }, root),
      legR: el('polyline', { 'class': farCls }, root),
      footR: el('polyline', { 'class': front ? 'fig-foot' : 'fig-foot fig-far' }, root),
      torso: el('polyline', { 'class': 'fig-torso' }, root),
      shoulders: front ? el('polyline', { 'class': 'fig-torso' }, root) : null,
      hips: front ? el('polyline', { 'class': 'fig-torso' }, root) : null,
      neck: el('line', { 'class': 'fig-neck' }, root),
      head: el('circle', { r: HEAD_R, 'class': 'fig-head' }, root),
      legL: el('polyline', { 'class': 'fig-limb' }, root),
      footL: el('polyline', { 'class': 'fig-foot' }, root),
      armL: el('polyline', { 'class': 'fig-limb' }, root),
      handL: el('circle', { r: 5.6, 'class': 'fig-hand' }, root),
      weights: (function () {
        var w = (P.a.props || []).filter(function (p) { return p.type === 'weights'; })[0];
        if (!w) return null;
        return (w.hands || ['hL', 'hR']).map(function (hand) {
          return { hand: hand, node: el('rect', { width: 9, height: 13, rx: 2.5, 'class': 'fig-weight' }, root) };
        });
      })()
    };
    this.draw(this.time());
  };
  Figure.prototype.time = function () {
    return this.paused ? this.offset : this.offset + (performance.now() - this.t0) / 1000;
  };
  Figure.prototype.pause = function (p) {
    if (p === this.paused) return;
    if (p) { this.offset = this.time(); this.paused = true; }
    else { this.t0 = performance.now(); this.paused = false; }
  };
  Figure.prototype.draw = function (t) {
    var j = poseAt(this.id, t), n = this.nodes;
    n.armR.setAttribute('points', pts([j.shR, j.eR, j.hR]));
    n.legR.setAttribute('points', pts([j.hpR, j.kR, j.ftR]));
    n.footR.setAttribute('points', pts([j.heelR, j.toeR]));
    n.handR.setAttribute('cx', j.hR[0]); n.handR.setAttribute('cy', j.hR[1]);
    n.torso.setAttribute('points', pts([j.hip, j.mid, j.neck]));
    if (n.shoulders) n.shoulders.setAttribute('points', pts([j.shL, j.shR]));
    if (n.hips) n.hips.setAttribute('points', pts([j.hpL, j.hpR]));
    n.neck.setAttribute('x1', j.neck[0]); n.neck.setAttribute('y1', j.neck[1]);
    n.neck.setAttribute('x2', j.head[0]); n.neck.setAttribute('y2', j.head[1]);
    n.head.setAttribute('cx', j.head[0]); n.head.setAttribute('cy', j.head[1]);
    n.legL.setAttribute('points', pts([j.hpL, j.kL, j.ftL]));
    n.footL.setAttribute('points', pts([j.heelL, j.toeL]));
    n.armL.setAttribute('points', pts([j.shL, j.eL, j.hL]));
    n.handL.setAttribute('cx', j.hL[0]); n.handL.setAttribute('cy', j.hL[1]);
    n.bands.forEach(function (b) {
      b.l1.setAttribute('x1', b.p.x); b.l1.setAttribute('y1', b.p.y); b.l1.setAttribute('x2', j.hL[0]); b.l1.setAttribute('y2', j.hL[1]);
      b.l2.setAttribute('x1', b.p.x); b.l2.setAttribute('y1', b.p.y); b.l2.setAttribute('x2', j.hR[0]); b.l2.setAttribute('y2', j.hR[1]);
    });
    if (n.weights) n.weights.forEach(function (w) {
      w.node.setAttribute('x', j[w.hand][0] - 4.5); w.node.setAttribute('y', j[w.hand][1] - 6.5);
    });
  };
  Figure.prototype.destroy = function () {
    var i = registry.indexOf(this);
    if (i >= 0) registry.splice(i, 1);
    this.container.innerHTML = '';
  };

  var registry = [];
  var looping = false;
  function ensureLoop() {
    if (looping) return;
    looping = true;
    requestAnimationFrame(function loop() {
      for (var i = registry.length - 1; i >= 0; i--) {
        var f = registry[i];
        if (!f.svg.isConnected) { registry.splice(i, 1); continue; }
        if (!f.paused) f.draw(f.time());
      }
      if (registry.length) requestAnimationFrame(loop); else looping = false;
    });
  }

  g.Figure = Figure;
  g.FigureKit = { viewBox: viewBox, poseAt: poseAt, fk: fk, full: full, GROUND: GROUND, prepare: prepare };
})(window);
