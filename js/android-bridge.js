/* Appli Android : remplace les fonctions web absentes de la WebView par celles du téléphone.
   Chargé avant les autres scripts ; ne fait rien hors de l'appli Android (pas d'AndroidBridge). */
(function (g) {
  'use strict';
  var B = g.AndroidBridge;
  if (!B) return;

  // Historique de l'ancienne appli (adresse locale) : importé si ce stockage est vide
  var KEY = 'remiseEnForme.v1';
  try {
    var legacy = B.legacyData ? B.legacyData() : '';
    if (legacy && !localStorage.getItem(KEY)) {
      var d = JSON.parse(legacy);
      [KEY, KEY + '.run'].forEach(function (k) { if (typeof d[k] === 'string' && d[k]) localStorage.setItem(k, d[k]); });
    }
    if (legacy && localStorage.getItem(KEY) && B.legacyDone) B.legacyDone();
  } catch (e) { /* données illisibles : on garde le stockage actuel */ }

  // Presse-papiers (« Copier » pour le coach ou la kiné)
  if (B.copy) {
    var clip = { writeText: function (t) { return B.copy(String(t)) ? Promise.resolve() : Promise.reject(new Error('copy')); } };
    try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: clip }); } catch (e) { /* ignore */ }
  }

  // Voix : synthèse vocale d'Android
  function Utterance(text) { this.text = text; this.lang = 'fr-FR'; this.rate = 1; this.volume = 1; this.voice = null; }
  var synth = {
    pending: false,
    onvoiceschanged: null,
    get speaking() { return B.isSpeaking(); },
    speak: function (u) {
      if (!u || !u.text || !String(u.text).trim() || u.volume === 0) return;
      B.speak(String(u.text), +u.rate || 1, u.voice ? u.voice.voiceURI : '');
    },
    cancel: function () { B.stop(); },
    pause: function () {}, resume: function () {},
    getVoices: function () { try { return JSON.parse(B.voices()); } catch (e) { return []; } }
  };
  g.SpeechSynthesisUtterance = Utterance;
  Object.defineProperty(g, 'speechSynthesis', { configurable: true, value: synth });
  g.__voicesReady = function () { if (typeof synth.onvoiceschanged === 'function') synth.onvoiceschanged(); };

  // Vibrations
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: function (p) {
    B.vibrate(JSON.stringify(Array.isArray(p) ? p : [p || 0]));
    return true;
  } });

  // Écran allumé (et service de premier plan : la séance continue écran éteint)
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: {
    request: function () {
      B.keepOn(true);
      return Promise.resolve({ release: function () { B.keepOn(false); return Promise.resolve(); } });
    }
  } });

  // Rappel agenda : le fichier .ics n'est pas téléchargeable dans la WebView, on ouvre directement l'agenda
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (!a || !/\.ics$/i.test(a.getAttribute('download') || '')) return;
    e.preventDefault();
    fetch(a.href).then(function (r) { return r.text(); }).then(function (ics) {
      function field(k) { var m = ics.match(new RegExp('^' + k + ':(.*)$', 'm')); return m ? m[1].trim() : ''; }
      var d = field('DTSTART').match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/);
      if (!d) return;
      var begin = new Date(+d[1], +d[2] - 1, +d[3], +d[4], +d[5]).getTime();
      B.calendar(begin, field('RRULE'), field('SUMMARY'), field('DESCRIPTION'));
    });
  }, true);
})(window);
