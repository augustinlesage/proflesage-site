/* Carnet de lecture : dessins et mise en page des feuilles (Augustin, 31/12/2026 : « reprends toutes leurs activités et rends les fiches beaucoup plus attractives »).
   Tous les dessins sont tracés ici, en SVG ; chaque feuille est un A4 dont les cadres sont placés en millimètres.
   Les activités (champs, consignes, composition des feuilles) sont dans carnet-activites.js ; l’écran est dans lecture.js. */
(function(){
"use strict";
if(window.CARNET) return;
const NB = "\u202f", ENCRE = "#2f3450";
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
const typo = t => String(t ?? "").replace(/ ?([:;!?»])/g, NB + "$1").replace(/« ?/g, "«" + NB).replace(/^\u202f/, "");
const T = t => esc(typo(t)).replace(/(\d|\bXVII|\bXVI)(ers|er|re|es|e|ᵉ)\b(?=[\s,.)]|$)/g, "$1<sup>$2</sup>");

/* a : couleur principale, b : couleur vive, t : teinte claire, u : seconde teinte */
const FAM = {
  moi: {n: "Le lecteur que je suis", a: "#b9472f", b: "#2a9d8f", t: "#fbe6de", u: "#d9f0ed"},
  livre: {n: "Parler du livre", a: "#1f6f73", b: "#e9a23b", t: "#dcefee", u: "#fdf0d8"},
  perso: {n: "Dans la peau des personnages", a: "#6a4f9c", b: "#e07a5f", t: "#ebe4f5", u: "#fbe6de"},
  image: {n: "En images", a: "#a85b00", b: "#3d5a98", t: "#fdeed2", u: "#e2e9f7"},
  mots: {n: "Jeux de mots et petits textes", a: "#3b7350", b: "#d1495b", t: "#e1f0e4", u: "#fbe3e6"},
  long: {n: "Écrire un texte plus long", a: "#2b5d9b", b: "#e9a23b", t: "#dfe9f6", u: "#fdf0d8"},
  genre: {n: "Selon le genre du livre", a: "#a23b62", b: "#2a9d8f", t: "#f7e1ea", u: "#d9f0ed"},
  vie: {n: "Mes défis et ma vie de lecteur", a: "#0f7180", b: "#d1495b", t: "#d9eff2", u: "#fbe3e6"}
};

/* ---------- les dessins (boite de 100 × 100) ----------
   chaque trait : [remplissage, tracé] ; a b t u = couleurs de la famille, w = blanc, k = encre, n = trait seul, p = peau */
const C = (x, y, r, s) => `M${x - r},${y}a${r},${s || r} 0 1 0 ${2 * r},0a${r},${s || r} 0 1 0 ${-2 * r},0z`;
const R = (x, y, w, h, r = 3) => `M${x + r},${y}h${w - 2 * r}q${r},0 ${r},${r}v${h - 2 * r}q0,${r} ${-r},${r}h${-(w - 2 * r)}q${-r},0 ${-r},${-r}v${-(h - 2 * r)}q0,${-r} ${r},${-r}z`;
const ETO = (x, y, r, k = .42, n = 5) => "M" + Array.from({length: 2 * n}, (_, i) => { const q = i % 2 ? r * k : r, g = Math.PI * i / n - Math.PI / 2; return (x + q * Math.cos(g)).toFixed(1) + "," + (y + q * Math.sin(g)).toFixed(1); }).join("L") + "z";
const COE = (x, y, s) => `M${x},${y + s * .8}C${x - s * 1.5},${y - s * .1} ${x - s * .8},${y - s * 1.1} ${x},${y - s * .35}C${x + s * .8},${y - s * 1.1} ${x + s * 1.5},${y - s * .1} ${x},${y + s * .8}z`;
const LIV = (x, y, s = 1) => [["a", `M${x},${y + 10 * s}l${-38 * s},${-6 * s}v${44 * s}l${38 * s},${8 * s}l${38 * s},${-8 * s}v${-44 * s}z`], ["w", `M${x},${y + 8 * s}q${-16 * s},${-12 * s} ${-34 * s},${-8 * s}v${42 * s}q${18 * s},${-4 * s} ${34 * s},${8 * s}z`], ["w", `M${x},${y + 8 * s}q${16 * s},${-12 * s} ${34 * s},${-8 * s}v${42 * s}q${-18 * s},${-4 * s} ${-34 * s},${8 * s}z`],
  ["n", `M${x - 27 * s},${y + 12 * s}q${10 * s},${-2 * s} ${20 * s},${4 * s}M${x - 27 * s},${y + 21 * s}q${10 * s},${-2 * s} ${20 * s},${4 * s}M${x + 27 * s},${y + 12 * s}q${-10 * s},${-2 * s} ${-20 * s},${4 * s}M${x + 27 * s},${y + 21 * s}q${-10 * s},${-2 * s} ${-20 * s},${4 * s}`]];
const VIS = (x, y, r) => [["p", C(x, y, r)], ["k", C(x - r * .36, y - r * .05, r * .08) + C(x + r * .36, y - r * .05, r * .08)], ["n", `M${x - r * .35},${y + r * .35}q${r * .35},${r * .35} ${r * .7},0`]];
const I = {
  livre: [...LIV(50, 30), ["b", ETO(82, 18, 9)]],
  lecteur: [["b", "M22,92q0,-34 28,-34t28,34z"], ["k", "M30,40q-2,-28 20,-28t20,28q2,8 -4,10h-32q-6,-2 -4,-10z"], ...VIS(50, 40, 17), ["k", "M33,34q8,-14 34,0q-2,-18 -17,-18t-17,18z"], ["a", "M50,70l-26,-5v24l26,5l26,-5v-24z"], ["n", "M50,70v24M32,74l11,2M32,81l11,2M68,74l-11,2M68,81l-11,2"]],
  pile: [["a", R(14, 70, 72, 16, 5)], ["w", "M20,74h60v8h-60z"], ["b", R(20, 53, 62, 16, 5)], ["w", "M26,57h52v8h-52z"], ["t", R(12, 36, 66, 16, 5)], ["w", "M16,40h54v8h-54z"], ["n", "M30,36v16M36,36v16"], ["a", "M36,34l6,-20l24,7l-6,17z"], ["b", COE(52, 26, 5)]],
  coeur: [["b", COE(50, 48, 32)], ["n", "M32,34q4,-9 12,-8"], ["w", ETO(74, 74, 14)]],
  loupe: [["b", "M60,60l8,-8l26,26q3,5 -1,8t-8,0z"], ["t", C(42, 40, 28)], ["w", C(42, 40, 21)], ["n", "M30,36q3,-10 13,-10M32,46h18M32,52h12"]],
  bulles: [["t", "M10,14h50q6,0 6,6v22q0,6 -6,6h-30l-12,12v-12h-8q-6,0 -6,-6v-22q0,-6 6,-6z"], ["a", "M42,44h46q6,0 6,6v20q0,6 -6,6h-8v12l-12,-12h-26q-6,0 -6,-6v-20q0,-6 6,-6z"], ["w", C(52, 60, 3) + C(65, 60, 3) + C(78, 60, 3)], ["n", "M16,26h36M16,35h24"]],
  plume: [["t", "M88,8q-46,2 -58,44l-6,22l20,-8q42,-14 44,-58z"], ["n", "M88,8q-38,22 -72,80M46,46l-14,2M60,33l-18,2M54,56l12,-4"], ["a", R(8, 82, 30, 12, 3)], ["n", "M46,90h40"]],
  crayon: [["b", "M20,66l46,-46l16,16l-46,46l-22,6z"], ["w", "M20,66l16,16l-22,6z"], ["k", "M17,80l5,5l-8,3z"], ["a", "M66,20l6,-6q4,-3 8,1l8,8q3,4 0,7l-6,6z"], ["n", "M28,74l46,-46M50,92q10,-8 20,0t20,-2"]],
  palette: [["t", "M50,14c-26,0 -42,16 -42,36s16,36 38,36c10,0 9,-8 6,-13c-3,-7 2,-12 10,-12h14c12,0 16,-8 16,-16c0,-18 -18,-31 -42,-31z"], ["a", C(28, 44, 7)], ["b", C(42, 28, 7)], ["w", C(62, 28, 7)], ["u", C(77, 42, 7)], ["a", C(28, 63, 6)], ["b", "M70,94l18,-36l5,3l-17,35q-4,4 -8,2z"]],
  valise: [["n", "M36,26v-12h28v12"], ["a", R(10, 26, 80, 58, 8)], ["b", "M26,26h8v58h-8zM66,26h8v58h-8z"], ["w", R(40, 42, 20, 14, 3)], ["w", ETO(50, 70, 8)], ["k", C(24, 88, 4) + C(76, 88, 4)]],
  telephone: [["k", R(26, 6, 48, 88, 8)], ["w", "M31,16h38v62h-38z"], ["t", "M34,22h22v12h-16l-4,5v-5h-2z"], ["b", "M66,42v12h-2v5l-4,-5h-16v-12z"], ["t", "M34,60h20v11h-14l-4,5v-5h-2z"], ["w", C(50, 86, 4)]],
  carte: [["w", R(8, 22, 84, 58, 3)], ["b", R(68, 28, 18, 20, 1)], ["w", COE(77, 38, 5)], ["n", "M50,28v46M16,36h26M16,46h26M16,56h20M58,58h28M58,67h22"], ["a", "M8,74q10,-6 20,0t20,0t20,0t24,0v3q0,3 -3,3h-78q-3,0 -3,-3z"]],
  bouteille: [["u", "M4,74q12,-8 23,0t23,0t23,0t23,0v20h-92z"], ["t", "M22,62l36,-36l-3,-5l6,-6l12,12l-6,6l-5,-3l-36,36q-6,5 -10,0t6,-4z M58,26q20,-4 22,14q0,8 -30,36q-14,10 -26,-2q-10,-12 2,-24z"], ["w", "M34,62l26,-26l10,10l-26,26z"], ["n", "M42,60l14,-14M46,64l14,-14"], ["b", "M61,15l8,-8l11,11l-7,9z"], ["n", "M4,82q12,-8 23,0t23,0t23,0t23,0"]],
  chateau: [["t", "M20,92v-48h60v48z"], ["a", "M12,92v-60h5v-8h6v8h5v-8h6v68zM66,92v-68h6v8h5v-8h6v8h5v60z"], ["w", "M34,50h6v-6h6v6h8v-6h6v6h6v42h-32z"], ["k", "M42,92v-18q8,-12 16,0v18zM20,44h6v12h-6zM74,44h6v12h-6z"], ["b", "M23,24v-18l16,6l-16,6zM77,24v-18l16,6l-16,6z"]],
  masques: [["t", "M8,20q22,8 42,0q4,46 -18,56q-24,-8 -24,-56z"], ["k", "M17,36q6,-6 11,0q-5,4 -11,0zM33,36q6,-6 11,0q-6,4 -11,0zM19,52q12,8 23,0q-3,16 -12,16t-11,-16z"], ["a", "M50,34q22,8 42,0q4,46 -20,58q-24,-10 -22,-58z"], ["w", "M58,52q5,-6 11,-1q-5,5 -11,1zM75,51q6,-5 11,1q-6,4 -11,-1zM62,78q10,-14 20,0q-10,-6 -20,0z"], ["b", "M8,20q-6,-4 -2,-12M50,34q8,-6 4,-14"]],
  amis: [["a", "M6,92q0,-30 22,-30t22,30z"], ["b", "M50,92q0,-30 22,-30t22,30z"], ["k", "M12,46q-2,-24 16,-24t16,24z"], ...VIS(28, 46, 14), ["k", "M14,40q14,-4 18,-10q4,8 11,10q-2,-18 -15,-18t-14,18z"], ["k", "M57,44q0,-24 15,-24t17,24l3,18h-10v-16h-18v16h-10z"], ...VIS(72, 46, 14), ["k", "M59,40q8,0 13,-8q6,8 13,8q-2,-16 -13,-16t-13,16z"], ["b", COE(50, 14, 6)]],
  globe: [["u", C(50, 46, 36)], ["a", "M30,18q16,-6 20,4q-4,10 -14,10q-2,12 -14,10q-6,-12 8,-24zM58,38q16,-8 26,4q0,18 -16,28q-10,-6 -6,-16q-10,-6 -4,-16zM30,58q12,0 12,10q-4,8 -8,10q-12,-8 -4,-20z"], ["n", "M50,82v10M32,94h36"], ["b", "M62,20l20,-12l4,6l-14,16z"]],
  baguette: [["n", "M14,90l44,-46"], ["a", "M10,86l42,-46l8,8l-42,46q-4,3 -8,0t0,-8z"], ["b", ETO(68, 30, 24)], ["w", ETO(68, 30, 11)], ["t", ETO(24, 24, 9, .3, 4) + ETO(90, 66, 8, .3, 4) + ETO(38, 12, 6, .3, 4)]],
  robot: [["n", "M50,16v-8M20,52h-8v18M80,52h8v18"], ["b", C(50, 8, 5)], ["a", R(26, 16, 48, 32, 8)], ["w", C(39, 31, 6) + C(61, 31, 6)], ["k", C(39, 31, 2.5) + C(61, 31, 2.5)], ["n", "M42,42h16"], ["t", R(20, 50, 60, 32, 6)], ["b", COE(38, 65, 6)], ["n", "M54,60h18M54,67h18M54,74h12"], ["k", R(28, 82, 14, 10, 3) + R(58, 82, 14, 10, 3)]],
  boum: [["b", ETO(50, 50, 46, .62, 11)], ["w", ETO(50, 50, 32, .68, 11)], ["a", "M34,38h12q8,0 8,6q0,4 -4,5q5,1 5,6q0,7 -9,7h-12zM62,36h8l-2,16h-5zM62,56h7v7h-7z"]],
  trefle: [["n", "M50,54q2,24 -12,40"], ["a", COE(32, 34, 16).replace(/^/, "") + COE(68, 34, 16)], ["b", COE(32, 64, 14) + COE(68, 64, 14)], ["t", C(50, 49, 6)]],
  blason: [["a", "M16,12h68v34q0,32 -34,46q-34,-14 -34,-46z"], ["t", "M50,12h34v34h-34z"], ["b", "M16,46h34v46q-32,-13 -34,-46z"], ["w", "M50,46h34q0,32 -34,46z"], ["w", ETO(33, 29, 11)], ["a", COE(67, 29, 9)], ["w", "M28,58h14M30,66h12M34,74h8"], ["b", "M56,56h20l-14,18h-6z"]],
  toque: [["w", "M26,58q-18,-4 -16,-20t20,-14q6,-14 20,-14t20,14q18,-2 20,14t-16,20v22h-48z"], ["b", "M26,72h48v14h-48z"], ["n", "M40,42v22M50,38v26M60,42v22"], ["a", COE(50, 79, 4)]],
  bombe: [["a", R(28, 34, 34, 58, 6)], ["w", R(28, 50, 34, 24, 0)], ["b", "M34,20h22v14h-22z"], ["k", "M40,12h10v8h-10z"], ["b", COE(45, 62, 7)], ["t", C(72, 14, 6) + C(84, 22, 7) + C(74, 30, 5) + C(90, 8, 5)]],
  nuit: [["a", "M58,8q-34,6 -36,40t36,42q-50,10 -54,-38q2,-46 54,-44z"], ["b", ETO(72, 34, 15) + ETO(56, 62, 8) + ETO(86, 64, 9)], ["t", ETO(50, 26, 6, .3, 4) + ETO(74, 84, 7, .3, 4)]],
  trophee: [["n", "M26,20h-14q0,24 20,28M74,20h14q0,24 -20,28"], ["b", "M26,10h48q2,42 -24,46q-26,-4 -24,-46z"], ["w", ETO(50, 30, 11)], ["n", "M50,56v14"], ["a", R(32, 70, 36, 9, 2) + R(24, 79, 52, 12, 3)]],
  ballon: [["w", C(46, 50, 36)], ["k", ETO(46, 50, 13, .81, 5)], ["n", "M46,37v-23M58,46l22,-10M54,61l14,20M38,61l-14,20M34,46l-22,-10"], ["b", "M76,10l16,6l-4,10l-14,-4z"], ["n", "M80,80h14M84,70h10"]],
  sac: [["n", "M38,16q12,-12 24,0"], ["a", "M22,40q0,-26 28,-26t28,26v46q0,6 -6,6h-44q-6,0 -6,-6z"], ["b", R(30, 56, 40, 28, 5)], ["w", "M36,30h28v12h-28z"], ["n", "M30,66h40M50,62v10"], ["t", "M12,52h10v30h-6q-6,0 -6,-8zM78,52h10v22q0,8 -6,8h-4z"]],
  cadeau: [["n", "M50,30q-26,-4 -20,-18t20,18q6,-32 20,-18t-20,18"], ["b", R(12, 30, 76, 16, 3)], ["a", "M18,46h64v44h-64z"], ["w", "M44,30h12v60h-12z"], ["t", ETO(31, 68, 7, .3, 4) + ETO(69, 68, 7, .3, 4)]],
  medaille: [["a", "M30,6h16l10,34h-16zM70,6h-16l-10,34h16z"], ["b", C(50, 62, 28)], ["w", C(50, 62, 20)], ["a", ETO(50, 62, 13)]],
  horloge: [["b", "M20,22l12,-12q6,-2 8,4l-16,16q-6,-2 -4,-8zM80,22l-12,-12q-6,-2 -8,4l16,16q6,-2 4,-8z"], ["n", "M28,82l-8,10M72,82l8,10"], ["a", C(50, 54, 36)], ["w", C(50, 54, 28)], ["n", "M50,54v-18M50,54l14,8"], ["k", C(50, 54, 3)]],
  boussole: [["b", C(50, 54, 40)], ["w", C(50, 54, 31)], ["n", "M42,12q8,-10 16,0"], ["a", "M50,54l-7,-4l22,-22l-11,30z"], ["t", "M50,54l7,4l-22,22l11,-30z"], ["k", C(50, 54, 3)], ["n", "M50,26v4M50,78v4M22,54h4M74,54h4"]],
  tasse: [["n", "M34,28q-6,-8 0,-16M48,28q-6,-8 0,-16"], ["n", "M66,46h8q12,0 12,12t-20,14"], ["a", "M16,38h52v32q0,18 -18,18h-16q-18,0 -18,-18z"], ["w", COE(42, 60, 9)], ["b", "M8,88h70v5h-70z"]],
  thermometre: [["w", "M40,14q10,-12 20,0v46q14,12 4,26q-14,12 -28,0q-10,-14 4,-26z"], ["b", "M46,34h8v32q8,6 3,14q-7,6 -14,0q-5,-8 3,-14z"], ["n", "M66,22h10M66,34h14M66,46h10"], ["b", COE(22, 30, 8)]],
  assiette: [["w", C(50, 52, 34)], ["t", C(50, 52, 23)], ["a", "M36,50l14,-6l14,6v14l-14,-5l-14,5z"], ["n", "M50,44v15"], ["n", "M8,20v18q4,6 8,0v-18M12,20v64M90,84v-64q-8,8 -6,34h6"]],
  micro: [["a", R(34, 6, 32, 50, 16)], ["n", "M36,24h12M36,32h12M36,40h12"], ["n", "M22,42q0,30 28,30t28,-30M50,72v16"], ["b", R(32, 86, 36, 8, 3)]],
  tele: [["n", "M34,8l16,16l18,-18"], ["a", R(8, 24, 84, 58, 8)], ["w", R(16, 32, 54, 42, 5)], ["b", C(82, 42, 4) + C(82, 56, 4)], ["p", C(43, 48, 8)], ["b", "M28,74q0,-16 15,-16t15,16z"], ["n", "M24,82l-4,10M76,82l4,10"]],
  enveloppe: [["w", R(8, 24, 84, 56, 4)], ["t", "M10,78l30,-28h20l30,28z"], ["a", "M10,26h80l-36,30q-4,3 -8,0z"], ["b", COE(50, 42, 7)]],
  journal: [["b", R(18, 8, 64, 84, 5)], ["a", "M18,8h12v84h-12z"], ["w", R(38, 22, 36, 22, 2)], ["n", "M43,30h26M43,37h18"], ["a", R(74, 48, 16, 14, 3)], ["w", C(82, 55, 3)], ["n", "M12,20h12M12,36h12M12,52h12M12,68h12M12,82h12"]],
  megaphone: [["b", "M14,42l46,-24v52l-46,-16z"], ["a", "M60,14q10,28 0,60q-10,-30 0,-60z"], ["t", "M20,56l12,4l6,24h-12z"], ["w", R(8, 40, 10, 16, 3)], ["n", "M76,30l12,-8M78,44h14M76,58l12,8"]],
  sablier: [["a", R(20, 6, 60, 10, 3) + R(20, 84, 60, 10, 3)], ["w", "M28,16h44q0,24 -16,34q16,10 16,34h-44q0,-24 16,-34q-16,-10 -16,-34z"], ["b", "M36,32h28q-4,10 -14,16q-10,-6 -14,-16zM32,84q4,-14 18,-20q14,6 18,20z"]],
  cadre: [["b", R(6, 12, 88, 76, 4)], ["w", "M16,22h68v56h-68z"], ["u", "M16,22h68v34h-68z"], ["a", "M16,78l22,-30l14,16l10,-10l22,24z"], ["b", C(68, 36, 7)], ["n", "M32,12L50,1L68,12"]],
  rideau: [["t", "M10,16h80v66h-80z"], ["b", "M8,12h84v10q-10,8 -21,0q-10,8 -21,0q-10,8 -21,0q-10,8 -21,0z"], ["a", "M10,20h22q2,34 -22,50zM90,20h-22q-2,34 22,50z"], ["a", "M6,80h88v12h-88z"], ["w", ETO(50, 54, 14)]],
  ile: [["u", C(50, 60, 44, 30)], ["b", "M16,64q10,-18 34,-16t34,14q-6,16 -34,16t-34,-14z"], ["a", "M48,58q4,-20 -2,-36l5,-1q6,18 3,37z"], ["t", "M48,22q-20,-10 -28,8q16,-8 28,-8q-14,4 -14,18q8,-14 16,-18q16,0 18,16q6,-18 -18,-16q14,-10 26,0q-8,-16 -28,0z"], ["n", "M66,62l8,8M74,62l-8,8"]],
  tete: [["a", "M30,92v-16q-18,-10 -18,-34t36,-34q32,0 34,30l8,16l-8,3v14q-2,8 -20,6v15z"], ["w", "M26,40q0,-20 22,-20t22,16q0,16 -18,16l-4,6q-22,2 -22,-18z"], ["b", ETO(40, 36, 7)], ["a", COE(56, 34, 5)], ["k", C(76, 46, 2.5)]],
  des: [["w", "M10,34l26,-14l26,14v30l-26,14l-26,-14z"], ["b", "M10,34l26,-14l26,14l-26,14z"], ["k", C(36, 34, 3) + C(20, 52, 3) + C(29, 64, 3) + C(50, 56, 3)], ["n", "M36,48v30"], ["a", R(62, 54, 30, 32, 5)], ["w", C(70, 62, 3) + C(84, 62, 3) + C(77, 70, 3) + C(70, 78, 3) + C(84, 78, 3)]],
  bocal: [["b", R(26, 6, 48, 14, 4)], ["w", "M30,20h40v6q14,6 14,22v34q0,10 -10,10h-48q-10,0 -10,-10v-34q0,-16 14,-22z"], ["a", C(38, 78, 8) + ETO(62, 48, 9)], ["b", COE(60, 76, 8) + C(36, 54, 7)], ["t", ETO(46, 64, 7, .3, 4)]],
  remede: [["a", "M32,8h36v14h-36z"], ["t", "M36,22h28v8q12,6 12,18v36q0,8 -8,8h-36q-8,0 -8,-8v-36q0,-12 12,-18z"], ["w", R(24, 48, 52, 30, 0)], ["b", "M46,52h8v7h7v8h-7v7h-8v-7h-7v-8h7z"]],
  interdit: [...LIV(50, 34, .9), ["n", ""], ["b", "M50,4a46,46 0 1 0 .1,0zM50,15a35,35 0 0 1 21,63l-49,-49a35,35 0 0 1 28,-14zM15,50a35,35 0 0 1 6,-14l49,49a35,35 0 0 1 -55,-35z"]],
  pub: [["n", "M28,64v30M72,64v30"], ["a", R(6, 14, 88, 50, 4)], ["w", R(12, 20, 76, 38, 2)], ["b", ETO(28, 39, 13)], ["n", "M48,32h32M48,41h32M48,50h20"], ["t", C(22, 9, 3) + C(50, 9, 3) + C(78, 9, 3)]],
  quiz: [["t", R(14, 8, 62, 84, 5)], ["w", R(20, 16, 50, 68, 2)], ["b", "M26,24h9v9h-9zM26,42h9v9h-9zM26,60h9v9h-9z"], ["n", "M42,28h20M42,46h20M42,64h14M27,46l3,4l7,-10"], ["a", C(76, 70, 18)], ["w", "M69,66q0,-8 8,-8t8,7q0,4 -5,6v4h-6v-7q5,-1 5,-3t-3,-2t-2,3zM74,77h6v5h-6z"]],
  guillemets: [["t", C(50, 50, 44)], ["a", "M46,26v14l-12,10l12,10v14l-24,-24zM74,26v14l-12,10l12,10v14l-24,-24z"], ["b", ETO(84, 18, 9)]],
  musique: [["a", "M36,16l48,-10v58q0,12 -12,12t-12,-10t14,-10v-34l-28,6v42q0,12 -12,12t-12,-10t14,-10z"], ["b", ETO(16, 26, 9) + COE(86, 88, 7)]],
  couronne: [["b", "M10,30l20,18l20,-32l20,32l20,-18l-8,46h-64z"], ["a", "M18,76h64v10h-64z"], ["w", C(50, 62, 6)], ["a", C(10, 27, 4) + C(50, 13, 4) + C(90, 27, 4) + C(32, 64, 4) + C(68, 64, 4)]],
  etagere: [["n", "M6,46h88M6,88h88"], ["a", "M12,12h12v34h-12zM60,54h12v34h-12z"], ["b", "M24,18h10v28h-10zM16,58h10v30h-10z"], ["t", "M36,14h12v32h-12zM28,52h14v36h-14z"], ["u", "M52,20l10,-3l8,28l-10,1zM76,60h10v28h-10z"], ["w", C(82, 38, 8)], ["b", COE(50, 78, 7)]],
  route: [["t", "M4,92l34,-70h24l34,70z"], ["w", "M48,30h4l1,12h-6zM46,50h8l2,16h-12zM43,74h14l3,18h-20z"], ["b", "M66,8h24v18h-24l-7,-9z"], ["n", "M78,26v26"], ["a", "M6,30q8,-20 18,0q6,14 -8,26q-14,-10 -10,-26z"], ["w", C(16, 34, 5)]],
  coupe: [["w", "M20,10l60,58l-6,6l-58,-54z"], ["w", "M80,10l-60,58l6,6l58,-54z"], ["b", "M18,66a13,13 0 1 0 .1,0zM18,73a6,6 0 1 1 -.1,0zM82,66a13,13 0 1 0 .1,0zM82,73a6,6 0 1 1 -.1,0z"], ["k", C(50, 41, 3)]],
  lampe: [["b", "M50,6q30,0 30,30q0,14 -14,24v12h-32v-12q-14,-10 -14,-24q0,-30 30,-30z"], ["a", R(34, 72, 32, 8, 3) + R(38, 82, 24, 8, 3)], ["n", "M40,40l5,8l5,-8l5,8l5,-8M45,48v24M55,48v24"]],
  marque: [["a", "M18,6h26v78l-13,-12l-13,12z"], ["b", "M56,16h26v78l-13,-12l-13,12z"], ["w", ETO(31, 28, 9) + COE(69, 42, 8)], ["n", "M24,46h14M24,54h14M62,60h14"]],
  semaine: [["w", R(10, 16, 80, 74, 5)], ["a", "M10,36v-15q0,-5 5,-5h70q5,0 5,5v15z"], ["n", "M30,8v16M70,8v16"], ["t", "M18,44h13v11h-13zM52,44h13v11h-13zM35,62h13v11h-13z"], ["b", "M35,44h13v11h-13zM69,62h13v11h-13zM18,62h13v11h-13z"], ["n", "M18,82h64"]],
  casque: [["n", "M16,60q-4,-46 34,-46t34,46"], ["a", R(8, 50, 20, 34, 8)], ["a", R(72, 50, 20, 34, 8)], ["b", "M46,54l22,-5v24q0,6 -6,6t-6,-5t7,-5v-13l-12,3v17q0,6 -6,6t-6,-5t7,-5z"]],
  bus: [["b", R(8, 22, 84, 56, 8)], ["w", R(15, 30, 18, 20, 2) + R(38, 30, 18, 20, 2) + R(61, 30, 24, 20, 2)], ["a", "M8,58h84v8h-84z"], ["k", C(28, 80, 9) + C(72, 80, 9)], ["w", C(28, 80, 4) + C(72, 80, 4)]],
  avion: [["w", "M6,52l88,-40l-26,72l-22,-20z"], ["t", "M46,64l48,-52l-26,72z"], ["b", "M46,64l-4,24l14,-14z"], ["n", "M8,78q12,8 22,2"]],
  bd: [["w", R(8, 10, 84, 80, 2)], ["t", "M12,14h40v34h-40z"], ["b", "M56,14h32v34h-32z"], ["a", "M12,52h28v34h-28z"], ["u", "M44,52h44v34h-44z"], ["w", ETO(72, 31, 14, .6, 9) + C(28, 26, 10, 6)], ...VIS(66, 70, 11), ["k", C(26, 72, 7)]],
  sketch: [["w", R(12, 8, 76, 84, 4)], ["b", C(50, 42, 14)], ["n", "M37,34l-13,-10M63,34l13,-10M38,52l-14,12M62,52l14,12M50,56v14"], ["a", COE(24, 20, 6) + ETO(77, 20, 8)], ["t", R(16, 64, 18, 12, 3) + R(66, 64, 18, 12, 3)], ["n", "M42,76h16M42,83h12"], ["w", COE(50, 42, 6)]],
  ingredients: [["n", "M24,10v20M20,10v10h8v-10"], ["a", "M10,46h80q0,40 -30,42h-20q-30,-2 -30,-42z"], ["b", C(40, 40, 9) + C(60, 38, 9)], ["t", "M6,42h88v8h-88z"], ["w", COE(50, 68, 9)], ["n", "M76,36l14,-26"]],
  lettres: [["t", R(8, 46, 40, 44, 5)], ["b", R(52, 46, 40, 44, 5)], ["u", R(30, 4, 40, 42, 5)], ["a", "M50,12l12,26h-7l-2,-5h-7l-2,5h-7z M50,20l-2,7h4zM20,54h10q9,0 9,7q0,4 -3,6q4,2 4,7q0,9 -10,9h-10zM26,60v5h4q3,0 3,-2.500t-3,-2.500zM26,71v6h4q4,0 4,-3t-4,-3zM82,62l-5,3q-2,-4 -6,-4q-6,0 -6,8t6,8q4,0 6,-4l5,3q-3,8 -11,8q-13,0 -13,-15t13,-15q8,0 11,8z"]],
  bingo: [["w", R(10, 10, 80, 80, 5)], ["t", "M12,12h25v25h-25zM63,37h25v26h-25zM37,63h26v25h-26z"], ["b", "M37,12h26v25h-26zM12,63h25v25h-25z"], ["n", "M37,10v80M63,10v80M10,37h80M10,63h80"], ["a", ETO(50, 50, 11)], ["n", "M18,24l5,6l9,-12M69,74l5,6l9,-12"]],
  ampoule: [["n", ""]], spoiler: [["b", "M50,8l46,80h-92z"], ["w", "M50,22l33,58h-66z"], ["a", "M45,40h10l-2,24h-6zM46,68h8v7h-8z"]],
  pellicule: [["k", R(6, 24, 88, 52, 3)], ["w", R(12, 36, 22, 28, 1) + R(39, 36, 22, 28, 1) + R(66, 36, 22, 28, 1) + "M12,28h6v4h-6zM26,28h6v4h-6zM40,28h6v4h-6zM54,28h6v4h-6zM68,28h6v4h-6zM82,28h6v4h-6zM12,68h6v4h-6zM26,68h6v4h-6zM40,68h6v4h-6zM54,68h6v4h-6zM68,68h6v4h-6zM82,68h6v4h-6z"], ["b", COE(23, 49, 7)], ["a", ETO(50, 50, 9)], ["b", C(77, 50, 7)]],
  vitrine: [["w", "M12,38h76v52h-76z"], ["b", "M8,16h84l4,20q-7,8 -14,0q-8,8 -16,0q-8,8 -16,0q-8,8 -16,0q-8,8 -16,0q-7,8 -14,0z"], ["t", R(18, 50, 38, 30, 2)], ["a", "M64,50h18v40h-18z"], ["a", "M24,60h6v18h-6z"], ["b", "M32,64h6v14h-6z"], ["w", "M40,58h7v20h-7z"], ["k", C(78, 70, 2)]],
  km: [["t", C(50, 52, 44, 32)], ["w", C(50, 52, 28, 16)], ["n", "M50,68v16M42,69v14"], ["b", "M22,30v-24l20,7l-20,8"], ["a", "M70,64q10,2 18,8q2,6 -4,6h-22q-4,-10 8,-14z"], ["w", "M64,75h22v3h-22z"]],
  arbre: [["a", "M44,94q6,-24 -2,-40l-18,-14l3,-3l18,10l3,-26h5l2,28l16,-14l3,3l-16,18q-4,16 4,38z"], ["b", C(24, 32, 11) + C(50, 16, 13) + C(76, 34, 11)], ["t", C(36, 20, 8) + C(66, 18, 8) + C(84, 50, 7) + C(14, 48, 7)]],
  des2: []
};
const teinte = (f, x) => ({a: f.a, b: f.b, t: f.t, u: f.u, w: "#fff", k: ENCRE, n: "none", p: "#f6d9c0"}[x] || x);
function dessin(nom, f, ep = 2.6){
  return (I[nom] || I.livre).map(([c, d]) => d ? `<path d="${d}" fill="${teinte(f, c)}"${c === "k" ? "" : ` stroke="${ENCRE}" stroke-width="${ep}" stroke-linejoin="round" stroke-linecap="round"`} fill-rule="evenodd"/>` : "").join("");
}
const icone = (nom, fam) => `<svg viewBox="-2 -2 104 104" aria-hidden="true">${dessin(nom, typeof fam === "object" ? fam : FAM[fam] || FAM.livre)}</svg>`;

/* ---------- polices et couleurs variées (demande d'Augustin, 31/12/2026) ----------
   Chaque famille a ses polices et cinq palettes, qui tournent d'une activité à l'autre ; certaines activités ont un titre assorti à leur sujet.
   palette : a principale, b vive, t et u claires, e encre de l'élève */
const PAL = {
  brique: ["#b9472f", "#2a9d8f", "#fbe6de", "#d9f0ed", "#1d5c96"], petrole: ["#1f6f73", "#e9a23b", "#dcefee", "#fdf0d8", "#7a3b78"],
  violet: ["#6a4f9c", "#e07a5f", "#ebe4f5", "#fbe6de", "#1f6b5c"], ocre: ["#a05600", "#3d5a98", "#fdeed2", "#e2e9f7", "#1d5c96"],
  sapin: ["#3b7350", "#d1495b", "#e1f0e4", "#fbe3e6", "#7a3b78"], bleu: ["#2b5d9b", "#e9a23b", "#dfe9f6", "#fdf0d8", "#8a3357"],
  prune: ["#a23b62", "#2a9d8f", "#f7e1ea", "#d9f0ed", "#1d5c96"], lagon: ["#0f7180", "#d1495b", "#d9eff2", "#fbe3e6", "#5a3d8f"],
  indigo: ["#3f3d9e", "#f2b134", "#e4e3f7", "#fdf1d0", "#1f6b5c"], framboise: ["#b3245f", "#f08a4b", "#fbdfe9", "#fdebd8", "#2b4f94"],
  foret: ["#2f6b2f", "#f2a541", "#e2f1d6", "#fdeecf", "#5a3d8f"], cacao: ["#7a4a2b", "#3aa6a0", "#f3e4d6", "#dcf1ef", "#1d5c96"],
  nuit: ["#24406e", "#ef6f6c", "#dde6f4", "#fde3e0", "#8a3357"], cerise: ["#b02a30", "#4b8fd0", "#fbdfdc", "#dfecf9", "#1f6b5c"],
  olive: ["#666312", "#b5509c", "#f2f0cf", "#f6e2f1", "#2b4f94"], orchidee: ["#8a3a9c", "#7cb342", "#f3e0f7", "#e9f4d9", "#1d5c96"]};
/* fichier, taille par rapport à Caveat Brush. Polices libres (SIL OFL ou Apache 2.0), copiées dans /polices : aucune requête vers Google */
const POL = {"Almendra": ["almendra", .92], "Audiowide": ["audiowide", .68], "Bangers": ["bangers", .98], "Gluten": ["gluten", .74], "Cabin Sketch": ["cabin-sketch", .88], "Chewy": ["chewy", .9],
  "Creepster": ["creepster", .95], "Limelight": ["limelight", .76], "Lobster": ["lobster", .92], "Londrina Solid": ["londrina-solid", .98], "Pacifico": ["pacifico", .78], "Permanent Marker": ["permanent-marker", .74], "Pirata One": ["pirata-one", 1.08],
  "Special Elite": ["special-elite", .78], "Amatic SC": ["amatic-sc", 1.2], "Caveat Brush": ["", 1]};
/* p : palettes, h : titres (en alternance), l : consignes et libellés, m : écriture de l'élève */
const HAB = {
  moi: {p: ["brique", "indigo", "foret", "orchidee", "lagon"], h: ["Chewy", "Gluten", "Caveat Brush"], l: "Baloo 2", m: "Patrick Hand"},
  livre: {p: ["petrole", "cerise", "violet", "ocre", "bleu"], h: ["Lobster", "Londrina Solid", "Chewy"], l: "Grandstander", m: "Kalam"},
  perso: {p: ["violet", "framboise", "petrole", "olive", "nuit"], h: ["Gluten", "Pacifico", "Amatic SC"], l: "Fredoka", m: "Handlee"},
  image: {p: ["ocre", "bleu", "prune", "sapin", "indigo"], h: ["Londrina Solid", "Cabin Sketch", "Chewy"], l: "Mali", m: "Patrick Hand"},
  mots: {p: ["sapin", "orchidee", "brique", "nuit", "olive"], h: ["Cabin Sketch", "Bangers", "Caveat Brush"], l: "Baloo 2", m: "Kalam"},
  long: {p: ["bleu", "cacao", "framboise", "foret", "violet"], h: ["Special Elite", "Lobster", "Amatic SC"], l: "Mali", m: "Playpen Sans"},
  genre: {p: ["prune", "nuit", "cacao", "lagon", "cerise"], h: ["Almendra"], l: "Fredoka", m: "Kalam"},
  vie: {p: ["lagon", "framboise", "ocre", "indigo", "sapin", "cerise"], h: ["Permanent Marker", "Chewy", "Bangers"], l: "Grandstander", m: "Patrick Hand"}};
const TITRES = {registre: "Limelight", semaine: "Londrina Solid", blason: "Almendra", ciel: "Pacifico", fiche: "Special Elite", sketchnote: "Cabin Sketch", mur: "Permanent Marker", journal: "Pacifico", interview: "Londrina Solid", sms: "Chewy", carte: "Pacifico", sos: "Pirata One", voeux: "Almendra", lettre: "Lobster", telegramme: "Special Elite",
  tableau: "Limelight", ile: "Pirata One", scene: "Limelight", bd: "Bangers", illustrateur: "Cabin Sketch", spoiler: "Creepster", annonce: "Special Elite", pub: "Bangers", playlist: "Limelight", jt: "Londrina Solid", enfance: "Pacifico", plume: "Almendra", revelivre: "Pacifico",
  chevalerie: "Almendra", comedie: "Limelight", famille: "Gluten", voyage: "Permanent Marker", conte: "Lobster", imaginaire: "Pirata One", anticipation: "Audiowide", policier: "Special Elite", bdlue: "Bangers", poesie: "Pacifico",
  cdi: "Special Elite", cadeaux: "Lobster", prix: "Limelight", vitrine: "Lobster", boussole: "Pirata One", defiroute: "Permanent Marker"};
const habit = (fam, i = 0, titre) => { const h = HAB[fam] || HAB.livre, [a, b, t, u, e] = PAL[h.p[i % h.p.length]]; return {n: (FAM[fam] || FAM.livre).n, a, b, t, u, e, h: titre || h.h[i % h.h.length], l: h.l, m: h.m}; };
/* à appeler quand toutes les activités sont déclarées */
function habiller(A){ const n = {}; for(const k in A){ const d = A[k], i = n[d.fam] = (n[d.fam] ?? -1) + 1; d.f = habit(d.fam, i, TITRES[k]); } }
const vars = f => `--a:${f.a};--t:${f.t};--b:${f.b};--e:${f.e || "#1d5c96"};--fh:'${f.h || "Caveat Brush"}';--fl:'${f.l || "Nunito"}';--fm:'${f.m || "Playpen Sans"}'`;

/* ---------- les cadres ---------- */
/* trait à main levée : toujours le même pour un même cadre */
function main(x, y, w, h, r = 3, g = 1){
  const j = i => { const v = Math.sin((x * 3.1 + y * 7.7 + w * 1.3 + h * 2.9 + i * 12.9) * 43.7) * .55 * g; return v; };
  return `M${x + r},${y + j(1)}Q${x + w / 2},${y + j(2) * 1.6} ${x + w - r},${y + j(3)}Q${x + w + j(4)},${y} ${x + w + j(4)},${y + r}Q${x + w + j(5) * 1.5},${y + h / 2} ${x + w + j(6)},${y + h - r}Q${x + w},${y + h + j(7)} ${x + w - r},${y + h + j(7)}Q${x + w / 2},${y + h + j(8) * 1.6} ${x + r},${y + h + j(9)}Q${x + j(10)},${y + h} ${x + j(10)},${y + h - r}Q${x + j(11) * 1.5},${y + h / 2} ${x + j(12)},${y + r}Q${x},${y} ${x + r},${y + j(1)}z`;
}
const trait = (d, fill, o = "") => `<path d="${d}" fill="${fill}" stroke="${ENCRE}" stroke-width=".5" stroke-linejoin="round" stroke-linecap="round" ${o}/>`;
/* chaque forme : (l, h, f, couleur) → {s: svg, m: [haut, droite, bas, gauche]} */
const FORMES = {
  cadre: (w, h, f, c) => ({s: `<path d="${main(1.6, 1.8, w, h, 3)}" fill="${c}"/>` + trait(main(0, 0, w, h, 3), "#fff"), m: [2, 3, 2, 3]}),
  plein: (w, h, f, c) => ({s: `<path d="${main(0, 0, w, h, 5)}" fill="${c}"/>`, m: [2.5, 4, 2, 4]}),
  nu: () => ({s: "", m: [0, 0, 0, 0]}),
  dessin: (w, h, f, c) => ({s: `<path d="${main(0, 0, w, h, 4)}" fill="#fff" stroke="${f.a}" stroke-width=".5" stroke-dasharray="2.4 1.8" stroke-linecap="round"/>`, m: [2, 4, 2, 4], sans: 1}),
  bulle: (w, h, f, c) => ({s: trait(`M4,0H${w - 4}Q${w},0 ${w},4V${h - 11}Q${w},${h - 7} ${w - 4},${h - 7}H20L10,${h}L12,${h - 7}H4Q0,${h - 7} 0,${h - 11}V4Q0,0 4,0z`, c), m: [2, 4, 9, 4]}),
  bulled: (w, h, f, c) => ({s: trait(`M4,0H${w - 4}Q${w},0 ${w},4V${h - 11}Q${w},${h - 7} ${w - 4},${h - 7}H${w - 12}L${w - 10},${h}L${w - 20},${h - 7}H4Q0,${h - 7} 0,${h - 11}V4Q0,0 4,0z`, c), m: [2, 4, 9, 4]}),
  post: (w, h, f, c) => ({s: `<path d="M1.2,1.8H${w + 1.2}V${h - 6}L${w - 6},${h + 1.4}H1.2z" fill="#0000001a"/><path d="M0,0H${w}V${h - 8}L${w - 8},${h}H0z" fill="${c}"/><path d="M${w},${h - 8}h-6.5q-1.5,0 -1.5,1.5v6.5z" fill="#00000022"/><path d="M${w / 2 - 9},-2.6h18v5.4h-18z" fill="${f.b}" opacity=".45"/>`, m: [4, 4, 3, 4]}),
  nuage: (w, h, f, c) => { const n = Math.max(4, Math.round(w / 22)), m = Math.max(2, Math.round(h / 20)), dx = (w - 14) / n, dy = (h - 14) / m; let d = `M7,7`; for(let i = 0; i < n; i++) d += `a${dx / 2},7 0 0 1 ${dx},0`; for(let i = 0; i < m; i++) d += `a7,${dy / 2} 0 0 1 0,${dy}`; for(let i = 0; i < n; i++) d += `a${dx / 2},7 0 0 1 ${-dx},0`; for(let i = 0; i < m; i++) d += `a7,${dy / 2} 0 0 1 0,${-dy}`; return {s: trait(d + "z", c), m: [9, 10, 8, 10]}; },
  oval: (w, h, f, c) => ({s: trait(`M0,${h / 2}a${w / 2},${h / 2} 0 1 0 ${w},0a${w / 2},${h / 2} 0 1 0 ${-w},0z`, c), m: [h * .17, w * .15, h * .14, w * .15]}),
  parch: (w, h, f, c) => ({s: trait(`M5,6Q${w / 2},3 ${w - 5},6Q${w - 2},${h / 2} ${w - 5},${h - 6}Q${w / 2},${h - 3} 5,${h - 6}Q8,${h / 2} 5,6z`, "#fbf3df") + trait(`M3,1H${w - 3}a3,3.2 0 0 1 0,6.4H3a3,3.2 0 0 1 0,-6.4zM3,${h - 7.4}H${w - 3}a3,3.2 0 0 1 0,6.4H3a3,3.2 0 0 1 0,-6.4z`, "#efddb4") + `<path d="M4.2,2.6a1.6,1.6 0 1 1 -1.6,1.6M${w - 4.2},${h - 5.8}a1.6,1.6 0 1 1 -1.6,1.6" fill="none" stroke="${ENCRE}" stroke-width=".4"/>`, m: [10, 10, 9, 10]}),
  dos: (w, h, f, c) => ({s: trait(`M3,0H${w - 3}Q${w},0 ${w},3V${h - 3}Q${w},${h} ${w - 3},${h}H3Q0,${h} 0,${h - 3}V3Q0,0 3,0z`, c) + `<path d="M5,0V${h}M7,0V${h}M${w - 5},0V${h}M${w - 7},0V${h}" stroke="${ENCRE}" stroke-width=".4"/>`, m: [(h - 8) / 2, 9, 0, 9], une: 1}),
  livre: (w, h, f, c) => ({s: trait(`M5,3H${w}V${h}H5Q0,${h} 0,${h - 3}V4Z`, "#fff") + `<path d="M3,${h - 2.2}H${w - .6}M3,${h - 3.6}H${w - .6}" stroke="${ENCRE}" stroke-width=".25"/>` + trait(`M4,0H${w - 3}V${h - 5}H4Q0,${h - 5} 0,${h - 1.5}V4Q0,0 4,0z`, c) + `<path d="M6,0V${h - 5}" stroke="${ENCRE}" stroke-width=".35"/>`, m: [4, 6, 8, 9]}),
  etiquette: (w, h, f, c) => ({s: trait(`M8,0H${w - 2}q2,0 2,2V${h - 2}q0,2 -2,2H8L0,${h / 2}z`, c) + `<circle cx="7" cy="${h / 2}" r="1.6" fill="#fff" stroke="${ENCRE}" stroke-width=".4"/>`, m: [(h - 8) / 2 > 4 ? 2 : (h - 8) / 2, 4, 1, 12]}),
  photo: (w, h, f, c) => ({s: `<path d="M1.4,1.6H${w + 1.4}V${h + 1.6}H1.4z" fill="#0000001a"/>` + trait(`M0,0H${w}V${h}H0z`, "#fff") + `<path d="M4,4H${w - 4}V${h - 13}H4z" fill="${c}" stroke="${ENCRE}" stroke-width=".3"/>`, m: [h - 12, 4, 1, 4]}),
  dore: (w, h, f, c) => ({s: trait(main(0, 0, w, h, 2), f.b) + trait(main(4, 4, w - 8, h - 8, 1), "#fff") + `<path d="M0,0L4,4M${w},0L${w - 4},4M0,${h}L4,${h - 4}M${w},${h}L${w - 4},${h - 4}" stroke="${ENCRE}" stroke-width=".4"/>`, m: [6, 7, 6, 7], sans: 1}),
  ecran: (w, h, f, c) => ({s: trait(`M6,0H${w - 6}q6,0 6,6V${h - 6}q0,6 -6,6H6q-6,0 -6,-6V6q0,-6 6,-6z`, ENCRE) + `<path d="M3,5h${w - 6}V${h - 8}H3z" fill="#fff"/><circle cx="${w / 2}" cy="${h - 4}" r="1.7" fill="#fff"/>`, m: [8, 7, 10, 7]}),
  bocal: (w, h, f, c) => ({s: trait(`M${w * .17},0h${w * .66}v6h${-w * .66}z`, f.b) + trait(`M${w * .2},6h${w * .6}v2q${w * .2},2 ${w * .2},10v${h - 23}q0,5 -5,5h${-(w - 10)}q-5,0 -5,-5v${-(h - 23)}q0,-8 ${w * .2},-10z`, "#fff") + `<path d="M${w * .06},${h * .62}H${w * .94}V${h - 5.5}q0,4 -4,4H${w * .06 + 4}q-4,0 -4,-4z" fill="${c}"/>`, m: [15, 5, 4, 5]}),
  coeur: (w, h, f, c) => ({s: trait(`M${w / 2},${h}C${-w * .32},${h * .5} ${w * .05},${-h * .25} ${w / 2},${h * .2}C${w * .95},${-h * .25} ${w * 1.32},${h * .5} ${w / 2},${h}z`, c), m: [h * .25, w * .17, h * .3, w * .17]}),
  etoile: (w, h, f, c) => ({s: trait(ETO(w / 2, h * .53, Math.min(w, h) * .56, .62), c), m: [h * .34, w * .22, h * .2, w * .22]}),
  rond: (w, h, f, c) => ({s: trait(C(w / 2, h / 2, Math.min(w, h) / 2), c), m: [h * .2, w * .14, h * .15, w * .14]}),
  ticket: (w, h, f, c) => ({s: trait(`M0,0H${w}V${h / 2 - 4}a4,4 0 0 0 0,8V${h}H0V${h / 2 + 4}a4,4 0 0 0 0,-8z`, c) + `<path d="M${w * .8},2V${h - 2}" stroke="${ENCRE}" stroke-width=".4" stroke-dasharray="1.6 1.4"/>`, m: [2.5, w * .22, 2, 7]}),
  carnet: (w, h, f, c) => ({s: trait(main(0, 0, w, h, 3), "#fff") + `<path d="M9,1V${h - 1}" stroke="${f.b}" stroke-width=".4"/>` + Array.from({length: Math.floor(h / 10)}, (_, i) => `<circle cx="4.5" cy="${7 + i * 10}" r="1.5" fill="${c}" stroke="${ENCRE}" stroke-width=".4"/>`).join(""), m: [2, 4, 2, 12]})
};
const larg = t => String(t).length * 1.83;                 /* largeur approchée d'un libellé gras de 9,5 pt, en mm */

class Page {
  constructor(o, def, fam){ this.o = o || {}; this.def = def; this.f = def.f || habit(fam); this.fam = fam; this.h = ""; this.n = 0;
    this.k = {}; (def.c || []).forEach(c => this.k[c.k] = c); }
  coul(t){ return t ? teinte(this.f, t) : [this.f.t, this.f.u][this.n % 2]; }
  /* un cadre d'écriture : champ k, position en mm */
  z(k, x, y, w, h, o = {}){
    const c = this.k[k] || {lab: ""}, v = "v" in o ? o.v : this.o[k] ?? "", lab = "lab" in o ? o.lab : c.lab || "", coul = this.coul(o.t); this.n++;
    if(c.type === "choix" || c.type === "seg") return this.coches(k, x, y, w, h, o);
    if(c.type === "etoiles") return this.et(k, x, y, w, o);
    const F = FORMES[o.f || "cadre"](w, h, this.f, coul), [mh, md, mb, mg] = F.m;
    const pil = lab && !o.dedans && !["bulle", "bulled", "oval", "nuage", "parch", "post", "photo", "nu", "etoile", "coeur", "rond", "bocal", "plein", "etiquette", "ticket", "livre", "ecran", "dore", "carnet"].includes(o.f) && larg(lab) + 12 < w;
    const li = w - mg - md, nl = lab && !pil ? Math.ceil(larg(lab) / li) : 0, haut = mh + (pil ? 3 : 0) + (nl ? nl * 4.6 + .6 : 0), ht = h - haut - mb;
    let lg = "";
    if(!F.sans && o.l !== false && ht > 5){ const n = F.une ? 1 : Math.floor((ht + 1.4) / 8), p = n < 1 ? 1 : n; for(let i = 1; i <= p; i++) lg += `M${mg},${(haut + 8 * i - 1.7).toFixed(1)}H${(w - md).toFixed(1)}`; }
    this.h += `<div class="cz${o.t === "b" || o.vif ? " vif" : ""}" style="left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm${o.r ? `;transform:rotate(${o.r}deg)` : ""}"><svg viewBox="0 0 ${w} ${h}">${F.s}${lg ? `<path class="lg" d="${lg}"/>` : ""}</svg>`
      + (pil ? `<b class="cp" style="background:${this.n % 2 ? this.f.a : this.f.a}">${T(lab)}</b>` : lab ? `<b class="cl${F.sans ? " doux" : ""}" style="left:${mg}mm;right:${md}mm;top:${mh}mm${/oval|nuage|etoile|coeur|rond|photo/.test(o.f || "") ? ";text-align:center" : ""}">${T(lab)}</b>` : "")
      + (F.sans ? "" : `<div class="cv" style="left:${mg}mm;right:${md}mm;top:${haut}mm;height:${Math.max(ht, 7)}mm${/oval|nuage|etoile|coeur|rond|photo/.test(o.f || "") ? ";text-align:center" : ""}">${esc(typo(v))}</div>`) + `</div>`;
    return this;
  }
  /* une grille de cadres */
  g(ks, cols, x, y, w, h, o = {}){
    const rg = Math.ceil(ks.length / cols), ex = o.ex ?? 6, ey = o.ey ?? 8, cw = (w - ex * (cols - 1)) / cols, ch = (h - ey * (rg - 1)) / rg;
    ks.forEach((k, i) => { const r = Math.floor(i / cols), c = i % cols, oo = Object.assign({}, o, typeof o.f === "object" ? {f: o.f[i % o.f.length]} : {}, o.rr ? {r: [-1.2, .8, -.6, 1.3][i % 4]} : {}, o.labs ? {lab: o.labs[i]} : {}, o.ts ? {t: o.ts[i % o.ts.length]} : {}); this.z(k, x + c * (cw + ex), y + r * (ch + ey), cw, ch, oo); });
    return this;
  }
  /* cases à cocher */
  coches(k, x, y, w, h, o = {}){
    const c = this.k[k], v = [].concat(this.o[k] || []), lab = "lab" in o ? o.lab : c.lab || "", F = FORMES[o.f || "cadre"](w, h, this.f, this.coul(o.t)), [mh, md, mb, mg] = F.m, pil = lab && larg(lab) + 12 < w && !/plein|oval|post|parch/.test(o.f || "");
    this.h += `<div class="cz" style="left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm"><svg viewBox="0 0 ${w} ${h}">${F.s}</svg>${pil ? `<b class="cp" style="background:${this.f.a}">${T(lab)}</b>` : ""}
      <div class="cc" style="left:${mg}mm;right:${md}mm;top:${mh + (pil ? 3 : 0)}mm;bottom:${mb}mm">${!pil && lab ? `<b class="ct">${T(lab)}</b>` : ""}<div class="${o.cols ? "cols" : "flot"}"${o.cols ? ` style="columns:${o.cols}"` : ""}>${(o.choix || c.choix).map(x => `<span class="${v.includes(x) ? "on" : ""}"><i></i>${T(x)}</span>`).join("")}</div></div></div>`;
    return this;
  }
  /* cinq étoiles à colorier */
  et(k, x, y, w, o = {}){
    const c = this.k[k] || {}, v = +this.o[k] || 0, s = o.s || 7, lab = "lab" in o ? o.lab : c.lab;
    const p = o.sym === "bonbon" ? i => C(i * 12 + 6, 6, 4.4) + `M${i * 12 + 1.6},6l-3,-3v6zM${i * 12 + 10.4},6l3,-3v6z` : i => ETO(i * 12 + 6, 6.4, 5.6, .5);
    this.h += `<div class="ce" style="left:${x}mm;top:${y}mm;width:${w}mm">${lab ? `<b>${T(lab)}</b>` : ""}<svg viewBox="-2 0 64 12" style="width:${s * 5.3}mm;height:${s}mm">${[0, 1, 2, 3, 4].map(i => `<path d="${p(i)}" fill="${i < v ? this.f.b : "#fff"}" stroke="${ENCRE}" stroke-width=".8" stroke-linejoin="round"/>`).join("")}</svg></div>`;
    return this;
  }
  i(nom, x, y, s, r = 0){ this.h += `<svg class="ci" style="left:${x}mm;top:${y}mm;width:${s}mm;height:${s}mm${r ? `;transform:rotate(${r}deg)` : ""}" viewBox="-2 -2 104 104">${dessin(nom, this.f, 2.4)}</svg>`; return this; }
  svg(x, y, w, h, s){ this.h += `<svg class="ci" style="left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm" viewBox="0 0 ${w} ${h}">${typeof s === "function" ? s(this.f) : s}</svg>`; return this; }
  txt(x, y, w, t, cl = ""){ this.h += `<p class="cx ${cl}" style="left:${x}mm;top:${y}mm;width:${w}mm;--a:${this.f.a};--t:${this.f.t}">${T(t)}</p>`; return this; }
  /* tableau : champ de type « table » */
  tab(k, x, y, w, hl, lignes){
    const c = this.k[k], n = lignes || c.n;
    this.h += `<table class="ctab" style="left:${x}mm;top:${y}mm;width:${w}mm;--a:${this.f.a};--t:${this.f.t}"><thead><tr>${c.cols.map((t, i) => `<th${c.larg ? ` style="width:${c.larg[i]}%"` : ""}>${T(t)}</th>`).join("")}</tr></thead><tbody>${Array.from({length: n}, (_, r) => `<tr style="height:${hl}mm">${c.cols.map((_, j) => `<td>${c.fixe && j === 0 ? `<b>${T(c.fixe[r] || "")}</b>` : T(this.o[`${k}-${r}-${j}`] || "")}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    return this;
  }
  /* mise en page automatique des champs, de y0 à y1 */
  auto(ks, x, y0, w, y1, o = {}){
    const rangs = []; let i = 0; const L = ks.map(k => this.k[k]).filter(Boolean);
    while(i < L.length){ const c = L[i];
      if(c.court){ const r = []; while(i < L.length && L[i].court && r.length < 3) r.push(L[i++]); rangs.push({t: "l", r, h: 15}); }
      else if(c.type === "etoiles"){ rangs.push({t: "e", r: [c], h: 10}); i++; }
      else if(c.type === "choix" || c.type === "seg"){ const tot = c.choix.reduce((s, x) => s + larg(x) * .95 + 9, 0); rangs.push({t: "c", r: [c], h: 9 + Math.ceil(tot / (w - 14) * 1.12) * 6.6}); i++; }
      else if(c.type === "area"){ rangs.push({t: "a", r: [c]}); i++; }
      else { const r = [c]; i++; rangs.push({t: "l", r, h: 15}); } }
    const ex = 6.5, fixe = rangs.reduce((s, r) => s + (r.h || 0), 0) + ex * (rangs.length - 1), na = rangs.filter(r => r.t === "a").length;
    let ha = na ? (y1 - y0 - fixe) / na : 0, y = y0; const plus = na ? 0 : Math.min(9, Math.max(0, (y1 - y0 - fixe) / rangs.length));
    rangs.forEach(r => { const h = r.h ? r.h + (r.t === "l" ? plus : 0) : ha, cw = (w - 5 * (r.r.length - 1)) / r.r.length;
      r.r.forEach((c, j) => { if(r.t === "e") this.et(c.k, x, y + 1, w); else this.z(c.k, x + j * (cw + 5), y, cw, h, o.forme ? {f: o.forme} : {}); }); y += h + ex; });
    return this;
  }
}

/* l'en-tête : une tache de couleur, le titre au pinceau, le dessin, la ligne du livre */
function entete(titre, ico, f, o, livre){
  const k = (POL[f.h] || [0, 1])[1], conf = [[70, 6, "b"], [98, 5.5, "a"], [126, 6.5, "b"], [147, 6, "a"], [6, 31, "b"]];
  const L = String(titre).length;
  return `<svg class="ci" style="left:0;top:0;width:210mm;height:52mm" viewBox="0 0 210 52"><path d="M210,0V44Q196,54 178,47Q160,40 154,24Q150,8 160,0z" fill="${f.t}"/><path d="M0,0H34Q30,10 16,10Q4,11 0,20z" fill="${f.u}"/>${conf.map(([x, y, c], i) => `<path d="${i % 2 ? ETO(x, y, 2.4, .3, 4) : C(x, y, 1.1)}" fill="${f[c]}"/>`).join("")}</svg>
    <svg class="ci" style="left:163mm;top:4mm;width:39mm;height:39mm" viewBox="-2 -2 104 104">${dessin(ico, f, 2.2)}</svg>
    <h1 class="ch" style="--a:${f.a};--t:${f.t};--b:${f.b};font-size:${((L > 34 ? 26 : L > 26 ? 29 : 34) * k).toFixed(1)}pt${f.h === "Cabin Sketch" ? ";-webkit-text-stroke:.18mm" : ""}"><span>${T(titre)}</span></h1>
    ${livre ? `<div class="cb"><span><b>Titre${NB}:</b> <i>${esc(o.titre || "")}</i></span><span><b>Auteur${NB}:</b> ${esc(o.auteur || "")}</span></div>` : ""}`;
}
/* une feuille complète */
function page(def, o, titre, livre){
  const p = new Page(o, def, def.fam || "livre"), t = def.tp || titre || def.t;
  if(def.couv) def.p(p, p.o); else { const y0 = livre ? 58 : 52;
    p.txt(12, livre ? 45 : 36, livre ? 138 : 140, def.dp || def.d, "cons");
    if(def.p) def.p(p, p.o, y0); else p.auto((def.c || []).map(c => c.k), 12, y0 + 4, 186, def.dessin ? 176 : 280); 
    if(def.dessin && !def.p) p.z("_", 12, 186, 186, 94, {f: "dessin", lab: def.dessin}); }
  const pages = `<div class="cpg" style="${vars(p.f)}">${def.couv ? "" : entete(t, def.i, p.f, p.o, livre)}${p.h}${def.couv ? "" : `<span class="cf">Mon carnet de lecture · ${esc(p.f.n)}</span>`}</div>`;
  if(!def.p2) return pages;
  const q = new Page(o, def, def.fam); def.p2(q, q.o);
  return pages + `<div class="cpg" style="${vars(q.f)}">${q.h}<span class="cf">Mon carnet de lecture · ${esc(q.f.n)}</span></div>`;
}
/* une feuille au contenu libre (suivi, barème, boite à outils…) */
const libre = (titre, ico, fam, html, d, i = 0) => `<div class="cpg" style="${vars(habit(fam, i))}">${entete(titre, ico, habit(fam, i), {}, false)}${d ? `<p class="cx cons" style="left:12mm;top:36mm;width:140mm">${T(d)}</p>` : ""}<div class="clib">${html}</div><span class="cf">Mon carnet de lecture · ${esc(FAM[fam].n)}</span></div>`;

/* le texte trop long se resserre : d'abord sans les lignes, puis en plus petit (jamais en dessous de 60 %) */
function ajuster(doc){ doc.querySelectorAll(".cv").forEach(e => {
  e.classList.remove("serre"); e.style.fontSize = ""; if(e.scrollHeight <= e.clientHeight + 2 && e.scrollWidth <= e.clientWidth + 2) return;
  e.classList.add("serre"); let s = 1; while((e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) && s > .6){ s -= .05; e.style.fontSize = 11.5 * s + "pt"; } });
  doc.querySelectorAll(".ch").forEach(e => { let s = parseFloat(e.style.fontSize); while(e.offsetHeight > e.offsetWidth * .165 && s > 16){ s -= 1; e.style.fontSize = s + "pt"; } }); }

const FF = (n, f, w) => `@font-face{font-family:"${n}";src:url(/polices/${f}.woff2) format("woff2");font-weight:${w}}`;
const CSS = Object.entries(POL).filter(([, p]) => p[0]).map(([n, p]) => FF(n, p[0], "400 700")).join("") + FF("Patrick Hand", "patrick-hand", 400) + FF("Handlee", "handlee", 400) + FF("Kalam", "kalam-400", 400)
  + FF("Baloo 2", "baloo-2-500", 400) + FF("Baloo 2", "baloo-2-700", "700 800") + FF("Mali", "mali-400", 400) + FF("Mali", "mali-700", "700 800")
  + FF("Grandstander", "grandstander-500", 400) + FF("Grandstander", "grandstander-700", "700 800") + FF("Fredoka", "fredoka-latin-6438e7de08", "300 700") + `
html.dys .cpg{--fl:"Nunito"!important;--fm:"Playpen Sans"!important}
@font-face{font-family:"Playpen Sans";src:url(/polices/playpen-sans-58fbf15e11.woff2) format("woff2");font-weight:100 800}
.cpg{position:relative;width:210mm;height:297mm;background:#fff;overflow:hidden;break-after:page;color:#2f3450;font:10pt/1.35 var(--fl),"Nunito",system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cpg:last-child{break-after:auto}.cpg *{box-sizing:border-box;margin:0}
.cpg .ci,.cpg .cz,.cpg .ce,.cpg .cx,.cpg .ctab,.cpg .ch,.cpg .cb,.cpg .cf,.cpg .clib{position:absolute}
.cpg .cz>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.cpg .ci{overflow:visible}
.cpg .lg{fill:none;stroke:#b9bdcb;stroke-width:.25;stroke-dasharray:.6 .7}
.cpg .ch{margin:0;max-width:none;left:12mm;top:11mm;width:146mm;font-family:var(--fh),"Caveat Brush",cursive;font-weight:400;line-height:.98;color:var(--a);letter-spacing:.01em;text-shadow:none}
.cpg .ch span{background:linear-gradient(var(--t),var(--t)) 0 88%/100% 32% no-repeat;box-decoration-break:clone;-webkit-box-decoration-break:clone;padding:0 1.5mm 0 0}
.cpg .cb{left:12mm;top:34.5mm;width:140mm;display:flex;gap:5mm;font-size:10pt}.cpg .cb span{border-bottom:.3mm solid var(--a);padding-bottom:.4mm;height:8mm;display:flex;align-items:flex-end;gap:1.5mm;overflow:hidden;white-space:nowrap;color:var(--e,#1d5c96);font-family:var(--fm),"Playpen Sans","Nunito",sans-serif}.cpg .cb span:first-child{flex:3}.cpg .cb span:last-child{flex:2}.cpg .cb b{color:var(--a);font-family:var(--fl),"Nunito",sans-serif}
.cpg .cons{font-size:10pt;line-height:1.35;color:#4b506a}
.cpg .cp{position:absolute;left:4mm;top:-3.4mm;color:#fff;font:800 9.5pt/1 var(--fl),"Nunito",sans-serif;padding:1.5mm 3.2mm 1.7mm;border-radius:2.6mm 3.4mm 2.8mm 3.6mm;white-space:nowrap;transform:rotate(-.6deg)}
.cpg .cl{position:absolute;font:800 9.5pt/4.6mm var(--fl),"Nunito",sans-serif;color:var(--a)}.cpg .cl.doux{font-weight:600;font-size:9pt}
.cpg .cv{position:absolute;font:400 11.5pt/8mm var(--fm),"Playpen Sans","Nunito",sans-serif;color:var(--e,#1d5c96);white-space:pre-wrap;overflow-wrap:break-word;overflow:hidden}.cpg .cv.serre{line-height:1.4}.cpg .cz:has(.serre) .lg{display:none}
.cpg .vif .cl,.cpg .vif .cv{color:#20243c}
.cpg .cc{position:absolute;font-size:10pt}.cpg .ct{display:block;color:var(--a);font-weight:800;font-size:9.5pt;margin-bottom:1mm}
.cpg .cc span{display:inline-flex;align-items:baseline;gap:1.8mm;margin:0 5mm 1.4mm 0;break-inside:avoid}.cpg .cols span{display:flex;margin-right:0}
.cpg .cc i{flex:none;width:3.6mm;height:3.6mm;border:.35mm solid var(--a);border-radius:.8mm;align-self:center;background:#fff}.cpg .cc .on i{background:var(--a);box-shadow:inset 0 0 0 .55mm #fff}.cpg .cc .on{color:var(--e,#1d5c96);font-weight:700}
.cpg .ce{display:flex;align-items:center;gap:4mm}.cpg .ce b{color:var(--a);font-size:10pt}
.cpg .cx{line-height:1.35}.cpg .cx.g{font-weight:800;color:var(--a)}.cpg .cx.c{text-align:center}.cpg .cx.titre{font:400 17pt/1.05 var(--fh),"Caveat Brush",cursive;color:var(--a)}.cpg .cx.enc{background:var(--t);border-radius:3mm;padding:2.4mm 3.5mm}.cpg .cx.pt{font-size:8.5pt;color:#5b6078}
.cpg .ctab{border-collapse:separate;border-spacing:0;border:.4mm solid #2f3450;border-radius:3mm;overflow:hidden;font-size:9.5pt;table-layout:fixed;background:#fff}
.cpg .ctab th{background:var(--a);color:#fff;font-weight:800;text-align:left;padding:1.8mm 2.2mm;font-size:9.5pt}.cpg .ctab td{padding:1mm 2mm;border-top:.2mm solid #b9bdcb;border-left:.2mm solid #d6d9e3;font-family:var(--fm),"Playpen Sans","Nunito",sans-serif;color:var(--e,#1d5c96);overflow-wrap:break-word;vertical-align:middle}.cpg .ctab td:first-child{border-left:0}.cpg .ctab tr:nth-child(even) td{background:color-mix(in srgb,var(--t) 45%,#fff)}.cpg .ctab td b{font-family:var(--fl),"Nunito",sans-serif;color:var(--a)}
.cpg .cf{left:12mm;bottom:6mm;font-size:8pt;color:#7a7f94}
.cpg .clib{left:12mm;top:52mm;width:186mm;bottom:14mm}
.cpg sup{font-size:.66em;line-height:0}
.cpg .clib .fm-grille{width:100%;margin-top:0;border-color:#2f3450}.cpg .clib .fm-grille th{background:var(--a);color:#fff}.cpg .clib .fm-bar tr.h td{background:var(--t);color:var(--a)}.cpg .clib .fm-defis,.cpg .clib .fm-cons,.cpg .clib .fm-com,.cpg .clib .fm-h2,.cpg .clib .fm-mots{margin-left:0;margin-right:0}.cpg .clib .fm-h2,.cpg .clib .fm-cons h4,.cpg .clib .fm-defis b,.cpg .clib .fm-com{color:var(--a)}.cpg .clib .fm-defis div{border-color:var(--a)}.cpg .clib .fm-h2{font-size:16pt;margin:7mm 0 2mm}.cpg .clib .fm-mots{font-size:13.5pt;line-height:1.75}.cpg .clib .fm-cons{font-size:12pt}.cpg .clib .fm-cons h4{font-size:14pt;margin:5mm 0 1.5mm}
@media screen{.fm:not(.imp) .cpg{margin:0 auto 6mm;box-shadow:0 2px 14px rgba(0,0,0,.12)}}`;
window.CARNET = {FAM, habit, habiller, Page, page, libre, icone, dessin, ajuster, CSS, C, R, ETO, COE, main, trait, ENCRE, esc, typo, T, ACT: {}};
})();
