/* Modules de lecture (Augustin, 31/12/2026) : « Comptes-rendus et exposés » (et, plus tard, le carnet de lecture).
   Une série d'écrans pose des questions à l'élève ; à la fin, la synthèse s'affiche sous la forme d'une feuille prête à imprimer,
   conforme à la fiche méthode du site (cadre violet, onglet « Méthode »).
   - « Présenter un livre à la classe » (6ᵉ) : fiche méthode presenter-livre → « Ma feuille de notes » + « Ma grille d'évaluation » ;
   - « Rendre compte de ma lecture » (6ᵉ, 5ᵉ) : fiche m12 ;
   - « Rédiger une critique de livre » (4ᵉ, 3ᵉ) : fiche m12-43.
   Monté par la page d'accueil (index.html, preparerContenu) dans <div data-lecture="expose">.
   Sauvegarde : dans le navigateur (localStorage « lecture.<module> ») et, si l'élève est connecté, dans son dossier (action biblio-lecture). */
(function(){
"use strict";
if(window.LECTURE) return;
const ORIG = location.hostname.endsWith("proflesage.fr") ? "" : "https://proflesage.fr";
const NB = "\u202f";
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
const typo = t => String(t ?? "").replace(/ ?([:;!?»])/g, NB + "$1").replace(/« ?/g, "«" + NB).replace(/^\u202f/, "");
const mots = t => (String(t || "").trim().match(/\S+/g) || []).length;
const GENRES = {R: "roman d’aventures", RP: "roman policier", RC: "roman de chevalerie", F: "récit fantastique", H: "récit d’horreur", SF: "roman de fantasy ou de science-fiction",
  C: "recueil de contes", AM: "récit mythologique", HC: "recueil de nouvelles", T: "pièce de théâtre", P: "recueil de poèmes", BD: "bande dessinée", DOC: "documentaire", A: "album", M: "manga"};
const LIAISON = ["d’abord", "ensuite", "puis", "soudain", "mais", "alors", "enfin", "parce que", "par exemple"];
const FIN = /\b(à la fin|finalement|la fin du livre|à la toute fin|dernier chapitre)\b/i;

/* ---------- les trois modules ---------- */
const LIVRE = {k: "livre", type: "livre", lab: "Le livre"};
const M = {
  expose: {
    titre: "Présenter un livre à la classe", court: "Présenter un livre", niv: "6ᵉ", fiche: "presenter-livre", feuille: "Ma feuille de notes",
    d: "Tu prépares ta présentation orale de 3 minutes. À la fin, ta feuille de notes est prête à imprimer, avec la grille d’évaluation.",
    regle: "La règle d’or : je ne lis pas ma feuille, je parle en regardant la classe. Sur ma feuille, j’écris des mots-clés, jamais des phrases entières.",
    motscles: true,
    etapes: [
      {t: "Je choisis mon livre", a: "Un livre que tu as lu en entier : un roman, un album, un manga, une BD, un recueil de contes… Cherche-le dans la bibliothèque de la classe, ou écris son titre.",
        c: [LIVRE, {k: "genre", lab: "Genre", ph: "roman d’aventures, manga, conte…"}, {k: "montre", lab: "Ce que je montre", ph: "la couverture, une illustration, un objet lié à l’histoire"}]},
      {t: "L’accroche", a: "Une phrase pour attirer l’attention de la classe.", n: 1,
        c: [{k: "accroche", lab: "Mon accroche", type: "area", ph: "Quelques mots-clés", chips: ["Avez-vous déjà rêvé de… ?", "Imaginez un… qui…", "Que feriez-vous si… ?"]}],
        defi: "Invente une accroche originale : un objet, une question, une citation."},
      {t: "Le résumé du début, sans la fin", a: "Qui ? Où ? Quand ? Quel problème ? Ne raconte pas la fin.", n: 3,
        c: [{k: "debut", lab: "Au début…", type: "area"}, {k: "unjour", lab: "Un jour…", type: "area"}, {k: "alors", lab: "Alors…", type: "area"}],
        aide2: "Mots de liaison : " + LIAISON.join(" · ")},
      {t: "L’extrait lu à voix haute", a: "Un passage court, de 5 à 10 lignes, que tu liras lentement et avec expression.", n: 4,
        c: [{k: "page", lab: "Page", court: true}, {k: "de", lab: "De la ligne", court: true}, {k: "a", lab: "À la ligne", court: true},
          {k: "pourquoi", lab: "J’ai choisi ce passage parce que…", type: "area"}]},
      {t: "Mon avis et mon conseil", a: "Une seule raison suffit, si elle est accompagnée d’un exemple précis tiré du livre.", n: 5,
        c: [{k: "raison", lab: "Ma raison", type: "area", chips: ["J’ai aimé ce livre parce que…", "Je n’ai pas aimé ce livre parce que…"]},
          {k: "exemple", lab: "Mon exemple précis", type: "area", chips: ["Par exemple, quand…"]}, {k: "conseil", lab: "Je le conseille à ceux qui…", type: "area", ph: "aiment…"}]},
      {t: "Défi : deux questions de la classe", a: "Facultatif. Prépare deux questions que la classe pourrait te poser, avec tes réponses.", defiEtape: true,
        c: [{k: "q1", lab: "Question 1"}, {k: "r1", lab: "Ma réponse", type: "area"}, {k: "q2", lab: "Question 2"}, {k: "r2", lab: "Ma réponse", type: "area"}]}
    ]
  },
  compte: {
    titre: "Rendre compte de ma lecture", court: "Compte rendu", niv: "6ᵉ · 5ᵉ", fiche: "m12", feuille: "Mon compte rendu de lecture",
    d: "Tu gardes la trace d’un livre lu : ses références, ses personnages, un résumé sans la fin et ton avis argumenté. À la fin, ton compte rendu est prêt à imprimer.",
    regle: "Un livre lu, c’est un souvenir à garder. Je résume sans tout dévoiler et je donne un avis argumenté.",
    etapes: [
      {t: "Les références du livre", a: "Titre, auteur, éditeur, date. Cherche le livre dans la bibliothèque de la classe : les références se remplissent toutes seules.", n: 1,
        c: [LIVRE, {k: "editeur", lab: "Éditeur"}, {k: "annee", lab: "Année", court: true}, {k: "genre", lab: "Genre"}]},
      {t: "Les personnages", a: "Le personnage principal et deux ou trois autres. Pour chacun : qui est-il, que veut-il ?", n: 2,
        c: [{k: "p1", lab: "Le personnage principal", ph: "Nom : qui est-il ? que veut-il ?"}, {k: "p2", lab: "Un autre personnage"}, {k: "p3", lab: "Un autre personnage"}, {k: "p4", lab: "Un autre personnage (facultatif)"}]},
      {t: "Le résumé sans tout dévoiler", a: "En 5 ou 6 étapes, au présent, avec tes mots et des connecteurs. Ne raconte pas la fin.", n: 3,
        c: [1, 2, 3, 4, 5, 6].map(i => ({k: "e" + i, lab: "Étape " + i + (i > 5 ? " (facultative)" : ""), type: "area", chips: i === 1 ? ["Au début,", "L’histoire se passe…"] : ["Ensuite,", "Puis", "Soudain,", "Mais", "Alors"]}))},
      {t: "Une phrase marquante", a: "Recopie entre guillemets une phrase du livre qui t’a frappé, avec la page, puis dis pourquoi.", n: 2,
        c: [{k: "phrase", lab: "La phrase", type: "area", ph: "« … »"}, {k: "phpage", lab: "Page", court: true}, {k: "phpourquoi", lab: "Elle me marque parce que…", type: "area"}]},
      {t: "Mes émotions et mes questions", a: "Ce que tu as ressenti, à quel moment, et une question que tu te poses encore.", n: 2,
        c: [{k: "emo", lab: "Ce que j’ai ressenti", type: "choix", choix: ["de la joie", "de la peur", "de la tristesse", "de la colère", "de la surprise", "de l’émerveillement", "de l’ennui"]},
          {k: "moment", lab: "À quel moment ?", type: "area"}, {k: "question", lab: "Une question que je me pose", type: "area"}]},
      {t: "Mon avis argumenté", a: "« J’ai aimé… parce que… Par exemple… » : une raison et un exemple précis tiré du livre.", n: 4,
        c: [{k: "sens", lab: "Mon avis", type: "seg", choix: ["J’ai aimé ce livre", "J’ai un peu aimé ce livre", "Je n’ai pas aimé ce livre"]},
          {k: "raison", lab: "… parce que…", type: "area"}, {k: "exemple", lab: "Par exemple,…", type: "area"}, {k: "conseil", lab: "Je le conseille à…", type: "area"}]}
    ]
  },
  critique: {
    titre: "Rédiger une critique de livre", court: "Critique", niv: "4ᵉ · 3ᵉ", fiche: "m12-43", feuille: "Ma critique de livre",
    d: "Tu donnes un jugement expliqué : les qualités et les limites du livre, avec des preuves. À la fin, ta critique est prête à imprimer.",
    regle: "Critiquer, ce n’est pas dire du mal. Une critique montre les qualités et les limites d’une œuvre, avec des preuves.",
    etapes: [
      {t: "Situer l’œuvre", a: "Titre, auteur, date, genre : une phrase suffit.", n: 1, c: [LIVRE, {k: "annee", lab: "Date", court: true}, {k: "genre", lab: "Genre"}]},
      {t: "Présenter l’intrigue", a: "En trois phrases, au présent, sans dévoiler la fin.", n: 2,
        c: [{k: "i1", lab: "Phrase 1", type: "area"}, {k: "i2", lab: "Phrase 2", type: "area"}, {k: "i3", lab: "Phrase 3", type: "area"}]},
      {t: "Mes critères et mes preuves", a: "Juge au moins deux critères. Pour chacun : une qualité ou une limite, et une preuve (une citation ou une scène précise).", n: 3,
        c: [["histoire", "L’histoire : le rythme, le suspense, la fin"], ["perso", "Les personnages : crédibles ? attachants ?"], ["ecriture", "L’écriture : simple, drôle, poétique ?"], ["idees", "Les idées : que fait-elle comprendre ?"]]
          .map(([k, l]) => ({k: "cr-" + k, lab: l, type: "critere"}))},
      {t: "Comparer et conseiller", a: "Rapproche l’œuvre d’un autre livre ou d’un film, puis dis à qui elle plaira.", n: 5,
        c: [{k: "compare", lab: "Elle me fait penser à…", type: "area", chips: ["Comme dans…", "Contrairement à…"]}, {k: "conseil", lab: "Je la conseille à…", type: "area"}]}
    ]
  }
};
M.expose.verifs = d => [
  ["Mon livre est présenté : titre, auteur, genre.", !!(d.titre && d.auteur && d.genre)],
  ["Je n’ai pas dévoilé la fin.", !FIN.test([d.debut, d.unjour, d.alors].join(" "))],
  ["J’ai choisi un extrait et je sais pourquoi.", !!(d.page && d.pourquoi)],
  ["Mon avis a une raison et un exemple précis.", !!(d.raison && d.exemple)],
  ["J’écris des mots-clés, pas des phrases entières.", !["accroche", "debut", "unjour", "alors", "pourquoi", "raison", "exemple"].some(k => mots(d[k]) > 15)]];
M.compte.verifs = d => [
  ["J’ai noté les références du livre.", !!(d.titre && d.auteur && d.editeur)],
  ["Mon résumé ne dévoile pas la fin.", !FIN.test([1, 2, 3, 4, 5, 6].map(i => d["e" + i]).join(" "))],
  ["Mon résumé enchaine avec des connecteurs.", /\b(d’abord|d'abord|ensuite|puis|soudain|alors|mais|enfin)\b/i.test([1, 2, 3, 4, 5, 6].map(i => d["e" + i]).join(" "))],
  ["Mon avis a une raison et un exemple.", !!(d.raison && d.exemple)]];
M.critique.verifs = d => { const C = criteres(d);
  return [["J’ai situé l’œuvre : titre, auteur, date, genre.", !!(d.titre && d.auteur && d.annee && d.genre)],
    ["Je n’ai pas dévoilé la fin.", !FIN.test([d.i1, d.i2, d.i3].join(" "))],
    ["J’ai jugé deux critères au moins.", C.length >= 2],
    ["J’ai donné une preuve par critère.", C.length > 0 && C.every(c => c.preuve)],
    ["J’ai dit une qualité et une limite.", C.some(c => c.sens === "q") && C.some(c => c.sens === "l")]]; };
function criteres(d){ return Object.keys(M.critique.etapes[2].c).map(i => M.critique.etapes[2].c[i]).map(c => ({lab: c.lab.split(" :")[0], ...(d[c.k] || {})})).filter(c => c.jug); }

/* ---------- état, sauvegarde ---------- */
let ZONE = null, CTX = {}, MOD = null, CARNET = null, ENCARNET = false, VUE = null, ETAPE = 0, D = {}, minuteur = 0, catalogue = null;
const cle = m => "lecture." + m;
const lireLocal = m => { try { return JSON.parse(localStorage.getItem(cle(m)) || "null") || {}; } catch(e){ return {}; } };
const objet = () => MOD === "carnet" ? CARNET : D;
function sauver(){
  if(!MOD) return; const O = objet(); O.maj = Date.now(); if(MOD !== "carnet") D.etape = ETAPE;
  try { localStorage.setItem(cle(MOD), JSON.stringify(O)); } catch(e){}
  clearTimeout(minuteur); minuteur = setTimeout(envoyer, 1500); etat("…");
}
function etat(t){ const e = ZONE && ZONE.querySelector(".lec-etat"); if(e) e.textContent = t; }
function envoyer(){
  const j = (CTX.compte || {}).jeton;
  if(!j) return etat("Enregistré sur cet appareil");
  fetch(ORIG + "/labo/api/biblio-lecture", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({jeton: j, module: MOD, donnees: objet()})})
    .then(r => r.ok ? etat("Enregistré dans ton espace") : etat(r.status === 401 ? "Reconnecte-toi pour enregistrer dans ton espace" : "Enregistré sur cet appareil"))
    .catch(() => etat("Hors ligne : enregistré sur cet appareil"));
}
/* au montage : les brouillons du serveur (plus récents) remplacent ceux de l'appareil */
function recuperer(){
  const j = (CTX.compte || {}).jeton; if(!j) return Promise.resolve();
  return fetch(ORIG + "/labo/api/biblio-lecture", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({jeton: j})})
    .then(r => r.ok ? r.json() : {}).then(r => { const L = r.lecture || {};
      Object.keys(M).concat("carnet").forEach(m => { const s = L[m]; if(s && (s.maj || 0) > (lireLocal(m).maj || 0)) try { localStorage.setItem(cle(m), JSON.stringify(s)); } catch(e){} }); })
    .catch(() => {});
}
function chargerCatalogue(){
  if(!catalogue) catalogue = fetch(ORIG + "/bibliotheque/catalogue.json").then(r => r.json()).catch(() => []);
  return catalogue;
}
const sansAccent = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/* ---------- écrans ---------- */
function accueil(){
  if(ENCARNET) return carnetAccueil();
  MOD = null;
  ZONE.innerHTML = `<div class="lec-cartes">${Object.entries(M).map(([k, m]) => { const s = lireLocal(k), n = m.etapes.length, fait = s.titre ? Math.min(n, (s.etape || 0) + 1) : 0;
    return `<article class="lec-carte"><span class="lec-niv">${m.niv}</span><h3>${esc(m.titre)}</h3><p>${esc(m.d)}</p>
      ${s.titre ? `<p class="lec-brouillon">En cours : <i>${esc(s.titre)}</i> · étape ${fait} sur ${n}</p>` : ""}
      <div class="lec-btns"><button type="button" class="lec-b plein" data-lec-ouvrir="${k}">${s.titre ? "Reprendre" : "Commencer"}</button>
      ${s.titre ? `<button type="button" class="lec-b" data-lec-voir="${k}">Voir ma feuille</button>` : ""}</div></article>`; }).join("")}</div>
    <p class="lec-note">Tes réponses sont enregistrées au fur et à mesure${(CTX.compte || {}).jeton ? ", dans ton espace personnel" : " sur cet appareil. Connecte-toi au Laboratoire pour les retrouver partout"}.</p>`;
}
function champ(c){
  const v = D[c.k] ?? "";
  if(c.type === "livre") return `<div class="lec-livre"><label class="lec-lab" for="lec-q">Cherche ton livre dans la bibliothèque de la classe</label>
    <input id="lec-q" class="lec-in" type="search" autocomplete="off" placeholder="Un titre ou un auteur" data-lec-cherche><ul class="lec-sugg" role="listbox"></ul>
    <div class="lec-deux"><label><span class="lec-lab">Titre</span><input class="lec-in" data-k="titre" value="${esc(D.titre || "")}"></label>
    <label><span class="lec-lab">Auteur ou autrice</span><input class="lec-in" data-k="auteur" value="${esc(D.auteur || "")}"></label></div>
    ${D.cover ? `<img class="lec-couv" src="${esc(ORIG + D.cover)}" alt="">` : ""}</div>`;
  if(c.type === "abc") return `<div class="lec-abc">${"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(l => `<label><b>${l}</b><input class="lec-in" data-k="abc-${l}" value="${esc(D["abc-" + l] || "")}" placeholder="un mot"></label>`).join("")}</div>`;
  if(c.type === "etoiles") return `<fieldset class="lec-f"><legend class="lec-lab">${esc(c.lab)}</legend><div class="lec-et">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-lec-seg="${c.k}" data-v="${n}" aria-pressed="${+v === n}"${n <= +v ? ' class="on"' : ""} aria-label="${n} sur 5">★</button>`).join("")}</div></fieldset>`;
  if(c.type === "choix") return `<fieldset class="lec-f"><legend class="lec-lab">${esc(c.lab)}</legend><div class="lec-puces">${c.choix.map(x => `<button type="button" class="lec-puce" data-lec-choix="${c.k}" data-v="${esc(x)}" aria-pressed="${(v || []).includes(x)}">${esc(x)}</button>`).join("")}</div></fieldset>`;
  if(c.type === "seg") return `<fieldset class="lec-f"><legend class="lec-lab">${esc(c.lab)}</legend><div class="lec-seg">${c.choix.map(x => `<button type="button" data-lec-seg="${c.k}" data-v="${esc(x)}" aria-pressed="${v === x}">${esc(x)}</button>`).join("")}</div></fieldset>`;
  if(c.type === "critere"){ const o = v || {};
    return `<fieldset class="lec-crit${o.jug ? " actif" : ""}"><legend><label class="lec-coche"><input type="checkbox" data-lec-crit="${c.k}"${o.jug ? " checked" : ""}> ${esc(c.lab)}</label></legend>
      <div class="lec-crit-c"><div class="lec-seg petit">${[["q", "Une qualité"], ["l", "Une limite"]].map(([s, l]) => `<button type="button" data-lec-sens="${c.k}" data-v="${s}" aria-pressed="${o.sens === s}">${l}</button>`).join("")}</div>
      <label><span class="lec-lab">Mon jugement</span><textarea class="lec-in" rows="2" data-k="${c.k}" data-s="avis">${esc(o.avis || "")}</textarea></label>
      <label><span class="lec-lab">Ma preuve : une citation ou une scène précise</span><textarea class="lec-in" rows="2" data-k="${c.k}" data-s="preuve">${esc(o.preuve || "")}</textarea></label></div></fieldset>`; }
  const ch = c.chips ? `<div class="lec-chips" aria-label="Des façons de le dire">${c.chips.map(x => `<button type="button" class="lec-chip" data-lec-chip="${c.k}">${esc(x)}</button>`).join("")}</div>` : "";
  const inp = c.type === "area" ? `<textarea id="lec-${c.k}" class="lec-in" rows="3" data-k="${c.k}" placeholder="${esc(c.ph || "")}">${esc(v)}</textarea>`
    : `<input id="lec-${c.k}" class="lec-in" data-k="${c.k}" value="${esc(v)}" placeholder="${esc(c.ph || "")}">`;
  return `<div class="lec-champ${c.court ? " court" : ""}"><label class="lec-lab" for="lec-${c.k}">${esc(c.lab)}</label>${ch}${inp}<p class="lec-alerte" data-alerte="${c.k}" aria-live="polite"></p></div>`;
}
function etape(){
  const m = M[MOD], e = m.etapes[ETAPE], n = m.etapes.length;
  const courts = e.c.filter(c => c.court), autres = e.c.filter(c => !c.court);
  ZONE.innerHTML = `<div class="lec-ecran">
    <div class="lec-haut"><button type="button" class="lec-retour" data-lec-accueil>‹ Les modules</button><span class="lec-etat" aria-live="polite"></span></div>
    <p class="lec-sur">${esc(m.titre)} · étape ${ETAPE + 1} sur ${n}</p>
    <div class="lec-barre" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${ETAPE + 1}"><span style="width:${(ETAPE + 1) / n * 100}%"></span></div>
    <h3 class="lec-t">${e.defiEtape ? '<span class="lec-tag defi">Défi</span> ' : ""}${esc(e.t)}</h3>
    <p class="lec-a">${esc(typo(e.a))}</p>${e.aide2 ? `<p class="lec-a2">${esc(e.aide2)}</p>` : ""}
    ${ETAPE === 0 ? `<p class="lec-regle">${esc(typo(m.regle))}</p>` : ""}
    <div class="lec-champs">${e.c.filter(c => c.type === "livre").map(champ).join("")}${courts.length ? `<div class="lec-courts">${courts.map(champ).join("")}</div>` : ""}${autres.filter(c => c.type !== "livre").map(champ).join("")}</div>
    ${e.defi ? `<p class="lec-defi"><span class="lec-tag defi">Défi</span> ${esc(typo(e.defi))}</p>` : ""}
    <div class="lec-nav"><button type="button" class="lec-b" data-lec-prec${ETAPE ? "" : " disabled"}>Précédent</button>
    <button type="button" class="lec-b plein" data-lec-suiv>${ETAPE === n - 1 ? "Voir ma feuille" : "Suivant"}</button></div></div>`;
  alertes(); const f = ZONE.querySelector(".lec-in"); if(f && !matchMedia("(pointer:coarse)").matches) f.focus({preventScroll: true});
}
/* conseils pendant la saisie : ils n'empêchent jamais d'avancer */
function alertes(){
  ZONE.querySelectorAll("[data-alerte]").forEach(p => { const k = p.dataset.alerte, v = D[k] || ""; let t = "";
    if((M[MOD] || {}).motscles && mots(v) > 15) t = "Des mots-clés, pas des phrases entières : le jour J, ta feuille sert seulement à te rappeler.";
    if(/^(debut|unjour|alors|e\d|i\d)$/.test(k) && FIN.test(v)) t = "Attention : ne dévoile pas la fin !";
    if(k === "raison" && v && !/parce que|car\b/i.test(v) && MOD !== "expose") t = "Explique ton avis : « … parce que… ».";
    if(k === "exemple" && v && mots(v) < 4) t = "Ton exemple doit être précis : un moment, une scène, un personnage du livre.";
    p.textContent = t; p.hidden = !t; });
}

/* ---------- la feuille (écran et impression) ---------- */
const L = (lab, v, cl) => `<div class="fm-l${cl ? " " + cl : ""}"><span class="fm-lab">${lab}</span><span class="fm-v">${esc(typo(v || ""))}</span></div>`;
const P = (n, t, corps) => `<section class="fm-p"><h2><span class="fm-n">${n}</span>${t}</h2>${corps}</section>`;
function feuille(m){
  const d = D, qui = CTX.compte || {};
  const id = `<div class="fm-id"><span><b>Prénom</b> ${esc(qui.prenom || "")}</span><span><b>Classe</b> ${esc(qui.classe || "")}</span><span><b>Date</b> ${new Date().toLocaleDateString("fr-FR")}</span></div>`;
  const cadre = (titre, intro, corps) => `<div class="fm-page"><span class="fm-onglet"><i>Méthode</i></span><h1>${titre}</h1>${intro ? `<p class="fm-intro">${intro}</p>` : ""}${corps}</div>`;
  if(m === "expose") return cadre("Ma feuille de notes", "J’écris des mots-clés, pas des phrases. Le jour de la présentation, cette feuille sert seulement à me rappeler.", id
    + P(1, "L’accroche", L("", d.accroche, "seul"))
    + P(2, "La carte d’identité du livre", `<div class="fm-g2">${L("Titre", d.titre, "titre")}${L("Auteur ou autrice", d.auteur)}${L("Genre", d.genre)}${L("Ce que je montre", d.montre)}</div>`)
    + P(3, "Le résumé du début sans la fin", L("Au début…", d.debut) + L("Un jour…", d.unjour) + L("Alors…", d.alors))
    + P(4, "L’extrait lu à voix haute", `<div class="fm-g3">${L("Page", d.page)}${L("de la ligne", d.de)}${L("à la ligne", d.a)}</div>` + L("J’ai choisi ce passage parce que…", d.pourquoi))
    + P(5, "Mon avis et mon conseil", L("Ma raison :", d.raison) + L("Mon exemple précis :", d.exemple) + L("Je le conseille à ceux qui…", d.conseil))
    + ((d.q1 || d.q2) ? `<section class="fm-p fm-defi"><h2><span class="fm-tag">Défi</span>Deux questions que la classe pourrait me poser</h2>${L("Question 1 :", d.q1)}${L("Ma réponse :", d.r1)}${L("Question 2 :", d.q2)}${L("Ma réponse :", d.r2)}</section>` : ""))
    + cadre("Ma grille d’évaluation", "Je coche la grille avant, en m’entrainant, avec un crayon. Puis la personne qui m’écoute ou mon enseignant la coche le jour de la présentation.",
      `<table class="fm-grille"><thead><tr><th>Critère</th><th>Je réussis si…</th><th>Pas encore</th><th>En cours</th><th>Réussi</th></tr></thead><tbody>${[
        ["Le livre est présenté", "Titre, auteur ou autrice, genre ; je montre la couverture."], ["Le résumé donne envie", "On comprend qui, où, quel problème. La fin n’est pas dévoilée."],
        ["L’extrait est bien choisi et bien lu", "Je dis pourquoi je l’ai choisi. Je le lis sans buter, avec expression."], ["L’avis est justifié", "Au moins une raison et un exemple précis tiré du livre."],
        ["J’enchaine avec des mots de liaison", "Pour raconter et passer d’une partie à l’autre : d’abord, ensuite, soudain, mais, enfin…"],
        ["On m’entend, on me comprend", "Voix forte, articulation, débit pas trop rapide."], ["Je parle sans lire", "Je regarde la classe ; ma feuille sert seulement à me rappeler."]]
        .map(([a, b]) => `<tr><td><b>${a}</b></td><td>${esc(typo(b))}</td><td></td><td></td><td></td></tr>`).join("")}</tbody></table>`);
  const verif = `<aside class="fm-verif"><h2>Je vérifie</h2>${M[m].verifs(d).map(([t, ok]) => `<p class="${ok ? "ok" : ""}"><span class="fm-case"></span>${esc(t)}</p>`).join("")}</aside>`;
  if(m === "compte"){ const P1 = [d.p1, d.p2, d.p3, d.p4].filter(Boolean), E = [1, 2, 3, 4, 5, 6].map(i => d["e" + i]).filter(Boolean);
    return cadre("Mon compte rendu de lecture", "", id
      + P(1, "Les références", `<div class="fm-g2">${L("Titre", d.titre, "titre")}${L("Auteur ou autrice", d.auteur)}${L("Éditeur", d.editeur)}${L("Année", d.annee)}</div>${L("Genre", d.genre)}`)
      + P(2, "Les personnages", P1.length ? `<ul class="fm-ul">${P1.map(x => `<li>${esc(typo(x))}</li>`).join("")}</ul>` : L("", ""))
      + P(3, "Le résumé, sans la fin", E.length ? `<p class="fm-texte">${esc(typo(E.join(" ")))}</p>` : L("", ""))
      + P(4, "Une phrase marquante", L(d.phpage ? "Page " + esc(d.phpage) : "", d.phrase, "cit") + L("Elle me marque parce que…", d.phpourquoi))
      + P(5, "Mes émotions et mes questions", L("J’ai ressenti", (d.emo || []).join(", ")) + L("À quel moment ?", d.moment) + L("Je me demande", d.question))
      + P(6, "Mon avis", `<p class="fm-texte">${esc(typo([(d.sens || "J’ai aimé ce livre") + (d.raison ? " parce que " + d.raison.replace(/^(parce que|car)\s*/i, "") : ""), d.exemple ? "Par exemple, " + d.exemple.replace(/^par exemple,?\s*/i, "") : ""].filter(Boolean).map(x => x.replace(/\s*\.?$/, ".")).join(" ")))}</p>${L("Je le conseille à", d.conseil)}`)
      + verif); }
  const C = criteres(d);
  return cadre("Ma critique de livre", "", id
    + P(1, "Situer l’œuvre", `<div class="fm-g2">${L("Titre", d.titre, "titre")}${L("Auteur ou autrice", d.auteur)}${L("Date", d.annee)}${L("Genre", d.genre)}</div>`)
    + P(2, "L’intrigue, sans la fin", `<p class="fm-texte">${esc(typo([d.i1, d.i2, d.i3].filter(Boolean).join(" ")))}</p>`)
    + P(3, "Mes critères et mes preuves", C.length ? C.map(c => `<div class="fm-crit"><p><b>${esc(c.lab)}</b> <span class="fm-sens ${c.sens || ""}">${c.sens === "l" ? "une limite" : c.sens === "q" ? "une qualité" : ""}</span></p>${L("Mon jugement", c.avis)}${L("Ma preuve", c.preuve)}</div>`).join("") : L("", ""))
    + P(4, "Comparer et conseiller", L("Elle me fait penser à…", d.compare) + L("Je la conseille à…", d.conseil))
    + verif);
}
function synthese(m){
  MOD = m; D = lireLocal(m);
  ZONE.innerHTML = `<div class="lec-ecran">
    <div class="lec-haut"><button type="button" class="lec-retour" data-lec-accueil>‹ Les modules</button><span class="lec-etat" aria-live="polite"></span></div>
    <h3 class="lec-t">${esc(M[m].feuille)}</h3>
    <p class="lec-a">Ta feuille est prête. Relis-la, puis imprime-la ou enregistre-la en PDF. Tu peux encore la modifier.</p>
    <div class="lec-nav haut"><button type="button" class="lec-b" data-lec-modif>Modifier mes réponses</button><button type="button" class="lec-b plein" data-lec-imprimer>Imprimer ou enregistrer en PDF</button></div>
    <div class="lec-apercu"><div class="fm">${feuille(m)}</div></div>
    <div class="lec-nav"><button type="button" class="lec-b" data-lec-nouveau>Recommencer avec un autre livre</button>
    <a class="lec-b" href="${ORIG}/#p-methode-methodes">Revoir la fiche méthode</a></div></div>`;
}
function imprimer(){ imprimerHtml(M[MOD].feuille + (D.titre ? " · " + D.titre : ""), feuille(MOD)); }
function imprimerHtml(titre, pages){
  const css = FM_CSS.replace(/url\(\//g, "url(" + (ORIG || location.origin) + "/");
  const f = document.createElement("iframe"); f.style.cssText = "position:fixed;width:0;height:0;border:0;right:0;bottom:0"; f.setAttribute("aria-hidden", "true");
  f.srcdoc = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(titre)}</title><style>${css}@page{size:A4;margin:0}body{margin:0}</style></head><body><div class="fm imp">${pages}</div></body></html>`;
  f.onload = () => { const w = f.contentWindow; (w.document.fonts ? w.document.fonts.ready : Promise.resolve()).then(() => { ajuster(w.document); try { w.focus(); w.print(); } catch(e){} }); setTimeout(() => f.remove(), 60000); };
  document.body.append(f);
}
/* une feuille trop remplie pour son A4 : le texte est réduit (jamais en dessous de 75 %) */
/* une feuille peu remplie : les lignes s'agrandissent pour laisser de la place à l'écriture (jusqu'à 12 mm) */
function ajuster(doc){ doc.querySelectorAll(".fm-page").forEach(p => {
  const libre = () => p.clientHeight - 14 - Math.max(...[...p.children].map(c => c.offsetTop + c.offsetHeight));
  let lh = 7.4; while(libre() > 4 && lh < 12){ lh += .3; p.style.setProperty("--lh", lh + "mm"); }
  if(libre() < 0){ lh -= .3; p.style.setProperty("--lh", lh + "mm"); }
  let s = 1; while(p.scrollHeight > p.clientHeight + 1 && s > .75){ s -= .03; p.style.fontSize = s * 100 + "%"; } }); }

