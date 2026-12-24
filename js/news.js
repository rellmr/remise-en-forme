/* Nouveautés du coach : affichées une fois à l'ouverture de l'appli quand il y a du nouveau.
   FICHIER PUBLIC (publié sur le site) : pas de données de santé ni de détails personnels.
   Ajouter les entrées EN TÊTE ; id unique et croissant (date ISO, suivie de -2, -3… si plusieurs le même jour). */
window.COACH_NEWS = [
  {
    id: '2026-12-24',
    title: 'Mises à jour automatiques',
    items: [
      'L’appli vérifie toute seule si une nouvelle version existe, même si elle était restée ouverte en arrière-plan.',
      'En bas des Réglages, tu vois ta version et un bouton « Vérifier les mises à jour ».'
    ]
  },
  {
    id: '2026-12-23-2',
    title: 'Choisis la difficulté de chaque exercice',
    items: [
      'Touche un exercice (dans la séance ou dans Exercices) et choisis « Plus facile », « Normal » ou « Plus dur ».',
      'Ton choix est gardé, et la voix te dit quoi changer pendant la séance.',
      'Quelques versions dures au sol restent bloquées pour l’instant.'
    ]
  },
  {
    id: '2026-12-23',
    title: 'Tes demandes de la semaine',
    items: [
      '« Envoyer au coach » : tu peux écrire ou dicter ton message, et seules les séances pas encore envoyées sont copiées.',
      '« Passer les étirements » : un seul bouton pour toute la fin de séance. Tu peux aussi les décocher avant de partir.',
      'Passer un repos te laisse 5 secondes pour te placer. Un deuxième appui démarre tout de suite.',
      'Course : éteins l’écran avec le bouton du téléphone, la séance continue. À tester pendant la marche du début.',
      'Gainage anti-rotation : la consigne explique comment fixer l’élastique dans une porte.'
    ]
  },
  {
    id: '2026-12-18',
    title: 'Ton coach est là',
    items: [
      'L’appli se met maintenant à jour toute seule : tu as la dernière version à chaque ouverture (avec Internet).',
      'Historique → « Envoyer au coach » : copie le résumé de tes séances et colle-le dans la conversation avec ton coach.',
      'Échauffement : tu peux le passer ou le désactiver.',
      'Les consignes sont lues à voix haute la première fois, et un signal t’indique la moitié de l’effort.',
      'Muscu C : le pont pied décalé remplace le pont sur une jambe.'
    ]
  }
];
