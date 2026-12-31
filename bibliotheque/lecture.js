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
let ZONE = null, CTX = {}, MOD = null, ETAPE = 0, D = {}, minuteur = 0, catalogue = null;
const cle = m => "lecture." + m;
const lireLocal = m => { try { return JSON.parse(localStorage.getItem(cle(m)) || "null") || {}; } catch(e){ return {}; } };
function sauver(){
  if(!MOD) return; D.maj = Date.now(); D.etape = ETAPE;
  try { localStorage.setItem(cle(MOD), JSON.stringify(D)); } catch(e){}
  clearTimeout(minuteur); minuteur = setTimeout(envoyer, 1500); etat("…");
}
function etat(t){ const e = ZONE && ZONE.querySelector(".lec-etat"); if(e) e.textContent = t; }
function envoyer(){
  const j = (CTX.compte || {}).jeton;
  if(!j) return etat("Enregistré sur cet appareil");
  fetch(ORIG + "/labo/api/biblio-lecture", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({jeton: j, module: MOD, donnees: D})})
    .then(r => r.ok ? etat("Enregistré dans ton espace") : etat(r.status === 401 ? "Reconnecte-toi pour enregistrer dans ton espace" : "Enregistré sur cet appareil"))
    .catch(() => etat("Hors ligne : enregistré sur cet appareil"));
}
/* au montage : les brouillons du serveur (plus récents) remplacent ceux de l'appareil */
function recuperer(){
  const j = (CTX.compte || {}).jeton; if(!j) return Promise.resolve();
  return fetch(ORIG + "/labo/api/biblio-lecture", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({jeton: j})})
    .then(r => r.ok ? r.json() : {}).then(r => { const L = r.lecture || {};
      Object.keys(M).forEach(m => { const s = L[m]; if(s && (s.maj || 0) > (lireLocal(m).maj || 0)) try { localStorage.setItem(cle(m), JSON.stringify(s)); } catch(e){} }); })
    .catch(() => {});
}
function chargerCatalogue(){
  if(!catalogue) catalogue = fetch(ORIG + "/bibliotheque/catalogue.json").then(r => r.json()).catch(() => []);
  return catalogue;
}
const sansAccent = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/* ---------- écrans ---------- */
function accueil(){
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
    if(M[MOD].motscles && mots(v) > 15) t = "Des mots-clés, pas des phrases entières : le jour J, ta feuille sert seulement à te rappeler.";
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
function imprimer(){
  const css = FM_CSS.replace(/url\(\//g, "url(" + (ORIG || location.origin) + "/");
  const f = document.createElement("iframe"); f.style.cssText = "position:fixed;width:0;height:0;border:0;right:0;bottom:0"; f.setAttribute("aria-hidden", "true");
  f.srcdoc = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(M[MOD].feuille)}${D.titre ? " · " + esc(D.titre) : ""}</title><style>${css}@page{size:A4;margin:0}body{margin:0}</style></head><body><div class="fm imp">${feuille(MOD)}</div></body></html>`;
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
    if(!el.dataset.k) return;
    if(el.dataset.s){ const o = D[el.dataset.k] = Object.assign({jug: true}, D[el.dataset.k]); o[el.dataset.s] = el.value; }
    else D[el.dataset.k] = el.value;
    sauver(); alertes();
  });
  ZONE.addEventListener("change", e => { const el = e.target;
    if(el.matches("[data-lec-crit]")){ const o = D[el.dataset.lecCrit] = Object.assign({}, D[el.dataset.lecCrit]); o.jug = el.checked; el.closest(".lec-crit").classList.toggle("actif", el.checked); sauver(); } });
  ZONE.addEventListener("click", e => {
    const b = e.target.closest("button, li[data-i]"); if(!b) return;
    const ds = b.dataset;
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
    else if(ds.lecSeg){ D[ds.lecSeg] = ds.v; b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); sauver(); }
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
  sauver(); etape();
}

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
@media screen{.fm:not(.imp) .fm-page{height:auto;min-height:0;padding-bottom:12mm;margin:0 auto 6mm;box-shadow:0 2px 14px rgba(0,0,0,.08)}}`;

/* ---------- montage ---------- */
function monter(el, ctx){
  ZONE = el; CTX = ctx || {};
  if(!document.getElementById("lec-fm")){ const s = document.createElement("style"); s.id = "lec-fm"; s.textContent = FM_CSS.replace(/url\(\//g, "url(" + ORIG + "/"); document.head.appendChild(s); }
  if(!el.dataset.branche){ el.dataset.branche = "1"; brancher(); }
  accueil(); recuperer().then(() => { if(!MOD) accueil(); });
}
window.LECTURE = {monter, M, ajuster};
})();