/* ---------- évènements ---------- */
function ouvrir(m, e){ MOD = m; D = lireLocal(m); ETAPE = Math.max(0, Math.min(M[m].etapes.length - 1, e ?? (D.etape || 0))); etape(); ZONE.scrollIntoView({block: "start", behavior: "smooth"}); }
function inserer(k, t){
  const el = ZONE.querySelector(`[data-k="${k}"]:not([data-s])`); if(!el) return;
  const v = el.value, a = el.selectionStart ?? v.length, sep = v && a > 0 && !/\s$/.test(v.slice(0, a)) ? " " : "";
  el.value = v.slice(0, a) + sep + t + v.slice(el.selectionEnd ?? a); el.focus(); const p = a + sep.length + t.length; el.setSelectionRange(p, p);
  el.dispatchEvent(new Event("input", {bubbles: true}));
}
function brancher(){
  ZONE.addEventListener("input", e => {
    const el = e.target;
    if(el.matches("[data-lec-cherche]")) return chercher(el.value);
    if(el.dataset.carDefi !== undefined){ CARNET.defis[el.dataset.carDefi] = el.value; el.closest(".lec-defi").classList.toggle("fait", !!el.value); return sauver(); }
    if(el.dataset.carS !== undefined){ const l = CARNET.suivi[+el.dataset.carS]; l[el.dataset.c] = el.value;
      if(el.dataset.c === "titre") chargerCatalogue().then(C => { const b = C.find(x => x.title === el.value); if(b && !l.auteur){ l.auteur = b.author; if(GENRES[b.shelf]) l.genre = GENRES[b.shelf]; const r = el.closest("tr"); r.querySelector('[data-c="auteur"]').value = l.auteur; r.querySelector('[data-c="genre"]').value = l.genre || ""; sauver(); } });
      return sauver(); }
    if(!el.dataset.k) return;
    if(el.dataset.s){ const o = D[el.dataset.k] = Object.assign({jug: true}, D[el.dataset.k]); o[el.dataset.s] = el.value; }
    else D[el.dataset.k] = el.value;
    sauver(); alertes();
  });
  ZONE.addEventListener("change", e => { const el = e.target;
    if(el.dataset.carS !== undefined && el.tagName === "SELECT"){ CARNET.suivi[+el.dataset.carS][el.dataset.c] = el.value; sauver(); return; }
    if(el.matches("[data-lec-crit]")){ const o = D[el.dataset.lecCrit] = Object.assign({}, D[el.dataset.lecCrit]); o.jug = el.checked; el.closest(".lec-crit").classList.toggle("actif", el.checked); sauver(); } });
  ZONE.addEventListener("click", e => {
    const b = e.target.closest("button, li[data-i]"); if(!b) return;
    const ds = b.dataset;
    if(ENCARNET && Object.keys(ds).some(k => k.startsWith("car")) && carnetClic(b) !== false) return;
    if(ds.lecOuvrir) ouvrir(ds.lecOuvrir);
    else if(ds.lecVoir) synthese(ds.lecVoir);
    else if("lecAccueil" in ds){ sauver(); accueil(); }
    else if("lecPrec" in ds){ ETAPE--; sauver(); etape(); }
    else if("lecSuiv" in ds){ if(ETAPE < M[MOD].etapes.length - 1){ ETAPE++; sauver(); etape(); } else { sauver(); synthese(MOD); } ZONE.scrollIntoView({block: "start", behavior: "smooth"}); }
    else if("lecModif" in ds) ouvrir(MOD, 0);
    else if("lecImprimer" in ds) imprimer();
    else if("lecNouveau" in ds){ if(confirmer(b)){ D = {}; try { localStorage.removeItem(cle(MOD)); } catch(e){} sauver(); ouvrir(MOD, 0); } }
    else if(ds.lecChip) inserer(ds.lecChip, b.textContent.replace(/…$/, "").replace(/ \?$/, " ?"));
    else if(ds.lecChoix){ const L = D[ds.lecChoix] = (D[ds.lecChoix] || []).filter(x => x !== ds.v); if(b.getAttribute("aria-pressed") !== "true") L.push(ds.v); b.setAttribute("aria-pressed", L.includes(ds.v)); sauver(); }
    else if(ds.lecSeg){ D[ds.lecSeg] = ds.v; b.parentNode.querySelectorAll("button").forEach(x => { x.setAttribute("aria-pressed", x === b); if(b.parentNode.classList.contains("lec-et")) x.classList.toggle("on", +x.dataset.v <= +ds.v); }); sauver(); }
    else if(ds.lecSens){ const o = D[ds.lecSens] = Object.assign({}, D[ds.lecSens], {sens: ds.v, jug: true}); b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
      const c = b.closest(".lec-crit"); c.classList.add("actif"); c.querySelector("[data-lec-crit]").checked = true; sauver(); }
    else if(ds.i !== undefined) choisirLivre(+ds.i);
  });
}
/* « Recommencer » efface le brouillon : un second appui confirme (pas de fenêtre du navigateur) */
function confirmer(b){ if(b.dataset.ok) return true; b.dataset.ok = "1"; b.textContent = "Effacer mes réponses ? Appuie encore"; setTimeout(() => { if(b.isConnected){ delete b.dataset.ok; b.textContent = "Recommencer avec un autre livre"; } }, 4000); return false; }
let trouves = [];
function chercher(q){
  const ul = ZONE.querySelector(".lec-sugg"); q = sansAccent(q).trim();
  if(q.length < 2){ ul.innerHTML = ""; return; }
  chargerCatalogue().then(C => { const mq = q.split(/\s+/);
    trouves = C.filter(b => { const t = sansAccent(b.title + " " + b.author); return mq.every(w => t.includes(w)); }).slice(0, 6);
    ul.innerHTML = trouves.map((b, i) => `<li data-i="${i}" role="option"><button type="button" data-i="${i}"><b>${esc(b.title)}</b> <span>${esc(b.author)}</span></button></li>`).join("") || `<li class="vide">Pas dans la bibliothèque : écris le titre et l’auteur ci-dessous.</li>`; });
}
function choisirLivre(i){
  const b = trouves[i]; if(!b) return;
  Object.assign(D, {titre: b.title, auteur: b.author, cover: b.cover || "", livre: b.id});
  if(!D.editeur && b.publisher) D.editeur = b.publisher;
  if(!D.annee && b.year) D.annee = b.year;
  if(!D.genre && GENRES[b.shelf]) D.genre = GENRES[b.shelf];
  sauver(); if(ENCARNET && VUE && VUE.def) carnetEcran(VUE.def, VUE.obj, VUE.titre, VUE.sup); else etape();
}


