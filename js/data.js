/* Contenu : animations, exercices, séances, niveaux.
   C'est ici qu'on ajuste le programme (après le bilan kiné notamment). */
(function (g) {
  'use strict';

  function m() { // fusion d'objets
    var o = {};
    for (var i = 0; i < arguments.length; i++) for (var k in arguments[i]) o[k] = arguments[i][k];
    return o;
  }

  // Poses de base
  var LYING_KNEES = { t1: -90, t2: -90, h: -90, lL1: 135, lL2: 20, lR1: 132, lR2: 17, fL: 90, fR: 90 };
  var QUAD = { t1: 106, t2: 106, h: 115, aL1: 0, aL2: 0, aR1: -2, aR2: -2, lL1: 0, lL2: -90, lR1: -3, lR2: -92, fL: -90, fR: -92 };
  var SQUAT_DOWN = { t1: 145, t2: 150, h: 165, lL1: 80, lL2: -25, lR1: 77, lR2: -28 };
  var BOX_GUARD = { t1: 176, t2: 172, h: 180, lL1: 14, lL2: 4, lR1: -16, lR2: -8, aL1: 35, aL2: 165, aR1: 28, aR2: 160 };
  var MAT = { type: 'mat' };
  var WALK = [
    { lL1: 25, lL2: 12, lR1: -22, lR2: -30, aR1: 22, aR2: 40 },
    { lL1: 2, lL2: -4, lR1: 15, lR2: -40, aR1: 0, aR2: 5 },
    { lR1: 25, lR2: 12, lL1: -22, lL2: -30, aR1: -22, aR2: -12 },
    { lR1: 2, lR2: -4, lL1: 15, lL2: -40, aR1: 0, aR2: 5 }];

  var ANIMS = {
    // ----- Échauffement / cardio -----
    genoux_hauts: { period: 1.4, keys: [
      { lL1: 92, lL2: 2, lR1: -3, lR2: -4, aL1: -35, aL2: -5, aR1: 45, aR2: 120 },
      { lR1: 92, lR2: 2, lL1: -3, lL2: -4, aR1: -35, aR2: -5, aL1: 45, aL2: 120 }] },
    genoux_hauts_rapides: { period: 0.9, keys: [
      { lL1: 92, lL2: 2, lR1: -3, lR2: -4, aL1: -35, aL2: -5, aR1: 45, aR2: 120 },
      { lR1: 92, lR2: 2, lL1: -3, lL2: -4, aR1: -35, aR2: -5, aL1: 45, aL2: 120 }] },
    talons_fesses: { period: 1.3, keys: [
      { lL1: -8, lL2: -158, lR1: 2, lR2: -1, aL1: 30, aL2: 120, aR1: -25, aR2: 60 },
      { lR1: -8, lR2: -158, lL1: 2, lL2: -1, aR1: 30, aR2: 120, aL1: -25, aL2: 60 }] },
    talons_fesses_rapides: { period: 0.85, keys: [
      { lL1: -8, lL2: -158, lR1: 2, lR2: -1, aL1: 30, aL2: 120, aR1: -25, aR2: 60 },
      { lR1: -8, lR2: -158, lL1: 2, lL2: -1, aR1: 30, aR2: 120, aL1: -25, aL2: 60 }] },
    moulinets: { period: 3, restart: true, keys: [
      { aL1: 0, aL2: 0, aR1: -8, aR2: -8 },
      { aL1: 90, aL2: 90, aR1: 82, aR2: 82 },
      { aL1: 180, aL2: 180, aR1: 172, aR2: 172 },
      { aL1: 270, aL2: 270, aR1: 262, aR2: 262 },
      { aL1: 360, aL2: 360, aR1: 352, aR2: 352 }] },
    chat_vache: { period: 5, props: [MAT], keys: [
      m(QUAD, { ax: 'kL', x: 68, t1: 122, t2: 84, h: 30, aL1: -4, aL2: -4, aR1: -6, aR2: -6, hold: 0.3 }),
      m(QUAD, { ax: 'kL', x: 68, t1: 88, t2: 128, h: 150, aL1: 4, aL2: 4, aR1: 2, aR2: 2, hold: 0.3 })] },
    // Main posée derrière la tête (pin) ; le coude pivote vers nous (bras raccourci) puis vers le plafond
    ouverture_thoracique: { period: 5, props: [MAT], pin: { hL: 'head' }, keys: [
      m(QUAD, { ax: 'kL', x: 70, aL1: 5, sL: 0.9, hold: 0.4 }),
      m(QUAD, { ax: 'kL', x: 70, t2: 108, h: 125, aL1: 90, sL: 0.25 }),
      m(QUAD, { ax: 'kL', x: 70, t2: 114, h: 150, aL1: 178, sL: 1, hold: 0.6 }),
      m(QUAD, { ax: 'kL', x: 70, t2: 108, h: 125, aL1: 90, sL: 0.25 })] },
    squat: { period: 2.6, keys: [
      { ax: 'ftL', x: 96, aL1: 20, aL2: 35, aR1: 15, aR2: 30 },
      m(SQUAT_DOWN, { ax: 'ftL', x: 96, aL1: 90, aL2: 90, aR1: 86, aR2: 88, hold: 0.3 })] },
    squat_lent: { period: 4.2, keys: [
      { ax: 'ftL', x: 96, aL1: 20, aL2: 35, aR1: 15, aR2: 30 },
      m(SQUAT_DOWN, { ax: 'ftL', x: 96, aL1: 90, aL2: 90, aR1: 86, aR2: 88, hold: 0.2 })] },
    squat_bras: { period: 1.9, keys: [
      m(SQUAT_DOWN, { ax: 'ftL', x: 96, aL1: 60, aL2: 70, aR1: 56, aR2: 66 }),
      { ax: 'ftL', x: 96, aL1: 175, aL2: 178, aR1: 172, aR2: 176 }] },
    step_jack: { view: 'front', period: 2.2, keys: [
      { aL1: -12, aL2: -10, aR1: 12, aR2: 10, lL1: -4, lL2: -4, lR1: 4, lR2: 4, fL: -90, fR: 90 },
      { aL1: -150, aL2: -160, aR1: 150, aR2: 160, lL1: -26, lL2: -26, lR1: 6, lR2: -6, fL: -90, fR: 90 },
      { aL1: -12, aL2: -10, aR1: 12, aR2: 10, lL1: -4, lL2: -4, lR1: 4, lR2: 4, fL: -90, fR: 90 },
      { aL1: -150, aL2: -160, aR1: 150, aR2: 160, lR1: 26, lR2: 26, lL1: -6, lL2: 6, fL: -90, fR: 90 }] },
    boxe: { period: 1.4, keys: [
      BOX_GUARD, m(BOX_GUARD, { aL1: 90, aL2: 90 }), BOX_GUARD, m(BOX_GUARD, { aR1: 90, aR2: 90 })] },
    genou_main: { view: 'front', period: 2.4, keys: [
      { aL1: -165, aL2: -172, aR1: 165, aR2: 172, fL: -90, fR: 90 },
      { lL1: 140, lL2: 5, aL1: -165, aL2: -172, aR1: 50, aR2: 260, fL: -90, fR: 90, hold: 0.15 },
      { aL1: -165, aL2: -172, aR1: 165, aR2: 172, fL: -90, fR: 90 },
      { lR1: -140, lR2: -5, aR1: 165, aR2: 172, aL1: -50, aL2: -260, fL: -90, fR: 90, hold: 0.15 }] },
    marche: { period: 1.3, keys: WALK.map(function (k, i) {
      return m(k, i === 0 ? { aL1: -22, aL2: -12 } : i === 2 ? { aL1: 22, aL2: 40 } : { aL1: 0, aL2: 5 });
    }) },
    marche_fermiere: { period: 1.4, props: [{ type: 'weights', hands: ['hL'] }], keys: WALK.map(function (k) {
      return m(k, { aL1: 10, aL2: 2 });
    }) },
    course: { period: 0.8, keys: [
      { t1: 170, t2: 168, h: 175, lL1: 45, lL2: 5, lR1: -30, lR2: -95, aL1: -45, aL2: 45, aR1: 45, aR2: 140 },
      { t1: 170, t2: 168, h: 175, lL1: -30, lL2: -95, lR1: 45, lR2: 5, aL1: 45, aL2: 140, aR1: -45, aR2: 45 }] },

    // ----- Musculation -----
    squat_sumo: { view: 'front', period: 2.8, keys: [
      { lL1: -28, lL2: -28, lR1: 28, lR2: 28, aL1: 15, aL2: 160, aR1: -15, aR2: -160, fL: -90, fR: 90 },
      { lL1: -68, lL2: -8, lR1: 68, lR2: 8, aL1: 15, aL2: 160, aR1: -15, aR2: -160, fL: -90, fR: 90, hold: 0.3 }] },
    pont: { period: 3, props: [MAT], keys: [
      m(LYING_KNEES, { ax: 'ftL', x: 140, aL1: 90, aL2: 90, aR1: 88, aR2: 88 }),
      { ax: 'ftL', x: 140, t1: -64, t2: -70, h: -90, lL1: 102, lL2: 0, lR1: 99, lR2: -3, fL: 90, fR: 90, aL1: 88, aL2: 90, aR1: 86, aR2: 88, hold: 0.5 }] },
    pont_1j: { period: 3.2, props: [MAT], keys: [
      m(LYING_KNEES, { ax: 'ftL', x: 140, aL1: 90, aL2: 90, aR1: 88, aR2: 88, lR1: 140, lR2: 140 }),
      { ax: 'ftL', x: 140, t1: -68, t2: -72, h: -90, lL1: 105, lL2: 0, lR1: 105, lR2: 105, fL: 90, fR: 195, aL1: 88, aL2: 90, aR1: 86, aR2: 88, hold: 0.5 }] },
    // Pont pied décalé : pied proche à plat (travail), pied lointain posé sur le talon plus loin
    pont_decale: { period: 3.2, props: [MAT], keys: [
      m(LYING_KNEES, { ax: 'ftL', x: 140, aL1: 90, aL2: 90, aR1: 88, aR2: 88, lR1: 125, lR2: 35, fR: 140 }),
      { ax: 'ftL', x: 140, t1: -64, t2: -70, h: -90, lL1: 102, lL2: 0, lR1: 75, lR2: 20, fL: 90, fR: 140, aL1: 88, aL2: 90, aR1: 86, aR2: 88, hold: 0.5 }] },
    fente_arr: { period: 4.6, keys: [
      { ax: 'ftL', x: 118 },
      { ax: 'ftL', x: 118, lL1: 85, lL2: 0, lR1: -20, lR2: -80, fR: 60, aL1: -10, aL2: 5, aR1: 10, aR2: 15, hold: 0.25 },
      { ax: 'ftR', x: 118 },
      { ax: 'ftR', x: 118, lR1: 85, lR2: 0, lL1: -20, lL2: -80, fL: 60, aR1: -10, aR2: 5, aL1: 10, aL2: 15, hold: 0.25 }] },
    fente_lat: { view: 'front', period: 4.6, keys: [
      { lL1: -32, lL2: -32, lR1: 32, lR2: 32, fL: -90, fR: 90, aL1: 15, aL2: 160, aR1: -15, aR2: -160 },
      { ax: 'ftR', x: 141, lL1: -60, lL2: 20, lR1: 50, lR2: 50, fL: -90, fR: 90, aL1: 15, aL2: 160, aR1: -15, aR2: -160, hold: 0.25 },
      { lL1: -32, lL2: -32, lR1: 32, lR2: 32, fL: -90, fR: 90, aL1: 15, aL2: 160, aR1: -15, aR2: -160 },
      { ax: 'ftL', x: 59, lR1: 60, lR2: -20, lL1: -50, lL2: -50, fL: -90, fR: 90, aL1: 15, aL2: 160, aR1: -15, aR2: -160, hold: 0.25 }] },
    bird_dog: { period: 6, props: [MAT], keys: [
      m(QUAD, { ax: 'kL', x: 72 }),
      m(QUAD, { ax: 'hL', x: 117, aR1: 100, aR2: 100, lL1: -88, lL2: -88, fL: -88, hold: 0.5 }),
      m(QUAD, { ax: 'kL', x: 72 }),
      m(QUAD, { ax: 'hR', x: 116, aL1: 100, aL2: 100, lR1: -88, lR2: -88, fR: -88, hold: 0.5 })] },
    chaise_mur: { period: 3.5, props: [{ type: 'wall', x: 69 }], keys: [
      { ax: 'hip', x: 75, lL1: 90, lL2: 0, lR1: 88, lR2: -2, aL1: 30, aL2: 75, aR1: 26, aR2: 72 },
      { ax: 'hip', x: 75, t2: 178, h: 182, lL1: 90, lL2: 0, lR1: 88, lR2: -2, aL1: 30, aL2: 75, aR1: 26, aR2: 72 }] },
    dead_bug: { period: 6, props: [MAT], keys: [
      m(LYING_KNEES, { ax: 'hip', x: 100, aL1: 180, aL2: 180, aR1: 178, aR2: 178 }),
      m(LYING_KNEES, { ax: 'hip', x: 100, lL1: 92, lL2: 92, fL: 180, aL1: 180, aL2: 180, aR1: 265, aR2: 265, hold: 0.4 }),
      m(LYING_KNEES, { ax: 'hip', x: 100, aL1: 180, aL2: 180, aR1: 178, aR2: 178 }),
      m(LYING_KNEES, { ax: 'hip', x: 100, lR1: 92, lR2: 92, fR: 180, aR1: 178, aR2: 178, aL1: 265, aL2: 265, hold: 0.4 })] },
    pompes_incl: { period: 2.6, props: [{ type: 'bench', at: 'hL', w: 40 }], keys: [
      { ax: 'ftL', x: 50, t1: 150, t2: 150, h: 160, lL1: -30, lL2: -30, lR1: -31, lR2: -31, aL1: 10, aL2: 10, aR1: 8, aR2: 8, fL: 50, fR: 50 },
      { ax: 'ftL', x: 50, t1: 140, t2: 140, h: 150, lL1: -40, lL2: -40, lR1: -41, lR2: -41, aL1: -45, aL2: 30, aR1: -47, aR2: 28, fL: 45, fR: 45, hold: 0.2 }] },
    rowing: { period: 2.6, props: [{ type: 'anchor', x: 180, y: 76 }], keys: [
      { ax: 'hip', x: 84, t1: 178, t2: 176, lL1: 8, lL2: -6, lR1: -4, lR2: -10, aL1: 88, aL2: 88, aR1: 86, aR2: 86 },
      { ax: 'hip', x: 84, t1: 178, t2: 176, lL1: 8, lL2: -6, lR1: -4, lR2: -10, aL1: -28, aL2: 88, aR1: -30, aR2: 86, hold: 0.35 }] },
    // Vue de profil : l'élastique vient de derrière (en vrai, il est sur le côté)
    pallof: { period: 3.4, props: [{ type: 'anchor', x: 20, y: 80 }], keys: [
      { ax: 'hip', x: 112, lL1: 6, lL2: -4, lR1: -6, lR2: -6, aL1: 25, aL2: 160, aR1: 22, aR2: 158 },
      { ax: 'hip', x: 112, lL1: 6, lL2: -4, lR1: -6, lR2: -6, aL1: 86, aL2: 88, aR1: 84, aR2: 86, hold: 0.6 }] },
    montee_marche: { period: 4.2, props: [{ type: 'step', x1: 98, x2: 150, h: 20 }], keys: [
      { ax: 'ftL', x: 84 },
      { ax: 'ftR', x: 84, t1: 172, t2: 170, lL1: 65, lL2: -10, aL1: -25, aL2: -10, aR1: 30, aR2: 60 },
      { ax: 'ftL', x: 111, gy: 166, lL1: 0, lL2: 0, lR1: 80, lR2: 0, aL1: 35, aL2: 100, aR1: -25, aR2: -10, hold: 0.2 },
      { ax: 'ftR', x: 84, t1: 172, t2: 170, lL1: 65, lL2: -10, aL1: -25, aL2: -10, aR1: 30, aR2: 60 }] },
    dev_epaules: { view: 'front', period: 2.6, props: [{ type: 'weights' }], keys: [
      { aL1: -90, aL2: 180, aR1: 90, aR2: 180, fL: -90, fR: 90, hold: 0.15 },
      { aL1: -165, aL2: 175, aR1: 165, aR2: 185, fL: -90, fR: 90, hold: 0.15 }] },
    charniere: { period: 3.2, keys: [
      { ax: 'ftL', x: 108, aL1: 22, aL2: 160, aR1: 18, aR2: 158 },
      { ax: 'ftL', x: 108, t1: 100, t2: 100, h: 105, lL1: 22, lL2: -4, lR1: 19, lR2: -6, aL1: -58, aL2: 80, aR1: -62, aR2: 78, hold: 0.3 }] },
    // Planche latérale sur les genoux, vue de face : coude sous l'épaule, genoux au sol
    // Pompes contre le mur : mains sur le mur à hauteur d'épaules, corps droit qui bascule d'un bloc
    pompes_mur: { period: 2.6, props: [{ type: 'wall', x: 149 }], keys: [
      { ax: 'ftL', x: 60, t1: 160, t2: 160, h: 165, lL1: -20, lL2: -20, lR1: -21, lR2: -21, fL: 90, fR: 90, aL1: 99, aL2: 101, aR1: 97, aR2: 99 },
      { ax: 'ftL', x: 60, t1: 152, t2: 152, h: 158, lL1: -28, lL2: -28, lR1: -29, lR2: -29, fL: 78, fR: 78, aL1: 75, aL2: 158, aR1: 73, aR2: 156, hold: 0.2 }] },
    planche_lat: { view: 'front', period: 3.6, props: [MAT], keys: [
      { ax: 'eL', x: 50, t1: -145, t2: -116, h: -106, aL1: 0, aL2: -90, aR1: 74, aR2: 62, lL1: 100, lL2: 92, lR1: 98, lR2: 90, fL: 90, fR: 90 },
      { ax: 'eL', x: 50, t1: -111, t2: -111, h: -104, aL1: 0, aL2: -90, aR1: 72, aR2: 60, lL1: 69, lL2: 92, lR1: 67, lR2: 90, fL: 90, fR: 90, hold: 0.6 }] },

    // ----- Étirements / retour au calme -----
    etir_quadri: { period: 4, keys: [
      { ax: 'ftR', x: 100, lR1: 0, lR2: 0, lL1: -10, lL2: -160, aL1: -20, aL2: -15, aR1: 95, aR2: 95 },
      { ax: 'ftR', x: 100, lR1: 0, lR2: 0, lL1: -10, lL2: -160, aL1: -20, aL2: -15, aR1: 98, aR2: 98, t2: 178 }] },
    etir_ischios: { period: 4, keys: [
      { ax: 'ftR', x: 70, t1: 122, t2: 126, h: 135, lL1: 28, lL2: 28, fL: 150, lR1: 15, lR2: -35, fR: 90, aL1: -25, aL2: -20, aR1: -28, aR2: -22 },
      { ax: 'ftR', x: 70, t1: 116, t2: 120, h: 130, lL1: 28, lL2: 28, fL: 150, lR1: 15, lR2: -35, fR: 90, aL1: -25, aL2: -20, aR1: -28, aR2: -22 }] },
    etir_psoas: { period: 5, props: [MAT], keys: [
      { ax: 'ftL', x: 128, lL1: 92, lL2: 0, fL: 90, lR1: -25, lR2: -90, fR: -90, aL1: 40, aL2: 60, aR1: 36, aR2: 56 },
      { ax: 'ftL', x: 128, lL1: 100, lL2: -12, fL: 90, lR1: -35, lR2: -90, fR: -90, aL1: 48, aL2: 66, aR1: 44, aR2: 62, hold: 0.5 }] },
    // Étirement des adducteurs debout (vue de face) : jambes écartées, un genou fléchi, l'autre jambe tendue
    etir_adducteurs: { view: 'front', period: 5, keys: [
      { ax: 'ftL', x: 62, lL1: -56, lL2: 11, lR1: 40, lR2: 40, fL: -90, fR: 90, aL1: -30, aL2: 36, aR1: 30, aR2: -36 },
      { ax: 'ftL', x: 62, lL1: -61, lL2: 22, lR1: 45, lR2: 45, fL: -90, fR: 90, aL1: -30, aL2: 36, aR1: 30, aR2: -36, hold: 0.5 }] },
    posture_enfant: { period: 5, props: [MAT], keys: [
      { ax: 'kL', x: 70, t1: 72, t2: 78, h: 55, lL1: 42, lL2: -90, lR1: 40, lR2: -92, fL: -90, fR: -90, aL1: 78, aL2: 86, aR1: 76, aR2: 84 },
      { ax: 'kL', x: 70, t1: 75, t2: 80, h: 57, lL1: 42, lL2: -90, lR1: 40, lR2: -92, fL: -90, fR: -90, aL1: 78, aL2: 86, aR1: 76, aR2: 84 }] },
    accroupi: { period: 6, keys: [
      { ax: 'ftL', x: 104, t1: 152, t2: 160, h: 170, lL1: 95, lL2: -35, lR1: 92, lR2: -38, fL: 90, fR: 90, aL1: 60, aL2: 150, aR1: 56, aR2: 146, d: 2.5 },
      { ax: 'ftL', x: 104, t1: 150, t2: 162, h: 172, lL1: 95, lL2: -35, lR1: 92, lR2: -38, fL: 90, fR: 90, aL1: 60, aL2: 150, aR1: 56, aR2: 146, d: 3.5 }] },
    respiration: { period: 10, props: [MAT], keys: [
      m(LYING_KNEES, { ax: 'ftL', x: 140, aL1: 135, aL2: 60, aR1: 132, aR2: 58, d: 4 }),
      m(LYING_KNEES, { ax: 'ftL', x: 140, t2: -94, h: -94, aL1: 138, aL2: 62, aR1: 135, aR2: 60, d: 6 })] },
    // Jambe sur le côté debout (vue de face), main en appui
    abduction_debout: { view: 'front', period: 2.4, keys: [
      { ax: 'ftL', x: 92, aL1: -50, aL2: -60, aR1: 10, aR2: 8, fL: -90, fR: 90 },
      { ax: 'ftL', x: 92, t1: 176, t2: 174, h: 176, aL1: -50, aL2: -60, aR1: 10, aR2: 8, lR1: 28, lR2: 28, fL: -90, fR: 90, hold: 0.3 }] },
    // Pont épaules sur le canapé (grossesse)
    pont_sureleve: { period: 3.2, props: [{ type: 'bench', at: 'neck', w: 46, dx: -6 }], keys: [
      { ax: 'ftL', x: 160, t1: -110, t2: -100, h: -95, lL1: 120, lL2: 0, lR1: 117, lR2: -3, fL: 90, fR: 90, aL1: 60, aL2: 120, aR1: 56, aR2: 116 },
      { ax: 'ftL', x: 160, t1: -90, t2: -92, h: -92, lL1: 95, lL2: 0, lR1: 92, lR2: -3, fL: 90, fR: 90, aL1: 75, aL2: 120, aR1: 71, aR2: 116, hold: 0.5 }] },
    // Respiration assise en tailleur
    respiration_assise: { period: 10, props: [MAT], keys: [
      { ax: 'hip', x: 96, lL1: 80, lL2: -100, lR1: 78, lR2: -98, fL: -100, fR: -100, aL1: -5, aL2: 60, aR1: -8, aR2: 58, d: 4 },
      { ax: 'hip', x: 96, t2: 183, h: 184, lL1: 80, lL2: -100, lR1: 78, lR2: -98, fL: -100, fR: -100, aL1: -3, aL2: 62, aR1: -6, aR2: 60, d: 6 }] }
  };

  // ----- Exercices -----
  // lr : un côté puis l'autre · switchDur : temps pour changer de côté (s) · maxWork : durée plafonnée (s)
  // tip : consigne courte dite à voix haute · need : matériel / place nécessaire · en : nom d'origine
  // preg : 'eviter' (retiré), 'remplacer' (+ swap), 'adapter' (+ pregNote affichée et pregSay dite)
  var PREG_MODERE = { preg: 'adapter', pregNote: 'Rythme modéré, 5-6 sur 10 : vous devez pouvoir parler en phrases.', pregSay: 'rythme modéré' };
  var EX = {
    genoux_hauts: { name: 'Marche genoux hauts', anim: 'genoux_hauts', cue: 'Sur place, sans sauter. Montez les genoux à hauteur de hanche et balancez les bras.' },
    moulinets: { name: 'Moulinets des bras', anim: 'moulinets', cue: 'Grands cercles des bras vers l’avant, épaules relâchées.' },
    chat_vache: { name: 'Chat-vache', anim: 'chat_vache', need: ['tapis'], cue: 'À quatre pattes. Expirez en arrondissant le dos, inspirez en le creusant doucement. Sans forcer.',
      preg: 'adapter', pregNote: 'Creusez peu, gardez le ventre soutenu.', pregSay: 'creusez peu' },
    ouverture_thoracique: { name: 'Ouverture du haut du dos', anim: 'ouverture_thoracique', lr: true, need: ['tapis'], cue: 'À quatre pattes, une main derrière la tête. Inspirez en ouvrant le coude vers le plafond, le regard suit le coude. Le bassin ne bouge pas.',
      preg: 'adapter', pregNote: 'Amplitude réduite.', pregSay: 'amplitude réduite' },
    squat_lent: { name: 'Squats lents', anim: 'squat_lent', cue: 'Descendez doucement, sans chercher l’amplitude. On chauffe les genoux.' },
    talons_fesses: { name: 'Talons-fesses marchés', anim: 'talons_fesses', cue: 'Sur place, sans sauter. Ramenez les talons vers les fesses.' },

    squat: { name: 'Squat', anim: 'squat', tip: 'Poids sur tout le pied, expirez en remontant.',
      cue: 'Pieds largeur de hanches, poids réparti sur tout le pied, genoux dans l’axe des pieds. Inspirez en descendant, expirez en remontant sans bloquer.' },
    squat_sumo: { name: 'Squat sumo', anim: 'squat_sumo', tip: 'Genoux vers l’extérieur, expirez en remontant.',
      cue: 'Pieds écartés, pointes vers l’extérieur. Les genoux suivent la direction des pieds. Expirez en remontant.',
      preg: 'adapter', pregNote: 'Réduisez l’écart des pieds si le pubis fait mal.', pregSay: 'écart réduit si le pubis tire' },
    fente_arr: { name: 'Fentes arrière alternées', anim: 'fente_arr', tip: 'Buste droit, expirez en remontant.',
      cue: 'Un grand pas en arrière, le genou arrière descend vers le sol. Buste droit. Expirez en remontant. Alternez les jambes.',
      preg: 'adapter', pregNote: 'Une main au mur, petite amplitude. Pubis sensible : fente sur place, pieds fixes.', pregSay: 'une main au mur' },
    fente_lat: { name: 'Fentes latérales alternées', anim: 'fente_lat', tip: 'Fesses en arrière, l’autre jambe tendue.',
      cue: 'Pas sur le côté, fesses en arrière, l’autre jambe reste tendue. Alternez les côtés.',
      preg: 'adapter', pregNote: 'Petit écart seulement si le pubis est sensible.', pregSay: 'petit écart' },
    chaise_mur: { name: 'Chaise contre le mur', anim: 'chaise_mur', need: ['mur'], tip: 'Respirez, ne bloquez pas.',
      cue: 'Dos plaqué au mur, genoux à 90°. Expirez lentement, ne poussez pas vers le bas, ne bloquez pas la respiration.' },
    abduction_debout: { name: 'Jambe sur le côté, debout', anim: 'abduction_debout', lr: true, need: ['mur'], tip: 'Buste droit, petite amplitude.',
      cue: 'Debout, une main sur un mur ou une chaise. Montez la jambe sur le côté d’une vingtaine de centimètres, pointe de pied vers l’avant, sans pencher le buste. Redescendez lentement. Ça travaille le côté des fesses, des deux côtés à la fois : ces muscles tiennent le bassin quand vous courez.' },
    pont: { name: 'Pont fessier', anim: 'pont', need: ['tapis'], tip: 'Expirez en montant, relâchez tout en bas.',
      cue: 'Expirez en montant le bassin, le bas du ventre rentre doucement. Côtes basses, ne cambrez pas en haut. En bas, inspirez et relâchez tout (ventre, fessiers, périnée) avant de remonter.',
      preg: 'remplacer', swap: 'pont_sureleve' },
    pont_1j: { name: 'Pont sur une jambe', anim: 'pont_1j', lr: true, switchDur: 8, need: ['tapis'], tip: 'Bassin horizontal, expirez en montant.',
      cue: 'Une jambe tendue dans l’alignement, bassin bien horizontal. Expirez en montant, relâchez tout en bas.',
      preg: 'remplacer', swap: 'pont_sureleve' },
    pont_decale: { name: 'Pont pied décalé', anim: 'pont_decale', lr: true, switchDur: 8, need: ['tapis'], tip: 'Poussez dans le pied proche, expirez en montant.',
      cue: 'Un pied à plat près des fesses, l’autre posé sur le talon, plus loin devant. Poussez surtout dans le pied proche, expirez en montant, bassin horizontal. Relâchez tout en bas. Plus le talon avant est loin, plus c’est dur.',
      preg: 'remplacer', swap: 'pont_sureleve' },
    pont_sureleve: { name: 'Pont épaules sur le canapé', anim: 'pont_sureleve', need: ['canapé'], tip: 'Expirez en montant le bassin.',
      cue: 'Haut du dos appuyé sur le bord du canapé, pieds au sol. Expirez en montant le bassin jusqu’à l’horizontale, sans cambrer. Redescendez en inspirant.' },
    dead_bug: { name: 'Glissé de talon et bras', en: 'dead bug', anim: 'dead_bug', need: ['tapis'], tip: 'Ventre plat ; réduisez si le ventre fait un dôme.',
      cue: 'Sur le dos, genoux pliés, dos dans sa courbure naturelle (une petite place sous les reins, sans plaquer ni creuser). Expirez en faisant glisser un talon au sol et en montant le bras opposé derrière la tête. Revenez en inspirant. Si le ventre forme un dôme, réduisez l’amplitude. Trop facile : allez plus lentement, 4 secondes pour allonger, 4 secondes pour revenir.',
      preg: 'remplacer', swap: 'pallof' },
    bird_dog: { name: 'Bras-jambe opposés', en: 'bird dog', anim: 'bird_dog', need: ['tapis'], tip: 'Le dos ne bouge pas. Si ça tire, levez seulement le bras.',
      cue: 'Mains sous les épaules, genoux sous les hanches. Expirez et faites glisser une jambe vers l’arrière au ras du sol ; tendez-la à hauteur de hanche seulement si le dos ne bouge pas (imaginez un verre d’eau sur les reins). Tenez 2 s. Si le bas du dos tire, ne levez que le bras.' },
    pompes_incl: { name: 'Pompes inclinées', anim: 'pompes_incl', need: ['table'], tip: 'Corps gainé, expirez en poussant.',
      cue: 'Mains sur une table ou un plan de travail, corps gainé de la tête aux pieds. Expirez en poussant. Plus le support est bas, plus c’est difficile. Trop dur : faites-les contre le mur.' },
    pompes_mur: { name: 'Pompes contre le mur', anim: 'pompes_mur', need: ['mur'], tip: 'Corps droit, expirez en poussant.',
      cue: 'Mains sur le mur à hauteur d’épaules, un peu plus écartées que les épaules. Corps droit de la tête aux talons, côtes basses. Pliez les coudes vers le bas en inspirant, expirez en repoussant le mur. Plus les pieds sont loin du mur, plus c’est difficile.' },
    rowing: { name: 'Tirage élastique', en: 'rowing', anim: 'rowing', need: ['élastique'], tip: 'Coudes en arrière, expirez en tirant.',
      cue: 'Élastique accroché devant vous à hauteur de poitrine (poignée de porte). Tirez les coudes vers l’arrière en serrant les omoplates, expirez en tirant. Sans élastique : penchée dos plat avec 2 bouteilles d’eau.' },
    pallof: { name: 'Gainage anti-rotation', en: 'Pallof press', anim: 'pallof', lr: true, need: ['élastique'], tip: 'Le buste ne tourne pas, expirez en poussant.',
      cue: 'Faites un gros nœud au bout de l’élastique et coincez-le dans une porte bien fermée, à hauteur de poitrine, nœud de l’autre côté. Mettez-vous de profil par rapport à la porte, du côté où elle s’ouvre en poussant. Tenez l’élastique à deux mains contre la poitrine, écartez-vous pour le tendre, puis expirez en tendant les deux bras droit devant vous. L’élastique veut vous tourner vers la porte : résistez. Tenez 2 s, revenez en inspirant. Pour l’autre côté, faites demi-tour.' },
    montee_marche: { name: 'Montées de marche', anim: 'montee_marche', need: ['marche'], tip: 'Changez de jambe à chaque montée.',
      cue: 'Montez sur une marche ou un step, genou opposé vers le haut. Changez de jambe d’appui à chaque fois.',
      preg: 'adapter', pregNote: 'Marche basse (20 cm max), une main sur la rampe.', pregSay: 'marche basse, main sur la rampe' },
    dev_epaules: { name: 'Développé épaules', anim: 'dev_epaules', need: ['bouteilles'], tip: 'Côtes basses, ne cambrez pas.',
      cue: 'Avec 2 bouteilles d’eau. Poussez au-dessus de la tête sans cambrer : côtes basses, expirez en poussant. Si le dos se cambre, faites-le assise, dos contre un mur. Trop dur : sans charge, ou un bras à la fois.',
      preg: 'adapter', pregNote: 'Assise, dos contre un mur.', pregSay: 'assise, dos au mur' },
    charniere: { name: 'Charnière de hanche', anim: 'charniere', tip: 'Dos plat, fesses en arrière.',
      cue: 'Genoux légèrement fléchis, poussez les fesses en arrière, dos plat. Remontez en serrant les fessiers. C’est ce qui renforce le dos.' },
    planche_lat: { name: 'Planche latérale sur les genoux', anim: 'planche_lat', lr: true, switchDur: 10, maxWork: 20, need: ['tapis'], tip: 'Maintiens courts, reposez dès que ça tire.',
      cue: 'Sur l’avant-bras, coude sous l’épaule, genoux au sol. Montez les hanches pour aligner genoux, hanches et épaules : maintiens de 8 à 10 s, reposez, recommencez. Si ça tire, faites-la debout, avant-bras au mur.',
      preg: 'eviter' },
    marche_fermiere: { name: 'Marche fermière', anim: 'marche_fermiere', lr: true, need: ['charge'], tip: 'Épaules à la même hauteur, respirez.',
      cue: 'Un sac ou un bidon lourd dans une main. Marchez, épaules à la même hauteur, buste droit, respiration libre. Changez de main. Parfait pour tirer la remorque.',
      preg: 'adapter', pregNote: 'Charge légère (3 à 5 kg) ou une charge dans chaque main. Si vous retenez votre souffle, c’est trop lourd.', pregSay: 'charge légère' },

    genoux_hauts_rapides: m({ name: 'Genoux hauts rapides', anim: 'genoux_hauts_rapides', tip: 'Vite, sans sauter.',
      cue: 'Le plus vite possible, sans sauter : un pied reste toujours au sol. Effort 7 à 8 sur 10 : vous pouvez encore dire quelques mots.' }, PREG_MODERE),
    squat_bras: m({ name: 'Squat + bras en l’air', anim: 'squat_bras', tip: 'Expirez en montant.',
      cue: 'Squat, puis remontez en tendant les bras au-dessus de la tête. Rythme rapide, expirez en montant.' }, PREG_MODERE),
    step_jack: { name: 'Pas écartés, bras en l’air', en: 'step jack', anim: 'step_jack', tip: 'Sans sauter.',
      cue: 'Une jambe sur le côté et les bras en l’air, puis l’autre. Comme un jumping jack, mais sans sauter.' },
    boxe: { name: 'Boxe', anim: 'boxe', tip: 'Expirez à chaque coup.', cue: 'En garde, genoux souples. Coups de poing rapides devant vous en alternant. Expirez à chaque coup, le bassin reste stable.' },
    talons_fesses_rapides: m({ name: 'Talons-fesses rapides', anim: 'talons_fesses_rapides', tip: 'Vite, sans sauter.', cue: 'Le plus vite possible, sans sauter.' }, PREG_MODERE),
    genou_main: { name: 'Genou-main opposée', anim: 'genou_main', tip: 'Buste droit, expirez.',
      cue: 'Bras tendus en l’air. Montez un genou et touchez-le avec la main opposée en expirant. Le buste reste grand, sans s’enrouler. Alternez.',
      preg: 'adapter', pregNote: 'Touchez le genou avec la main du même côté, sans tourner le buste.', pregSay: 'main du même côté' },

    etir_quadri: { name: 'Étirement des cuisses', anim: 'etir_quadri', lr: true, need: ['mur'], cue: 'Une main au mur, tenez votre cheville, genoux serrés, bassin légèrement basculé.',
      preg: 'adapter', pregNote: 'Main au mur obligatoire.', pregSay: 'main au mur' },
    etir_ischios: { name: 'Étirement arrière des cuisses', anim: 'etir_ischios', lr: true, cue: 'Talon devant, pointe vers le haut. Penchez-vous dos plat jusqu’à sentir l’étirement.' },
    etir_adducteurs: { name: 'Étirement des adducteurs debout', anim: 'etir_adducteurs', lr: true, tip: 'Dos droit, sans rebondir.',
      cue: 'Jambes bien écartées, pointes de pieds vers l’avant. Pliez un genou et transférez le poids de ce côté, l’autre jambe reste tendue : ça étire l’intérieur de la cuisse. Dos droit, mains sur les hanches, sans rebondir.',
      preg: 'adapter', pregNote: 'Petit écart seulement si le pubis est sensible.', pregSay: 'petit écart' },
    etir_psoas: { name: 'Étirement du devant de la hanche', anim: 'etir_psoas', lr: true, need: ['tapis'], cue: 'Un genou au sol, l’autre pied devant. Rentrez légèrement le bassin et avancez doucement, sans cambrer. Utile pour le vélo.' },
    posture_enfant: { name: 'Posture de l’enfant', anim: 'posture_enfant', need: ['tapis'], cue: 'Fesses vers les talons, bras devant. Respirez dans le bas du dos.',
      preg: 'adapter', pregNote: 'Écartez les genoux pour laisser la place au ventre.', pregSay: 'genoux écartés' },
    accroupi: { name: 'Accroupie profonde', anim: 'accroupi', cue: 'Accroupie, talons au sol (ou sur un livre), mains jointes. Respirez lentement dans le bassin et laissez le périnée s’ouvrir.',
      preg: 'adapter', pregNote: 'Seulement si le pubis ne fait pas mal et si votre sage-femme ne l’a pas déconseillé ; sinon restez assise en tailleur.', pregSay: 'seulement si le pubis ne fait pas mal' },
    respiration: { name: 'Respiration et relâchement du périnée', anim: 'respiration', breath: true, need: ['tapis'],
      cue: 'Inspirez lentement dans le ventre en laissant le périnée se relâcher complètement. Expirez longuement, sans pousser.',
      preg: 'remplacer', swap: 'respiration_assise' },
    respiration_assise: { name: 'Respiration assise', anim: 'respiration_assise', breath: true,
      cue: 'Assise en tailleur (sur un coussin). Inspirez lentement dans le ventre en laissant le périnée se relâcher. Expirez longuement, sans pousser.' },

    marche: { name: 'Marche', anim: 'marche' },
    course: { name: 'Course', anim: 'course' }
  };

  // Difficulté réglable par exercice : [plus facile, plus dur], ajouté devant la consigne et dit à voix haute.
  // Pas de saut, pas de planche au sol. HARD_LOCKED : version dure bloquée jusqu'à l'avis de la kiné (gainage et ponts au sol).
  var VARIANTS = {
    squat: ['Descendez moins bas, ou asseyez-vous sur une chaise et relevez-vous.', 'Descendez en 3 secondes, tenez 2 secondes en bas.'],
    squat_sumo: ['Descendez moins bas.', 'Descendez en 3 secondes, tenez 2 secondes en bas.'],
    fente_arr: ['Petit pas en arrière, une main au mur.', 'Descendez en 3 secondes, tenez 2 secondes en bas.'],
    fente_lat: ['Petit pas, descendez peu.', 'Descendez en 3 secondes, tenez 2 secondes en bas.'],
    abduction_debout: ['Petite amplitude, une main bien appuyée.', 'Tenez 3 secondes en haut, redescendez en 3 secondes.'],
    chaise_mur: ['Restez plus haut, genoux moins pliés.', 'Descendez jusqu’aux cuisses à l’horizontale, talons un peu décollés.'],
    pont: ['Montez moins haut, reposez-vous entre deux.', 'Tenez 3 secondes en haut, redescendez en 3 secondes.'],
    pont_decale: ['Les deux pieds à la même hauteur, comme un pont classique.', 'Talon avant plus loin, tenez 3 secondes en haut.'],
    dead_bug: ['Seulement le talon, les bras restent au sol.', 'Le talon avance sans toucher le sol.'],
    bird_dog: ['Levez seulement le bras.', 'Tenez 5 secondes, bras et jambe tendus.'],
    planche_lat: ['Debout, avant-bras contre le mur.', 'Tenez 15 à 20 secondes sans reposer.'],
    pompes_incl: ['Faites-les contre le mur.', 'Descendez en 3 secondes, tenez 1 seconde en bas.'],
    pompes_mur: ['Pieds plus près du mur.', 'Pieds plus loin du mur, descendez en 3 secondes.'],
    rowing: ['Rapprochez-vous : élastique moins tendu.', 'Reculez d’un pas, serrez les omoplates 3 secondes.'],
    pallof: ['Rapprochez-vous de la porte, tendez les bras à moitié.', 'Éloignez-vous d’un pas, tenez 5 secondes bras tendus.'],
    dev_epaules: ['Sans charge, ou un bras à la fois.', 'Descendez en 3 secondes, ou prenez un peu plus lourd.'],
    montee_marche: ['Marche basse, une main sur la rampe.', 'Redescendez en 3 secondes, sans vous aider des mains.'],
    charniere: ['Petite amplitude.', 'Descendez en 3 secondes, tenez 3 secondes en bas, dos plat.'],
    marche_fermiere: ['Charge plus légère.', 'Charge un peu plus lourde, sans pencher le buste.'],
    genoux_hauts_rapides: ['Rythme de marche, genoux moins hauts.', 'Genoux à hauteur de hanche, bras très actifs.'],
    squat_bras: ['Descendez moins bas, rythme calme.', 'Descendez plus bas, sans ralentir.'],
    step_jack: ['Bras à hauteur d’épaules, rythme calme.', 'Pas plus larges, genoux fléchis tout le long.'],
    boxe: ['Coups plus lents.', 'Restez en demi-squat pendant les coups.'],
    talons_fesses_rapides: ['Rythme de marche.', 'Plus vite, bras très actifs.'],
    genou_main: ['Rythme calme, genou moins haut.', 'Plus vite, genou à hauteur de hanche.']
  };
  var HARD_LOCKED = ['pont', 'pont_decale', 'dead_bug', 'bird_dog', 'planche_lat'];

  var WARMUP = [['genoux_hauts', 40], ['moulinets', 30], ['chat_vache', 40], ['ouverture_thoracique', 20], ['squat_lent', 30], ['talons_fesses', 40]];
  var WARMUP_SHORT = [['genoux_hauts', 40], ['moulinets', 30], ['squat_lent', 30]];
  var COOLDOWN = [['etir_quadri', 30], ['etir_ischios', 30], ['etir_adducteurs', 30], ['etir_psoas', 30], ['posture_enfant', 40], ['accroupi', 40], ['respiration', 120]];
  var COOLDOWN_SHORT = [['posture_enfant', 40], ['respiration', 60]];
  var COOLDOWN_RUN = [['etir_quadri', 30], ['etir_ischios', 30], ['etir_adducteurs', 30]]; // debout, après une course dehors
  var FINISHER = [['genoux_hauts_rapides', 30], ['boxe', 30], ['squat_bras', 30], ['step_jack', 30]];

  // Progression : 2 séances réussies (facile/bien, sans douleur), à au moins 2 jours d'écart.
  var MUSCU_LEVELS = [
    { rounds: 3, work: 40, rest: 20, roundRest: 75 },
    { rounds: 3, work: 45, rest: 20, roundRest: 75 },
    { rounds: 4, work: 40, rest: 20, roundRest: 75 },
    { rounds: 4, work: 45, rest: 20, roundRest: 75 },
    { rounds: 4, work: 40, rest: 25, roundRest: 90, note: 'Avec charge : sac à dos de 4 à 8 kg ou bidons d’eau.' },
    { rounds: 4, work: 45, rest: 25, roundRest: 90, note: 'Avec charge ou variante plus dure (pont pieds surélevés, pompes sur un support plus bas…).' }];
  var HIIT_LEVELS = [
    { rounds: 3, work: 30, rest: 30, roundRest: 60 }, { rounds: 3, work: 30, rest: 20, roundRest: 60 },
    { rounds: 4, work: 35, rest: 20, roundRest: 60 }, { rounds: 4, work: 40, rest: 20, roundRest: 60 },
    { rounds: 4, work: 40, rest: 15, roundRest: 60 }, { rounds: 4, work: 45, rest: 15, roundRest: 60 }];

  function reps(n, run, walk) {
    var b = [];
    for (var i = 0; i < n; i++) { b.push(['run', run]); if (i < n - 1) b.push(['walk', walk]); }
    return b;
  }
  // Course-marche : blocs entre 5 min de marche au début et à la fin
  var COURSE_LEVELS = [
    { label: '8 × 1 min de course', blocks: reps(8, 60, 120) },
    { label: '7 × 1 min 30 de course', blocks: reps(7, 90, 120) },
    { label: '6 × 2 min de course', blocks: reps(6, 120, 120) },
    { label: '5 × 3 min de course', blocks: reps(5, 180, 120) },
    { label: '4 × 4 min de course', blocks: reps(4, 240, 120) },
    { label: '4 × 5 min de course', blocks: reps(4, 300, 120) },
    { label: '3 × 7 min de course', blocks: reps(3, 420, 120) },
    { label: '2 × 10 min de course', blocks: reps(2, 600, 120) },
    { label: '2 × 12 min de course', blocks: reps(2, 720, 90) },
    { label: '2 × 15 min de course', blocks: reps(2, 900, 60) },
    { label: '20 min + 10 min de course', blocks: [['run', 1200], ['walk', 60], ['run', 600]] },
    { label: '30 min de course en continu', blocks: [['run', 1800]] }];
  // Grossesse : la course est remplacée par de la marche active
  var PREG_WALK = { label: '30 min de marche active', blocks: [['walk', 1800]] };

  // Listes regroupées par position (debout → mur → sol) pour limiter les montées et descentes
  var SESSIONS = {
    muscuA: { name: 'Muscu A', sub: 'Jambes, fessiers et gainage', type: 'muscu', color: 'coral',
      list: ['squat', 'fente_arr', 'abduction_debout', 'chaise_mur', 'pont', 'dead_bug', 'bird_dog'] },
    course: { name: 'Course-marche', sub: 'Course progressive sur 12 semaines', type: 'course', color: 'sky' },
    muscuB: { name: 'Muscu B', sub: 'Haut du corps et dos', type: 'muscu', color: 'violet',
      list: ['pompes_incl', 'rowing', 'pallof', 'dev_epaules', 'montee_marche', 'charniere', 'planche_lat'] },
    hiit: { name: 'HIIT sans sauts', sub: 'Cardio fractionné à la maison, sans impact', type: 'hiit', color: 'amber',
      list: ['genoux_hauts_rapides', 'squat_bras', 'step_jack', 'boxe', 'talons_fesses_rapides', 'genou_main'] },
    muscuC: { name: 'Muscu C', sub: 'Tout le corps et préparation vélo', type: 'muscu', color: 'teal',
      list: ['squat_sumo', 'fente_lat', 'marche_fermiere', 'rowing', 'pompes_mur', 'pont_decale', 'dead_bug'] },
    velo: { name: 'Sortie vélo', sub: 'Assistance faible, objectif 3 à 4 h', type: 'log', color: 'green' }
  };
  // getDay() : 0 = dimanche … 6 = samedi
  var WEEK = { 1: 'muscuA', 2: 'course', 3: 'muscuB', 4: 'hiit', 5: 'muscuC' };
  var DAY_NAMES = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

  var AVOID = ['Crunchs et crunch vélo', 'Battements de jambes', 'Relevés de jambes allongée sur le dos', 'Planche classique au sol',
    'Toucher les talons (pour les obliques : gainage anti-rotation et planche latérale sur les genoux)', 'Fire hydrant (jambe levée sur le côté à quatre pattes)', 'Superman à plat ventre', 'Sauts (pour l’instant)'];
  var PREG_AVOID = ['Rester plusieurs minutes à plat sur le dos après 16 semaines', 'Se mettre sur le ventre', 'Bloquer sa respiration',
    'Sports avec risque de chute ou de choc', 'Chaleur et déshydratation : buvez, aérez'];

  // Signaux qui doivent faire arrêter et en parler à la kiné / sage-femme
  var ALERTS = ['Fuite urinaire ou de gaz', 'Pesanteur ou sensation de boule dans le vagin', 'Douleur pelvienne, du pubis ou pendant les rapports',
    'Difficulté à vider la vessie, constipation qui s’aggrave', 'Douleur du dos qui descend dans la jambe, fourmillements',
    'Douleur supérieure à 3 sur 10 qui dure jusqu’au lendemain'];
  var PREG_ALERTS = ['Saignements ou perte de liquide', 'Contractions régulières ou douloureuses', 'Vertige, malaise, mal de tête intense',
    'Douleur dans la poitrine, essoufflement avant l’effort', 'Mollet douloureux et gonflé', 'Baisse des mouvements du bébé',
    'Faiblesse musculaire ou perte d’équilibre', 'Gonflement brutal du visage ou des mains, troubles de la vue'];

  // Test de reprise de la course (à faire valider par la kiné)
  var RUN_TEST = ['10 s en équilibre sur chaque jambe', '10 squats sur une jambe de chaque côté', '1 min de trottinement sur place',
    '10 petits sauts sur place par jambe', 'Sans fuite, sans pesanteur, sans douleur'];

  g.ANIMS = ANIMS;
  g.APPDATA = {
    EX: EX, VARIANTS: VARIANTS, HARD_LOCKED: HARD_LOCKED, WARMUP: WARMUP, WARMUP_SHORT: WARMUP_SHORT, COOLDOWN: COOLDOWN, COOLDOWN_SHORT: COOLDOWN_SHORT, COOLDOWN_RUN: COOLDOWN_RUN,
    FINISHER: FINISHER, MUSCU_LEVELS: MUSCU_LEVELS, HIIT_LEVELS: HIIT_LEVELS, COURSE_LEVELS: COURSE_LEVELS, PREG_WALK: PREG_WALK,
    SESSIONS: SESSIONS, WEEK: WEEK, DAY_NAMES: DAY_NAMES, AVOID: AVOID, PREG_AVOID: PREG_AVOID,
    ALERTS: ALERTS, PREG_ALERTS: PREG_ALERTS, RUN_TEST: RUN_TEST
  };
})(window);
