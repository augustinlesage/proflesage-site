/* ====================================================================
   Badges du Laboratoire (Augustin, 19/11/2026 : « ajouter les badges du laboratoire aux badges du cahier, et harmoniser »).
   Même catalogue et même dessin de médaille que le Cahier de suivi (bgSvg, BG_COUL, formes) :
   - LAB : badges de travail dans le Laboratoire et les flashcards (catégorie « Laboratoire » du Cahier) ;
   - LB  : trophées des ceintures, identiques à LB_TROPHEES du Cahier (mêmes id, noms, dessins).
   Toute modification du catalogue se reporte dans le Cahier (LAB_BADGES, LB_TROPHEES).
   ==================================================================== */
const LABO_BADGES = (function () {
  const ICO = {"replace": "<path d=\"M14 4a2 2 0 0 1 2-2\"/> <path d=\"M16 10a2 2 0 0 1-2-2\"/> <path d=\"M20 2a2 2 0 0 1 2 2\"/> <path d=\"M22 8a2 2 0 0 1-2 2\"/> <path d=\"m3 7 3 3 3-3\"/> <path d=\"M6 10V5a3 3 0 0 1 3-3h1\"/> <rect x=\"2\" y=\"14\" width=\"8\" height=\"8\" rx=\"2\"/>", "heart": "<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/>", "book-open": "<path d=\"M12 7v14\"/> <path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\"/>", "shapes": "<path d=\"M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z\"/> <rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/> <circle cx=\"17.5\" cy=\"17.5\" r=\"3.5\"/>", "calendar-check": "<path d=\"M8 2v4\"/> <path d=\"M16 2v4\"/> <rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/> <path d=\"M3 10h18\"/> <path d=\"m9 16 2 2 4-4\"/>", "mic": "<path d=\"M12 19v3\"/> <path d=\"M19 10v2a7 7 0 0 1-14 0v-2\"/> <rect x=\"9\" y=\"2\" width=\"6\" height=\"13\" rx=\"3\"/>", "repeat": "<path d=\"m17 2 4 4-4 4\"/> <path d=\"M3 11v-1a4 4 0 0 1 4-4h14\"/> <path d=\"m7 22-4-4 4-4\"/> <path d=\"M21 13v1a4 4 0 0 1-4 4H3\"/>", "microscope": "<path d=\"M6 18h8\"/> <path d=\"M3 22h18\"/> <path d=\"M14 22a7 7 0 1 0 0-14h-1\"/> <path d=\"M9 14h2\"/> <path d=\"M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z\"/> <path d=\"M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3\"/>", "search-check": "<path d=\"m8 11 2 2 4-4\"/> <circle cx=\"11\" cy=\"11\" r=\"8\"/> <path d=\"m21 21-4.3-4.3\"/>", "pen-line": "<path d=\"M13 21h8\"/> <path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"/>", "check": "<path d=\"M20 6 9 17l-5-5\"/>", "library": "<path d=\"m16 6 4 14\" /> <path d=\"M12 6v14\" /> <path d=\"M8 8v12\" /> <path d=\"M4 4v16\" />", "list-checks": "<path d=\"M13 5h8\"/> <path d=\"M13 12h8\"/> <path d=\"M13 19h8\"/> <path d=\"m3 17 2 2 4-4\"/> <path d=\"m3 7 2 2 4-4\"/>", "flame": "<path d=\"M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"10\"/> <path d=\"M12 6v6l4 2\"/>", "hourglass": "<path d=\"M5 22h14\"/> <path d=\"M5 2h14\"/> <path d=\"M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22\"/> <path d=\"M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2\"/>", "star": "<path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z\"/>", "feather": "<path d=\"M14.086 18.412A2 2 0 0112.67 19H5v-7.672a2 2 0 01.586-1.414L11.75 3.75a6 6 0 118.49 8.49z\"/> <path d=\"M16 8 2 22\"/> <path d=\"M17.488 15H9\"/>", "sprout": "<path d=\"M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3\"/> <path d=\"M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4\"/> <path d=\"M5 21h14\"/>", "compass": "<circle cx=\"12\" cy=\"12\" r=\"10\"/> <path d=\"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z\"/>", "award": "<path d=\"m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526\"/> <circle cx=\"12\" cy=\"8\" r=\"6\"/>", "gem": "<path d=\"M10.5 3 8 9l4 13 4-13-2.5-6\"/> <path d=\"M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z\"/> <path d=\"M2 9h20\"/>", "rainbow": "<path d=\"M22 17a10 10 0 0 0-20 0\"/> <path d=\"M6 17a6 6 0 0 1 12 0\"/> <path d=\"M10 17a2 2 0 0 1 4 0\"/>", "target": "<circle cx=\"12\" cy=\"12\" r=\"10\"/> <circle cx=\"12\" cy=\"12\" r=\"6\"/> <circle cx=\"12\" cy=\"12\" r=\"2\"/>", "rocket": "<path d=\"M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5\"/> <path d=\"M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09\"/> <path d=\"M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z\"/> <path d=\"M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05\"/>", "shield-check": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/> <path d=\"m9 12 2 2 4-4\"/>", "mountain": "<path d=\"m8 3 4 8 5-5 5 15H2L8 3z\"/>", "trophy": "<path d=\"M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2\"/> <path d=\"M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2\"/> <path d=\"M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3\"/> <path d=\"M4 22h16\"/> <path d=\"M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z\"/> <path d=\"M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3\"/>", "crown": "<path d=\"M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z\"/> <path d=\"M5 21h14\"/>", "footprints": "<path d=\"M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0\"/> <path d=\"M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0\"/> <path d=\"M16 17h4\"/> <path d=\"M4 13h4\"/>", "milestone": "<path d=\"M12 13v8\"/> <path d=\"M12 3v3\"/> <path d=\"M18.172 6a2 2 0 0 1 1.414.586l2.06 2.06a1.207 1.207 0 0 1 0 1.708l-2.06 2.06a2 2 0 0 1-1.414.586H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z\"/>", "map": "<path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\"/> <path d=\"M15 5.764v15\"/> <path d=\"M9 3.236v15\"/>", "flag": "<path d=\"M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528\"/>", "graduation-cap": "<path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\"/> <path d=\"M22 10v6\"/> <path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\"/>", "trending-up": "<path d=\"M16 7h6v6\"/> <path d=\"m22 7-8.5 8.5-5-5L2 17\"/>", "dumbbell": "<path d=\"M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z\"/> <path d=\"m2.5 21.5 1.4-1.4\"/> <path d=\"m20.1 3.9 1.4-1.4\"/> <path d=\"M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z\"/> <path d=\"m9.6 14.4 4.8-4.8\"/>", "zap": "<path d=\"M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z\"/>"};
  const BG_COUL = { // [clair, face, bord, encre] : copie du Cahier
    or: ["#fff1c2", "#f4c95a", "#c98d14", "#6b4300"], argent: ["#f4f6f9", "#cfd5de", "#8c96a5", "#3a414d"], bronze: ["#ffe4cc", "#eeaa72", "#b86a2c", "#5c2e0c"],
    rouge: ["#ffe0da", "#f59484", "#d14b38", "#6e1b10"], orange: ["#ffe8d2", "#f9a866", "#e0702a", "#6b3005"], jaune: ["#fff6c6", "#f6d955", "#d1aa15", "#5a4600"],
    vert: ["#dcf5e2", "#8fd6a2", "#3b9a5a", "#154a26"], menthe: ["#d6f7ef", "#82dcc6", "#22a589", "#0b4a3d"], bleu: ["#dfe9ff", "#93b3f0", "#3f6fd1", "#142f6b"],
    ciel: ["#d9f1fc", "#86cdec", "#2b96c4", "#0b4560"], violet: ["#efe3ff", "#c3a5ef", "#8152cf", "#3a1970"], rose: ["#ffe0ec", "#f39cbe", "#d4467f", "#651034"], nuit: ["#e3e5ff", "#a7adf0", "#5560c9", "#1f2466"]
  };
  /* [id, nom, description, icône, forme, couleur] */
  const LAB = [
    ["lab-premier", "Premier lot", "Terminer une première série de flashcards", "check", "cercle", "bronze"],
    ["lab-10lots", "Dix lots", "Travailler 10 lots différents", "library", "hexagone", "menthe"],
    ["lab-assidu", "Assidu", "Travailler 5 jours différents", "list-checks", "octogone", "ciel"],
    ["lab-regulier", "Régulier", "Travailler 3 semaines de suite", "flame", "bouclier", "orange"],
    ["lab-1h", "Une heure", "1 h de travail en tout", "clock", "cercle", "argent"],
    ["lab-5h", "Cinq heures", "5 h de travail en tout", "hourglass", "etoile", "or"],
    ["lab-parfaite", "Série parfaite", "100 % sur au moins 20 cartes, réponses vérifiées", "star", "etoile", "rouge"],
    ["lab-plume", "Plume", "10 séries en réponse écrite", "feather", "carre", "violet"],
    ["lab-progres", "Progrès", "Un lot passé de moins de 60 % à 80 % ou plus", "sprout", "hexagone", "vert"],
    ["lab-test", "Positionné", "Faire le diagnostic d’entrée d’un parcours", "compass", "losange", "bleu"]
  ].map(([id, lib, desc, ic, forme, coul]) => ({ id, lib, desc, ic, forme, coul, cat: "Laboratoire" }));
  /* badges des parcours (Augustin, 07/12/2026 : « ajoute les autres badges ») : étapes, parcours terminé, examen de fin, approfondissement */
  const PAR = [
    ["lp-etape", "Première étape", "Terminer une première étape d’un parcours", "footprints", "cercle", "bronze"],
    ["lp-10", "Dix étapes", "Terminer 10 étapes de parcours", "milestone", "hexagone", "menthe"],
    ["lp-moitie", "Mi-parcours", "Terminer la moitié des étapes d’un parcours", "map", "octogone", "ciel"],
    ["lp-fini", "Parcours terminé", "Terminer toutes les étapes d’un parcours", "flag", "bouclier", "vert"],
    ["lp-examen", "Examen réussi", "Réussir l’examen de fin de parcours à 80 % ou plus", "graduation-cap", "etoile", "or"],
    ["lp-progres", "Belle progression", "Gagner 20 points entre le diagnostic d’entrée et l’examen de fin de parcours", "trending-up", "losange", "violet"],
    ["lp-conso", "Consolidation", "Terminer 5 séries de consolidation de l’Approfondissement", "dumbbell", "carre", "orange"],
    ["lp-defi", "Défi relevé", "Réussir un défi de l’Approfondissement à 80 % ou plus", "zap", "etoile", "rouge"],
    /* atelier d’ouverture « Les gestes du grammairien » (Augustin, 15/12/2026 : « l’atelier donne un badge ») */
    ["lp-gestes", "Grammairien", "Terminer l’atelier d’ouverture « Les gestes du grammairien » d’un parcours", "microscope", "hexagone", "jaune"],
    ["lp-gammes", "Cinq gammes", "Faire valider 5 gammes d’écriture par le professeur", "pen-line", "bouclier", "rose"],
    /* atelier de fluence (Augustin, 17/12/2026 : « badge à ajouter ») : repère du niveau de la classe, lecture vérifiée (micro ou camarade) ; relectures d’un même texte */
    ["lp-fluence", "Lecteur fluide", "Atteindre en fluence le repère de son niveau (6ᵉ 120, 5ᵉ 130, 4ᵉ 140, 3ᵉ 150 mots correctement lus par minute), avec le micro ou à deux", "mic", "etoile", "ciel"],
    ["lp-relire", "Lectures répétées", "Lire le même texte de fluence trois jours différents", "repeat", "cercle", "menthe"],
    /* atelier de réécriture (Augustin, 23/12/2026 : « Badge : oui ») */
    ["lp-reecriture", "Maitre des réécritures", "Réussir 5 passages différents de l’atelier de réécriture à 80 % ou plus", "replace", "bouclier", "bleu"],
    /* « Mes erreurs » (Augustin, 11/12/2026 : « 3 items oui ») : 3 items de la fiche d’aide à la relecture acquis */
    ["lp-relecture", "Bon relecteur", "Acquérir 3 items de sa fiche « Mes erreurs » (réussis à deux contrôles de suite)", "search-check", "octogone", "bleu"]
  ].map(([id, lib, desc, ic, forme, coul]) => ({ id, lib, desc, ic, forme, coul, cat: "Parcours" }));
  /* « Le passeur de poèmes » (/lire/poesie/, Augustin, 23/12/2026 : « imaginer des badges ») : calculés par le serveur (api/poesie.php, poesieBadges)
     et gardés avec leur date dans la fiche de l’élève ; un badge obtenu reste acquis */
  const POE = [
    ["po-premier", "Premier poème", "Ajouter un premier poème à son recueil", "feather", "cercle", "bronze"],
    ["po-10", "Petit recueil", "Garder 10 poèmes dans son recueil", "book-open", "hexagone", "ciel"],
    ["po-25", "Anthologie", "Garder 25 poèmes dans son recueil", "library", "etoile", "or"],
    ["po-siecles", "Voyageur des siècles", "Garder des poèmes de 5 siècles différents", "hourglass", "octogone", "violet"],
    ["po-formes", "Toutes les formes", "Garder des poèmes de 4 formes différentes (sonnet, fable, vers libres…)", "shapes", "carre", "menthe"],
    ["po-perles", "Chercheur de perles", "Garder 5 poèmes parmi les plus rares", "gem", "losange", "bleu"],
    ["po-5jours", "Lecteur de poèmes", "Lire des poèmes 5 jours différents", "calendar-check", "bouclier", "vert"],
    ["po-coeur", "Par cœur", "Réciter un poème par cœur devant son professeur", "heart", "etoile", "rose"]
  ].map(([id, lib, desc, ic, forme, coul]) => ({ id, lib, desc, ic, forme, coul, cat: "Poésie" }));
  const LB = [
    ["lb-1", "Première ceinture", "Obtenir une première ceinture du Laboratoire", "award", "cercle", "bronze"],
    ["lb-5", "Cinq ceintures", "Obtenir 5 ceintures", "flame", "cercle", "argent"],
    ["lb-15", "Quinze ceintures", "Obtenir 15 ceintures", "gem", "cercle", "or"],
    ["lb-ech", "Toutes les échelles", "Une ceinture dans six échelles différentes", "rainbow", "octogone", "rose"],
    ["lb-parfait", "Sans faute", "Réussir une ceinture avec 10/10 ou 20/20", "target", "etoile", "rouge"],
    ["lb-avance", "En avance", "Réussir une ceinture d'un niveau au-dessus de sa classe", "rocket", "losange", "violet"],
    ["lb-noire", "Ceinture noire", "Réussir le bilan d'un niveau (ceinture noire)", "shield-check", "bouclier", "nuit"],
    ["lb-complet", "Niveau complet", "Les 7 ceintures d'un niveau dans une échelle", "mountain", "hexagone", "vert"],
    ["lb-expert", "Champion", "Obtenir une ceinture Expert", "trophy", "etoile", "or"],
    ["lb-expert5", "Champion toutes catégories", "Cinq ceintures Expert, au choix", "crown", "etoile", "nuit"]
  ].map(([id, lib, desc, ic, forme, coul]) => ({ id, lib, desc, ic, forme, coul, cat: "Ceintures" }));
  const TOUS = LAB.concat(PAR, POE, LB);

  /* ---------- dessin : copie de bgForme / bgMotif (trophées) / bgSvg du Cahier ---------- */
  function forme(f, r) {
    const poly = (n, rot = 0, k = 1) => Array.from({ length: n }, (_, i) => { const a = rot + i * 2 * Math.PI / n; return `${(Math.cos(a) * r * k).toFixed(2)},${(Math.sin(a) * r * k).toFixed(2)}`; }).join(" ");
    if (f === "hexagone") return `<polygon points="${poly(6, Math.PI / 6, 1.05)}" stroke-linejoin="round"/>`;
    if (f === "octogone") return `<polygon points="${poly(8, Math.PI / 8, 1.04)}" stroke-linejoin="round"/>`;
    if (f === "losange") return `<rect x="${-r * .76}" y="${-r * .76}" width="${r * 1.52}" height="${r * 1.52}" rx="${r * .22}" transform="rotate(45)"/>`;
    if (f === "carre") return `<rect x="${-r * .9}" y="${-r * .9}" width="${r * 1.8}" height="${r * 1.8}" rx="${r * .32}"/>`;
    if (f === "bouclier") return `<path d="M0 ${-r} C ${r * .55} ${-r * .72} ${r * .8} ${-r * .8} ${r * .95} ${-r * .82} C ${r * .98} ${r * .1} ${r * .7} ${r * .7} 0 ${r * 1.02} C ${-r * .7} ${r * .7} ${-r * .98} ${r * .1} ${-r * .95} ${-r * .82} C ${-r * .8} ${-r * .8} ${-r * .55} ${-r * .72} 0 ${-r} Z"/>`;
    if (f === "etoile") { const pts = Array.from({ length: 20 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 10, k = i % 2 ? .86 : 1.06; return `${(Math.cos(a) * r * k).toFixed(2)},${(Math.sin(a) * r * k).toFixed(2)}`; }).join(" "); return `<polygon points="${pts}" stroke-linejoin="round"/>`; }
    return `<circle r="${r}"/>`;
  }
  /* motif par catégorie : copie de bgMotif du Cahier (Travail, Participation…), sinon le motif des trophées */
  function motif(r, cat) {
    const L = [];
    if (cat === "Travail") for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; L.push(`<line x1="0" y1="0" x2="${(Math.cos(a) * r).toFixed(1)}" y2="${(Math.sin(a) * r).toFixed(1)}"/>`); }
    else if (cat === "Participation") for (let k = 1; k <= 6; k++) L.push(`<circle r="${(r * k / 6).toFixed(1)}"/>`);
    else if (cat === "Coopération") for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; L.push(`<circle cx="${(Math.cos(a) * r * .45).toFixed(1)}" cy="${(Math.sin(a) * r * .45).toFixed(1)}" r="${(r * .45).toFixed(1)}"/>`); }
    else if (cat === "Responsabilité") for (let k = -5; k <= 6; k++) L.push(`<polyline points="${-r},${k * 9 + r * .4} 0,${k * 9} ${r},${k * 9 + r * .4}"/>`);
    else if (cat === "Français") { for (let y = -r; y <= r; y += 5) L.push(`<line x1="${-r}" y1="${y}" x2="${r}" y2="${y}"${Math.round((y + r) / 5) % 4 ? ' stroke-opacity=".45"' : ""}/>`); L.push(`<line x1="-26" y1="${-r}" x2="-26" y2="${r}" stroke-width="2.2"/>`); }
    else if (cat === "Défis") for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = a + Math.PI / 4; L.push(`<polygon points="0,0 ${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)} ${(Math.cos(b) * r).toFixed(1)},${(Math.sin(b) * r).toFixed(1)}" ${i % 2 ? 'fill="#fff" fill-opacity=".18"' : ""}/>`); }
    else for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; L.push(`<line x1="${(Math.cos(a) * r * .3).toFixed(1)}" y1="${(Math.sin(a) * r * .3).toFixed(1)}" x2="${(Math.cos(a) * r).toFixed(1)}" y2="${(Math.sin(a) * r).toFixed(1)}" stroke-width="${i % 2 ? 1 : 2.4}"/>`); }
    return L.join("");
  }
  let N = 0;
  function svg(b, { taille = 64, verrou = false, nb = 0 } = {}) {
    /* b.ico : tracés de l'icône venus du Cahier (filtrés par le serveur) ; b.emoji : repli sans icône */
    const n = ++N, g = id => `lbg${n}${id}`, f = b.forme || "cercle", ic = ICO[b.ic] || b.ico || "";
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const [c1, c2, c3] = verrou ? ["#f4f5f7", "#e3e5e9", "#c3c7ce"] : (BG_COUL[b.coul] || BG_COUL.or);
    const mo = motif(60, b.cat);
    return `<svg class="bg-svg${verrou ? " verrou" : ""}" viewBox="-60 -60 120 120" width="${taille}" height="${taille}" aria-hidden="true">
<defs><linearGradient id="${g("b")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient>
<radialGradient id="${g("f")}" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>
<linearGradient id="${g("h")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="${g("c")}">${forme(f, 42)}</clipPath></defs>
<g transform="translate(0 2.5)" fill="#2a2f3a" opacity="${verrou ? .06 : .24}">${forme(f, 52)}</g>
<g fill="url(#${g("b")})">${forme(f, 52)}</g>
<g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2">${forme(f, 50)}</g>
<g fill="${c3}" opacity=".9">${forme(f, 44)}</g>
<g fill="url(#${g("f")})">${forme(f, 42)}</g>
<g clip-path="url(#${g("c")})" fill="none" stroke-width="1.6"><g stroke="#fff" stroke-opacity=".75" transform="translate(0 .8)">${mo}</g><g stroke="${c3}" stroke-opacity=".7">${mo}</g></g>
<g fill="url(#${g("h")})">${forme(f, 42)}</g>
${ic ? `<g transform="translate(-24.6 -24.6) scale(2.05)" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><g stroke="#fff" opacity=".8" transform="translate(0 .6)">${ic}</g><g stroke="${c3}">${ic}</g></g>` : `<text x="0" y="2" text-anchor="middle" dominant-baseline="central" font-size="34">${esc(b.emoji || "")}</text>`}
${nb > 1 ? `<g transform="translate(38 40)"><circle r="14" fill="${(BG_COUL[b.coul] || BG_COUL.or)[3]}" stroke="#fff" stroke-width="2.5"/><text x="0" y="1" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">×${nb}</text></g>` : ""}
</svg>`;
  }

  /* ---------- dates d'obtention ----------
     chrono : événements dans l'ordre { d: Date, t: secondes comptées, serie: {id, pct, n, mode} | null }
     ceintures : [{ id, ech, niv, coul, s: {score, total, date dd/MM/yyyy} }], niv : niveau de la classe ('6'…'3')
     test : date (Date) de l’ancien test de positionnement des flashcards, ou null (il garde « Positionné » à ceux qui l’ont eu) ;
     P : S.parcours de l’élève (diag, sortie, prog, diagH), REF : LABO_BILANS.ref() (étapes et réponses de chaque parcours),
     G : gammes d’écriture validées par le professeur { id: date dd/MM/yyyy } (5 → « Cinq gammes »),
     RL : fiche « Mes erreurs » (relecture.js : items, ctrl [{id, date aaaa-mm-jj}], res {item: {contrôle: 1|2|3}}) → « Bon relecteur ».
     Résultat : { id: Date } (badges obtenus seulement) */
  const deFr = s => { const m = /^(\d\d)\/(\d\d)\/(\d{4})/.exec(s || ''); return m ? new Date(+m[3], +m[2] - 1, +m[1], 12) : null; };
  const cle = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const COUL = ['blanche', 'jaune', 'orange', 'verte', 'bleue', 'marron', 'noire'];
  /* atelier de fluence (17/12/2026) : S.fluence.h [{ ts, d, tx, m, l, e }] ; même calcul dans api.php (badgesFluence) */
  const REP_FLU = { 6: 120, 5: 130, 4: 140, 3: 150 };
  function fluence(F, niv) {
    const B = {}, pose = (id, d) => { if (d && (!B[id] || d < B[id])) B[id] = d; }, rep = REP_FLU[+niv] || 120, J = {};
    const H = (F && Array.isArray(F.h) ? F.h : []).filter(h => h && typeof h === 'object').sort((a, b) => (+a.ts || 0) - (+b.ts || 0));
    for (const h of H) { const d = deFr(h.d); if (!d) continue;
      if ((h.m === 'micro' || h.m === 'deux') && (+h.l || 0) - (+h.e || 0) >= rep) pose('lp-fluence', d);
      const k = String(h.tx); (J[k] = J[k] || new Set()).add(h.d); if (J[k].size >= 3) pose('lp-relire', d); }
    return B;
  }
  /* atelier de réécriture (23/12/2026) : S.reecriture.h [{ ts, d, tx, s, n }] ; même calcul dans api.php (badgesReecriture) */
  function reecriture(E) {
    const H = (E && Array.isArray(E.h) ? E.h : []).filter(h => h && typeof h === 'object').sort((a, b) => (+a.ts || 0) - (+b.ts || 0)), ok = new Set();
    for (const h of H) { const d = deFr(h.d); if (!d || !+h.n || +h.s / +h.n < 0.8) continue; ok.add(String(h.tx)); if (ok.size >= 5) return { 'lp-reecriture': d }; }
    return {};
  }
  function dates(chrono, ceintures, niv, test, P, REF, G, RL, F, PO, E) {
    const R = {}, pose = (id, d) => { if (!R[id] && d) R[id] = d; };
    const lots = new Set(), jours = new Set(), sem = new Set(), bas = {};
    let temps = 0, ecrites = 0;
    for (const e of chrono) {
      temps += e.t || 0;
      if (temps >= 3600) pose('lab-1h', e.d);
      if (temps >= 5 * 3600) pose('lab-5h', e.d);
      const s = e.serie; if (!s) continue;
      pose('lab-premier', e.d);
      lots.add(s.id); if (lots.size >= 10) pose('lab-10lots', e.d);
      jours.add(cle(e.d)); if (jours.size >= 5) pose('lab-assidu', e.d);
      const l = new Date(e.d); l.setHours(12, 0, 0, 0); l.setDate(l.getDate() - ((l.getDay() + 6) % 7)); sem.add(cle(l));
      if (sem.has(cle(new Date(l - 7 * 864e5))) && sem.has(cle(new Date(l - 14 * 864e5)))) pose('lab-regulier', e.d);
      if (s.pct === 100 && s.n >= 20 && s.mode && s.mode !== 'honneur') pose('lab-parfaite', e.d);
      if (s.mode === 'ecrit' && ++ecrites >= 10) pose('lab-plume', e.d);
      if (s.pct < 60) bas[s.id] = true; else if (s.pct >= 80 && bas[s.id]) pose('lab-progres', e.d);
    }
    pose('lab-test', test);
    const GD = Object.values(G && typeof G === 'object' ? G : {}).map(deFr).filter(Boolean).sort((a, b) => a - b);
    if (GD.length >= 5) pose('lp-gammes', GD[4]);
    pose('lp-relecture', relecture(RL));
    const BF = fluence(F, niv); for (const id in BF) pose(id, BF[id]);
    pose('lp-reecriture', reecriture(E)['lp-reecriture']);
    const BP = parcours(P, REF); for (const id in BP) if (!R[id] || BP[id] < R[id]) R[id] = BP[id];
    for (const b of POE) pose(b.id, deFr((PO || {})[b.id])); /* badges « Poésie » : { id: jj/mm/aaaa } donnés par le serveur */
    const C = ceintures.map(c => Object.assign({ d: deFr(c.s.date) || new Date() }, c)).sort((a, b) => a.d - b.d);
    const par = {}, nc = +niv || 0;
    for (const c of C) {
      par[c.id] = c; const v = Object.values(par);
      pose('lb-1', c.d);
      if (v.length >= 5) pose('lb-5', c.d);
      if (v.length >= 15) pose('lb-15', c.d);
      if (new Set(v.map(x => x.ech)).size >= 6) pose('lb-ech', c.d);
      if (c.s.score != null && c.s.total != null && +c.s.score === +c.s.total) pose('lb-parfait', c.d);
      if (nc && c.niv && +c.niv < nc) pose('lb-avance', c.d);
      if (c.coul === 'noire') pose('lb-noire', c.d);
      if (c.coul === 'expert') pose('lb-expert', c.d);
      if (v.filter(x => x.coul === 'expert').length >= 5) pose('lb-expert5', c.d);
      if (c.niv && COUL.every(k => par[`${c.ech}-${c.niv}-${k}`])) pose('lb-complet', c.d);
    }
    return R;
  }
  /* « Bon relecteur » : date du contrôle où un 3ᵉ item de la fiche devient acquis (réussi à deux contrôles notés de suite).
     Même calcul dans api.php (badgeRelecture). */
  function relecture(RL) {
    const ob = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
    RL = ob(RL); const items = ob(RL.items), res = ob(RL.res);
    const C = (Array.isArray(RL.ctrl) ? RL.ctrl : []).filter(c => c && c.id && /^\d{4}-\d\d-\d\d$/.test(c.date || '')).sort((a, b) => a.date.localeCompare(b.date));
    const A = [];
    for (const id in items) { const r = ob(res[id]); let av = 0;
      for (const c of C) { const v = +r[c.id] || 0; if (!v) continue; if (v === 3 && av === 3) { A.push(c.date); break; } av = v; } }
    if (A.length < 3) return null;
    const m = A.sort()[2].split('-'); return new Date(+m[0], +m[1] - 1, +m[2], 12);
  }
  /* étapes ajoutées le 24/12/2026 : un badge gagné sur l’ancien parcours (sans elles) avant FIN_ANCIEN reste acquis. Mêmes valeurs dans php/index.php et php/api.php. */
  const AJOUTEES = ['3-P6', '3-P7', '3-P8', '3-V4', '4-P6', '4-P7', '4-V4', '5-L4', '5-P5', '5-P6', '5-V4', '6-G5', '6-G6', '6-H3', '6-L4', '6-P6', '6-P7', '6-V4', '6-V5', '5-G5', '5-L5', '5-P7', '5-P8', '4-P8'], FIN_ANCIEN = new Date(2027, 1, 1);
  /* badges des parcours et nouveau « Positionné » (diagnostic d’entrée), à partir de S.parcours. Même calcul dans api.php (badgesParcours).
     Dates des parcours : dd/MM/yyyy. Une étape compte quand elle est terminée (done) ; l’examen et le diagnostic se lisent dans diagH
     (historique, avec ok/n) et dans diag/sortie (dernier passage, réponses comparées au référentiel). */
  function parcours(P, R) {
    const B = {}, pose = (id, d) => { if (d && (!B[id] || d < B[id])) B[id] = d; };
    P = P && typeof P === 'object' ? P : {}; R = R && R.p ? R : { p: {} };
    const ob = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
    const prog = ob(P.prog), diag = ob(P.diag), sortie = ob(P.sortie), H = Array.isArray(P.diagH) ? P.diagH.filter(h => h && typeof h === 'object') : [];
    const juste = (rep, Q) => Array.isArray(rep) && Q && Q.length ? Q.filter(([, r], i) => rep[i] === r).length : null;
    /* diagnostics d’entrée (k d) et examens de fin (k s) : { pid, d: Date, pct } */
    const passes = H.map(h => ({ pid: h.pid, k: h.k, d: deFr(h.date), pct: +h.n ? h.ok / h.n : null }));
    for (const [k, L] of [['d', diag], ['s', sortie]]) for (const pid in L) { const x = ob(L[pid]), d = deFr(x.date); if (!d) continue;
      const Q = R.p[pid] && (k === 'd' ? R.p[pid].dg : R.p[pid].so), ok = juste(x.rep, Q);
      passes.push({ pid, k, d, pct: ok != null ? ok / Math.max(1, Math.min(x.rep.length, Q.length)) : null }); } /* examen ou diagnostic passé avant l’ajout de questions : sur ses propres questions (16/12/2026) */
    passes.sort((a, b) => (a.d || 0) - (b.d || 0));
    for (const x of passes) if (x.k === 'd') pose('lab-test', x.d);
    for (const x of passes) if (x.k === 's') {
      if (x.pct != null && x.pct >= .8) pose('lp-examen', x.d);
      const e = passes.find(y => y.k === 'd' && y.pid === x.pid && y.pct != null && y.d <= x.d);
      if (e && x.pct != null && x.pct - e.pct >= .2 - 1e-9) pose('lp-progres', x.d);
    }
    /* étapes terminées et séries d’approfondissement (clés pid:id, pid:id:c, pid:id:d) */
    const fin = [], cons = [], parP = {};
    for (const k in prog) { const x = ob(prog[k]), d = deFr(x.date), m = /^([^:]+):(.+?)(?::([cd][23]?))?$/.exec(k); if (!m || !d) continue;
      if (!m[3] && x.done) { fin.push(d); (parP[m[1]] = parP[m[1]] || []).push([m[2], d]); }
      else if (/^c/.test(m[3]) && +x.total) cons.push(d);
      else if (/^d/.test(m[3]) && +x.total && x.score / x.total >= .8) pose('lp-defi', d); }
    fin.sort((a, b) => a - b); cons.sort((a, b) => a - b);
    /* atelier d’ouverture terminé (P.gestes[pid].date) → « Grammairien » */
    for (const pid in ob(P.gestes)) pose('lp-gestes', deFr(ob(ob(P.gestes)[pid]).date));
    if (fin.length) pose('lp-etape', fin[0]);
    if (fin.length >= 10) pose('lp-10', fin[9]);
    if (cons.length >= 5) pose('lp-conso', cons[4]);
    for (const pid in parP) { const S = R.p[pid] && R.p[pid].s; if (!S || !S.length) continue;
      const calc = (S, fin) => { const ids = new Set(S.map(s => s.id)), L = parP[pid].filter(([id]) => ids.has(id)).map(([, d]) => d).sort((a, b) => a - b), n = Math.ceil(S.length / 2);
        if (L.length >= n && !(fin && L[n - 1] >= fin)) pose('lp-moitie', L[n - 1]);
        if (L.length >= S.length && !(fin && L[S.length - 1] >= fin)) pose('lp-fini', L[S.length - 1]); };
      calc(S); calc(S.filter(s => !AJOUTEES.includes(s.id)), FIN_ANCIEN); }
    return B;
  }
  return { LAB, PAR, POE, LB, TOUS, svg, dates, parcours, relecture, fluence, reecriture };
})();