/* ---------- le carnet de lecture (Augustin, 31/12/2026, d’après son Canva « Projet | Réaliser un carnet de lecture ») ----------
   Un carnet pour l’année : la couverture, le portrait de lecteur, la page de suivi de toutes les lectures, des activités sur chaque livre
   (les « idées en vrac » du Canva), le bilan. Chaque page s’imprime seule ou avec tout le carnet. */
const CARNET_SECTIONS = {
  couv: {t: "Ma couverture", d: "Le titre de ton carnet, ton nom, et une phrase qui te ressemble. Tu décoreras la page imprimée.",
    c: [{k: "titre", lab: "Le titre de mon carnet", ph: "Mon carnet de lecteur, Mes voyages en livres…"}, {k: "nom", lab: "Mon prénom"}, {k: "classe", lab: "Ma classe", court: true},
      {k: "devise", lab: "Ma phrase de lecteur ou de lectrice", type: "area", ph: "Lire, c’est…", chips: ["Lire, c’est…", "Un livre, c’est…"]}], dessin: "Je dessine ou je colle ici ce qui me représente comme lecteur."},
  portrait: {t: "Mon portrait de lecteur", d: "Qui es-tu quand tu lis ? Réponds avec franchise : il n’y a pas de mauvaise réponse.",
    c: [{k: "aime", lab: "J’aime lire…", type: "choix", choix: ["des romans d’aventures", "des enquêtes", "des histoires qui font peur", "de la fantasy", "des BD", "des mangas", "des contes et des mythes", "de la poésie", "des documentaires", "des histoires vraies"]},
      {k: "ou", lab: "Où et quand je lis", type: "area", ph: "le soir dans mon lit, dans le bus…"}, {k: "prefere", lab: "Mon livre préféré, et pourquoi", type: "area"},
      {k: "souvenir", lab: "Mon premier souvenir de lecture", type: "area"}, {k: "perso", lab: "Le personnage que j’aimerais rencontrer", type: "area"},
      {k: "conditions", lab: "Quand je lis, je suis plutôt…", type: "choix", choix: ["dans le silence", "en musique", "seul", "entouré", "au lit", "dans les transports", "au CDI"]},
      {k: "autour", lab: "Les personnes qui lisent autour de moi, et ce qu’elles lisent", type: "area"},
      {k: "evol", lab: "Je lis… qu’avant", type: "seg", choix: ["plus", "autant", "moins"]}, {k: "evolp", lab: "Pourquoi ?", type: "area"},
      {k: "envie", lab: "Cette année, j’aimerais lire…", type: "area"}]},
  bilan: {t: "Mon bilan de l’année", d: "À la fin de l’année, regarde ton carnet : qu’as-tu lu, découvert, aimé ?",
    c: [{k: "nombre", lab: "Nombre de livres lus", court: true}, {k: "pages", lab: "Nombre de pages, environ", court: true},
      {k: "top1", lab: "Mon top 3 : n° 1"}, {k: "top2", lab: "n° 2"}, {k: "top3", lab: "n° 3"}, {k: "prefere", lab: "Mon livre préféré de l’année, et pourquoi", type: "area"},
      {k: "decouverte", lab: "Une découverte (un auteur, un genre, une manière de lire)", type: "area"}, {k: "difficile", lab: "Un livre qui m’a résisté, et ce que j’en retiens", type: "area"},
      {k: "progres", lab: "Ce qui a changé dans ma façon de lire", type: "area"}, {k: "objectif", lab: "Mon objectif pour l’an prochain", type: "area"}]}
};
const LIVRE_C = {k: "livre", type: "livre", lab: "Le livre"};
const ACTIVITES = {
  fiche: {cat: 1, t: "La fiche du livre", d: "Les références complètes du livre, son thème, un résumé rapide, et ce qu’il t’a rappelé.", c: [{k: "editeur", lab: "Éditeur", court: true}, {k: "collection", lab: "Collection", court: true}, {k: "annee", lab: "Année", court: true}, {k: "genre", lab: "Genre", court: true},
    {k: "auteurp", lab: "L’auteur en quelques mots (époque, pays, autres livres)", type: "area"}, {k: "theme", lab: "Le thème principal", type: "area"}, {k: "resume", lab: "L’intrigue en trois ou quatre lignes", type: "area"},
    {k: "conditions", lab: "Comment je l’ai lu (où, quand, seul ou entouré, dans le silence ou en musique)", type: "area"}, {k: "pense", lab: "À quoi il m’a fait penser (un autre livre, un film, une œuvre vue en classe)", type: "area"}, {k: "etoiles", lab: "Ma note", type: "etoiles"}]},
  avis: {cat: 1, t: "Donner mon avis et le justifier", d: "Ton avis, une raison, un exemple précis tiré du livre.", c: [{k: "sens", lab: "Mon avis", type: "seg", choix: ["J’ai adoré", "J’ai aimé", "Je suis partagé", "Je n’ai pas aimé"]}, {k: "raison", lab: "… parce que…", type: "area"}, {k: "exemple", lab: "Par exemple,…", type: "area"}, {k: "etoiles", lab: "Ma note", type: "etoiles"}]},
  abc: {cat: 1, t: "Dresser un abécédaire", d: "Pour chaque lettre, un mot important dans l’histoire. Choisis-en trois et justifie-les.", c: [{k: "abc", type: "abc"}, {k: "just", lab: "Trois mots que je justifie", type: "area", ph: "R comme… parce que…"}]},
  passage: {cat: 1, t: "Mon passage préféré", d: "Recopie ton passage préféré, puis explique pourquoi tu l’as choisi.", c: [{k: "page", lab: "Page", court: true}, {k: "texte", lab: "Le passage, recopié entre guillemets", type: "area", ph: "« … »"}, {k: "pourquoi", lab: "Je l’ai choisi parce que…", type: "area"}]},
  lettre: {cat: 2, t: "Écrire une lettre", d: "À l’auteur ou à un personnage : ce que tu as ressenti, une question, un conseil.", c: [{k: "dest", lab: "À qui j’écris", ph: "Cher…, Chère…"}, {k: "lettre", lab: "Ma lettre", type: "area", chips: ["Cher", "Chère", "Je voulais vous dire que…", "Pourquoi avez-vous…?"]}, {k: "signe", lab: "Ma signature", court: true}]},
  dessin: {cat: 3, t: "Dessiner ou coller des images", d: "La carte des lieux, le plan d’une scène, un personnage, un objet, une autre couverture… Tu dessines sur la page imprimée.", c: [{k: "quoi", lab: "Ce que je dessine", ph: "la carte de l’île, le portrait de…"}, {k: "legende", lab: "Ma légende", type: "area"}], dessin: "Mon dessin"},
  suite: {cat: 3, t: "Inventer une suite ou une autre fin", d: "Imagine ce qui se passe après la dernière page, ou change la fin.", c: [{k: "choix", lab: "J’écris", type: "seg", choix: ["une suite", "une autre fin"]}, {k: "texte", lab: "Mon texte", type: "area"}]},
  place: {cat: 2, t: "Me prendre pour un personnage", d: "À sa place, j’aurais… Explique ce que tu aurais fait, et pourquoi.", c: [{k: "perso", lab: "Le personnage"}, {k: "moment", lab: "Le moment de l’histoire", type: "area"}, {k: "place", lab: "À sa place, j’aurais…", type: "area", chips: ["À sa place, j’aurais…", "parce que…"]}]},
  emotions: {cat: 1, t: "Nommer mes émotions de lecteur", d: "J’ai ri, j’ai été ému, triste… À quels moments ?", c: [{k: "emo", lab: "Ce que j’ai ressenti", type: "choix", choix: ["j’ai ri", "j’ai été ému", "j’ai été triste", "j’ai eu peur", "j’ai été en colère", "j’ai été surpris", "je me suis ennuyé", "j’ai été émerveillé"]}, {k: "moments", lab: "À quels moments ?", type: "area"}]},
  frise: {cat: 1, t: "La frise des évènements", d: "Les grands moments de l’histoire, dans l’ordre, en quelques mots chacun.", c: [1, 2, 3, 4, 5, 6, 7, 8].map(i => ({k: "f" + i, lab: "Moment " + i + (i > 5 ? " (facultatif)" : "")}))},
  resume: {cat: 1, t: "Rédiger un court résumé", d: "Cinq lignes au plus, au présent, sans dévoiler la fin.", c: [{k: "texte", lab: "Mon résumé", type: "area", chips: ["Au début,", "Un jour,", "Alors", "Mais"]}]},
  conseil: {cat: 1, t: "Je le conseille… ou pas", d: "À qui ce livre plaira-t-il ? À qui ne le conseillerais-tu pas ? Trouve un slogan.", c: [{k: "oui", lab: "Je le conseille à… parce que…", type: "area"}, {k: "non", lab: "Je ne le conseille pas à… parce que…", type: "area"}, {k: "slogan", lab: "Mon slogan pour donner envie"}]},
  quatrieme: {cat: 1, t: "Écrire la quatrième de couverture", d: "Le texte au dos du livre : une accroche, le début de l’histoire sans la fin, une question qui donne envie.", c: [{k: "accroche", lab: "Mon accroche"}, {k: "texte", lab: "Le début de l’histoire, sans dévoiler la fin", type: "area"}, {k: "question", lab: "Ma question finale", ph: "Parviendra-t-il à… ?"}]},
  ingredients: {cat: 1, t: "Les ingrédients du livre", d: "Combien d’aventure, d’humour, de suspense… dans ce livre ? Note chaque ingrédient.", c: ["aventure", "action", "humour", "suspense", "émotion", "imaginaire", "réflexion"].map(x => ({k: "i-" + x, lab: x[0].toUpperCase() + x.slice(1), type: "etoiles"})).concat([{k: "autre", lab: "Un autre ingrédient, et sa dose"}])},
  fraction: {cat: 1, t: "Lire en plusieurs fois", d: "Pour un livre long : à chaque séance de lecture, les pages lues et ce qui s’y passe.", c: [1, 2, 3, 4, 5].map(i => ({k: "t" + i, lab: "Séance " + i + " : pages … à …, ce qui se passe", type: "area"}))},
  nuage: {cat: 1, t: "Le nuage de mots", d: "Dix à quinze mots-clés du livre. Sur la page imprimée, écris les plus importants en plus gros.", c: [{k: "mots", lab: "Mes mots-clés", type: "area"}, {k: "trois", lab: "Les trois plus importants, et pourquoi", type: "area"}], dessin: "Mon nuage de mots"},
  auteur: {cat: 1, t: "Questions à l’auteur", d: "Ce que tu aimerais demander à l’auteur, et ce que tu as appris sur lui.", c: [{k: "q1", lab: "Question 1"}, {k: "q2", lab: "Question 2"}, {k: "q3", lab: "Question 3"}, {k: "appris", lab: "Ce que j’ai appris sur l’auteur", type: "area"}]},
  journal: {cat: 2, t: "Le journal intime d’un personnage", d: "Le personnage raconte une journée de l’histoire, avec ses mots et ses sentiments.", c: [{k: "perso", lab: "Le personnage"}, {k: "moment", lab: "Le moment de l’histoire"}, {k: "texte", lab: "Sa page de journal", type: "area", chips: ["Cher journal,", "Aujourd’hui,", "J’ai peur que…"]}]},
  interview: {cat: 2, t: "Interviewer un personnage", d: "Tes questions, et les réponses que le personnage pourrait donner.", c: [{k: "perso", lab: "Le personnage"}].concat([1, 2, 3].flatMap(i => [{k: "q" + i, lab: "Question " + i}, {k: "r" + i, lab: "Sa réponse", type: "area"}]))},
  sms: {cat: 2, t: "Une conversation par SMS", d: "Deux personnages s’écrivent à un moment de l’histoire.", c: [{k: "qui", lab: "Qui écrit à qui, et à quel moment"}, {k: "texte", lab: "La conversation (une ligne par message : Prénom : message)", type: "area"}]},
  carte: {cat: 2, t: "Une carte postale", d: "Un personnage écrit depuis un lieu de l’histoire. Tu dessines l’image du lieu sur la page imprimée.", c: [{k: "de", lab: "De", court: true}, {k: "a", lab: "À", court: true}, {k: "lieu", lab: "Le lieu"}, {k: "texte", lab: "Le message", type: "area"}], dessin: "L’image du lieu"},
  valise: {cat: 2, t: "La valise d’un personnage", d: "Cinq objets que le personnage emporterait, et pourquoi.", c: [{k: "perso", lab: "Le personnage"}].concat([1, 2, 3, 4, 5].map(i => ({k: "o" + i, lab: "Objet " + i + ", et pourquoi"}))), dessin: "Je dessine la valise ouverte"},
  sisi: {cat: 2, t: "Avec des si…", d: "Et si un détail de l’histoire changeait ? Imagine la suite.", c: [1, 2, 3].map(i => ({k: "s" + i, lab: "Si…, alors…", type: "area"}))},
  annonce: {cat: 3, t: "Une petite annonce", d: "Un personnage cherche, vend ou a perdu quelque chose… Rédige son annonce.", c: [{k: "type", lab: "Mon annonce", type: "seg", choix: ["Recherche", "À vendre", "Perdu", "Offre d’emploi"]}, {k: "texte", lab: "Le texte de l’annonce", type: "area"}, {k: "contact", lab: "Contact"}]},
  playlist: {cat: 3, t: "La playlist du livre", d: "Cinq chansons ou musiques pour accompagner des moments du livre.", c: [1, 2, 3, 4, 5].map(i => ({k: "m" + i, lab: "Morceau " + i + " : pour quel moment, et pourquoi"}))},
  perso: {cat: 2, t: "Présenter un personnage", d: "Son nom, son portrait, ce qu’il veut, ce qu’il fait de marquant.", c: [{k: "nom", lab: "Son nom"}, {k: "portrait", lab: "Son portrait (physique et caractère)", type: "area"}, {k: "veut", lab: "Ce qu’il veut", type: "area"}, {k: "fait", lab: "Ce qu’il fait de marquant", type: "area"}, {k: "avis", lab: "Ce que je pense de lui", type: "area"}]}
};
const lireCarnet = () => { const c = lireLocal("carnet"); c.suivi = c.suivi || []; c.acts = c.acts || []; c.defis = c.defis || {}; c.bareme = c.bareme || {}; ["couv", "portrait", "bilan"].forEach(k => c[k] = c[k] || {}); return c; };
const dateFr = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "") ? s.split("-").reverse().join("/") : (s || "");
function carnetAccueil(){
  MOD = "carnet"; CARNET = lireCarnet(); VUE = null; const C = CARNET, n = C.suivi.filter(l => l.titre).length;
  ZONE.innerHTML = `<div class="lec-car">
    <div class="lec-haut"><span></span><span class="lec-etat" aria-live="polite"></span></div>
    <div class="lec-rem"><b>L’important dans ton carnet</b> : tes impressions et tes émotions de lecture plus qu’un long résumé. Donne ton avis et justifie-le ; donne envie, ou non, de lire ton livre. <i>Bonus</i> : les références précises du livre, le soin, la créativité.</div>
    <details class="lec-cons"><summary>Comment faire ton carnet ?</summary>${CONSIGNES}</details>
    <div class="lec-cartes">
      ${[["couv", "Ma couverture", C.couv.titre || "La première page de ton carnet"], ["portrait", "Mon portrait de lecteur", "Qui es-tu quand tu lis ?"], ["suivi", "Mes lectures", n ? n + (n > 1 ? " livres notés" : " livre noté") : "La page de suivi de toutes tes lectures"], ["defis", "Mes défis de lecture", Object.values(C.defis).filter(Boolean).length + " défis relevés sur " + DEFIS.length], ["bilan", "Mon bilan de l’année", "À remplir en fin d’année"], ["bareme", "Mon barème", "Évalue ton carnet comme le fera ton professeur"], ["outils", "Ma boîte à outils", "Des mots pour parler de tes lectures"]]
        .map(([k, t, d]) => `<button type="button" class="lec-carte lec-sec" data-car-sec="${k}"><h3>${t}</h3><p>${esc(d)}</p></button>`).join("")}
    </div>
    <div class="lec-acts"><div class="lec-acts-h"><h3>Mes activités sur mes livres</h3><button type="button" class="lec-b plein" data-car-nouv>Nouvelle activité</button></div>
      ${C.acts.length ? `<ul class="lec-liste">${C.acts.map((a, i) => `<li><button type="button" data-car-act="${i}"><b>${esc(ACTIVITES[a.type].t)}</b> <span>${esc(a.d.titre || "livre à préciser")}</span></button></li>`).join("")}</ul>`
        : `<p class="lec-note">Choisis un livre et une activité : un avis, un abécédaire, une lettre à un personnage, une frise…</p>`}</div>
    <div class="lec-nav"><a class="lec-b" href="${ORIG}/#p-lecture-comptes-rendus-et-exposes">Faire une fiche de lecture ou un exposé</a><button type="button" class="lec-b" data-car-tout>Imprimer tout mon carnet</button></div>
    <p class="lec-note">Ton carnet est enregistré au fur et à mesure${(CTX.compte || {}).jeton ? ", dans ton espace personnel" : " sur cet appareil. Connecte-toi au Laboratoire pour le retrouver partout"}.</p></div>`;
}
function carnetEcran(def, obj, titre, sup){
  D = obj; VUE = {def, obj, titre, sup};
  ZONE.innerHTML = `<div class="lec-ecran">
    <div class="lec-haut"><button type="button" class="lec-retour" data-car-retour>‹ Mon carnet</button><span class="lec-etat" aria-live="polite"></span></div>
    <h3 class="lec-t">${esc(titre)}</h3><p class="lec-a">${esc(typo(def.d))}</p>
    ${sup ? `<div class="lec-champs">${champ(LIVRE_C)}${CARNET.suivi.filter(l => l.titre).length ? `<div class="lec-chips" aria-label="Mes lectures">${CARNET.suivi.filter(l => l.titre).map((l, i) => `<button type="button" class="lec-chip" data-car-livre="${esc(l.titre)}" data-aut="${esc(l.auteur || "")}">${esc(l.titre)}</button>`).join("")}</div>` : ""}</div>` : ""}
    <div class="lec-champs">${def.c.filter(c => c.court).length ? `<div class="lec-courts">${def.c.filter(c => c.court).map(champ).join("")}</div>` : ""}${def.c.filter(c => !c.court).map(champ).join("")}</div>
    <div class="lec-nav"><span>${sup ? `<button type="button" class="lec-b" data-car-suppr>Supprimer cette activité</button>` : ""}</span><span class="lec-btns"><button type="button" class="lec-b" data-car-imp>Imprimer cette page</button> <button type="button" class="lec-b plein" data-car-retour>Enregistrer et revenir</button></span></div></div>`;
}
function carnetSuivi(){
  VUE = {suivi: true}; const L = CARNET.suivi; if(!L.length) L.push({});
  ZONE.innerHTML = `<div class="lec-ecran large">
    <div class="lec-haut"><button type="button" class="lec-retour" data-car-retour>‹ Mon carnet</button><span class="lec-etat" aria-live="polite"></span></div>
    <h3 class="lec-t">Mes lectures</h3><p class="lec-a">Note chaque livre lu ou commencé. Pour chercher un livre de la bibliothèque de la classe, écris son titre.</p>
    <div class="lec-suivi"><table><thead><tr><th>Titre</th><th>Auteur</th><th>Genre</th><th>Commencé le</th><th>Fini le</th><th>Mon avis</th><th></th></tr></thead><tbody>
    ${L.map((l, i) => `<tr>${[["titre", "text"], ["auteur", "text"], ["genre", "text"], ["debut", "date"], ["fin", "date"]].map(([k, ty]) => `<td><input class="lec-in" type="${ty}" data-car-s="${i}" data-c="${k}" value="${esc(l[k] || "")}"${k === "titre" ? ' list="lec-cat"' : ""} aria-label="${k}"></td>`).join("")}
      <td><select class="lec-in" data-car-s="${i}" data-c="avis" aria-label="Mon avis">${["", "★", "★★", "★★★", "★★★★", "★★★★★"].map(x => `<option${(l.avis || "") === x ? " selected" : ""}>${x}</option>`).join("")}</select></td>
      <td><button type="button" class="lec-x" data-car-sx="${i}" aria-label="Supprimer cette ligne">×</button></td></tr>`).join("")}
    </tbody></table></div><datalist id="lec-cat"></datalist>
    <div class="lec-nav"><button type="button" class="lec-b" data-car-ligne>Ajouter un livre</button><span class="lec-btns"><button type="button" class="lec-b" data-car-imp>Imprimer cette page</button> <button type="button" class="lec-b plein" data-car-retour>Enregistrer et revenir</button></span></div></div>`;
  chargerCatalogue().then(C => { const dl = ZONE.querySelector("#lec-cat"); if(dl) dl.innerHTML = C.map(b => `<option value="${esc(b.title)}">${esc(b.author)}</option>`).join(""); });
}
function carnetChoix(){
  VUE = {choix: true};
  ZONE.innerHTML = `<div class="lec-ecran large">
    <div class="lec-haut"><button type="button" class="lec-retour" data-car-retour>‹ Mon carnet</button><span class="lec-etat"></span></div>
    <h3 class="lec-t">Dans ton carnet de lecteur, tu peux…</h3>
    ${[[1, "Parler du livre"], [2, "Me mettre à la place des personnages"], [3, "Inventer et dessiner"]].map(([n, h]) => `<h4 class="lec-cat">${h}</h4><div class="lec-cartes petit">${Object.entries(ACTIVITES).filter(([, a]) => a.cat === n).map(([k, a]) => `<button type="button" class="lec-carte lec-sec" data-car-type="${k}"><h3>${esc(a.t)}</h3><p>${esc(typo(a.d))}</p></button>`).join("")}</div>`).join("")}</div>`;
}
/* les pages imprimées du carnet : même cadre que les fiches méthode, onglet « Carnet » */
function pageCarnet(def, o, titre, livre){
  const val = c => c.type === "abc" ? `<div class="fm-abc">${"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(l => `<span><b>${l}</b> ${esc(o["abc-" + l] || "")}</span>`).join("")}</div>`
    : c.type === "choix" ? L(esc(c.lab), (o[c.k] || []).join(", ")) : c.type === "etoiles" ? L(esc(c.lab), o[c.k] ? "★".repeat(+o[c.k]) + "☆".repeat(5 - o[c.k]) : "")
    : L(esc(c.lab || ""), o[c.k], c.type === "area" ? "haut" : "");
  return `<div class="fm-page"><span class="fm-onglet"><i>Carnet</i></span><h1>${esc(titre)}</h1>
    ${livre ? `<p class="fm-livre"><i>${esc(o.titre || "")}</i>${o.auteur ? " · " + esc(o.auteur) : ""}</p>` : ""}
    ${def.c.map(val).join("")}${def.dessin ? `<div class="fm-dessin"><span>${esc(def.dessin)}</span></div>` : ""}</div>`;
}

