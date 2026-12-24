/* Interface : écrans, voix, stockage. */
(function (g) {
  'use strict';
  var D = g.APPDATA, E = g.Engine;
  var Q = new URLSearchParams(location.search);
  var SPEED = Math.max(1, +(Q.get('speed') || 1));
  var NB = ' ';
  var REDUCED = g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DAY = 864e5;
  var VERSION = '3.7';

  // Manifeste seulement hors file:// (sinon erreur CORS dans la console)
  if (location.protocol !== 'file:') {
    var ml = document.createElement('link'); ml.rel = 'manifest'; ml.href = 'manifest.webmanifest'; document.head.appendChild(ml);
  }

  // ---------- Stockage ----------
  var KEY = 'remiseEnForme.v1';
  var RUN_KEY = KEY + '.run';
  var FORMATS = ['complet', 'express', 'intense'];
  var DEFAULT = {
    v: 3,
    settings: { voice: true, voiceURI: '', rate: 1.05, beeps: true, vibrate: true, wake: true, pregnant: false, seenIntro: false, readCue: true },
    levels: { muscu: 0, hiit: 0, course: 0 },
    opts: { cooldown: true, stretch: true, warmup: true },
    formats: {},
    excluded: [],
    diff: {}, // difficulté par exercice : -1 plus facile, 1 plus dur (absent : normal)
    history: [],
    seenNews: ''
  };
  var SENT_BEFORE = new Date(2026, 11, 23, 10, 30).getTime();
  var LEVEL_TYPES = { muscu: 'muscu', hiit: 'hiit', course: 'course' };
  var S = load();
  function load() {
    var s;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') s = {};
    var o = JSON.parse(JSON.stringify(DEFAULT));
    var k;
    if (s.settings) for (k in o.settings) {
      var v = s.settings[k];
      if (k === 'voiceURI') o.settings[k] = typeof v === 'string' ? v : '';
      else if (k === 'rate') o.settings[k] = typeof v === 'number' && v >= 0.7 && v <= 1.5 ? v : 1.05;
      else if (typeof v === 'boolean') o.settings[k] = v;
    }
    if (s.opts && typeof s.opts.cooldown === 'boolean') o.opts.cooldown = s.opts.cooldown;
    if (s.opts && typeof s.opts.stretch === 'boolean') o.opts.stretch = s.opts.stretch;
    if (s.opts && typeof s.opts.warmup === 'boolean') o.opts.warmup = s.opts.warmup;
    if (s.formats) for (k in s.formats) if (D.SESSIONS[k] && FORMATS.indexOf(s.formats[k]) >= 0) o.formats[k] = s.formats[k];
    if (s.levels) for (k in LEVEL_TYPES) {
      var n = E.levelsFor(LEVEL_TYPES[k]).length;
      o.levels[k] = Math.max(0, Math.min(n - 1, parseInt(s.levels[k], 10) || 0));
    }
    if (Array.isArray(s.excluded)) o.excluded = s.excluded.filter(function (x) { return typeof x === 'string' && D.EX[x]; });
    if (s.diff) for (k in s.diff) if (D.VARIANTS[k] && (s.diff[k] === -1 || s.diff[k] === 1)) o.diff[k] = s.diff[k];
    if (Array.isArray(s.history)) o.history = s.history.filter(function (h) {
      return h && typeof h.date === 'number' && typeof h.session === 'string' && D.SESSIONS[h.session];
    }).map(function (h) {
      h.id = String(h.id || h.date);
      if (['facile', 'bien', 'dur'].indexOf(h.feel) < 0) h.feel = 'bien';
      if (typeof h.painLevel !== 'number') h.painLevel = h.pain ? 4 : 0;
      if (!Array.isArray(h.symptoms)) h.symptoms = [];
      if (!Array.isArray(h.flagged)) h.flagged = [];
      // Séances déjà envoyées au coach avant la v3.5 (l'envoi n'était pas noté)
      if (typeof h.sent !== 'boolean') h.sent = h.date < SENT_BEFORE;
      return h;
    });
    if (typeof s.seenNews === 'string') o.seenNews = s.seenNews;
    if (o.history.length) o.settings.seenIntro = true;
    return o;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Impossible d’enregistrer (stockage plein ?)'); } }

  // ---------- Utilitaires ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mmss(sec) { sec = Math.max(0, Math.ceil(sec)); var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  function timerText(sec) { sec = Math.max(0, Math.ceil(sec)); return sec < 100 ? String(sec) : mmss(sec); }
  function minutes(sec) { return sec > 0 ? Math.max(1, Math.round(sec / 60)) + NB + 'min' : '—'; }
  function plural(n, one, many) { return n + NB + (n > 1 ? (many || one + 's') : one); }
  function hm(min) { return min < 60 ? min + NB + 'min' : Math.floor(min / 60) + NB + 'h' + (min % 60 ? NB + (min % 60 < 10 ? '0' : '') + (min % 60) : ''); }
  function spokenDur(sec) {
    sec = Math.round(sec);
    var m = Math.floor(sec / 60), s = sec % 60;
    if (!m) return s + ' secondes';
    var t = m + (m > 1 ? ' minutes' : ' minute');
    return s ? t + ' ' + s : t;
  }
  function shortDur(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return m ? m + NB + 'min' + (s ? NB + s : '') : s + NB + 's';
  }
  function dayStart(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function weekStart(d) { var x = dayStart(d); var wd = (x.getDay() + 6) % 7; x.setDate(x.getDate() - wd); return x; }
  function sameDay(a, b) { return dayStart(a).getTime() === dayStart(b).getTime(); }
  function fmtDate(ts) { return new Date(ts).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function levelKey(sessionId) { var t = D.SESSIONS[sessionId].type; return t === 'course' ? 'course' : t === 'hiit' ? 'hiit' : 'muscu'; }
  function exName(id) { return D.EX[id] ? D.EX[id].name : id; }
  // Difficulté réglée pour un exercice ; « plus dur » ignoré s'il est bloqué ou pendant la grossesse
  function hardOff(id) { return D.HARD_LOCKED.indexOf(id) >= 0 ? 'après l’avis de la kiné' : S.settings.pregnant ? 'pas en ce moment' : ''; }
  function diffOf(id) { var d = S.diff[id] || 0; return !D.VARIANTS[id] || (d > 0 && hardOff(id)) ? 0 : d; }
  function diffLabel(id) { var d = diffOf(id); return d < 0 ? 'plus facile' : d > 0 ? 'plus dur' : ''; }
  function diffText(id) { var d = diffOf(id); return d ? D.VARIANTS[id][d < 0 ? 0 : 1] : ''; }
  function exCue(id) { var t = diffText(id), c = (D.EX[id] || {}).cue || ''; return t ? 'Version ' + (diffOf(id) < 0 ? 'plus facile' : 'plus dure') + NB + ': ' + t + ' ' + c : c; }
  function diffList() { return Object.keys(S.diff).filter(diffOf).map(function (id) { return exName(id) + ' (' + diffLabel(id) + ')'; }).join(', '); }
  function sideLabel(side) { return side === 'g' ? 'Côté gauche' : side === 'd' ? 'Côté droit' : ''; }
  function thisWeek() { var ws = weekStart(new Date()).getTime(); return S.history.filter(function (h) { return h.date >= ws; }); }
  function formatOf(id) { var f = S.formats[id] || 'complet'; return S.settings.pregnant && f === 'intense' ? 'complet' : f; }
  function buildOpts(id) { return { format: formatOf(id), cooldown: S.opts.cooldown, stretch: S.opts.stretch, warmup: S.opts.warmup, excluded: S.excluded, pregnant: S.settings.pregnant }; }
  function training() { return S.history.filter(function (h) { return h.type !== 'log'; }); }
  var NEED_LABEL = { tapis: 'un tapis', mur: 'un mur libre', table: 'une table ou un plan de travail', marche: 'une marche', 'élastique': 'un élastique',
    bouteilles: '2 bouteilles d’eau', charge: 'un sac ou bidon lourd', 'canapé': 'un canapé' };

  var ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l8.5 6L6 18zM16 6h2v12h-2z" fill="currentColor"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6l-8.5 6L18 18zM6 6h2v12H6z" fill="currentColor"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="2.2" fill="none"/></svg>',
    sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" fill="currentColor"/></svg>',
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2.4" fill="currentColor"/><path d="M12 8v6M12 14l-4 6M12 14l4 6M6 10h12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    hist: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" stroke-width="2.2" fill="none"/><path d="M4 10h16M9 3v4M15 3v4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bike: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="16" r="3.6" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="18" cy="16" r="3.6" stroke="currentColor" stroke-width="2" fill="none"/><path d="M6 16l4-7h6l2 7M10 9l3 7h5M9 6h3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  // ---------- Voix et sons ----------
  var muted = false;
  var Voice = {
    voices: [],
    ctx: null,
    init: function () {
      if (!('speechSynthesis' in g)) return;
      var loadVoices = function () {
        Voice.voices = speechSynthesis.getVoices().filter(function (v) { return /^fr/i.test(v.lang); });
        if (route.name === 'settings' && !$('.modal')) render();
      };
      loadVoices();
      speechSynthesis.onvoiceschanged = loadVoices;
    },
    pick: function () {
      var v = Voice.voices, uri = S.settings.voiceURI;
      if (!v.length) return null;
      var found = v.filter(function (x) { return x.voiceURI === uri; })[0];
      if (found) return found;
      var fr = v.filter(function (x) { return /fr[-_]FR/i.test(x.lang); });
      var pref = fr.filter(function (x) { return /google|amélie|amelie|audrey|thomas|denise|julie|natural|online/i.test(x.name); });
      return pref[0] || fr[0] || v[0];
    },
    unlock: function () {
      try {
        if (!Voice.ctx && (g.AudioContext || g.webkitAudioContext)) Voice.ctx = new (g.AudioContext || g.webkitAudioContext)();
        if (Voice.ctx && Voice.ctx.state !== 'running') Voice.ctx.resume();
      } catch (e) { /* sans son */ }
      if ('speechSynthesis' in g) {
        var u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        speechSynthesis.speak(u);
      }
    },
    say: function (text, flush, force) {
      if (!force && (!S.settings.voice || muted)) return;
      if (!text || !('speechSynthesis' in g)) return;
      var ss = speechSynthesis;
      if (flush && (ss.speaking || ss.pending)) ss.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'fr-FR';
      var v = Voice.pick();
      if (v) u.voice = v;
      u.rate = S.settings.rate || 1.05;
      ss.speak(u);
    },
    beep: function (freq, ms, delay) {
      if (!S.settings.beeps || muted || !Voice.ctx) return;
      try {
        var t0 = Voice.ctx.currentTime + (delay || 0);
        var o = Voice.ctx.createOscillator(), gn = Voice.ctx.createGain();
        o.frequency.value = freq; o.type = 'sine';
        gn.gain.setValueAtTime(0.3, t0);
        gn.gain.exponentialRampToValueAtTime(0.001, t0 + ms / 1000);
        o.connect(gn); gn.connect(Voice.ctx.destination);
        o.start(t0); o.stop(t0 + ms / 1000);
      } catch (e) { /* ignore */ }
    },
    buzz: function (pattern) { if (S.settings.vibrate && navigator.vibrate) try { navigator.vibrate(pattern); } catch (e) { /* ignore */ } }
  };

  // Garder l'écran allumé
  var Wake = {
    lock: null,
    on: function () {
      if (!S.settings.wake || !navigator.wakeLock) return;
      navigator.wakeLock.request('screen').then(function (l) { Wake.lock = l; }).catch(function () { /* refus */ });
    },
    off: function () { if (Wake.lock) { Wake.lock.release().catch(function () {}); Wake.lock = null; } }
  };
  // Écran éteint : le navigateur ralentit les minuteurs de la page, pas ceux d'un worker. Il fait avancer la séance.
  var Beat = {
    w: null,
    on: function () {
      if (Beat.w || !g.Worker) return;
      try {
        var url = URL.createObjectURL(new Blob(['setInterval(function () { postMessage(0); }, 250);'], { type: 'text/javascript' }));
        Beat.w = new Worker(url);
        URL.revokeObjectURL(url);
        Beat.w.onmessage = function () { if (document.visibilityState === 'hidden' && play && !play.done) play.player.tick(); };
      } catch (e) { Beat.w = null; }
    },
    off: function () { if (Beat.w) { Beat.w.terminate(); Beat.w = null; } }
  };
  document.addEventListener('visibilitychange', function () {
    if (!play && document.visibilityState === 'visible') checkUpdate(false);
    if (!play || !play.player || play.done) return;
    var p = play.player;
    if (document.visibilityState === 'hidden') {
      // Muscu et HIIT : pause automatique (enfant qui prend le téléphone, appel…). La course continue.
      if (play.type !== 'course' && p.running) { p.pause(); play.autoPaused = true; }
      saveRun();
    } else {
      Wake.on();
      try { if (Voice.ctx && Voice.ctx.state !== 'running') Voice.ctx.resume(); } catch (e) { /* ignore */ }
      p.tick(); // le rattrapage annonce lui-même le segment en cours, avec le temps restant
      if (play.autoPaused) { play.autoPaused = false; toast('Séance en pause. Touchez ▶ pour reprendre.'); }
    }
  });
  g.addEventListener('beforeunload', function (e) {
    if (play && !play.done) { saveRun(); e.preventDefault(); e.returnValue = ''; }
  });

  // ---------- Navigation ----------
  var app = $('#app');
  var route = { name: 'home' };
  var play = null; // séance en cours

  function parseHash() {
    var h = location.hash.replace(/^#\/?/, '').split('/');
    var name = h[0] || 'home';
    return { name: name, arg: h[1] ? decodeURIComponent(h[1]) : null };
  }
  function go(hash) { if (location.hash === hash) onRoute(); else location.hash = hash; }
  function onRoute() {
    var r = parseHash();
    if (play && !play.done && r.name !== 'play') {
      history.pushState(null, '', '#/play');
      if (play.locked) { Voice.buzz([60]); return; } // écran verrouillé : on ignore le retour
      openQuit();
      return;
    }
    if (r.name === 'play' && (!play || play.done)) { location.replace(play ? '#/done' : '#/'); return; }
    if (r.name === 'done' && !play) { location.replace('#/'); return; }
    closeModal(true);
    route = r;
    render();
    window.scrollTo(0, 0);
    var after = afterRoute; afterRoute = null;
    if (after) after();
  }
  var afterRoute = null;
  g.addEventListener('hashchange', onRoute);

  function render() {
    var r = route.name;
    var html;
    if (r === 'session' && D.SESSIONS[route.arg]) html = viewSession(route.arg);
    else if (r === 'play' && play) html = viewPlay();
    else if (r === 'done' && play) html = viewDone();
    else if (r === 'library') html = viewLibrary();
    else if (r === 'history') html = viewHistory();
    else if (r === 'settings') html = viewSettings();
    else { route = { name: 'home' }; html = viewHome(); }
    var tabs = ['home', 'library', 'history', 'settings'].indexOf(route.name) >= 0;
    document.body.classList.toggle('has-tabs', tabs);
    document.body.classList.toggle('in-player', route.name === 'play');
    app.innerHTML = html + (tabs ? tabBar() : '');
    mountFigures(app);
    if (route.name === 'play') bindPlayer();
  }

  function tabBar() {
    var t = [['home', 'Accueil', ICON.home], ['library', 'Exercices', ICON.list], ['history', 'Historique', ICON.hist], ['settings', 'Réglages', ICON.gear]];
    return '<nav class="tabs" aria-label="Navigation">' + t.map(function (x) {
      var on = route.name === x[0];
      return '<a href="#/' + (x[0] === 'home' ? '' : x[0]) + '" class="tab' + (on ? ' on' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' + x[2] + '<span>' + x[1] + '</span></a>';
    }).join('') + '</nav>';
  }

  // Figures : les vignettes ne s'animent que visibles (batterie) ; « data-still » = image fixe.
  var observer = 'IntersectionObserver' in g ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.target._fig && !en.target.hasAttribute('data-still')) en.target._fig.pause(!en.isIntersecting || REDUCED); });
  }) : null;
  function mountFigures(root) {
    $$('[data-fig]', root).forEach(function (el) {
      var id = el.getAttribute('data-fig');
      var f = new g.Figure(el, id, { mirror: el.getAttribute('data-mirror') === '1', label: el.getAttribute('data-label') || '' });
      el._fig = f;
      if (el.hasAttribute('data-still') || REDUCED) {
        f.pause(true);
        f.offset = (g.ANIMS[id].period || 2) * (el.hasAttribute('data-still') ? +el.getAttribute('data-still') || 0.5 : 0.5);
        f.draw(f.offset);
      } else if (observer && !el.classList.contains('bigfig')) {
        f.pause(true);
        observer.observe(el);
      }
    });
  }
  function figHtml(animId, cls, opts) {
    opts = opts || {};
    return '<div class="' + (cls || 'thumb') + '" data-fig="' + animId + '"' + (opts.mirror ? ' data-mirror="1"' : '') +
      (opts.still != null ? ' data-still="' + opts.still + '"' : '') + (opts.label ? ' data-label="' + esc(opts.label) + '"' : '') + '></div>';
  }

  // ---------- Suivi des semaines ----------
  function weekStats(n) { // n dernières semaines, la plus récente en dernier
    var ws = weekStart(new Date()).getTime(), out = [];
    for (var i = n - 1; i >= 0; i--) {
      var from = ws - i * 7 * DAY, to = from + 7 * DAY;
      var hs = S.history.filter(function (h) { return h.date >= from && h.date < to; });
      out.push({ from: from, train: hs.filter(function (h) { return h.type !== 'log'; }).length, bike: hs.filter(function (h) { return h.type === 'log'; }).length, current: i === 0 });
    }
    return out;
  }
  function daysSinceLast() {
    var t = training();
    return t.length ? Math.floor((Date.now() - t[0].date) / DAY) : null;
  }
  function lightWeek() {
    var w = weekStats(4);
    var anyLevel = S.levels.muscu > 0 || S.levels.hiit > 0;
    return anyLevel && w[0].train >= 3 && w[1].train >= 3 && w[2].train >= 3;
  }
  function estimate(sessionId) {
    if (D.SESSIONS[sessionId].type === 'log') return null;
    return E.build(sessionId, S.levels[levelKey(sessionId)], buildOpts(sessionId)).total;
  }
  function levelText(sessionId) {
    var k = levelKey(sessionId), n = E.levelsFor(D.SESSIONS[sessionId].type).length;
    if (k === 'course' && S.settings.pregnant) return 'Marche active';
    return (k === 'course' ? 'Étape' : 'Niveau') + NB + (S.levels[k] + 1) + '/' + n;
  }

  // ---------- Accueil ----------
  function viewHome() {
    var now = new Date(), wd = now.getDay();
    var week = thisWeek();
    var doneIds = {};
    week.forEach(function (h) { doneIds[h.session] = true; });
    var ws = weekStart(now);
    var strip = '';
    for (var k = 0; k < 7; k++) {
      var day = new Date(ws); day.setDate(ws.getDate() + k);
      var dIdx = day.getDay();
      var planned = D.WEEK[dIdx];
      var dayH = S.history.filter(function (h) { return sameDay(h.date, day); });
      var didH = dayH.filter(function (h) { return h.type !== 'log'; })[0] || dayH[0];
      var color = didH ? D.SESSIONS[didH.session].color : planned ? D.SESSIONS[planned].color : null;
      var isToday = sameDay(day, now);
      strip += '<div class="day' + (isToday ? ' today' : '') + (didH ? ' did' : '') + (color ? ' c-' + color : '') + (planned ? '' : ' off') + '">' +
        '<span class="dn">' + D.DAY_NAMES[dIdx].slice(0, 1) + '</span><span class="dot">' + (didH ? ICON.check : '') + '</span></div>';
    }
    var doneCount = Object.keys(D.WEEK).filter(function (d) { return doneIds[D.WEEK[d]]; }).length;
    var firstTime = !training().length;
    var todayId = firstTime ? 'muscuA' : D.WEEK[wd];

    var today;
    if (todayId) {
      var T = D.SESSIONS[todayId];
      var done = doneIds[todayId];
      today = '<section class="today-card c-' + T.color + '">' +
        '<div class="tc-top"><span class="kicker">' + (firstTime ? 'Première séance conseillée' : 'Aujourd’hui · ' + D.DAY_NAMES[wd]) + '</span>' + (done ? '<span class="pill ok">' + ICON.check + ' Fait</span>' : '') + '</div>' +
        '<h2>' + esc(T.name) + '</h2><p>' + esc(T.sub) + '</p>' +
        '<div class="tc-meta"><span>' + levelText(todayId) + '</span><span>≈ ' + minutes(estimate(todayId)) + '</span></div>' +
        '<a class="btn big light" href="#/session/' + todayId + '">' + (done ? 'Refaire' : 'Voir la séance') + '</a></section>';
    } else {
      today = '<section class="today-card c-green"><div class="tc-top"><span class="kicker">Aujourd’hui · ' + D.DAY_NAMES[wd] + '</span></div>' +
        '<h2>Repos actif</h2><p>Une balade à vélo ou une marche en famille. Ou rattrapez une séance de la semaine.</p>' +
        '<button class="btn big light" data-act="logbike">Noter une sortie vélo</button></section>';
    }

    var rows = [1, 2, 3, 4, 5].map(function (d) {
      var id = D.WEEK[d], X = D.SESSIONS[id];
      var name = id === 'course' && S.settings.pregnant ? 'Marche active' : X.name;
      return '<a class="srow c-' + X.color + (doneIds[id] ? ' done' : '') + '" href="#/session/' + id + '">' +
        '<span class="sday">' + D.DAY_NAMES[d].slice(0, 3) + '</span>' +
        '<span class="sbody"><b>' + esc(name) + '</b><small>' + esc(X.sub) + ' · ' + levelText(id) + '</small></span>' +
        '<span class="scheck" aria-label="' + (doneIds[id] ? 'Fait cette semaine' : 'À faire') + '">' + (doneIds[id] ? ICON.check : '') + '</span></a>';
    }).join('');
    var bikes = week.filter(function (h) { return h.session === 'velo'; }).length;
    var longest = S.history.filter(function (h) { return h.session === 'velo'; }).reduce(function (a, h) { return Math.max(a, Math.round(h.dur / 60)); }, 0);
    rows += '<button class="srow c-green" data-act="logbike"><span class="sday">' + ICON.bike + '</span>' +
      '<span class="sbody"><b>Sortie vélo</b><small>' + (longest ? 'Plus longue : ' + hm(longest) + ' · objectif 3 à 4' + NB + 'h' : 'En bonus · noter une sortie') +
      (bikes ? ' · ' + plural(bikes, 'sortie') + ' cette semaine' : '') + '</small></span><span class="scheck">+</span></button>';

    var banners = '';
    var gap = daysSinceLast();
    if (gap != null && gap >= 8) banners += '<div class="banner">Bon retour' + NB + '! ' + gap + ' jours sans séance : reprenez en format Express ou au niveau précédent, sans culpabiliser.</div>';
    else if (lightWeek()) banners += '<div class="banner">3 belles semaines d’affilée. Cette semaine, allégez : un niveau de moins ou le format Express, pour bien récupérer.</div>';
    if (S.settings.pregnant) banners += '<div class="banner preg">Mode grossesse : effort modéré (vous pouvez parler), exercices remplacés ou adaptés. Signaux d’alerte dans les rappels.</div>';

    return '<main class="page home">' +
      '<header class="hero"><div><span class="kicker">Objectif Tour de France 2028</span><h1>Ma remise en forme</h1></div></header>' +
      banners +
      '<section class="week"><div class="week-head"><b>Cette semaine</b><span>' + doneCount + '/5 séances</span></div><div class="strip">' + strip + '</div></section>' +
      today +
      '<h3 class="section-title">Le programme</h3><div class="slist">' + rows + '</div>' +
      tipsHtml(false) +
      '</main>';
  }

  function tipsHtml(open) {
    return '<details class="card tips"' + (open ? ' open' : '') + '><summary>Rappels et signaux d’alerte</summary><ul>' +
      '<li><b>Expirez pendant l’effort</b> en laissant le bas du ventre rentrer doucement, sans pousser vers le bas ni bloquer. Ne serrez pas le périnée en continu.</li>' +
      '<li><b>Entre chaque répétition et pendant les pauses</b>, relâchez complètement ventre, fessiers, périnée et mâchoire.</li>' +
      '<li><b>Le « dôme »</b>' + NB + ': quand vous forcez, le milieu du ventre pointe vers le haut en forme de crête. C’est le signe que la diastase travaille trop : réduisez l’amplitude ou arrêtez l’exercice. Arrêtez aussi si le bas du dos tire.</li>' +
      '<li><b>À éviter pour l’instant</b>' + NB + ': ' + D.AVOID.join(', ') + '.</li>' +
      (S.settings.pregnant ? '<li><b>Grossesse, à éviter</b>' + NB + ': ' + D.PREG_AVOID.join(', ') + '.</li>' : '') +
      '<li>Pour se relever du sol, roulez sur le côté.</li>' +
      '</ul><p class="alert-title">Arrêtez et parlez-en à la kiné si' + NB + ':</p><ul>' + D.ALERTS.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' +
      (S.settings.pregnant ? '<p class="alert-title">Grossesse : arrêtez tout de suite et appelez la sage-femme ou la maternité (le 15 en cas d’urgence) si' + NB + ':</p><ul>' +
        D.PREG_ALERTS.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' : '') +
      '</details>';
  }

  // ---------- Aperçu d'une séance ----------
  function needsOf(ids) {
    var out = [];
    ids.forEach(function (id) { (D.EX[id].need || []).forEach(function (n) { if (out.indexOf(n) < 0) out.push(n); }); });
    return out;
  }
  function viewSession(id) {
    var X = D.SESSIONS[id];
    if (X.type === 'log') { setTimeout(function () { openBikeLog(); }, 0); return viewHome(); }
    var k = levelKey(id), levels = E.levelsFor(X.type), lv = S.levels[k];
    var b = E.build(id, lv, buildOpts(id)), L = b.level;
    var preg = S.settings.pregnant;
    var desc, extra = '';
    var courseWalk = X.type === 'course' && preg;
    if (X.type === 'course') {
      var tl = [['walk', 300]].concat(L.blocks, [['walk', 300]]);
      desc = '<div class="lv-desc">' + esc(L.label) + '<br><small>+ 5' + NB + 'min de marche tranquille au début et à la fin</small></div>' +
        '<div class="timeline" aria-hidden="true">' + tl.map(function (x) { return '<i class="tl-' + x[0] + '" style="flex:' + x[1] + '"></i>'; }).join('') + '</div>' +
        (courseWalk ? '' : '<div class="legend"><span class="lg-run">Course</span><span class="lg-walk">Marche</span></div>');
      extra = courseWalk
        ? '<section class="card note"><h3>Grossesse</h3><p>La course est remplacée par de la <b>marche active</b> (ou du vélo d’appartement) : vous devez pouvoir parler.</p>' +
          '<p>Ne commencez pas la course pendant la grossesse. Si vous couriez déjà avant, seulement avec l’accord de la sage-femme ; arrêtez en cas de pesanteur, de fuite ou de douleur au pubis.</p></section>'
        : '<section class="card note"><h3>Avant de courir</h3>' +
          (g.AndroidBridge ? '<p><b>Vous pouvez éteindre l’écran</b> avec le bouton du téléphone : la séance et la voix continuent. Sinon, l’écran se verrouille' :
            '<p><b>Gardez l’appli à l’écran</b> : n’éteignez pas l’écran avec le bouton du téléphone (les annonces s’arrêteraient). L’écran se verrouille') + ' tout seul après la préparation et après chaque pause.</p>' +
          '<p>Passez à l’étape suivante après <b>2 séances réussies</b>, à 2 jours d’écart, à une allure où vous pouvez parler, sans douleur ni gêne au périnée.</p>' +
          '<details><summary>Test de reprise à faire valider par la kiné</summary><ul>' + D.RUN_TEST.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></details></section>';
    } else {
      desc = '<div class="lv-desc">' + plural(L.rounds, 'tour') + ' · ' + L.work + NB + 's d’effort / ' + L.rest + NB + 's de repos<br><small>' +
        shortDur(L.roundRest || 60) + ' de repos entre les tours</small>' + (L.note && !preg ? '<br><small class="lv-note">' + esc(L.note) + '</small>' : '') + '</div>';
      if (X.type === 'hiit') extra = '<p class="muted small pad">' + (preg ? '<b>Grossesse : rythme modéré, 5-6 sur 10, vous parlez en phrases.</b>' : 'Intensité : 7 à 8 sur 10, vous pouvez encore dire quelques mots.') + '</p>';
    }
    var mainIds = b.segs.filter(function (s) { return s.phase === 'main' && s.kind === 'work'; }).map(function (s) { return s.ex; })
      .filter(function (x, i, a) { return a.indexOf(x) === i; });
    var list = X.type === 'course' ? [] : X.list;
    var removed = list.filter(function (e) { return S.excluded.indexOf(e) >= 0 || (preg && D.EX[e].preg === 'eviter'); });
    var items = mainIds.map(function (e) {
      var ex = D.EX[e];
      var swapped = list.indexOf(e) < 0;
      var still = g.ANIMS[ex.anim].keys.length >= 4 ? 0.22 : 0.5; // image fixe au milieu du mouvement
      return '<li><button class="exrow" data-act="exinfo" data-id="' + e + '">' + figHtml(ex.anim, 'thumb', { still: still }) +
        '<span><b>' + esc(ex.name) + '</b>' + (ex.lr ? '<em class="tag">gauche + droite</em>' : '') + diffTag(e) +
        (swapped && preg ? '<em class="tag preg">version grossesse</em>' : preg && ex.pregNote ? '<em class="tag preg">adapté grossesse</em>' : '') + '</span></button></li>';
    }).join('');
    var needs = needsOf(b.segs.map(function (s) { return s.ex; }).filter(function (x, i, a) { return D.EX[x] && a.indexOf(x) === i; }));
    var fmt = formatOf(id);
    var fmtTotals = X.type === 'course' ? null : FORMATS.filter(function (f) { return !(preg && f === 'intense') && !(X.type === 'hiit' && f === 'intense'); }).map(function (f) {
      var o = buildOpts(id); o.format = f;
      return [f, E.build(id, lv, o).total];
    });
    var FMT_LABEL = { complet: 'Complet', express: 'Express', intense: 'Intense' };
    var FMT_HELP = { complet: 'Échauffement et étirements complets.', express: 'Un tour de moins, échauffement et étirements courts. Pour les jours pressés.',
      intense: 'Un tour de plus, repos plus courts et 4 exercices de cardio debout à la fin.' };
    return '<main class="page session c-' + X.color + '">' +
      '<header class="sh"><a class="iconbtn" href="#/" aria-label="Retour">' + ICON.back + '</a><div><h1>' + esc(courseWalk ? 'Marche active' : X.name) + '</h1><p>' + esc(X.sub) + '</p></div></header>' +
      (courseWalk ? '' : '<section class="card level"><div class="lv-row">' +
      '<button class="iconbtn round" data-act="lvl" data-d="-1" aria-label="Niveau précédent"' + (lv === 0 ? ' disabled' : '') + '>−</button>' +
      '<div class="lv-mid"><b>' + (k === 'course' ? 'Étape ' : 'Niveau ') + (lv + 1) + '</b><small>sur ' + levels.length + '</small></div>' +
      '<button class="iconbtn round" data-act="lvl" data-d="1" aria-label="Niveau suivant"' + (lv === levels.length - 1 ? ' disabled' : '') + '>+</button></div>') +
      (courseWalk ? '<section class="card level">' : '') +
      desc + '<div class="lv-total">Durée totale ≈ <b>' + minutes(b.total) + '</b></div></section>' +
      (fmtTotals ? '<section class="card fmt"><div class="seg" role="radiogroup" aria-label="Format">' + fmtTotals.map(function (x) {
        return '<button role="radio" aria-checked="' + (x[0] === fmt) + '" class="' + (x[0] === fmt ? 'on' : '') + '" data-act="format" data-f="' + x[0] + '"><b>' + FMT_LABEL[x[0]] + '</b><small>' + minutes(x[1]) + '</small></button>';
      }).join('') + '</div><p class="muted small">' + FMT_HELP[fmt] + '</p></section>' : '') +
      extra +
      (needs.length ? '<section class="card needs"><b>À prévoir' + NB + ':</b> ' + needs.map(function (n) { return NEED_LABEL[n] || n; }).join(', ') + '.</section>' : '') +
      (X.type === 'course' ? '<section class="card opts">' + toggle('cooldown', 'Étirements debout à la fin', '≈ 3' + NB + 'min', S.opts.cooldown) + '</section>' :
        '<section class="card opts">' + toggle('warmup', 'Échauffement', 'Décochez si vous êtes déjà échauffée (marche, vélo…)', S.opts.warmup) +
          toggle('stretch', 'Étirements à la fin', 'Vous pouvez aussi les passer pendant la séance', S.opts.stretch) + '</section>') +
      (items ? '<h3 class="section-title">' + plural(mainIds.length, 'exercice') + '</h3><ul class="exlist">' + items + '</ul>' : '') +
      (removed.length ? '<p class="muted small pad">' + (removed.length > 1 ? 'Exercices retirés' : 'Exercice retiré') + NB + ': ' + removed.map(exName).join(', ') +
        (preg ? ' (exclus ou déconseillés pendant la grossesse).' : '. Vous pouvez les réactiver dans Exercices.') + '</p>' : '') +
      '<div class="sticky-cta"><button class="btn big primary" data-act="start" data-id="' + id + '"' + (b.segs.length ? '' : ' disabled') + '>' + ICON.play + ' C’est parti</button></div>' +
      '</main>';
  }
  function toggle(key, label, sub, on) {
    return '<label class="tgl"><span><b>' + label + '</b><small>' + sub + '</small></span>' +
      '<input type="checkbox" data-opt="' + key + '"' + (on ? ' checked' : '') + '><i></i></label>';
  }

  // ---------- Séance en cours : sauvegarde / reprise ----------
  var lastRunSave = 0;
  function saveRun() {
    if (!play || play.done) return;
    var p = play.player;
    try {
      localStorage.setItem(RUN_KEY, JSON.stringify({ id: play.id, level: play.level, opts: play.opts, i: p.i, rem: p.rem,
        activeMs: p.activeMs, skippedMs: p.skippedMs, flagged: play.flagged, startedAt: play.startedAt, t: Date.now() }));
    } catch (e) { /* ignore */ }
  }
  function clearRun() { try { localStorage.removeItem(RUN_KEY); } catch (e) { /* ignore */ } }
  function pendingRun() {
    var r;
    try { r = JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); } catch (e) { r = null; }
    if (!r || !D.SESSIONS[r.id] || typeof r.i !== 'number' || Date.now() - r.t > 2 * 3600e3) { clearRun(); return null; }
    return r;
  }

  // ---------- Lecteur ----------
  function startSession(id, resume) {
    if (play && !play.done) return; // double appui
    if (play) play.player.stop();
    var lv = resume ? resume.level : S.levels[levelKey(id)];
    var opts = resume ? resume.opts : buildOpts(id);
    var b = E.build(id, lv, opts);
    if (!b.segs.length) return;
    Voice.unlock();
    muted = false;
    play = { id: id, type: D.SESSIONS[id].type, level: lv, opts: opts, build: b, startedAt: resume ? resume.startedAt : Date.now(),
      done: false, locked: false, flagged: resume && Array.isArray(resume.flagged) ? resume.flagged : [], said: {}, cueRead: {} };
    var me = null;
    var guard = function (fn) { return function () { if (play && play.player === me) fn.apply(null, arguments); }; };
    me = new E.Player(b.segs, {
      segment: guard(onSegment), count: guard(onCount), half: guard(onHalf), tick: guard(onTick), finish: guard(onFinish)
    }, SPEED);
    play.player = me;
    g.__play = play;
    go('#/play');
    Wake.on();
    Beat.on();
    if (resume && resume.i > 0 && resume.i < b.segs.length) {
      play.resuming = true;
      me.start();
      me.pause();
      me.goTo(Math.min(resume.i, b.segs.length - 1));
      play.resuming = false;
      play.pendingAnnounce = true;
      me.rem = Math.max(1000, Math.min(resume.rem, me.seg().dur * 1000));
      me.activeMs = resume.activeMs || 0;
      me.skippedMs = resume.skippedMs || 0;
      onTick(me);
      resumeWithCountdown();
    } else me.start();
    saveRun();
  }

  function viewPlay() {
    var X = D.SESSIONS[play.id];
    return '<div class="player" id="pl">' +
      '<div class="pl-top">' +
      '<button class="iconbtn ghost" data-act="quit" aria-label="Arrêter la séance">' + ICON.close + '</button>' +
      '<div class="pl-head"><div class="pl-session" id="plSession">' + esc(X.name) + '</div><div class="pl-phase" id="plPhase"></div></div>' +
      '<button class="iconbtn ghost" data-act="mute" id="plMute" aria-label="Couper le son" aria-pressed="false">' + ICON.sound + '</button>' +
      '<button class="iconbtn ghost" data-act="lock" aria-label="Verrouiller l’écran">' + ICON.lock + '</button>' +
      '</div>' +
      '<div class="pl-progress" aria-hidden="true"><i id="plBar"></i></div>' +
      '<div class="pl-stage"><div class="pl-badge" id="plBadge"><span id="plKind"></span><span id="plKindNext"> · ensuite</span></div><div class="pl-fig" id="plFig"></div>' +
      '<div class="pl-breath" id="plBreath" aria-live="polite"><i></i><span></span></div></div>' +
      '<div class="pl-info"><div class="pl-pre" id="plPre">Ensuite' + NB + ':</div><h2 id="plName"></h2><div class="pl-side" id="plSide"></div>' +
      '<div class="pl-preg" id="plPreg"></div>' +
      '<p class="pl-cue" id="plCue" data-act="cue" title="Toucher pour lire en entier"></p>' +
      '<div class="pl-tools"><button class="pl-tool" data-act="readcue" id="plRead">' + ICON.sound + ' Lire la consigne</button>' +
      '<button class="pl-tool" data-act="skipwarm" id="plSkipWarm"><span>Passer l’échauffement</span>' + ICON.next + '</button></div>' +
      '<div class="pl-up" id="plUp"></div>' +
      '<button class="pl-hurt" data-act="hurt" id="plHurt">Ça tire / douleur</button></div>' +
      '<div class="pl-bottom">' +
      '<div class="pl-timer"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" class="ring-bg"/><circle cx="60" cy="60" r="54" class="ring" id="plRing"/></svg>' +
      '<div class="pl-time" id="plTime" role="timer" aria-live="off">0</div><div class="ring-lbl" id="plRingLbl"></div></div>' +
      '<div class="pl-controls" id="plCtrl">' +
      '<button class="iconbtn ctl" data-act="prev" aria-label="Exercice précédent">' + ICON.prev + '</button>' +
      '<button class="iconbtn ctl main" data-act="toggle" id="plToggle" aria-label="Pause">' + ICON.pause + '</button>' +
      '<button class="iconbtn ctl" data-act="next" aria-label="Passer">' + ICON.next + '</button>' +
      '</div>' +
      '<div class="pl-rest" id="plRest"><button class="btn ghostw" data-act="plus">+15' + NB + 's</button><button class="btn big white" data-act="next">Passer ' + ICON.next + '</button></div>' +
      '</div>' +
      '<div class="pl-lock" id="plLock"><div class="lk-phase" id="lkPhase"></div><div class="lk-time" id="lkTime"></div><div class="lk-name" id="lkName"></div><div class="lk-next" id="lkNext"></div>' +
      '<button class="lk-btn" id="lkBtn"><i></i><span>Maintenir pour déverrouiller</span></button>' +
      (g.AndroidBridge && play.type === 'course' && S.settings.wake ? '<div class="lk-tip">Vous pouvez éteindre l’écran avec le bouton du téléphone : la séance continue.</div>' : '') + '</div>' +
      '</div>';
  }

  function bindPlayer() {
    play.fig = new g.Figure($('#plFig'), 'squat', { label: 'Démonstration de l’exercice' });
    play.shownRunning = null;
    var p = play.player;
    if (p.started) { onSegment(p.i, p.seg(), true); onTick(p); }
    if (play.locked) setLock(true);
    var btn = $('#lkBtn'), hold = null;
    var startHold = function (e) {
      e.preventDefault();
      btn.classList.add('holding');
      hold = setTimeout(function () { setLock(false); }, 900);
    };
    var endHold = function () { btn.classList.remove('holding'); clearTimeout(hold); };
    btn.addEventListener('pointerdown', startHold);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { btn.addEventListener(ev, endHold); });
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function setLock(on) {
    if (!play) return;
    play.locked = on;
    clearTimeout(play.relockTimer);
    var el = $('#plLock');
    if (el) el.classList.toggle('on', on);
    if (on) { onSegment(play.player.i, play.player.seg(), true); onTick(play.player); }
  }
  // Course : reverrouille l'écran quelques secondes après une reprise
  function scheduleRelock() {
    if (!play || play.type !== 'course') return;
    clearTimeout(play.relockTimer);
    play.relockTimer = setTimeout(function () { if (play && !play.done && play.player.running && !play.locked) setLock(true); }, Math.max(300, 5000 / SPEED));
  }

  function remainingMin(p) { return Math.max(0, Math.round((p.total * (1 - p.progress())) / 60000)); }
  function phaseText(seg) {
    if (seg.phase === 'warmup') return seg.kind === 'walk' ? 'Échauffement' : 'Échauffement' + (seg.idx ? ' ' + seg.idx + '/' + seg.count : '');
    if (seg.phase === 'cooldown') return seg.kind === 'walk' ? 'Retour au calme' : 'Étirements' + (seg.idx ? ' ' + seg.idx + '/' + seg.count : '');
    if (seg.phase === 'finisher') return 'Finisher cardio' + (seg.idx ? ' ' + seg.idx + '/' + seg.count : '');
    if (seg.kind === 'run') return 'Course ' + seg.idx + '/' + seg.count;
    if (seg.kind === 'walk') return seg.active ? 'Marche active' : 'Marche ' + seg.idx + '/' + seg.count;
    if (seg.kind === 'roundrest') return 'Tour ' + (seg.round + 1) + '/' + seg.rounds + ' à suivre';
    if (seg.round) return 'Tour ' + seg.round + '/' + seg.rounds + (seg.idx ? ' · Exo ' + seg.idx + '/' + seg.count : '');
    return '';
  }
  function kindLabel(seg) {
    switch (seg.kind) {
      case 'prep': return 'Préparez-vous';
      case 'rest': return 'Repos';
      case 'roundrest': return 'Fin du tour ' + seg.round + '/' + seg.rounds;
      case 'switch': return 'Changez de côté';
      case 'trans': return seg.label === 'start' ? 'Échauffement terminé' : seg.label === 'cool' ? 'Place aux étirements' : seg.label === 'finisher' ? 'Finisher cardio' : 'Préparez-vous';
      case 'run': return 'Course';
      case 'walk': return 'Marche';
      default: return seg.phase === 'cooldown' ? 'Étirement' : seg.phase === 'warmup' ? 'Échauffement' : 'Effort';
    }
  }
  function segClass(seg) {
    if (seg.kind === 'run') return 'k-run';
    if (seg.kind === 'walk') return seg.phase === 'main' ? 'k-walk' : 'k-walk2';
    if (E.isRest(seg)) return seg.kind === 'prep' || seg.kind === 'trans' ? 'k-prep' : 'k-rest';
    return seg.phase === 'warmup' ? 'k-warm' : seg.phase === 'cooldown' ? 'k-cool' : 'k-work';
  }
  function nextWork(i) {
    var segs = play.player.segs;
    for (var k = i + 1; k < segs.length; k++) if (!E.isRest(segs[k])) return segs[k];
    return null;
  }
  // Premier segment après l'échauffement (-1 s'il n'y en a pas)
  function warmEnd(i) {
    var segs = play.player.segs;
    for (var k = i + 1; k < segs.length; k++) if (segs[k].phase !== 'warmup') return k;
    return -1;
  }
  // « Passer… » en entier : échauffement → corps de séance ; marche de fin → étirements ; étirements → fin de séance
  function skipTo(i) {
    var segs = play.player.segs, seg = segs[i];
    if (seg.phase === 'warmup') return warmEnd(i);
    if (seg.phase !== 'cooldown') return -1;
    return seg.kind === 'walk' ? i + 1 : segs.length;
  }
  function pregOn() { return play && play.opts && play.opts.pregnant; }

  function onSegment(i, seg, silent) {
    if (!play) return;
    var ex = D.EX[seg.ex] || {};
    var p = play.player;
    // Exercice signalé « ça tire » : on le saute pour le reste de la séance
    if (!silent && seg.phase === 'main' && play.flagged.indexOf(seg.ex) >= 0 && (seg.kind === 'work' || seg.kind === 'switch')) {
      setTimeout(function () { if (play && play.player === p && p.i === i) p.next(); }, 0);
      return;
    }
    if (play.type === 'course' && seg.kind === 'walk' && seg.phase === 'warmup' && !play.autoLocked && !silent) {
      play.autoLocked = true;
      setTimeout(function () { if (play && !play.done && !play.locked) setLock(true); }, 0);
    }
    play.breathPhase = null;
    play.segSaid = {};
    var pl = $('#pl');
    if (pl) {
      var rest = E.isRest(seg);
      pl.className = 'player ' + segClass(seg) + (rest ? ' is-rest' : '') + (p.running || !p.started ? '' : ' paused');
      $('#plName').textContent = ex.name || '';
      $('#plSide').textContent = sideLabel(seg.side);
      $('#plPre').style.display = rest && seg.kind !== 'switch' ? '' : 'none';
      var nx = p.segs[i + 1];
      var then = (seg.kind === 'run' || seg.kind === 'walk') && nx && (nx.kind === 'run' || nx.kind === 'walk')
        ? ' Ensuite' + NB + ': ' + (nx.kind === 'run' ? 'course' : 'marche') + ' ' + shortDur(nx.dur) + '.' : '';
      var cue = seg.kind === 'run' ? 'Allure où vous pouvez parler. Petits pas rapides, pied sous le corps, expirez sans bloquer.' + then :
        seg.kind === 'walk' ? (seg.active ? 'Marche rapide : vous devez pouvoir parler en phrases.' : seg.phase === 'main' ? 'Marchez d’un bon pas, respirez.' : seg.phase === 'warmup' ? 'Marche tranquille pour vous échauffer.' : 'Marche tranquille pour récupérer.') + then :
        exCue(seg.ex);
      var cueEl = $('#plCue');
      cueEl.textContent = cue;
      cueEl.classList.remove('full');
      var pn = pregOn() && ex.pregNote ? ex.pregNote : '';
      $('#plPreg').textContent = pn ? 'Grossesse' + NB + ': ' + pn : '';
      $('#plPhase').textContent = phaseText(seg);
      $('#plKind').textContent = kindLabel(seg);
      $('#plKindNext').style.display = rest && seg.kind !== 'switch' && seg.kind !== 'prep' ? '' : 'none';
      $('#plRingLbl').textContent = seg.kind === 'rest' || seg.kind === 'roundrest' ? 'repos' : '';
      $('#plUp').textContent = '';
      $('#plHurt').style.display = !rest && seg.phase === 'main' && seg.kind === 'work' ? '' : 'none';
      $('#plSkipWarm').style.display = skipTo(i) >= 0 ? '' : 'none';
      $('#plSkipWarm span').textContent = seg.phase === 'warmup' ? 'Passer l’échauffement' : seg.kind === 'walk' ? 'Passer la marche' : 'Passer les étirements';
      $('#plRead').style.display = cue ? '' : 'none';
      if (play.fig && ex.anim) play.fig.set(ex.anim, seg.side === 'd');
      if (play.fig) play.fig.pause(!p.running);
      $('#plBreath').classList.toggle('on', !!ex.breath && !rest);
      var kl = kindLabel(seg);
      $('#lkPhase').textContent = phaseText(seg);
      $('#lkName').textContent = kl + (ex.name && ex.name !== kl ? ' · ' + ex.name : '') + (seg.side ? ' · ' + sideLabel(seg.side).toLowerCase() : '');
      $('#lkNext').textContent = nx ? 'Ensuite' + NB + ': ' + (nx.kind === 'run' ? 'course ' + shortDur(nx.dur) : nx.kind === 'walk' ? 'marche ' + shortDur(nx.dur) : (E.isRest(nx) ? kindLabel(nx).toLowerCase() : exName(nx.ex))) : 'Dernière ligne droite';
      play.shownRunning = null;
    }
    saveRun();
    if (silent || play.resuming) return;
    var work = !E.isRest(seg);
    // Signaux distincts : course (3 vibrations, aigu), marche (1 longue, grave), effort (double bip), repos (bip grave)
    if (seg.kind === 'run') { Voice.buzz([100, 60, 100, 60, 100]); Voice.beep(988, 120); Voice.beep(988, 120, 0.18); Voice.beep(1319, 200, 0.36); }
    else if (seg.kind === 'walk') { Voice.buzz([450]); Voice.beep(440, 400); }
    else if (work) { Voice.buzz([160]); Voice.beep(880, 160); Voice.beep(1175, 220, 0.2); }
    else { Voice.buzz([80]); Voice.beep(520, 250); }
    var elapsed = seg.dur * 1000 - p.rem;
    Voice.say(announce(seg, elapsed > 2500 * SPEED ? p.rem / 1000 : null), true);
    // Consigne lue une fois par séance : pendant un repos assez long, sinon au début de l'exercice
    var cueEx = seg.ex && D.EX[seg.ex];
    if (S.settings.readCue && cueEx && cueEx.cue && !play.cueRead[seg.ex] && elapsed < 2500 * SPEED &&
        ((seg.kind === 'rest' && seg.dur >= 15) || seg.kind === 'work')) {
      play.cueRead[seg.ex] = true;
      Voice.say(exCue(seg.ex), false);
    }
  }

  // remSec : en cas de rattrapage (retour après écran éteint), annonce le temps restant
  function announce(seg, remSec) {
    var ex = D.EX[seg.ex] || {}, name = exName(seg.ex), side = seg.side ? ', ' + sideLabel(seg.side).toLowerCase() : '';
    if (remSec != null && (seg.kind === 'run' || seg.kind === 'walk')) return (seg.kind === 'run' ? 'Course' : 'Marche') + ', encore ' + spokenDur(Math.round(remSec / 5) * 5 || remSec);
    var preg = pregOn() && ex.pregSay ? ', ' + ex.pregSay : '';
    switch (seg.kind) {
      case 'prep': return 'Préparez-vous. ' + (seg.ex === 'marche' ? 'On commence par 5 minutes de marche.' : 'Premier exercice : ' + name + side + preg);
      case 'trans':
        if (seg.label === 'start') return 'Échauffement terminé. Ensuite : ' + name + side + preg;
        if (seg.label === 'cool') return 'Bravo ! Place aux étirements. ' + name + side + preg;
        if (seg.label === 'finisher') return 'Dernier effort : 2 minutes de cardio debout. ' + name;
        return 'Ensuite : ' + name + side + preg;
      case 'rest': return 'Repos. Ensuite : ' + name + side + preg;
      case 'roundrest': return 'Tour ' + seg.round + ' terminé. ' + spokenDur(seg.dur) + ' de repos. Relâchez tout.';
      case 'switch': return 'Changez de côté';
      case 'run':
        return (seg.count > 1 ? (seg.idx === seg.count ? 'Dernière course ! ' : 'Course ' + seg.idx + ' sur ' + seg.count + '. ') : '') + 'Courez ' + spokenDur(seg.dur);
      case 'walk':
        if (seg.phase === 'warmup') return 'Échauffement : marchez ' + spokenDur(seg.dur);
        if (seg.phase === 'cooldown') return (play.type === 'course' && !seg.active && !pregOn() ? 'Bravo, la course est finie. ' : 'Bravo ! ') + 'Marchez ' + spokenDur(seg.dur) + ' pour récupérer.';
        if (seg.active) return 'Marche active, ' + spokenDur(seg.dur) + '. Vous devez pouvoir parler.';
        return 'Marchez ' + spokenDur(seg.dur) + '. Il reste ' + spokenDur(remainingMin(play.player) * 60) + ' de séance.';
      default: {
        var lastRound = seg.round && seg.rounds > 1 && seg.round === seg.rounds && seg.idx === 1 ? 'Dernier tour ! ' : '';
        var tip = '';
        if (seg.phase === 'main' && ex.tip && (seg.round === 1 || !seg.round) && seg.side !== 'd') tip = '. ' + (diffText(seg.ex) || ex.tip);
        if (seg.phase === 'finisher' && pregOn() && ex.pregSay) tip = ', ' + ex.pregSay;
        return lastRound + name + side + preg + tip;
      }
    }
  }
  function onCount(n, seg) {
    // Sur les transitions courtes, on ne coupe pas l'annonce de l'exercice suivant
    Voice.say(String(n), n < 3 || seg.dur >= 10);
    Voice.beep(660, 120);
  }
  function onHalf(seg) {
    if (seg.kind === 'run' || seg.kind === 'walk') { if (seg.dur < 600) Voice.say('Encore 30 secondes', true); }
    else Voice.say('Encore 30 secondes', true);
  }

  function onTick(p) {
    if (!play || route.name !== 'play') return;
    var seg = p.seg();
    var time = $('#plTime');
    if (!time) return;
    var t = p.rem / 1000;
    var txt = play.counting ? String(play.countN) : timerText(t);
    if (time.textContent !== txt) { time.textContent = txt; time.classList.toggle('long', txt.length > 2); }
    var segS = p.segMs() / 1000;
    var frac = segS ? Math.max(0, Math.min(1, t / segS)) : 0;
    var C = 2 * Math.PI * 54;
    var ring = $('#plRing');
    ring.style.strokeDasharray = C.toFixed(1);
    ring.style.strokeDashoffset = (C * (1 - frac)).toFixed(1);
    $('#plBar').style.width = (p.progress() * 100).toFixed(2) + '%';
    var running = p.running && !play.counting;
    if (play.shownRunning !== running) {
      play.shownRunning = running;
      var tg = $('#plToggle');
      tg.innerHTML = running ? ICON.pause : ICON.play;
      tg.setAttribute('aria-label', running ? 'Pause' : 'Reprendre');
      $('#pl').classList.toggle('paused', !running && !p.finished);
      $('#plKind').textContent = !running && !p.finished ? (play.counting ? 'Reprise' : 'En pause') : kindLabel(seg);
      if (play.fig) play.fig.pause(!running);
    }
    var rm = remainingMin(p);
    var sess = D.SESSIONS[play.id].name + (rm ? ' · reste ' + rm + NB + 'min' : '');
    if ($('#plSession').textContent !== sess) $('#plSession').textContent = sess;
    // Ensuite : pendant les 5 dernières secondes d'un effort
    var up = '';
    if (!E.isRest(seg) && t <= 5 && seg.kind === 'work') {
      var nw = nextWork(p.i);
      if (nw && nw.ex !== seg.ex) up = 'Ensuite' + NB + ': ' + exName(nw.ex);
    }
    if ($('#plUp').textContent !== up) $('#plUp').textContent = up;
    if (play.locked) {
      $('#lkTime').textContent = txt;
      $('#lkPhase').textContent = phaseText(seg) + (rm ? ' · reste ' + rm + NB + 'min' : '');
    }
    // Annonces en cours de segment (seulement quand ça tourne)
    if (running) {
      var ex = D.EX[seg.ex] || {};
      // Mi-temps (segments de 20 à 89 s) : bip + temps restant, et rappel de la consigne à partir du 2e tour
      var tipNow = seg.kind === 'work' && seg.phase === 'main' && seg.round > 1 && ex.tip && seg.dur >= 30;
      var halfOk = seg.kind === 'work' && !ex.breath && seg.dur >= 20 && seg.dur < 90;
      if (halfOk && t <= seg.dur / 2 && !play.segSaid.half) {
        play.segSaid.half = true;
        if (t > seg.dur / 2 - Math.max(2, 0.3 * SPEED)) { // pas après une reprise tardive
          Voice.buzz([60, 80, 60]); Voice.beep(1047, 90); Voice.beep(1047, 90, 0.15);
          Voice.say('Moitié, encore ' + spokenDur(Math.round(t / 5) * 5 || Math.round(t)) + (tipNow ? '. ' + ex.tip : ''), false);
        }
      }
      if (!halfOk && tipNow && t <= seg.dur / 2 && !play.segSaid.mid) {
        play.segSaid.mid = true; Voice.say(ex.tip, false);
      }
      // Course et marche longues : temps restant toutes les 5 minutes
      if ((seg.kind === 'run' || seg.kind === 'walk') && seg.dur >= 600) {
        var mark = Math.ceil(t / 300) * 300;
        if (mark < seg.dur && t <= mark && t > mark - 2 && mark > 30 && !play.segSaid['m' + mark]) {
          play.segSaid['m' + mark] = true; Voice.say('Encore ' + spokenDur(mark), false);
        }
      }
      var br = $('#plBreath');
      if (br.classList.contains('on')) {
        var c = (segS - t) % 10;
        var inhale = c < 4;
        if (play.breathPhase !== inhale) {
          play.breathPhase = inhale;
          br.querySelector('span').textContent = inhale ? 'Inspirez' : 'Expirez';
          br.classList.toggle('in', inhale);
          if (t > 2) Voice.say(inhale ? 'Inspirez' : 'Expirez', false);
        }
      }
    }
    if (Date.now() - lastRunSave > 5000) { lastRunSave = Date.now(); saveRun(); }
  }

  // Reprise après pause : décompte de 3 s affiché dans le grand minuteur
  function resumeWithCountdown() {
    var p = play.player;
    if (play.counting || p.running || p.finished) return;
    Voice.unlock();
    play.counting = true;
    play.shownRunning = null;
    var step = Math.max(80, 1000 / SPEED), n = 3;
    var tickDown = function () {
      if (!play || !play.counting) return;
      if (n === 0) {
        play.counting = false; p.resume(); play.shownRunning = null; onTick(p);
        if (play.pendingAnnounce) { play.pendingAnnounce = false; Voice.say(announce(p.seg()), false); }
        scheduleRelock();
        return;
      }
      play.countN = n;
      Voice.say(String(n), true);
      onTick(p);
      if ($('#plKind')) $('#plKind').textContent = 'Reprise';
      n--;
      play.countTimer = setTimeout(tickDown, step);
    };
    tickDown();
  }
  function cancelCountdown() {
    if (!play || !play.counting) return;
    clearTimeout(play.countTimer);
    play.counting = false;
    play.shownRunning = null;
    onTick(play.player);
  }

  function onFinish() {
    if (!play) return;
    Wake.off();
    Beat.off();
    clearRun();
    Voice.buzz([200, 100, 200]);
    Voice.say('Bravo, séance terminée !', true);
    play.done = true;
    play.complete = play.player.doneRatio() >= 0.8;
    play.locked = false;
    play.endedAt = Date.now();
    go('#/done');
  }

  function openQuit() {
    if (!play || $('.modal')) return;
    cancelCountdown();
    var wasRunning = play.player.running;
    play.player.pause();
    openModal('<h3>Arrêter la séance' + NB + '?</h3><p class="muted">Vous pouvez enregistrer ce que vous avez déjà fait.</p>' +
      '<div class="mbtns"><button class="btn big primary" data-act="resume">Continuer la séance</button>' +
      '<button class="btn big" data-act="stopsave">Terminer et enregistrer</button>' +
      '<button class="btn big danger-t" data-act="stopdrop">Quitter sans enregistrer</button></div>', function () {
      if (wasRunning && play && !play.done) resumeWithCountdown();
    });
  }
  function endSession(saveIt) {
    if (!play) return;
    cancelCountdown();
    clearTimeout(play.relockTimer);
    play.player.stop();
    if (g.speechSynthesis) g.speechSynthesis.cancel();
    Wake.off();
    Beat.off();
    clearRun();
    muted = false;
    play.done = true;
    play.complete = false;
    play.locked = false;
    play.endedAt = Date.now();
    if (saveIt) go('#/done');
    else { play = null; go('#/'); }
  }

  // « Ça tire » : on passe l'exercice, il sera sauté jusqu'à la fin et signalé
  function flagHurt() {
    var p = play.player, seg = p.seg();
    if (seg.kind !== 'work' || seg.phase !== 'main') return;
    if (play.flagged.indexOf(seg.ex) < 0) play.flagged.push(seg.ex);
    Voice.say('C’est noté. On passe cet exercice.', true);
    toast(exName(seg.ex) + ' : noté, il sera passé jusqu’à la fin.');
    var k = p.i + 1;
    while (k < p.segs.length && p.segs[k].ex === seg.ex && (p.segs[k].kind === 'switch' || p.segs[k].kind === 'work')) k++;
    p.goTo(k);
  }

  // ---------- Fin de séance ----------
  function viewDone() {
    var X = D.SESSIONS[play.id];
    var secs = Math.round(play.player.activeMs / 1000 / SPEED) || Math.round((play.endedAt - play.startedAt) / 1000);
    var segs = play.build.segs.slice(0, play.player.i + (play.player.finished ? 1 : 0));
    var stat;
    if (X.type === 'course') {
      var runs = segs.filter(function (s) { return s.kind === 'run'; }).length;
      var all = play.build.segs.filter(function (s) { return s.kind === 'run'; }).length;
      stat = all ? '<b>' + runs + '/' + all + '</b><small>fractions de course</small>' : '<b>' + minutes(play.build.total) + '</b><small>de marche</small>';
    } else {
      var rounds = segs.reduce(function (a, s) { return s.round ? Math.max(a, s.round) : a; }, 0);
      var nEx = play.build.segs.filter(function (s) { return s.phase === 'main' && s.kind === 'work'; }).map(function (s) { return s.ex; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).length;
      stat = '<b>' + rounds + NB + '×' + NB + nEx + '</b><small>tours × exercices</small>';
    }
    var pct = Math.round(play.player.doneRatio() * 100);
    var sym = [['fuite', 'Fuite'], ['pesanteur', 'Pesanteur'], ['relachement', 'Périnée difficile à relâcher']];
    if (play.opts.pregnant) sym = sym.concat([['pubis', 'Douleur au pubis ou au bassin'], ['contractions', 'Contractions'], ['saignement', 'Saignement ou perte de liquide'], ['vertige', 'Vertige ou essoufflement anormal']]);
    return '<main class="page done c-' + X.color + '">' +
      '<div class="done-hero"><div class="medal">' + ICON.check + '</div><h1>' + (play.complete ? 'Bravo' + NB + '!' : 'Bien joué') + '</h1>' +
      '<p>' + esc(X.name) + ' · ' + levelText(play.id) + (play.complete ? '' : ' · ' + pct + NB + '% de l’effort fait') + '</p>' +
      '<div class="stats"><div><b>' + mmss(secs) + '</b><small>durée</small></div><div>' + stat + '</div></div></div>' +
      '<section class="card"><h3>Comment c’était' + NB + '?</h3><div class="feel" id="feel" role="group" aria-label="Ressenti">' +
      '<button data-feel="facile">Facile</button><button data-feel="bien" class="on">Bien</button><button data-feel="dur">Dur</button></div>' +
      '<label class="range"><span><b>Douleur au bas du dos</b><output id="painOut">0/10</output></span>' +
      '<input type="range" id="pain" min="0" max="10" step="1" value="0" aria-label="Douleur au bas du dos, de 0 à 10"></label>' +
      '<div class="symptoms"><span class="small muted">Pendant ou après la séance' + NB + ':</span>' +
      sym.map(function (s) { return '<label class="chk"><input type="checkbox" data-sym="' + s[0] + '"><span>' + s[1] + '</span></label>'; }).join('') + '</div>' +
      (play.flagged.length ? '<div class="flagged"><b>Signalé pendant la séance' + NB + ':</b>' + play.flagged.map(function (f) {
        return '<label class="chk"><input type="checkbox" data-exflag="' + f + '"><span>Exclure « ' + esc(exName(f)) + ' » de mes séances</span></label>';
      }).join('') + '</div>' : '') +
      '<textarea id="note" rows="2" placeholder="Note (facultatif) : ce qui a été difficile, une gêne…"></textarea></section>' +
      '<div class="sticky-cta"><button class="btn big primary" data-act="savedone">Enregistrer</button></div></main>';
  }

  function canLevelUp(k, level) {
    if (S.settings.pregnant) return false; // pendant la grossesse, on entretient
    var mine = S.history.filter(function (h) { return h.type !== 'log' && levelKey(h.session) === k; }).slice(0, 2);
    if (mine.length < 2) return false;
    var gap = (mine[0].date - mine[1].date) / DAY;
    if (gap < 1.5 || gap > 10) return false; // au moins 2 jours d'écart, au plus 10 jours
    return mine.every(function (h) {
      return h.level === level && h.complete && (h.painLevel || 0) <= 2 && !(h.symptoms || []).length && !(h.flagged || []).length && h.feel !== 'dur';
    }) && (k === 'course' || mine.some(function (h) { return h.feel === 'facile'; }));
  }

  var URGENT = ['contractions', 'saignement', 'vertige'];
  function saveDone() {
    if (!play || play.saved) return;
    play.saved = true;
    var feelBtn = $('#feel .on');
    var feel = feelBtn ? feelBtn.getAttribute('data-feel') : 'bien';
    var painLevel = +$('#pain').value || 0;
    var symptoms = $$('[data-sym]').filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-sym'); });
    var toExclude = $$('[data-exflag]').filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-exflag'); });
    var note = $('#note').value.trim();
    var X = D.SESSIONS[play.id];
    var secs = Math.round(play.player.activeMs / 1000 / SPEED) || Math.round((play.endedAt - play.startedAt) / 1000);
    S.history.unshift({
      id: Date.now().toString(36), date: play.startedAt, session: play.id, level: play.level, type: X.type, format: play.opts.format,
      dur: secs, complete: play.complete, feel: feel, pain: painLevel >= 3, painLevel: painLevel, symptoms: symptoms, flagged: play.flagged.slice(), note: note, sent: false
    });
    // Exercice qui a tiré en version dure : retour à la version normale
    var eased = play.flagged.filter(function (id) { return S.diff[id] === 1; });
    eased.forEach(function (id) { delete S.diff[id]; });
    toExclude.forEach(function (id) { if (S.excluded.indexOf(id) < 0) S.excluded.push(id); });
    save();
    clearRun();
    muted = false;
    var k = levelKey(play.id), max = E.levelsFor(X.type).length - 1;
    var cur = S.levels[k];
    var suggestUp = cur < max && cur === play.level && canLevelUp(k, cur);
    play = null;
    var urgent = symptoms.some(function (s) { return URGENT.indexOf(s) >= 0; });
    if (urgent) {
      afterRoute = function () {
        openModal('<h3>Contactez votre sage-femme</h3><p>Vous avez signalé un symptôme qui doit être vu rapidement. Appelez votre sage-femme ou la maternité. En cas d’urgence, faites le 15.</p>' +
          '<div class="mbtns"><button class="btn big primary" data-act="closemodal">J’ai compris</button></div>');
      };
    } else if (suggestUp) {
      afterRoute = function () {
        var what = k === 'course' ? 'l’étape ' + (cur + 2) : 'le niveau ' + (cur + 2);
        var to = k === 'course' ? 'à l’étape ' + (cur + 2) : 'au niveau ' + (cur + 2);
        openModal('<h3>On monte d’un cran' + NB + '?</h3><p>Deux séances réussies d’affilée. Prochaine fois' + NB + ': ' + what + (k === 'muscu' ? ' (pour les 3 séances de muscu)' : '') + '.</p>' +
          '<div class="mbtns"><button class="btn big primary" data-act="lvlup" data-k="' + k + '">Oui, passer ' + to + '</button>' +
          '<button class="btn big" data-act="closemodal">Non, je reste</button></div>');
      };
    } else if (painLevel >= 3 || symptoms.length) {
      toast('Noté. Restez au même niveau et parlez-en à la kiné' + (S.settings.pregnant ? ' ou à la sage-femme.' : '.'));
    } else if (eased.length) {
      toast('Séance enregistrée. Remis en version normale' + NB + ': ' + eased.map(exName).join(', '));
    } else if (feel === 'dur') {
      toast('C’est normal au début. Demain : repos ou marche. Restez à ce niveau, ou essayez le format Express.');
    } else toast('Séance enregistrée');
    go('#/');
  }

  // ---------- Bibliothèque ----------
  function viewLibrary() {
    var preg = S.settings.pregnant;
    var groups = [
      ['Échauffement', D.WARMUP.map(function (w) { return w[0]; })],
      ['Musculation', uniq([].concat(D.SESSIONS.muscuA.list, D.SESSIONS.muscuB.list, D.SESSIONS.muscuC.list))],
      ['HIIT sans sauts', D.SESSIONS.hiit.list],
      ['Étirements', D.COOLDOWN.map(function (c) { return c[0]; })]
    ];
    if (preg) groups.push(['Versions grossesse', ['pont_sureleve', 'respiration_assise']]);
    return '<main class="page lib"><header class="hero small"><h1>Exercices</h1><p>Touchez un exercice pour voir la consigne, régler sa difficulté ou l’exclure.</p></header>' +
      groups.map(function (gr) {
        return '<h3 class="section-title">' + gr[0] + '</h3><div class="grid">' + gr[1].map(function (id) {
          var ex = D.EX[id], off = S.excluded.indexOf(id) >= 0;
          return '<button class="excard' + (off ? ' off' : '') + '" data-act="exinfo" data-id="' + id + '">' + figHtml(ex.anim, 'thumb', { label: ex.name }) +
            '<b>' + esc(ex.name) + '</b>' + (ex.en ? '<small class="en">' + esc(ex.en) + '</small>' : '') + (off ? '<em class="tag warn">exclu</em>' : '') + diffTag(id) +
            (preg && ex.preg === 'eviter' ? '<em class="tag warn">grossesse : non</em>' : preg && ex.preg === 'remplacer' ? '<em class="tag preg">remplacé</em>' : '') + '</button>';
        }).join('') + '</div>';
      }).join('') +
      '<section class="card avoid"><h3>À éviter pour l’instant</h3><p class="muted small">En attendant l’avis de la kiné' + NB + ':</p><ul>' +
      D.AVOID.concat(preg ? D.PREG_AVOID : []).map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul></section></main>';
  }
  function diffTag(id) { var l = diffLabel(id); return l ? '<em class="tag diff">' + l + '</em>' : ''; }
  function diffHtml(id) {
    if (!D.VARIANTS[id]) return '';
    var d = diffOf(id), off = hardOff(id);
    return '<div id="exDiff"><div class="seg" role="radiogroup" aria-label="Difficulté">' + [[-1, 'Plus facile'], [0, 'Normal'], [1, 'Plus dur']].map(function (x) {
      return '<button role="radio" aria-checked="' + (x[0] === d) + '" class="' + (x[0] === d ? 'on' : '') + '" data-act="diff" data-id="' + id + '" data-d="' + x[0] + '"' +
        (x[0] > 0 && off ? ' disabled' : '') + '><b>' + x[1] + '</b></button>';
    }).join('') + '</div><p class="muted small">' + (d ? esc(diffText(id)) : off ? '« Plus dur »' + NB + ': ' + off + '.' : 'Réglage gardé pour les prochaines séances.') + '</p></div>';
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  function openExInfo(id) {
    var ex = D.EX[id], off = S.excluded.indexOf(id) >= 0;
    var used = Object.keys(D.SESSIONS).filter(function (s) { return (D.SESSIONS[s].list || []).indexOf(id) >= 0; }).map(function (s) { return D.SESSIONS[s].name; });
    if (D.WARMUP.some(function (w) { return w[0] === id; })) used.push('Échauffement');
    if (D.COOLDOWN.some(function (c) { return c[0] === id; })) used.push('Étirements');
    var preg = '';
    if (S.settings.pregnant) preg = ex.preg === 'eviter' ? 'Retiré pendant la grossesse (sauf avis de la kiné).' : ex.preg === 'remplacer' ? 'Remplacé par « ' + exName(ex.swap) + ' ».' : ex.pregNote || '';
    openModal('<button class="iconbtn mclose" data-act="closemodal" aria-label="Fermer">' + ICON.close + '</button>' +
      figHtml(ex.anim, 'bigfig', { label: ex.name }) + '<h3>' + esc(ex.name) + (ex.en ? ' <small class="en">(' + esc(ex.en) + ')</small>' : '') + '</h3>' +
      (ex.lr ? '<p class="tag">Côté gauche puis côté droit</p>' : '') +
      diffHtml(id) + '<p>' + esc(ex.cue) + '</p>' + (ex.need ? '<p class="muted small">Il vous faut' + NB + ': ' + ex.need.map(function (n) { return NEED_LABEL[n] || n; }).join(', ') + '</p>' : '') +
      (preg ? '<p class="muted small"><b>Grossesse</b>' + NB + ': ' + esc(preg) + '</p>' : '') +
      (used.length ? '<p class="muted small">Dans' + NB + ': ' + esc(used.join(', ')) + '</p>' : '') +
      '<label class="tgl"><span><b>Exclure de mes séances</b><small>Par exemple si la kiné le déconseille</small></span>' +
      '<input type="checkbox" data-exclude="' + id + '"' + (off ? ' checked' : '') + '><i></i></label>' +
      '<div class="mbtns"><button class="btn big" data-act="closemodal">Fermer</button></div>');
  }

  // ---------- Historique ----------
  var FEEL = { facile: 'Facile', bien: 'Bien', dur: 'Dur' };
  var SYM = { fuite: 'Fuite', pesanteur: 'Pesanteur', relachement: 'Relâchement difficile', pubis: 'Pubis', contractions: 'Contractions', saignement: 'Saignement', vertige: 'Vertige' };
  function viewHistory() {
    var h = S.history;
    var firstWeek = h.length ? weekStart(h[h.length - 1].date).getTime() : Date.now();
    var weeks = weekStats(8).filter(function (w) { return w.from >= firstWeek || w.current; });
    var kept = weeks.filter(function (w) { return !w.current && w.train >= 3; }).length;
    var past = weeks.filter(function (w) { return !w.current && w.from >= weekStart(h.length ? h[h.length - 1].date : Date.now()).getTime(); }).length;
    var totalMin = Math.round(h.reduce(function (a, x) { return a + (x.dur || 0); }, 0) / 60);
    var alerts = h.filter(function (x) { return x.painLevel >= 3 || x.symptoms.length; }).length;
    var grid = '<div class="wgrid" aria-label="8 dernières semaines">' + weeks.map(function (w) {
      var dots = '';
      for (var i = 0; i < 5; i++) dots += '<i class="' + (i < w.train ? 'on' : '') + '"></i>';
      return '<div class="wrow' + (w.current ? ' cur' : '') + (w.train >= 3 ? ' kept' : '') + '"><span>' + new Date(w.from).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + '</span>' +
        '<span class="dots">' + dots + '</span><span class="wb">' + (w.bike ? ICON.bike + w.bike : '') + '</span></div>';
    }).join('') + '</div>';
    var list = '', lastWeek = null;
    h.forEach(function (x) {
      var wk = weekStart(x.date).getTime();
      if (wk !== lastWeek) {
        lastWeek = wk;
        list += '<li class="wk">Semaine du ' + new Date(wk).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + '</li>';
      }
      var X = D.SESSIONS[x.session];
      list += '<li class="hrow c-' + X.color + '"><span class="hdot"></span><div class="hbody"><b>' + esc(X.name) + '</b>' +
        '<small>' + fmtDate(x.date) + ' · ' + minutes(x.dur || 0) + (x.type !== 'log' ? ' · ' + (x.type === 'course' ? 'étape ' : 'niv. ') + (x.level + 1) : '') +
        (x.format && x.format !== 'complet' ? ' · ' + x.format : '') + (x.km ? ' · ' + x.km + NB + 'km' : '') + (x.complete === false ? ' · partielle' : '') + '</small>' +
        (x.flagged.length ? '<small class="flag">A tiré' + NB + ': ' + esc(x.flagged.map(exName).join(', ')) + '</small>' : '') +
        (x.note ? '<p>' + esc(x.note) + '</p>' : '') + '</div>' +
        '<div class="hright"><span class="feel-tag f-' + esc(x.feel) + '">' + esc(FEEL[x.feel] || '') + '</span>' +
        (x.painLevel ? '<span class="pain' + (x.painLevel >= 3 ? ' high' : '') + '">Douleur dos ' + x.painLevel + '/10</span>' : '') +
        x.symptoms.map(function (s) { return '<span class="pain high">' + esc(SYM[s] || s) + '</span>'; }).join('') +
        '<button class="del" data-act="delh" data-id="' + esc(x.id) + '" aria-label="Supprimer cette séance">' + ICON.close + '</button></div></li>';
    });
    return '<main class="page hist"><header class="hero small"><h1>Historique</h1></header>' +
      '<div class="kpis"><div><b>' + training().length + '</b><small>séances depuis le début</small></div>' +
      '<div><b>' + hm(totalMin).replace(NB + 'min', '') + '</b><small>' + (totalMin < 60 ? 'minutes' : 'de sport') + ' au total</small></div>' +
      '<div><b>' + alerts + '</b><small>' + (alerts > 1 ? 'alertes' : 'alerte') + ' (douleur, périnée)</small></div></div>' +
      (h.length ? '<section class="card"><h3>Mes semaines</h3><p class="muted small">' + (past ? 'Semaines tenues (3 séances ou plus)' + NB + ': <b>' + kept + ' sur ' + Math.min(past, 7) + '</b>. Une semaine ratée n’efface rien.' : 'Une semaine est « tenue » à partir de 3 séances.') + '</p>' + grid + '</section>' +
        '<button class="btn primary" data-act="coach">Envoyer au coach</button>' +
        '<button class="btn" data-act="copyh">Copier le résumé pour la kiné ou la sage-femme</button><ul class="hlist">' + list + '</ul>'
        : '<p class="empty">Aucune séance pour l’instant. La première est la plus importante' + NB + '!</p>') + '</main>';
  }
  function historyText() {
    var weeks = weekStats(4).map(function (w) {
      var hs = S.history.filter(function (h) { return h.date >= w.from && h.date < w.from + 7 * DAY && h.type !== 'log'; });
      var maxPain = hs.reduce(function (a, h) { return Math.max(a, h.painLevel || 0); }, 0);
      return new Date(w.from).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' : ' + hs.length + ' séance(s), douleur dos max ' + maxPain + '/10';
    });
    var flagged = {};
    S.history.forEach(function (h) { h.flagged.forEach(function (f) { flagged[f] = (flagged[f] || 0) + 1; }); });
    return 'Résumé (' + S.history.length + ' entrées)\n\nQuatre dernières semaines :\n' + weeks.join('\n') +
      (Object.keys(flagged).length ? '\n\nExercices qui ont tiré : ' + Object.keys(flagged).map(function (f) { return exName(f) + ' (' + flagged[f] + ' fois)'; }).join(', ') : '') +
      (S.excluded.length ? '\nExercices exclus : ' + S.excluded.map(exName).join(', ') : '') +
      '\nNiveaux actuels : muscu ' + (S.levels.muscu + 1) + ', HIIT ' + (S.levels.hiit + 1) + ', course étape ' + (S.levels.course + 1) +
      '\n\nDétail :\n' + S.history.map(function (x) { return histLine(x, fmtDate(x.date)); }).join('\n');
  }
  function histLine(x, when) {
    var X = D.SESSIONS[x.session];
    return '- ' + when + ' : ' + X.name + (x.type !== 'log' ? ' (' + (x.type === 'course' ? 'étape ' : 'niveau ') + (x.level + 1) + ')' : '') +
      (x.format && x.format !== 'complet' ? ', ' + x.format : '') + (x.complete === false ? ', partielle' : '') + (x.km ? ', ' + x.km + ' km' : '') +
      ', ' + minutes(x.dur || 0).replace(NB, ' ') + ', ' + (FEEL[x.feel] || '') + ', douleur dos ' + (x.painLevel || 0) + '/10' +
      (x.symptoms.length ? ', ' + x.symptoms.map(function (s) { return SYM[s] || s; }).join(', ').toLowerCase() : '') +
      (x.flagged.length ? ', a tiré : ' + x.flagged.map(exName).join(', ') : '') + (x.note ? ' — note : ' + x.note : '');
  }
  // Résumé à coller dans la conversation avec le coach : séances pas encore envoyées, ou (all) les 14 derniers jours
  function coachList(all) {
    var from = Date.now() - 14 * DAY;
    return S.history.filter(function (h, i) { return !h.sent || (all && (h.date >= from || i < 5)); });
  }
  function coachText(hs) {
    return 'Retour de séances (appli Remise en forme ' + VERSION + ')\n' +
      'Niveaux : muscu ' + (S.levels.muscu + 1) + ', HIIT ' + (S.levels.hiit + 1) + ', course étape ' + (S.levels.course + 1) +
      (S.excluded.length ? '\nExercices exclus : ' + S.excluded.map(exName).join(', ') : '') +
      (diffList() ? '\nDifficulté réglée : ' + diffList() : '') +
      (S.settings.pregnant ? '\nMode grossesse activé' : '') + '\n\n' +
      (hs.length ? hs.map(function (x) {
        return histLine(x, new Date(x.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) +
          ' ' + new Date(x.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
      }).join('\n') : 'Pas de nouvelle séance depuis le dernier envoi.');
  }
  function openCoach() {
    openModal('<h3>Envoyer au coach</h3>' +
      '<label class="field"><span>Mon message</span><textarea id="coachMsg" rows="3" placeholder="Écrivez ou dictez ici (facultatif)"></textarea></label>' +
      '<label class="field"><span>Mes séances, ajoutées au message</span><textarea id="coachTxt" rows="6" readonly></textarea></label>' +
      '<label class="chk"><input type="checkbox" id="coachAll"><span>Remettre aussi les séances déjà envoyées (14 jours)</span></label>' +
      '<p class="muted small">Copiez, puis collez dans l’appli Claude, dans la conversation avec votre coach.</p>' +
      '<div class="mbtns"><button class="btn big primary" data-act="coachcopy">Copier</button><button class="btn big" data-act="closemodal">Fermer</button></div>');
    var list, show = function () { list = coachList($('#coachAll').checked); $('#coachTxt').value = coachText(list); };
    show();
    $('#coachAll').addEventListener('change', show);
    $('[data-act="coachcopy"]').addEventListener('click', function () {
      var msg = $('#coachMsg').value.trim();
      copyText($('#coachTxt').value + (msg ? '\n\nMon message : ' + msg : ''), function () {
        list.forEach(function (h) { h.sent = true; });
        save();
      });
    });
  }
  // done : appelé seulement si la copie a réussi
  function copyText(txt, done) {
    var ok = function () { toast('Copié' + NB + '!'); if (done) done(); };
    var fallback = function () {
      var t = document.createElement('textarea'), copied = false;
      t.value = txt;
      t.style.cssText = 'position:fixed;top:0;opacity:0';
      document.body.appendChild(t);
      try { t.focus(); t.select(); copied = document.execCommand('copy'); } catch (e) { copied = false; }
      t.remove();
      if (copied) ok(); else prompt('Copiez le texte :', txt);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fallback);
    else fallback();
  }

  // ---------- Mise à jour ----------
  // Android garde l'appli en mémoire : au démarrage et à chaque retour, on compare avec la version publiée et on recharge.
  // Jamais pendant une séance ou une saisie ; une seule tentative automatique par version (pas de boucle si le réseau est faible).
  function checkUpdate(manual) {
    if (!/^http/.test(location.protocol)) return;
    fetch('js/app.js', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var m = t.match(/var VERSION = '([\d.]+)'/), v = m && m[1];
      if (!v) throw new Error('version');
      if (v === VERSION) { if (manual) toast('Vous avez la dernière version (' + VERSION + ')'); return; }
      if (play || route.name === 'play' || route.name === 'done' || $('.modal')) return;
      if (!manual && sessionStorage.getItem('maj') === v) return;
      sessionStorage.setItem('maj', v);
      location.reload();
    }).catch(function () { if (manual) toast('Vérification impossible. Réessayez avec Internet.'); });
  }

  // ---------- Nouveautés du coach ----------
  var NEWS = Array.isArray(g.COACH_NEWS) ? g.COACH_NEWS.filter(function (n) { return n && typeof n.id === 'string' && Array.isArray(n.items); }) : [];
  function latestNews() { return NEWS.reduce(function (a, n) { return n.id > a ? n.id : a; }, ''); }
  function unseenNews() { return NEWS.filter(function (n) { return n.id > S.seenNews; }); }
  function openNews(all) {
    var list = (all ? NEWS : unseenNews()).slice(0, 5);
    if (!list.length) { toast('Pas de nouveauté pour l’instant'); return; }
    openModal('<h3>Nouveautés du coach</h3>' + list.map(function (n) {
      return '<section class="news"><h4>' + esc(n.title || '') + ' <small class="muted">' + esc(n.id.slice(0, 10).split('-').reverse().join('/')) + '</small></h4><ul>' +
        n.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul></section>';
    }).join('') + '<div class="mbtns"><button class="btn big primary" data-act="newsok">Compris</button></div>', function () {
      if (S.seenNews !== latestNews()) { S.seenNews = latestNews(); save(); }
    });
  }

  // ---------- Réglages ----------
  function viewSettings() {
    var hasSpeech = 'speechSynthesis' in g;
    var cur = Voice.pick();
    var opts = Voice.voices.map(function (v) {
      return '<option value="' + esc(v.voiceURI) + '"' + (cur === v ? ' selected' : '') + '>' + esc(v.name) + ' (' + esc(v.lang) + ')</option>';
    }).join('');
    return '<main class="page settings"><header class="hero small"><h1>Réglages</h1></header>' +
      '<section class="card">' +
      toggleSet('voice', 'Annonces vocales', hasSpeech ? 'Exercices, consignes courtes, repos, 3-2-1' : 'Non disponible sur ce navigateur') +
      (Voice.voices.length ? '<label class="field"><span>Voix</span><select id="voiceSel">' + opts + '</select></label>' : (hasSpeech ? '<p class="muted small">Aucune voix française trouvée : gardez les bips activés.</p>' : '')) +
      '<label class="field"><span>Vitesse de la voix <output id="rateOut">' + Math.round(S.settings.rate * 100) + NB + '%</output></span>' +
      '<input type="range" id="rate" min="0.8" max="1.3" step="0.05" value="' + S.settings.rate + '"></label>' +
      '<button class="btn" data-act="testvoice">Tester la voix</button>' +
      toggleSet('readCue', 'Lire les consignes', 'La première fois qu’un exercice arrive dans la séance') +
      toggleSet('beeps', 'Bips', 'Signaux différents pour effort, repos, course et marche') +
      toggleSet('vibrate', 'Vibrations', 'Android uniquement') +
      toggleSet('wake', 'Garder l’écran allumé', g.AndroidBridge ? 'Pendant les séances. À laisser coché pour courir écran éteint' : 'Pendant les séances') + '</section>' +
      '<section class="card"><h3>Rappels</h3><p class="muted small">Ajoute un rendez-vous du lundi au vendredi dans l’agenda du téléphone, avec une alarme.</p>' +
      '<label class="field"><span>Heure</span><input type="time" id="remTime" value="07:00"></label>' +
      '<button class="btn" data-act="ics">Télécharger le rappel (.ics)</button></section>' +
      '<section class="card">' + toggleSet('pregnant', 'Mode grossesse', 'Remplace ou adapte les exercices, course → marche active, pas de montée de niveau, signaux d’alerte') +
      '<p class="muted small">À utiliser avec l’accord de votre sage-femme ou de votre médecin.</p></section>' +
      '<section class="card"><h3>Niveaux actuels</h3>' +
      [['muscu', 'Musculation', D.MUSCU_LEVELS.length], ['hiit', 'HIIT sans sauts', D.HIIT_LEVELS.length], ['course', 'Course-marche (étape)', D.COURSE_LEVELS.length]].map(function (x) {
        return '<div class="lvset"><span>' + x[1] + '</span><div><button class="iconbtn round sm" data-act="setlvl" data-k="' + x[0] + '" data-d="-1" aria-label="Baisser">−</button>' +
          '<b>' + (S.levels[x[0]] + 1) + '/' + x[2] + '</b><button class="iconbtn round sm" data-act="setlvl" data-k="' + x[0] + '" data-d="1" aria-label="Monter">+</button></div></div>';
      }).join('') + '</section>' +
      '<section class="card"><h3>Données</h3><p class="muted small">Tout reste sur cet appareil. Rien n’est envoyé sur Internet.</p>' +
      '<button class="btn" data-act="news">Nouveautés du coach</button>' +
      '<button class="btn" data-act="intro">Revoir la présentation</button>' +
      '<button class="btn danger-t" data-act="wipe">Effacer l’historique et les réglages</button></section>' +
      '<button class="btn" data-act="update">Vérifier les mises à jour</button>' +
      '<p class="muted small center">Version ' + VERSION + ' · Préparation du Tour de France 2028</p></main>';
  }
  function toggleSet(key, label, sub) {
    return '<label class="tgl"><span><b>' + label + '</b><small>' + sub + '</small></span><input type="checkbox" data-set="' + key + '"' + (S.settings[key] ? ' checked' : '') + '><i></i></label>';
  }
  function downloadIcs() {
    var tm = ($('#remTime') && $('#remTime').value) || '07:00';
    var hh = tm.slice(0, 2), mm = tm.slice(3, 5);
    var d = new Date(); d.setDate(d.getDate() + 1);
    var day = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Remise en forme//FR', 'BEGIN:VEVENT',
      'UID:remise-en-forme-' + Date.now() + '@local', 'DTSTAMP:' + day + 'T000000', 'DTSTART:' + day + 'T' + hh + mm + '00', 'DURATION:PT30M',
      'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', 'SUMMARY:Séance de remise en forme', 'DESCRIPTION:Ouvrez l’appli Remise en forme.',
      'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:C’est l’heure de la séance !', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'rappel-remise-en-forme.ics';
    document.body.appendChild(a); a.click(); a.remove();
    toast('Ouvrez le fichier pour l’ajouter à votre agenda.');
  }

  // ---------- Présentation (premier lancement) ----------
  function openIntro() {
    openModal('<h3>Bienvenue' + NB + '!</h3>' +
      '<ol class="intro"><li><b>Chaque jour de semaine a sa séance</b> : 3 de musculation, 1 course-marche, 1 HIIT sans sauts. Le week-end : vélo ou repos.</li>' +
      '<li><b>Pendant la séance, écoutez</b> : la voix annonce l’exercice, une consigne courte et le 3-2-1. Posez le téléphone à 1 ou 2' + NB + 'm.</li>' +
      '<li><b>Commencez par Muscu A, niveau 1.</b> Pas pressée ? Format Express (≈ 20' + NB + 'min).</li>' +
      '<li><b>Si un exercice tire</b>, touchez « Ça tire » : il est passé et signalé pour la kiné.</li></ol>' +
      tipsHtml(true) +
      '<div class="mbtns"><button class="btn big primary" data-act="introok">J’ai lu les signaux d’alerte, on y va</button></div>');
  }

  // ---------- Vélo ----------
  function openBikeLog() {
    var rides = S.history.filter(function (h) { return h.session === 'velo'; });
    var longest = rides.reduce(function (a, h) { return Math.max(a, Math.round(h.dur / 60)); }, 0);
    var older = rides.filter(function (h) { return Date.now() - h.date >= 14 * DAY; }).reduce(function (a, h) { return Math.max(a, Math.round(h.dur / 60)); }, 0);
    // +15 min toutes les 2 semaines : on augmente par rapport à ce qui était acquis il y a 2 semaines
    var goal = longest ? Math.min(360, Math.max(longest, older + 15)) : 45;
    goal = Math.round(goal / 15) * 15;
    openModal('<h3>Sortie vélo</h3>' +
      '<p class="muted small">Assistance faible ou éco. Progression' + NB + ': +15' + NB + 'min toutes les 2 semaines, vers 3 à 4' + NB + 'h, puis 2 jours d’affilée, puis avec la remorque chargée.' +
      (longest ? ' Plus longue sortie' + NB + ': ' + hm(longest) + '. <b>Objectif actuel' + NB + ': ' + hm(goal) + '.</b>' : '') + '</p>' +
      '<div class="stepper"><button class="iconbtn round" data-act="bikestep" data-d="-15" aria-label="Moins 15 minutes">−</button>' +
      '<output id="bikeDur" data-min="' + goal + '">' + hm(goal) + '</output>' +
      '<button class="iconbtn round" data-act="bikestep" data-d="15" aria-label="Plus 15 minutes">+</button></div>' +
      '<div class="chips" id="bikeDay" role="group" aria-label="Jour"><button data-day="0" class="on">Aujourd’hui</button><button data-day="1">Hier</button><button data-day="2">Avant-hier</button></div>' +
      '<label class="field"><span>Distance (facultatif)</span><input type="number" id="bikeKm" min="0" max="400" inputmode="decimal" placeholder="km"></label>' +
      '<div class="feel" id="bikeFeel" role="group" aria-label="Ressenti"><button data-feel="facile">Facile</button><button data-feel="bien" class="on">Bien</button><button data-feel="dur">Dur</button></div>' +
      '<textarea id="bikeNote" rows="2" placeholder="Parcours, dénivelé, remorque… (facultatif)"></textarea>' +
      '<details class="small"><summary>Confort de selle</summary><p>Selle à découpe et cuissard ; mettez-vous en danseuse 30' + NB + 's toutes les 10' + NB + 'min. Brûlure ou engourdissement du périnée : parlez-en à la kiné.</p></details>' +
      '<div class="mbtns"><button class="btn big primary" data-act="savebike">Enregistrer</button><button class="btn big" data-act="closemodal">Annuler</button></div>');
  }

  // ---------- Modale et toast ----------
  var modalOnClose = null, modalReturn = null;
  function openModal(html, onClose) {
    closeModal(true);
    modalReturn = document.activeElement;
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(m);
    mountFigures(m);
    modalOnClose = onClose || null;
    m.addEventListener('click', function (e) { if (e.target === m) closeModal(); });
    requestAnimationFrame(function () {
      m.classList.add('on');
      var f = m.querySelector('.mbtns button, button:not(.mclose), input, select, textarea');
      if (f) f.focus({ preventScroll: true });
    });
  }
  function closeModal(silent) {
    var m = $('.modal');
    if (!m) return;
    m.remove();
    var cb = modalOnClose; modalOnClose = null;
    if (modalReturn && modalReturn.isConnected && modalReturn.focus) modalReturn.focus({ preventScroll: true });
    modalReturn = null;
    if (cb && !silent) cb();
  }
  var toastTimer = null;
  function toast(msg) {
    var old = $('.toast');
    if (old) old.remove();
    clearTimeout(toastTimer);
    var t = document.createElement('div');
    t.className = 'toast' + (route.name === 'play' ? ' top' : '');
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('on'); }, 10);
    toastTimer = setTimeout(function () { t.classList.remove('on'); setTimeout(function () { t.remove(); }, 300); }, 3000);
  }

  // ---------- Événements ----------
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act],[data-feel],[data-day]');
    if (!a) return;
    if (a.hasAttribute('data-feel') || a.hasAttribute('data-day')) {
      $$('button', a.parentNode).forEach(function (b) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); });
      a.classList.add('on'); a.setAttribute('aria-pressed', 'true');
      return;
    }
    var act = a.getAttribute('data-act');
    var p = play && !play.done ? play.player : null;
    switch (act) {
      case 'start': startSession(a.getAttribute('data-id')); break;
      case 'lvl': {
        var k = levelKey(route.arg), n = E.levelsFor(D.SESSIONS[route.arg].type).length;
        S.levels[k] = Math.max(0, Math.min(n - 1, S.levels[k] + +a.getAttribute('data-d')));
        save(); render(); break;
      }
      case 'format': S.formats[route.arg] = a.getAttribute('data-f'); save(); render(); break;
      case 'setlvl': {
        var k2 = a.getAttribute('data-k'), n2 = E.levelsFor(LEVEL_TYPES[k2]).length;
        S.levels[k2] = Math.max(0, Math.min(n2 - 1, S.levels[k2] + +a.getAttribute('data-d')));
        save(); render(); break;
      }
      case 'lvlup': {
        var k3 = a.getAttribute('data-k'), n3 = E.levelsFor(LEVEL_TYPES[k3]).length;
        S.levels[k3] = Math.min(n3 - 1, S.levels[k3] + 1);
        save(); closeModal(); render(); toast('C’est noté' + NB + '!'); break;
      }
      case 'toggle':
        if (!p) break;
        if (play.counting) cancelCountdown();
        else if (p.running) { p.pause(); clearTimeout(play.relockTimer); }
        else resumeWithCountdown();
        break;
      case 'next':
        if (!p) break;
        var wasRest = E.isRest(p.seg());
        cancelCountdown();
        // Passer un repos laisse 5 s pour se placer ; un 2e appui démarre tout de suite
        if (!wasRest || !p.shorten(5)) p.next();
        if (wasRest && !p.running && !p.finished) { p.resume(); play.shownRunning = null; onTick(p); }
        break;
      case 'prev': if (p) p.prev(); break;
      case 'plus': if (p) p.addTime(15); break;
      case 'hurt': if (p) flagHurt(); break;
      case 'cue': a.classList.toggle('full'); break;
      case 'readcue': { var ce = $('#plCue'); if (ce && ce.textContent) Voice.say(ce.textContent, true, true); break; }
      case 'skipwarm': {
        if (!p) break;
        var we = skipTo(p.i);
        if (we < 0) break;
        cancelCountdown();
        p.goTo(we);
        if (!p.running && !p.finished) { p.resume(); play.shownRunning = null; onTick(p); }
        break;
      }
      case 'mute':
        muted = !muted;
        if (muted && 'speechSynthesis' in g) speechSynthesis.cancel();
        a.innerHTML = muted ? ICON.mute : ICON.sound;
        a.setAttribute('aria-pressed', muted ? 'true' : 'false');
        break;
      case 'lock': setLock(true); break;
      case 'quit': openQuit(); break;
      case 'resume': closeModal(); break;
      case 'stopsave': modalOnClose = null; closeModal(); endSession(true); break;
      case 'stopdrop': modalOnClose = null; closeModal(); endSession(false); break;
      case 'savedone': saveDone(); break;
      case 'exinfo': openExInfo(a.getAttribute('data-id')); break;
      case 'closemodal': closeModal(); break;
      case 'diff': {
        var did = a.getAttribute('data-id'), dv = +a.getAttribute('data-d');
        if (dv) S.diff[did] = dv; else delete S.diff[did];
        save();
        $('#exDiff').outerHTML = diffHtml(did);
        $('#exDiff .on').focus({ preventScroll: true });
        if (route.name !== 'play') render();
        break;
      }
      case 'logbike': openBikeLog(); break;
      case 'bikestep': {
        var out = $('#bikeDur'), v = Math.max(15, Math.min(480, +out.getAttribute('data-min') + +a.getAttribute('data-d')));
        out.setAttribute('data-min', v); out.textContent = hm(v); break;
      }
      case 'savebike': {
        var min = +$('#bikeDur').getAttribute('data-min') || 60;
        var feel = $('#bikeFeel .on') ? $('#bikeFeel .on').getAttribute('data-feel') : 'bien';
        var ago = $('#bikeDay .on') ? +$('#bikeDay .on').getAttribute('data-day') : 0;
        var km = parseFloat(($('#bikeKm').value || '').replace(',', '.'));
        var date = Date.now() - ago * DAY;
        S.history.push({ id: Date.now().toString(36), date: date, session: 'velo', level: 0, type: 'log', dur: min * 60, complete: true,
          feel: feel, pain: false, painLevel: 0, symptoms: [], flagged: [], km: km > 0 ? Math.round(km * 10) / 10 : null, note: $('#bikeNote').value.trim(), sent: false });
        S.history.sort(function (x, y) { return y.date - x.date; });
        save(); closeModal(); render(); toast('Sortie vélo enregistrée'); break;
      }
      case 'delh':
        if (confirm('Supprimer cette séance de l’historique ?')) {
          var hid = a.getAttribute('data-id');
          S.history = S.history.filter(function (x) { return x.id !== hid; });
          save(); render();
        }
        break;
      case 'copyh': copyText(historyText()); break;
      case 'coach': openCoach(); break;
      case 'update': checkUpdate(true); break;
      case 'news': openNews(true); break;
      case 'newsok': closeModal(); break;
      case 'testvoice': Voice.unlock(); Voice.say('Squat. Poids sur tout le pied, expirez en remontant. 3, 2, 1. Repos.', true, true); break;
      case 'ics': downloadIcs(); break;
      case 'intro': openIntro(); break;
      case 'introok': S.settings.seenIntro = true; save(); closeModal(); break;
      case 'resumerun': {
        var r = pendingRun();
        closeModal(true);
        if (r) startSession(r.id, r);
        break;
      }
      case 'droprun': clearRun(); closeModal(); break;
      case 'wipe':
        if (confirm('Effacer tout l’historique et les réglages ?')) { S = JSON.parse(JSON.stringify(DEFAULT)); S.settings.seenIntro = true; save(); render(); toast('Données effacées'); }
        break;
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-opt')) { S.opts[t.getAttribute('data-opt')] = t.checked; save(); render(); }
    else if (t.hasAttribute('data-set')) { S.settings[t.getAttribute('data-set')] = t.checked; save(); if (t.getAttribute('data-set') === 'pregnant') render(); }
    else if (t.hasAttribute('data-exclude')) {
      var id = t.getAttribute('data-exclude');
      S.excluded = S.excluded.filter(function (x) { return x !== id; });
      if (t.checked) S.excluded.push(id);
      save();
      if (route.name !== 'play') render();
    } else if (t.id === 'voiceSel') { S.settings.voiceURI = t.value; save(); }
    else if (t.id === 'rate') { S.settings.rate = +t.value; save(); }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'pain') $('#painOut').textContent = e.target.value + '/10';
    if (e.target.id === 'rate') $('#rateOut').textContent = Math.round(e.target.value * 100) + NB + '%';
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && $('.modal')) { closeModal(); return; }
    if (route.name !== 'play' || !play || play.done || play.locked || $('.modal')) return;
    if (e.code === 'Space') { e.preventDefault(); $('#plToggle').click(); }
    else if (e.code === 'ArrowRight') play.player.next();
    else if (e.code === 'ArrowLeft') play.player.prev();
  });

  // ---------- Démarrage ----------
  Voice.init();
  if (location.hash === '#/play' || location.hash === '#/done') history.replaceState(null, '', location.pathname + location.search + '#/');
  route = parseHash();
  render();
  var pr = pendingRun();
  if (pr) {
    openModal('<h3>Reprendre la séance' + NB + '?</h3><p>' + esc(D.SESSIONS[pr.id].name) + ' a été interrompue (rechargement ou fermeture).</p>' +
      '<div class="mbtns"><button class="btn big primary" data-act="resumerun">Reprendre où j’en étais</button>' +
      '<button class="btn big" data-act="droprun">Non, abandonner</button></div>');
  } else if (!S.settings.seenIntro && !Q.has('nointro')) {
    S.seenNews = latestNews(); // nouvelle utilisatrice : la présentation suffit
    openIntro();
  } else if (unseenNews().length && !g.__noNews) openNews(false); // __noNews : tests automatisés
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  checkUpdate(false);
  g.__app = { state: function () { return S; }, save: save, build: E.build, get play() { return play; } };
})(window);
