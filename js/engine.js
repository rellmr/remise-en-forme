/* Moteur : construction des séances (liste de segments) et minuteur.
   Pas de DOM ici, pour pouvoir le tester facilement. */
(function (g) {
  'use strict';
  var D = g.APPDATA;

  var REST_KINDS = { prep: 1, trans: 1, rest: 1, roundrest: 1, switch: 1 };
  function isRest(seg) { return !!REST_KINDS[seg.kind]; }
  // Compte dans l'effort de la séance : ni les repos, ni l'échauffement, ni le retour au calme (on peut les passer)
  function counts(seg) { return !isRest(seg) && seg.phase !== 'warmup' && seg.phase !== 'cooldown'; }

  function levelsFor(type) {
    return type === 'muscu' ? D.MUSCU_LEVELS : type === 'hiit' ? D.HIIT_LEVELS : type === 'course' ? D.COURSE_LEVELS : [];
  }

  function sidesOf(exId) { return D.EX[exId] && D.EX[exId].lr ? ['g', 'd'] : [null]; }
  function switchDur(exId) { return (D.EX[exId] && D.EX[exId].switchDur) || 5; }

  // Ajoute une liste d'exercices « simples » (échauffement, étirements, finisher) avec transitions.
  function pushSimple(segs, list, phase) {
    list.forEach(function (item, i) {
      var id = item[0], dur = item[1];
      sidesOf(id).forEach(function (side, k) {
        if (k > 0) segs.push({ kind: 'switch', dur: switchDur(id), ex: id, side: side, phase: phase });
        else if (i > 0) segs.push({ kind: 'trans', dur: phase === 'finisher' ? 10 : 8, ex: id, side: side, phase: phase });
        segs.push({ kind: 'work', dur: dur, ex: id, side: side, phase: phase, idx: i + 1, count: list.length });
      });
    });
  }

  // Remplacements pour la grossesse et filtrage (exclus, déconseillés)
  function resolveList(ids, opts) {
    var excluded = opts.excluded || [], out = [];
    ids.forEach(function (id) {
      var ex = D.EX[id];
      if (opts.pregnant && ex && ex.preg === 'eviter') return;
      if (opts.pregnant && ex && ex.preg === 'remplacer' && ex.swap) id = ex.swap;
      if (excluded.indexOf(id) >= 0 || out.indexOf(id) >= 0) return;
      out.push(id);
    });
    return out;
  }
  function resolvePairs(pairs, opts) {
    var ids = resolveList(pairs.map(function (p) { return p[0]; }), opts);
    return ids.map(function (id) {
      var src = pairs.filter(function (p) { return p[0] === id || (D.EX[p[0]] && D.EX[p[0]].swap === id); })[0];
      return [id, src ? src[1] : 30];
    });
  }

  /**
   * @param {string} sessionId
   * @param {number} level  index 0..n-1
   * @param {{format?:'complet'|'express'|'intense', cooldown?:boolean, stretch?:boolean, warmup?:boolean, excluded?:string[], pregnant?:boolean}} opts
   *   cooldown : étirements après la course ; stretch : étirements après la muscu et le HIIT
   *   format : complet (par défaut), express (≈ 20 min : un tour de moins, échauffement et étirements courts),
   *            intense (un tour de plus, repos plus courts, finisher cardio debout). Pas d'« intense » en grossesse.
   */
  function build(sessionId, level, opts) {
    opts = opts || {};
    var S = D.SESSIONS[sessionId];
    if (!S || S.type === 'log') throw new Error('Séance inconnue : ' + sessionId);
    var format = opts.format || 'complet';
    if (opts.pregnant && format === 'intense') format = 'complet';
    var levels = levelsFor(S.type);
    var L0 = levels[Math.max(0, Math.min(levels.length - 1, level || 0))];
    var L = {};
    for (var k in L0) L[k] = L0[k];
    if (S.type !== 'course') {
      if (format === 'express') L.rounds = Math.max(2, L.rounds - 1);
      if (format === 'intense') { L.rounds = L.rounds + 1; L.rest = Math.max(10, L.rest - 10); }
      if (opts.pregnant && S.type === 'hiit') L.rest = Math.max(30, L.rest);
    } else if (opts.pregnant) {
      L = D.PREG_WALK;
    }
    var segs = [];
    var warmSrc = format === 'express' ? D.WARMUP_SHORT : D.WARMUP;
    var coolSrc = S.type === 'course' ? D.COOLDOWN_RUN : format === 'express' ? D.COOLDOWN_SHORT : D.COOLDOWN;
    var warm = S.type !== 'course' && opts.warmup !== false ? resolvePairs(warmSrc, opts) : [];
    var cool = (S.type === 'course' ? opts.cooldown : opts.stretch) !== false ? resolvePairs(coolSrc, opts) : [];
    var main = S.type === 'course' ? [] : resolveList(S.list, opts);

    if (S.type === 'course') {
      segs.push({ kind: 'prep', dur: 20, ex: 'marche', phase: 'warmup' });
      segs.push({ kind: 'walk', dur: 300, ex: 'marche', phase: 'warmup' });
      var runs = L.blocks.filter(function (b) { return b[0] === 'run'; }).length, r = 0;
      var walks = L.blocks.length - runs, w = 0;
      L.blocks.forEach(function (b) {
        if (b[0] === 'run') r++; else w++;
        segs.push({ kind: b[0], dur: b[1], ex: b[0] === 'run' ? 'course' : 'marche', phase: 'main', active: !runs,
          idx: b[0] === 'run' ? r : w, count: b[0] === 'run' ? runs : walks });
      });
      segs.push({ kind: 'walk', dur: 300, ex: 'marche', phase: 'cooldown' });
    } else {
      var first = warm.length ? warm[0][0] : main[0];
      if (!first && !cool.length) return { segs: [], total: 0, level: L, format: format };
      segs.push({ kind: 'prep', dur: 10, ex: first || cool[0][0], side: sidesOf(first || cool[0][0])[0], phase: warm.length ? 'warmup' : 'main' });
      if (warm.length) pushSimple(segs, warm, 'warmup');
      if (main.length) {
        if (warm.length) segs.push({ kind: 'trans', dur: 10, ex: main[0], side: sidesOf(main[0])[0], phase: 'main', label: 'start' });
        for (var round = 1; round <= L.rounds; round++) {
          main.forEach(function (id, i) {
            sidesOf(id).forEach(function (side, k2) {
              if (k2 > 0) segs.push({ kind: 'switch', dur: switchDur(id), ex: id, side: side, phase: 'main', round: round, rounds: L.rounds });
              var dur = Math.min(L.work, D.EX[id].maxWork || L.work);
              segs.push({ kind: 'work', dur: dur, ex: id, side: side, phase: 'main', round: round, rounds: L.rounds, idx: i + 1, count: main.length });
            });
            var lastEx = i === main.length - 1;
            if (!lastEx) {
              var nx = main[i + 1];
              segs.push({ kind: 'rest', dur: L.rest, ex: nx, side: sidesOf(nx)[0], phase: 'main', round: round, rounds: L.rounds });
            } else if (round < L.rounds) {
              segs.push({ kind: 'roundrest', dur: L.roundRest || 60, ex: main[0], side: sidesOf(main[0])[0], phase: 'main', round: round, rounds: L.rounds });
            }
          });
        }
        if (format === 'intense' && S.type === 'muscu') {
          segs.push({ kind: 'trans', dur: 15, ex: D.FINISHER[0][0], phase: 'finisher', label: 'finisher' });
          pushSimple(segs, D.FINISHER, 'finisher');
        }
      }
    }
    if (cool.length) {
      if (segs.length > 1) segs.push({ kind: 'trans', dur: 10, ex: cool[0][0], side: sidesOf(cool[0][0])[0], phase: 'cooldown', label: 'cool' });
      pushSimple(segs, cool, 'cooldown');
    }
    var total = segs.reduce(function (a, s) { return a + s.dur; }, 0);
    return { segs: segs, total: total, level: L, format: format };
  }

  // ---------- Minuteur ----------
  // hooks : segment(i, seg, silent), count(n, seg), half(seg), tick(player), finish(player)
  function Player(segs, hooks, speed) {
    this.segs = segs;
    this.hooks = hooks || {};
    this.speed = speed || 1;
    this.i = 0;
    this.rem = segs.length ? segs[0].dur * 1000 : 0;
    this.running = false;
    this.started = false;
    this.finished = false;
    this.activeMs = 0;
    this._timer = null;
    this.total = segs.reduce(function (a, s) { return a + s.dur; }, 0) * 1000;
    this.workTotal = segs.reduce(function (a, s) { return a + (counts(s) ? s.dur : 0); }, 0) * 1000;
    this.skippedMs = 0; // temps d'effort passé avec « Passer »
    this.before = []; // cumul des durées avant chaque segment
    var acc = 0;
    for (var k = 0; k < segs.length; k++) { this.before.push(acc); acc += segs[k].dur * 1000; }
  }
  Player.prototype._emit = function (name) {
    var f = this.hooks[name];
    if (f) f.apply(null, Array.prototype.slice.call(arguments, 1));
  };
  Player.prototype.seg = function () { return this.segs[this.i]; };
  // Durée du segment en cours, temps ajouté compris (ms)
  Player.prototype.segMs = function () { return this.seg().dur * 1000 + (this.extra || 0); };
  Player.prototype.start = function () {
    if (this.started || !this.segs.length) return;
    this.started = true;
    this.running = true;
    this.last = Date.now();
    this._emit('segment', this.i, this.seg(), false);
    var self = this;
    this._timer = setInterval(function () { self.tick(); }, 100);
    this._emit('tick', this);
  };
  Player.prototype.tick = function (now) {
    if (!this.running || this.finished) return;
    now = now || Date.now();
    var dt = (now - this.last) * this.speed;
    this.last = now;
    if (dt <= 0) return;
    this.advance(dt);
  };
  Player.prototype.advance = function (dt) {
    if (this.finished) return;
    var catchUp = dt > 1500 * this.speed && dt > 1500;
    this.activeMs += dt;
    var prev = this.rem;
    this.rem -= dt;
    var seg = this.seg();
    if (!catchUp) {
      if (seg.dur >= 4) {
        for (var s = 3; s >= 1; s--) {
          if (prev > s * 1000 && this.rem <= s * 1000 && this.rem > 0) this._emit('count', s, seg);
        }
      }
      if (seg.dur >= 90 && prev > 30000 && this.rem <= 30000) this._emit('half', seg);
    }
    while (this.rem <= 0) {
      var carry = -this.rem;
      if (this.i >= this.segs.length - 1) { this._finish(); return; }
      this.i++;
      this.extra = 0;
      this.rem = this.seg().dur * 1000 - carry;
      this._emit('segment', this.i, this.seg(), catchUp && this.rem <= 0);
    }
    this._emit('tick', this);
  };
  Player.prototype._finish = function () {
    this.rem = 0;
    this.finished = true;
    this.running = false;
    clearInterval(this._timer);
    this._emit('tick', this);
    this._emit('finish', this);
  };
  Player.prototype.pause = function () {
    if (!this.running) return;
    this.tick();
    this.running = false;
    this._emit('tick', this);
  };
  Player.prototype.resume = function () {
    if (this.running || this.finished) return;
    this.running = true;
    this.last = Date.now();
    this._emit('tick', this);
  };
  Player.prototype.toggle = function () { if (this.running) this.pause(); else this.resume(); };
  // Part de l'effort réellement fait (0..1)
  Player.prototype.doneRatio = function () { return this.workTotal ? Math.max(0, 1 - this.skippedMs / this.workTotal) : 1; };
  Player.prototype.goTo = function (i) {
    if (i < 0) i = 0;
    var cur = this.segs[this.i];
    if (i > this.i && cur && counts(cur) && !this.finished) this.skippedMs += Math.max(0, this.rem);
    if (i >= this.segs.length) { this._finish(); return; }
    this.i = i;
    this.extra = 0;
    this.rem = this.seg().dur * 1000;
    this.last = Date.now();
    this._emit('segment', this.i, this.seg(), false);
    this._emit('tick', this);
  };
  Player.prototype.next = function () { if (!this.finished) this.goTo(this.i + 1); };
  Player.prototype.prev = function () {
    if (this.finished) return;
    var seg = this.seg();
    var elapsed = seg.dur * 1000 - this.rem;
    if (!isRest(seg) && elapsed > 3000) { this.goTo(this.i); return; }
    for (var k = this.i - 1; k >= 0; k--) {
      if (!isRest(this.segs[k])) { this.goTo(k); return; }
    }
    this.goTo(0);
  };
  Player.prototype.addTime = function (sec) {
    if (this.finished) return;
    this.rem += sec * 1000;
    this.extra = (this.extra || 0) + sec * 1000;
    this.total += sec * 1000;
    for (var k = this.i + 1; k < this.before.length; k++) this.before[k] += sec * 1000;
    this._emit('tick', this);
  };
  // Repos écourté : garde quelques secondes pour se placer. Renvoie false s'il en reste déjà moins.
  Player.prototype.shorten = function (sec) {
    var cut = this.rem - sec * 1000;
    if (this.finished || cut <= 0) return false;
    this.addTime(-cut / 1000);
    return true;
  };
  Player.prototype.progress = function () {
    if (!this.total) return 0;
    if (this.finished) return 1;
    var k = this.i;
    var segTotal = k < this.before.length - 1 ? this.before[k + 1] - this.before[k] : this.total - this.before[k];
    return Math.min(1, (this.before[this.i] + (segTotal - this.rem)) / this.total);
  };
  Player.prototype.stop = function () {
    this.running = false;
    clearInterval(this._timer);
  };

  g.Engine = { build: build, Player: Player, isRest: isRest, levelsFor: levelsFor };
})(window);