/* « Comment faire ton carnet ? », d’après le document de M. Lesage (barème du carnet de lecture) */
const CONSIGNES = `<div class="lec-cons-c">
  <p>Ton carnet garde la trace de tous les livres que tu lis au collège. C’est un projet personnel plus qu’un devoir : tu y reviens sur ce que tu as ressenti, aimé ou moins aimé.</p>
  <h4>Quels livres ?</h4><p>Lis ce qui te fait plaisir, au moins le nombre de livres que ton professeur t’indique. Varie les genres (roman, nouvelles, BD, manga, théâtre, poésie…) et les tailles. Pour trouver des idées, regarde la bibliothèque de la classe et le guide <i>Lire au collège</i>.</p>
  <h4>Sur quel support ?</h4><p>Celui que tu préfères : les pages de ce carnet, imprimées et rangées dans un classeur, un petit cahier, une affiche à déplier, une boite…</p>
  <h4>Que mettre dedans ?</h4><ul><li><b>Écrire</b> : un résumé, la carte d’identité d’un personnage, un autre titre, ce que tu aimes ou non…</li><li><b>Recopier</b> : des mots importants, des phrases qui t’ont marqué, la réplique d’un personnage.</li><li><b>Dessiner</b> : un personnage, un moment marquant, le schéma des personnages, une frise, une autre fin.</li><li><b>Coller</b> : la couverture, des images qui te font penser à un personnage ou à un moment, des collages.</li></ul>
  <h4>Quoi écrire ?</h4><p>D’abord, de quoi identifier le livre : auteur, titre, éditeur, collection, année, genre (activité « La fiche du livre »). Ensuite, ce que tu veux : un résumé rapide et le thème, les conditions de ta lecture, un personnage que tu aimes ou détestes (en citant le texte), ce à quoi le livre t’a fait penser, ton passage préféré…</p>
  <p class="lec-note">Écris avec tes mots : un texte copié sur internet ne compte pas.</p></div>`;
const DEFIS = ["un roman d’aventures", "une BD ou un manga", "un recueil de poèmes", "une pièce de théâtre", "un livre conseillé par un ami", "un livre de plus de 200 pages", "un recueil de nouvelles", "un conte ou un mythe",
  "un livre emprunté au CDI", "un documentaire", "un livre dont le héros a ton âge", "un livre écrit par une autrice", "une histoire qui fait peur", "un livre qui fait rire", "une enquête", "une histoire dans un autre pays"];
const BAREME = [["Le choix des livres", ["J’ai lu le nombre de livres demandé (bonus si j’en ai lu plus).", "Mes livres sont de genres et de tailles variés.", "J’ai osé lire des livres difficiles."]],
  ["Mes notes de lecture", ["Chaque livre est bien identifié (auteur, titre, année, éditeur…).", "Mes résumés sont clairs et rapides.", "J’explique bien les thèmes principaux."]],
  ["Mes impressions de lecture", ["Je dis bien mes émotions et mes impressions.", "Je justifie et j’argumente mes avis.", "Je cite des passages précis."]],
  ["Mon investissement et ma création", ["Je présente mes livres de façons variées.", "Mon carnet est soigné, créatif et attrayant."]]];
const NIVEAUX = ["Pas fait", "Fait", "Bien fait", "Très bien fait"];
const OUTILS = [["Pour donner mon avis", ["captivant", "palpitant", "émouvant", "drôle", "original", "surprenant", "poétique", "inquiétant", "ennuyeux", "lent", "prévisible", "confus"]],
  ["Pour nommer mes émotions", ["la joie", "l’enthousiasme", "l’amusement", "la tristesse", "la peur", "l’angoisse", "la colère", "l’étonnement", "le soulagement", "la pitié", "l’admiration", "le dégout"]],
  ["Pour parler de l’histoire", ["l’intrigue", "le personnage principal", "le narrateur", "le cadre (lieu, époque)", "le rebondissement", "le dénouement", "le thème", "le genre"]],
  ["Pour justifier", ["parce que", "car", "en effet", "par exemple", "notamment", "c’est pourquoi", "pourtant", "cependant"]],
  ["Pour commencer", ["Ce livre raconte…", "Ce qui m’a le plus plu, c’est…", "J’ai été surpris quand…", "Ce passage m’a ému parce que…", "Je le conseille à…", "À la place du héros, j’aurais…"]]];
function enteteCarnet(titre, intro){ return `<div class="lec-haut"><button type="button" class="lec-retour" data-car-retour>‹ Mon carnet</button><span class="lec-etat" aria-live="polite"></span></div><h3 class="lec-t">${titre}</h3>${intro ? `<p class="lec-a">${intro}</p>` : ""}`; }
const navCarnet = () => `<div class="lec-nav"><span></span><span class="lec-btns"><button type="button" class="lec-b" data-car-imp>Imprimer cette page</button> <button type="button" class="lec-b plein" data-car-retour>Enregistrer et revenir</button></span></div>`;
function carnetDefis(){
  VUE = {defis: true};
  ZONE.innerHTML = `<div class="lec-ecran large">${enteteCarnet("Mes défis de lecture", "Relève un maximum de défis dans l’année : écris le titre du livre dans la case du défi.")}
    <div class="lec-defis">${DEFIS.map((d, i) => `<label class="lec-defi${CARNET.defis[i] ? " fait" : ""}"><span>Lire ${esc(d)}</span><input class="lec-in" data-car-defi="${i}" value="${esc(CARNET.defis[i] || "")}" placeholder="le titre" list="lec-mes"></label>`).join("")}</div>
    <datalist id="lec-mes">${CARNET.suivi.filter(l => l.titre).map(l => `<option value="${esc(l.titre)}">`).join("")}</datalist>${navCarnet()}</div>`;
}
function carnetBareme(){
  VUE = {bareme: true}; let n = 0;
  ZONE.innerHTML = `<div class="lec-ecran large">${enteteCarnet("Mon barème", "Avant de rendre ton carnet, évalue-le toi-même : ton professeur utilisera la même grille.")}
    ${BAREME.map(([h, L]) => `<h4 class="lec-cat">${h}</h4>${L.map(x => { const i = n++; return `<div class="lec-bar"><span>${esc(typo(x))}</span><div class="lec-seg">${NIVEAUX.map(v => `<button type="button" data-car-bar="${i}" data-v="${v}" aria-pressed="${CARNET.bareme[i] === v}">${v}</button>`).join("")}</div></div>`; }).join("")}`).join("")}${navCarnet()}</div>`;
}
function carnetOutils(){
  VUE = {outils: true};
  ZONE.innerHTML = `<div class="lec-ecran large">${enteteCarnet("Ma boîte à outils", "Des mots pour parler de tes lectures. Imprime la page et garde-la dans ton carnet.")}
    <div class="lec-outils">${OUTILS.map(([h, L]) => `<div><h4 class="lec-cat">${h}</h4><p>${L.map(esc).join(" · ")}</p></div>`).join("")}</div>
    <div class="lec-nav"><span></span><span class="lec-btns"><button type="button" class="lec-b" data-car-imp>Imprimer cette page</button> <button type="button" class="lec-b plein" data-car-retour>Revenir</button></span></div></div>`;
}
const pageCons = () => `<div class="fm-page"><span class="fm-onglet"><i>Carnet</i></span><h1>Comment faire mon carnet ?</h1><div class="fm-cons">${CONSIGNES}</div></div>`;
function pageDefis(){ return `<div class="fm-page"><span class="fm-onglet"><i>Carnet</i></span><h1>Mes défis de lecture</h1><p class="fm-intro">J’écris le titre du livre dans la case du défi relevé.</p>
  <div class="fm-defis">${DEFIS.map((d, i) => `<div><b>Lire ${esc(d)}</b><span>${esc(CARNET.defis[i] || "")}</span></div>`).join("")}</div></div>`; }
function pageBareme(){ let n = 0; return `<div class="fm-page"><span class="fm-onglet"><i>Carnet</i></span><h1>Barème du carnet</h1>
  <table class="fm-grille fm-bar"><thead><tr><th></th>${NIVEAUX.map(v => `<th>${v}</th>`).join("")}</tr></thead><tbody>
  ${BAREME.map(([h, L]) => `<tr class="h"><td colspan="5">${h}</td></tr>` + L.map(x => { const i = n++; return `<tr><td>${esc(typo(x))}</td>${NIVEAUX.map(v => `<td class="c">${CARNET.bareme[i] === v ? "●" : ""}</td>`).join("")}</tr>`; }).join("")).join("")}
  </tbody></table><div class="fm-com"><b>Commentaire et note du professeur</b></div></div>`; }
const pageOutils = () => `<div class="fm-page"><span class="fm-onglet"><i>Carnet</i></span><h1>Des mots pour parler de mes lectures</h1>${OUTILS.map(([h, L]) => `<h2 class="fm-h2">${h}</h2><p class="fm-mots">${L.map(esc).join(" · ")}</p>`).join("")}</div>`;
function pageSuivi(){
  const L2 = CARNET.suivi.filter(l => l.titre), vides = Math.max(0, 18 - L2.length);
  return `<div class="fm-page"><span class="fm-onglet"><i>Carnet</i></span><h1>Mes lectures</h1><table class="fm-grille fm-suivi"><thead><tr><th>Titre</th><th>Auteur</th><th>Genre</th><th>Commencé le</th><th>Fini le</th><th>Mon avis</th></tr></thead><tbody>
    ${L2.map(l => `<tr><td><i>${esc(l.titre)}</i></td><td>${esc(l.auteur || "")}</td><td>${esc(l.genre || "")}</td><td>${dateFr(l.debut)}</td><td>${dateFr(l.fin)}</td><td>${esc(l.avis || "")}</td></tr>`).join("")}${"<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>".repeat(vides)}</tbody></table></div>`;
}
function imprimerCarnet(tout){
  const C = CARNET, S = CARNET_SECTIONS;
  if(!tout){ if(VUE.suivi) return imprimerHtml("Mes lectures", pageSuivi());
    if(VUE.defis) return imprimerHtml("Mes défis de lecture", pageDefis());
    if(VUE.bareme) return imprimerHtml("Barème du carnet", pageBareme());
    if(VUE.outils) return imprimerHtml("Ma boîte à outils", pageOutils());
    return imprimerHtml(VUE.titre, pageCarnet(VUE.def, VUE.obj, VUE.titre, VUE.sup)); }
  imprimerHtml("Mon carnet de lecture", pageCarnet(S.couv, C.couv, C.couv.titre || "Mon carnet de lecture") + pageCons() + pageCarnet(S.portrait, C.portrait, S.portrait.t) + pageSuivi() + pageDefis()
    + C.acts.map(a => pageCarnet(ACTIVITES[a.type], a.d, ACTIVITES[a.type].t, true)).join("") + (Object.keys(C.bilan).length ? pageCarnet(S.bilan, C.bilan, S.bilan.t) : "") + pageBareme() + pageOutils());
}
function carnetClic(b){
  const ds = b.dataset, C = CARNET;
  if(ds.carSec){ if(ds.carSec === "suivi") return carnetSuivi(); if(ds.carSec === "defis") return carnetDefis(); if(ds.carSec === "bareme") return carnetBareme(); if(ds.carSec === "outils") return carnetOutils(); const s = CARNET_SECTIONS[ds.carSec]; return carnetEcran(s, C[ds.carSec], s.t); }
  if("carRetour" in ds){ C.suivi = C.suivi.filter(l => Object.values(l).some(Boolean)); sauver(); return carnetAccueil(); }
  if("carNouv" in ds) return carnetChoix();
  if(ds.carType){ const a = {type: ds.carType, d: {}}; C.acts.unshift(a); sauver(); return carnetEcran(ACTIVITES[a.type], a.d, ACTIVITES[a.type].t, true); }
  if(ds.carAct){ const a = C.acts[+ds.carAct]; return carnetEcran(ACTIVITES[a.type], a.d, ACTIVITES[a.type].t, true); }
  if("carSuppr" in ds){ if(!confirmerTexte(b, "Supprimer cette activité")) return; C.acts = C.acts.filter(a => a.d !== VUE.obj); sauver(); return carnetAccueil(); }
  if(ds.carLivre !== undefined){ D.titre = ds.carLivre; D.auteur = ds.aut; sauver(); return carnetEcran(VUE.def, VUE.obj, VUE.titre, VUE.sup); }
  if("carLigne" in ds){ C.suivi.push({}); sauver(); carnetSuivi(); const l = ZONE.querySelectorAll('[data-c="titre"]'); l[l.length - 1].focus(); return; }
  if(ds.carSx){ C.suivi.splice(+ds.carSx, 1); sauver(); return carnetSuivi(); }
  if(ds.carBar !== undefined){ C.bareme[ds.carBar] = ds.v; b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); sauver(); return; }
  if("carImp" in ds) return imprimerCarnet(false);
  if("carTout" in ds) return imprimerCarnet(true);
  return false;
}
function confirmerTexte(b, t){ if(b.dataset.ok) return true; b.dataset.ok = "1"; b.textContent = "Appuie encore pour confirmer"; setTimeout(() => { if(b.isConnected){ delete b.dataset.ok; b.textContent = t; } }, 4000); return false; }

/* feuille « fiche méthode » : cadre violet, onglet « Méthode », titre Source Sans 3 (modèle « Lire à voix haute », 23/12/2026) */
const FM_CSS = `@font-face{font-family:"Caveat Brush";src:url(/polices/caveat-brush-latin-1e1ef30f8b.woff2) format("woff2")}
@font-face{font-family:"Source Sans 3";font-weight:700;src:url(/polices/source-sans-3-latin-700-normal.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Source Sans 3";font-weight:700;src:url(/polices/source-sans-3-latin-ext-700-normal.woff2) format("woff2");unicode-range:U+0100-02AF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:"Nunito";font-weight:200 1000;src:url(/polices/nunito-latin-ba344451ea.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Nunito";font-weight:200 1000;src:url(/polices/nunito-latin-ext-2c8d792869.woff2) format("woff2");unicode-range:U+0100-02AF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
.fm{--v:#6a4f9c;--v2:#7c64a0;--lav:#ebe4f2;--ink:#373e56;--bleu:#1d5c96;color:var(--ink);font:10.5pt/1.4 "Nunito",system-ui,sans-serif}
.fm *{box-sizing:border-box}
.fm-page{position:relative;width:210mm;height:297mm;padding:4.76mm;background:#fff;overflow:hidden;break-after:page}
.fm-page:last-child{break-after:auto}
.fm-page::before{content:"";position:absolute;inset:4.76mm;border:1.06mm solid var(--v);border-radius:4.6mm;pointer-events:none}
.fm-page>*{margin-left:8.4mm;margin-right:8.4mm}
.fm-onglet{position:absolute;top:4.76mm;right:4.76mm;margin:0!important;width:34.4mm;height:13.4mm;background:var(--v);border-radius:0 4.6mm 0 4mm;color:#fff;display:grid;place-items:center;font:21pt "Caveat Brush",cursive;font-style:normal}
.fm-onglet i{display:inline-block;transform:skewX(-10deg);font-style:normal}
.fm h1{margin-top:12mm;margin-bottom:2mm;font:700 29pt/1.05 "Source Sans 3","Nunito",sans-serif;color:var(--v2);text-shadow:1.05mm 1.05mm 0 #d5c5ea;max-width:150mm}
.fm-intro{background:var(--lav);border-radius:3mm;padding:2.2mm 4mm;margin-top:2mm;margin-bottom:3mm;font-size:10pt}
.fm-id{display:flex;gap:8mm;margin-bottom:3mm;font-size:10pt}.fm-id span{flex:1;border-bottom:1px dotted #9a8fb0;padding-bottom:.6mm;color:var(--bleu)}.fm-id b{color:var(--ink);margin-right:2mm}
.fm-p{margin-top:2.4mm;margin-bottom:0}
.fm-p h2{display:flex;align-items:center;gap:2.5mm;font:800 12pt "Nunito",sans-serif;color:var(--v);margin:0 0 1.2mm}
.fm-n{flex:none;width:7mm;height:7mm;border-radius:50%;background:var(--v);color:#fff;display:grid;place-items:center;font-size:10.5pt}
.fm-tag{background:#7a4d6e;color:#fff;border-radius:999px;padding:.3mm 2.6mm;font-size:8.5pt;letter-spacing:.05em;text-transform:uppercase}
.fm-l{display:flex;gap:2.5mm;align-items:baseline;margin-left:9.5mm;border-bottom:1px solid #ddd5e8;min-height:var(--lh,7.4mm);padding:1.4mm 0 .6mm}
.fm-l.seul{min-height:calc(var(--lh,7.4mm) * 1.6)}
.fm-lab{flex:none;font-weight:700;font-size:9.5pt;color:#5b5f6e}
.fm-v{flex:1;color:var(--bleu);white-space:pre-wrap}
.fm-l.titre .fm-v{font-style:italic}
.fm-l.cit .fm-v{font-style:italic}
.fm-g2{display:grid;grid-template-columns:1fr 1fr;column-gap:6mm}.fm-g3{display:grid;grid-template-columns:1fr 1fr 1fr;column-gap:6mm}
.fm-texte{margin:0 0 0 9.5mm;color:var(--bleu);line-height:1.6;border-left:2px solid var(--lav);padding-left:3mm;white-space:pre-wrap}
.fm-ul{margin:0 0 0 9.5mm;padding-left:4mm;color:var(--bleu)}
.fm-crit{margin-left:9.5mm;margin-bottom:1.6mm}.fm-crit p{margin:0}.fm-crit .fm-l{margin-left:0}
.fm-sens{font-size:8.5pt;font-weight:800;text-transform:uppercase;letter-spacing:.05em;border-radius:999px;padding:0 2mm}.fm-sens.q{background:#e3f0e6;color:#3f7a50}.fm-sens.l{background:#f7e5e5;color:#a4474d}
.fm-defi{background:#f6eef4;border-radius:3mm;padding:2mm 3mm 2.5mm;margin-top:3.5mm}.fm-defi .fm-l{margin-left:2mm}
.fm-verif{margin-top:4mm;background:#f7e5e5;border-radius:3mm;padding:2.5mm 4mm}
.fm-verif h2{font:800 11.5pt "Nunito",sans-serif;color:#a4474d;margin:0 0 1mm}
.fm-verif p{margin:.6mm 0;display:flex;gap:2.5mm;align-items:center}
.fm-case{flex:none;width:4mm;height:4mm;border:1.5px solid #a4474d;border-radius:1mm}
.fm-grille{width:calc(100% - 16.8mm);border-collapse:separate;border-spacing:0;font-size:10pt;margin-top:3mm;border:1px solid #ddd5e8;border-radius:3mm;overflow:hidden}
.fm-grille th{background:var(--lav);color:var(--v);text-align:left;font-weight:800;padding:2mm;font-size:9pt}
.fm-grille th:nth-child(n+3){width:17mm;text-align:center}
.fm-grille td{height:21mm;padding:3mm 2mm;border-top:1px solid #ddd5e8;vertical-align:top}
.fm-grille tr:nth-child(even) td{background:#faf8fc}
.fm-grille td:nth-child(n+3){border-left:1px solid #ddd5e8}
.fm-page:has(.fm-grille){height:297mm}
.fm-livre{font-size:12pt;color:var(--v);margin-top:-1mm;margin-bottom:3mm}
.fm-l.haut{min-height:calc(var(--lh,7.4mm) * 2.2)}
.fm-abc{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(13,auto);grid-auto-flow:column;column-gap:8mm;margin:2mm 8.4mm 3mm}.fm-abc span{border-bottom:1px solid #ddd5e8;padding:1.2mm 0;color:var(--bleu);min-height:7.2mm}.fm-abc b{color:var(--v);display:inline-block;width:6mm}
.fm-dessin{flex:1;min-height:70mm;margin-top:4mm;border:1.5px dashed #b9a9d4;border-radius:4mm;position:relative}.fm-dessin span{position:absolute;top:2mm;left:4mm;font-size:9pt;color:#9a8fb0}
.fm-page:has(.fm-dessin){display:flex;flex-direction:column}
.fm-cons{font-size:10.5pt;line-height:1.45;color:#333;margin:0 8.4mm}.fm-cons h4{color:var(--v);font-size:11.5pt;margin:3.5mm 0 1mm}.fm-cons p,.fm-cons li{margin:0 0 1.2mm}.fm-cons ul{padding-left:5mm;margin:0}
.fm-defis{display:grid;grid-template-columns:repeat(4,1fr);gap:2.5mm;margin:3mm 8.4mm}.fm-defis div{border:1.2px solid #b9a9d4;border-radius:3mm;height:52mm;padding:2.5mm;display:flex;flex-direction:column;gap:2mm;font-size:10pt}.fm-defis b{color:var(--v)}.fm-defis span{color:var(--bleu);font-style:italic}
.fm-bar td{font-size:10pt;padding:1.6mm 2mm;height:auto;vertical-align:middle}.fm-bar td.c{text-align:center;width:17mm;color:var(--v)}.fm-bar th{font-size:9pt;text-align:center}.fm-bar tr.h td{font-weight:700;color:var(--v);background:#f1ecf8}
.fm-com{margin:5mm 8.4mm 0;border:1.2px solid #b9a9d4;border-radius:3mm;height:45mm;padding:2.5mm;font-size:10pt;color:var(--v)}
.fm-h2{font-size:12.5pt;color:var(--v);margin:4mm 8.4mm 1mm}.fm-mots{margin:0 8.4mm;font-size:11pt;line-height:1.6;color:#333}
.fm-suivi td{height:11mm;padding:1mm 2mm;font-size:9.5pt;color:var(--bleu)}.fm-suivi th:nth-child(n+3){width:auto;text-align:left}
@media screen{.fm:not(.imp) .fm-page{height:auto;min-height:0;padding-bottom:12mm;margin:0 auto 6mm;box-shadow:0 2px 14px rgba(0,0,0,.08)}}`;

/* ---------- montage ---------- */
function monter(el, ctx){
  ZONE = el; CTX = ctx || {}; ENCARNET = el.dataset.lecture === "carnet";
  if(!document.getElementById("lec-fm")){ const s = document.createElement("style"); s.id = "lec-fm"; s.textContent = FM_CSS.replace(/url\(\//g, "url(" + ORIG + "/"); document.head.appendChild(s); }
  if(!el.dataset.branche){ el.dataset.branche = "1"; brancher(); }
  accueil(); recuperer().then(() => { if(!MOD || (ENCARNET && !VUE)) accueil(); });
}
window.LECTURE = {monter, M, ajuster};
})();
