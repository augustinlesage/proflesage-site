/* Bibliothèque de la classe (Augustin, 15/12/2026), d'après la maquette « bibliotheque-classe ».
   Monté par la page d'accueil (index.html, preparerContenu) dans <div data-biblio> de la page « Lecture › Bibliothèque de la classe ».
   - Visiteur et élève : catalogue (Grille ou Liste), cartouches « Emprunté » / « Perdu » calculés par le serveur.
   - Élève connecté : rappel de ses retards + lien vers « Mes lectures » (espace personnel du Laboratoire).
   - Enseignant (mot de passe de l'espace professeur, sessionStorage labo.prof) : exemplaires, prêts, retours, états, jeux, ajout par ISBN.
   - Mots-clés (18/12/2026) : filtre « Mot-clé » pour tous, colonne « Mots-clés » en liste ; l'enseignant les modifie titre par titre,
     sur tous les titres affichés d'un coup, ou les renomme et les supprime partout (« Gérer les mots-clés »).
   - Rangement (18/12/2026, « étagères par genre + une gommette par niveau de lecture ») : chaque titre a une étagère (genre, cote « R WOL »)
     et un niveau ; filtres pour tous ; impression des étiquettes de dos, des pancartes, de la légende et du catalogue à cocher.
     Le soir, Augustin : couleurs « trop discriminantes : le rouge va faire peur » → pictogrammes noirs sans couleur (plume, boussole, montagne),
     et étiquettes « trop grosses pour des tranches de poche » → mini-étiquettes Avery 3666 (38 × 21,2 mm, 65 par feuille), collées dans la hauteur. */
/*
   Serveur : /labo/api (labo/api/biblio.php). Toutes les règles (unicité, dates, droits) y sont vérifiées. */
(function(){
"use strict";
if(window.BIBLIO) return;
const SITE = "https://proflesage.fr";
const SUR_SITE = location.hostname.endsWith("proflesage.fr");
const ORIG = SUR_SITE ? "" : SITE;
const API = ORIG + "/labo/api";
const NB = " ";
const canon = t => String(t ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const correspond = (q, champs) => { const s = canon(champs.join(" ")); return canon(q).split(" ").every(p => s.includes(p)); };
const dateFr = iso => iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : "";
const plusJours = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const joursEntre = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);
const actif = p => !p.rendu && !p.perdu;
const ETATS = {available: "Disponible", lost: "Perdu", damaged: "Abimé", replaced: "Remplacé"};
const aProbleme = x => x.etat === "lost" || x.etat === "damaged";
const nomClasse = n => { const m = /^\s*([3-6])\s*(?:e|è|ème|eme|ᵉ)\s*[-_.\s]?\s*([0-9A-Za-zÀ-ÿ]+)\s*$/i.exec(String(n || "")); return m ? m[1] + "ᵉ\u00a0" + (/^[a-zà-ÿ]+$/i.test(m[2]) ? m[2].toUpperCase() : m[2]) : String(n || ""); };
const pluriel = (n, s, p) => n + " " + (n > 1 ? (p || s + "s") : s);
/* étagères par genre (liste d'Augustin, 18/12/2026) ; Nouvelles → Histoires courtes, Récits de vie et Livres-jeux → Romans */
const ETAGERES = [["R", "Aventures"], ["RP", "Romans policiers"], ["RC", "Romans de chevalerie"], ["F", "Fantastique"], ["H", "Horreur"], ["SF", "Fantasy, science-fiction, dystopie"],
  ["C", "Contes"], ["AM", "Antiquité et mythes"], ["HC", "Histoires courtes"], ["T", "Théâtre"], ["P", "Poésie"], ["BD", "Bandes dessinées"], ["DOC", "Documentaires"], ["A", "Albums"], ["M", "Mangas"]];
const ANCIENNES_ET = {N: "HC", RV: "R", LJ: "R", FH: "F"};   /* 18/12/2026 soir : FH séparée en F Fantastique et H Horreur */
/* visuels des pancartes : titres illustrés du Canva d'Augustin « La roulothèque | Signalétique » (18/12/2026), dans /bibliotheque/pancartes/ ;
   une étagère sans visuel (Albums) garde son nom en toutes lettres */
const VISUELS_ET = {R: ["aventures"], RP: ["policiers"], RC: ["chevalerie"], F: ["fantastique"], H: ["horreur"], SF: ["science-fiction"], C: ["contes"], AM: ["antiquite-mythes"],
  HC: ["histoires-courtes"], T: ["theatre"], P: ["poesie"], BD: ["bandes-dessinees"], DOC: ["documentaires"], M: ["mangas"]};
/* largeur imprimée (mm) de chaque visuel : hauteur des minuscules identique partout (12 mm), pour que les lettres aient la même taille sur toutes les pancartes (Augustin, 19/12/2026) */
const LARG_VIS = {"aventures": 152.4, "chevalerie": 164.2, "policiers": 174.1, "poesie": 108.8, "theatre": 111.9, "contes": 96.0, "antiquite-mythes": 260.0, "histoires-courtes": 242.8, "science-fiction": 201.9, "horreur": 196.2, "fantastique": 178.5, "bandes-dessinees": 260.6, "documentaires": 214.2, "mangas": 154.9};
const NOM_ET = Object.fromEntries(ETAGERES);
/* pictogrammes (tracés Lucide, licence ISC) sur une pastille pastel neutre (bleu ciel, sable, lavande : aucun ordre de gravité), 18/12/2026 */
const NIVEAUX = {
  1: {nom: "Lecture simple", gom: "plume", fond: "#d6e6f5", svg: '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><path d="M16 8 2 22"/><path d="M17.5 15H9"/>'},
  2: {nom: "Lecture courante", gom: "boussole", fond: "#f1e6cc", svg: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z"/>'},
  3: {nom: "Lecture exigeante", gom: "montagne", fond: "#e3dcf1", svg: '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>'}};
/* modèles de planches A4 (mesures des gabarits Label Planet, compatibles Avery), 18/12/2026 : w × h = étiquette, cols × rows, marges haut/gauche, pas horizontal/vertical (mm) */
const MODELES = [
  {id: "tp", nom: "Très petit", ref: "Avery L7658", w: 25.4, h: 10, cols: 7, rows: 27, top: 13.5, left: 8.6, px: 27.9, py: 10},
  {id: "p", nom: "Petit", ref: "Avery L7656", w: 46, h: 11.1, cols: 4, rows: 21, top: 15.95, left: 5.95, px: 50.7, py: 12.7},
  {id: "m", nom: "Moyen", ref: "Avery 3666 / L7651", w: 38.1, h: 21.2, cols: 5, rows: 13, top: 10.7, left: 4.75, px: 40.6, py: 21.2},
  {id: "g", nom: "Grand", ref: "Avery 3657", w: 48.5, h: 25.4, cols: 4, rows: 10, top: 21.5, left: 8, px: 48.5, py: 25.4},
  {id: "tg", nom: "Très grand", ref: "Avery L7160", w: 63.5, h: 38.1, cols: 3, rows: 7, top: 15.15, left: 7.25, px: 66, py: 38.1}];
const mm = v => String(+v.toFixed(2)).replace(".", ",");
const nomModele = m => `${m.nom} · ${mm(m.w)} × ${mm(m.h)} mm, ${m.cols * m.rows} par feuille (${m.ref})`;
const achatModele = m => "https://www.amazon.fr/s?k=" + encodeURIComponent(m.ref.split(" / ")[0] + " étiquettes " + mm(m.w) + " x " + mm(m.h) + " mm");
const picto = n => `<svg viewBox="-6 -6 36 36" aria-hidden="true"><circle cx="12" cy="12" r="17.5" fill="${NIVEAUX[n].fond}"/><g fill="none" stroke="#3a3f4a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${NIVEAUX[n].svg}</g></svg>`;
/* trois lettres de l'auteur pour la cote (nom du premier auteur, sinon début du titre sans article) */
function lettresAuteur(b){
  const a = String(b.author || "").split(/\s+et\s+|[,;&]/)[0].trim().split(/\s+/).filter(w => w && !/^(aîné|fils|père|jeune|jr\.?)$/i.test(w));
  let n = a.length ? a[a.length - 1] : String(b.title || "").replace(/^(les?|la|l’|l'|une?|des)\s*/i, "");
  return n.normalize("NFD").replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase();
}

function el(tag, txt, cls){ const e = document.createElement(tag); if(txt != null && txt !== "") e.textContent = txt; if(cls) e.className = cls; return e; }
function bouton(txt, fn, cls){ const b = el("button", txt, cls); b.type = "button"; b.addEventListener("click", fn); return b; }
function lireLS(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } }
function mdpProf(){ try { return sessionStorage.getItem("labo.prof") || ""; } catch(e){ return ""; } }

/* ---------- ISBN ---------- */
function cleIsbn(b){ let t = 0; for(let i = 0; i < 12; i++) t += +b[i] * (i % 2 ? 3 : 1); return (10 - t % 10) % 10; }
function isbnNorm(v){
  const c = String(v ?? "").replace(/[\s-]/g, "").toUpperCase();
  if(/^\d{9}[\dX]$/.test(c)){
    const s = [...c].reduce((t, d, i) => t + (d === "X" ? 10 : +d) * (10 - i), 0);
    if(s % 11) return ""; const b = "978" + c.slice(0, 9); return b + cleIsbn(b);
  }
  return /^97[89]\d{10}$/.test(c) && +c[12] === cleIsbn(c.slice(0, 12)) ? c : "";
}
const httpsOk = v => { try { const u = new URL(v); return u.protocol === "https:" && !u.username && !u.password ? u.href : ""; } catch(e){ return ""; } };

async function appel(action, corps, prof){
  const h = {"content-type": "application/json"}; if(prof) h["x-prof"] = mdpProf();
  const r = await fetch(API + "/" + (prof ? "prof/" : "") + action, {method: "POST", headers: h, body: JSON.stringify(corps || {})});
  let d = null; try { d = await r.json(); } catch(e){}
  if(!r.ok){ const err = new Error((d && d.erreur) || "Le serveur ne répond pas. Réessaie dans un instant."); err.status = r.status; throw err; }
  return d;
}

function monter(racine){
  if(!racine || racine.dataset.monte) return; racine.dataset.monte = "1";
  let role = mdpProf() ? "prof" : (lireLS("labo.compte") || {}).jeton ? "eleve" : "public";
  let base = [], ajouts = [], etats = {}, motsPublics = {}, rangPublic = {etageres: {}, niveaux: {}}, S = null, affiches = [];  /* S : état complet, enseignant seulement */
  let vue = "catalogue", dispo = "grille", limite = 30, action = null, mesPrets = null;
  const parId = new Map();

  racine.innerHTML = `
<div class="bib-annonce" id="bib-annonce" role="status" hidden></div>
<nav class="onglets bib-vues" aria-label="Bibliothèque" hidden>
  <button type="button" data-v="catalogue" aria-current="page">Catalogue</button>
  <button type="button" data-v="jeux">Jeux</button>
  <button type="button" data-v="encours">Prêts en cours <span class="bib-nb" id="bib-nb-encours"></span></button>
  <button type="button" data-v="retards">Retards <span class="bib-nb alerte" id="bib-nb-retards"></span></button>
  <button type="button" data-v="historique">Historique</button>
</nav>
<p class="bib-note" id="bib-note" role="status" hidden></p>
<div class="bib-tete">
  <h3 id="bib-titre">Catalogue</h3>
  <details class="bib-menu bib-imp" id="bib-imp-b" hidden><summary class="bib-b">Imprimer<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
    <div class="bib-menu-l"><button type="button" id="bib-imp-et">Imprimer les étiquettes</button><button type="button" id="bib-imp-cat">Imprimer le catalogue</button></div></details>
  <button type="button" class="bib-b" id="bib-mots-b" hidden>Ranger et mots-clés</button>
  <button type="button" class="bib-b principal" id="bib-ajout-livre" hidden>Ajouter un ouvrage</button>
  <button type="button" class="bib-b principal" id="bib-ajout-jeu" hidden>Ajouter un jeu</button>
</div>
<div class="bib-filtres">
<div class="bib-rangee">
  <label class="bib-q"><span id="bib-q-l">Titre, auteur, éditeur, série, mot-clé ou ISBN</span><input type="search" id="bib-q" autocomplete="off"></label>
  <div class="onglets bib-dispo" role="group" aria-label="Affichage" id="bib-affichage">
    <button type="button" data-d="grille" aria-pressed="true">Grille</button><button type="button" data-d="liste" aria-pressed="false">Liste</button>
  </div>
</div>
<div class="bib-rangee">
  <label id="bib-f-et"><span>Étagère</span><select id="bib-et"><option value="">Toutes les étagères</option>${ETAGERES.map(([k, n]) => `<option value="${k}">${n} (${k})</option>`).join("")}</select></label>
  <label id="bib-f-niv"><span>Niveau de lecture</span><select id="bib-niv"><option value="">Tous les niveaux</option>${Object.entries(NIVEAUX).map(([k, n]) => `<option value="${k}">${n.nom} · ${n.gom}</option>`).join("")}</select></label>
  <label id="bib-f-mot"><span>Mot-clé</span><select id="bib-mot"><option value="">Tous les mots-clés</option></select></label>
  <label id="bib-f-dispo" hidden><span>Disponibilité</span><select id="bib-dispo"><option value="">Tous les titres</option><option value="classe">Titres de la classe</option><option value="libre">Au moins un exemplaire disponible</option><option value="racheter">À racheter · perdu ou abimé</option></select></label>
  <label id="bib-f-classe" hidden><span>Classe</span><select id="bib-classe"><option value="">Toutes les classes</option></select></label>
</div>
</div>
<p class="bib-compte" id="bib-compte" aria-live="polite"></p>
<div id="bib-res"></div>
<button type="button" class="bib-b bib-plus" id="bib-plus" hidden>Afficher plus de titres</button>
<div class="bib-sauve" id="bib-sauve" hidden><span>Base de la bibliothèque${NB}:</span>
  <button type="button" class="bib-b" id="bib-export">Exporter</button><button type="button" class="bib-b" id="bib-import">Importer</button>
  <input type="file" id="bib-import-f" accept=".json,application/json" hidden></div>
<p class="bib-credit">Catalogue tiré de <a href="/lire/#livres">Lire au collège</a>, par Benjamin Martin · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a></p>
<dialog class="bib-dlg" id="bib-dlg" aria-labelledby="bib-dlg-t"><form id="bib-form" method="dialog">
  <h3 id="bib-dlg-t"></h3><p class="bib-dlg-sujet" id="bib-dlg-sujet"></p><div class="bib-champs" id="bib-champs"></div>
  <p class="bib-err" id="bib-err" role="alert" hidden></p>
  <div class="bib-actions"><button type="button" class="bib-b" id="bib-annuler">Annuler</button><button type="submit" class="bib-b principal" id="bib-ok"></button></div>
</form></dialog>
<dialog class="bib-dlg" id="bib-dlg-import" aria-labelledby="bib-imp-t"><form method="dialog" id="bib-imp-form">
  <h3 id="bib-imp-t">Importer une base</h3><div id="bib-imp-resume"></div>
  <p class="bib-err" id="bib-imp-err" role="alert" hidden></p>
  <div class="bib-actions"><button type="button" class="bib-b" id="bib-imp-non">Annuler</button><button type="submit" class="bib-b principal" id="bib-imp-oui">Remplacer la base</button></div>
</form></dialog>
<dialog class="bib-dlg large" id="bib-dlg-mots" aria-labelledby="bib-dm-t">
  <h3 id="bib-dm-t">Ranger et mots-clés</h3>
  <form id="bib-lot-f" class="bib-lot">
    <h4 id="bib-lot-t"></h4>
    <p class="bib-muet" id="bib-lot-n"></p>
    <div class="bib-ligne"><label><span>Mot-clé</span><input id="bib-lot-mot" maxlength="40" autocomplete="off" list="bib-mots-l" required></label>
      <button type="submit" class="bib-b principal" data-retirer="">Ajouter</button><button type="submit" class="bib-b" data-retirer="1">Retirer</button></div>
    <datalist id="bib-mots-l"></datalist>
    <div class="bib-ligne bib-ranger"><label><span>Étagère</span><select id="bib-lot-et"><option value="">Inchangée</option>${ETAGERES.map(([k, n]) => `<option value="${k}">${n} (${k})</option>`).join("")}</select></label>
      <label><span>Niveau de lecture</span><select id="bib-lot-niv"><option value="">Inchangé</option>${Object.entries(NIVEAUX).map(([k, n]) => `<option value="${k}">${n.nom} · ${n.gom}</option>`).join("")}</select></label>
      <button type="button" class="bib-b principal" id="bib-lot-ranger">Ranger</button></div>
    <p class="bib-mots-msg" id="bib-mots-msg" role="status" hidden></p>
  </form>
  <h4 class="bib-mots-t">Tous les mots-clés</h4>
  <div id="bib-mots-tab"></div>
  <p class="bib-err" id="bib-mots-err" role="alert" hidden></p>
  <div class="bib-actions"><button type="button" class="bib-b" id="bib-mots-fermer">Fermer</button></div>
</dialog>
<dialog class="bib-dlg large" id="bib-dlg-pr" aria-labelledby="bib-pr-t"><form id="bib-pr-f" method="dialog">
  <h3 id="bib-pr-t">Imprimer les étiquettes</h3>
  <fieldset class="bib-imp-g"><legend>Étiquettes de dos : cote et pictogramme du niveau</legend>
    <label class="bib-pr-mod"><span>Modèle de planche A4</span><select id="bib-pr-mod" name="modele">${MODELES.map(m => `<option value="${m.id}"${m.id === "m" ? " selected" : ""}>${nomModele(m)}</option>`).join("")}</select></label>
    <label class="bib-case"><input type="radio" name="etiq" value="exemplaires"><span id="bib-pr-ex"></span></label>
    <label class="bib-case"><input type="radio" name="etiq" value="affiches"><span id="bib-pr-af"></span></label>
    <label class="bib-case"><input type="radio" name="etiq" value=""><span>Aucune</span></label></fieldset>
  <label class="bib-case"><input type="checkbox" name="pan" value="1" checked><span>Une pancarte par étagère</span></label>
  <label class="bib-case"><input type="checkbox" name="leg" value="1" checked><span>La légende des pictogrammes</span></label>
  <p class="bib-pr-achat"><a class="bib-b" id="bib-pr-acheter" href="#" target="_blank" rel="noopener noreferrer">Acheter les planches d’étiquettes</a>
    <span><span id="bib-pr-ref"></span> ou compatible. Imprimez en taille réelle (100&nbsp;%), sans mise à l’échelle, puis collez chaque étiquette dans la hauteur de la tranche, cote lisible livre debout.</span></p>
  <div class="bib-actions"><button type="button" class="bib-b" id="bib-pr-non">Annuler</button><button type="submit" class="bib-b principal">Imprimer</button></div>
</form></dialog>
<dialog class="bib-dlg large" id="bib-dlg-livre" aria-labelledby="bib-dl-t">
  <h3 id="bib-dl-t">Ajouter un ouvrage</h3>
  <form id="bib-isbn-f" class="bib-ligne">
    <label><span>ISBN</span><input id="bib-isbn" type="text" inputmode="numeric" placeholder="ISBN à 10 ou 13 caractères"></label>
    <button type="submit" class="bib-b principal" id="bib-isbn-b">Rechercher la notice</button>
    <button type="button" class="bib-b" id="bib-manuel">Saisir manuellement</button>
  </form>
  <p class="bib-etat" id="bib-isbn-etat" role="status"></p>
  <form id="bib-livre-f" hidden>
    <div class="bib-livre-g"><img id="bib-apercu" alt="" hidden>
    <div class="bib-champs">
      <label><span>Titre</span><input name="title" required maxlength="300"></label>
      <label><span>ISBN (facultatif)</span><input name="isbn" type="text"></label>
      <label><span>Auteur(s)</span><input name="author" maxlength="240"></label>
      <label><span>Éditeur</span><input name="publisher" maxlength="160"></label>
      <div class="bib-deux"><label><span>Année d’édition</span><input name="year" type="number" min="1" max="9999" step="1"></label><label><span>Pages</span><input name="pages" type="number" min="1" step="1"></label></div>
      <label><span>Série</span><input name="series" maxlength="160"></label>
      <div class="bib-deux"><label><span>Étagère</span><select name="shelf">${ETAGERES.map(([k, n]) => `<option value="${k}">${n} (${k})</option>`).join("")}</select></label><label><span>Niveau de lecture</span><select name="level">${Object.entries(NIVEAUX).map(([k, n]) => `<option value="${k}"${k === "2" ? " selected" : ""}>${n.nom}</option>`).join("")}</select></label></div>
      <label><span>Mots-clés, séparés par des virgules</span><input name="keywords" maxlength="400" placeholder="Par exemple Molière, Théâtre"></label>
      <label><span>Adresse https de la couverture</span><input name="cover" type="url" maxlength="1000"></label>
      <label><span>Ou importer une couverture</span><input id="bib-fichier" type="file" accept="image/jpeg,image/png,image/webp"></label>
      <a href="https://www.chasse-aux-livres.fr/recherche-par-isbn" target="_blank" rel="noopener noreferrer" id="bib-chasse">Chercher la couverture sur Chasse aux livres</a>
    </div></div>
    <div class="bib-actions"><button type="submit" class="bib-b principal">Ajouter au catalogue</button></div>
  </form>
  <div class="bib-actions"><button type="button" class="bib-b" id="bib-fermer">Fermer</button></div>
</dialog>`;
  const $ = id => racine.querySelector("#" + id);
  const annonce = (t, alerte) => { const n = $("bib-note"); n.textContent = t || ""; n.hidden = !t; n.classList.toggle("alerte", !!alerte); };

  /* ---------- données ---------- */
  const tousLivres = () => base.concat(S ? S.livres : ajouts);
  const cleMot = m => canon(m);
  function mots(b){ const K = (S ? S.keywords : motsPublics) || {}; return Object.prototype.hasOwnProperty.call(K, b.id) ? K[b.id] || [] : b.keywords || []; }
  const aCle = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  function etagere(b){ const E = (S || rangPublic).etageres; let v = aCle(E, b.id) ? E[b.id] : b.shelf; v = ANCIENNES_ET[v] || v; return NOM_ET[v] ? v : "R"; }
  function niveau(b){ const N = (S || rangPublic).niveaux; const v = aCle(N, b.id) ? +N[b.id] : +b.level; return NIVEAUX[v] ? v : 2; }
  const cote = b => (etagere(b) + " " + lettresAuteur(b)).trim();
  function gommette(n, cls){ const g = el("span", null, "bib-gom" + (cls ? " " + cls : "")); g.innerHTML = picto(n); g.title = NIVEAUX[n].nom + " · " + NIVEAUX[n].gom; g.setAttribute("role", "img"); g.setAttribute("aria-label", g.title); return g; }
  function rangement(b){ const p = el("p", null, "bib-rang"); p.append(gommette(niveau(b)), el("span", cote(b), "bib-cote")); p.title = NOM_ET[etagere(b)] + " · " + NIVEAUX[niveau(b)].nom; return p; }
  /* tous les mots-clés, avec le nombre de titres : [{nom, cle, n}] triés */
  function tousMots(){
    const M = new Map();
    tousLivres().forEach(b => mots(b).forEach(m => { const k = cleMot(m); if(!k) return; const x = M.get(k); if(x) x.n++; else M.set(k, {nom: m, cle: k, n: 1}); }));
    return [...M.values()].sort((a, b) => a.nom.localeCompare(b.nom, "fr", {sensitivity: "base"}));
  }
  function preparerMots(){
    const sel = $("bib-mot"), v = sel.value, L = tousMots();
    sel.replaceChildren(new Option("Tous les mots-clés", ""), ...L.map(m => new Option(m.nom + " (" + m.n + ")", m.cle)));
    if(role === "prof") sel.add(new Option("Sans mot-clé", "-"));
    sel.value = [...sel.options].some(o => o.value === v) ? v : "";
    $("bib-f-mot").hidden = vue !== "catalogue" || !L.length;
    $("bib-mots-l").replaceChildren(...L.map(m => new Option(m.nom)));
  }
  function indexer(){ parId.clear(); tousLivres().forEach(b => parId.set(b.id, b)); if(S) S.jeux.forEach(g => parId.set(g.id, Object.assign({jeu: true}, g))); }
  function stock(id){
    const tous = S.exemplaires.filter(x => x.livre === id && x.etat !== "replaced");
    const occ = new Set(S.prets.filter(actif).map(p => p.ex));
    return {tous, occ, libres: tous.filter(x => x.etat === "available" && !occ.has(x.id)), pb: tous.filter(aProbleme)};
  }
  function etiquettes(id){
    if(!S) return etats[id] || [];
    const s = stock(id); if(!s.tous.length || s.libres.length) return [];
    const L = []; if(s.tous.length > s.pb.length) L.push("loaned"); if(s.pb.some(x => x.etat === "lost")) L.push("lost"); if(!L.length && s.pb.length) L.push("unavailable");
    return L;
  }
  const NOMS_ET = {loaned: "Emprunté", lost: "Perdu", unavailable: "Indisponible"};
  function statut(id){
    if(role !== "prof") return etiquettes(id).map(k => NOMS_ET[k]).join(" · ");
    const s = stock(id); if(!s.tous.length) return "Aucun exemplaire";
    const perdus = s.pb.filter(x => x.etat === "lost").length, abimes = s.pb.length - perdus;
    return [s.libres.length + " / " + s.tous.length + " disponible" + (s.libres.length > 1 ? "s" : ""), perdus ? pluriel(perdus, "perdu") : "", abimes ? pluriel(abimes, "abimé") : ""].filter(Boolean).join(" · ");
  }

  async function charger(){
    try {
      const r = await fetch(ORIG + "/bibliotheque/catalogue.json?v=7"); base = await r.json();
    } catch(e){ annonce("Le catalogue ne s’est pas chargé. Recharge la page.", true); return; }
    if(role === "prof"){
      try { S = await appel("biblio", {}, true); }
      catch(e){ S = null; role = "public"; annonce(e.status === 403 ? "Session enseignant expirée : reconnectez-vous dans l’espace professeur pour gérer les prêts." : e.message, true); }
    }
    if(role !== "prof"){
      try { const d = await appel("biblio-catalogue", {}); ajouts = d.ajouts || []; etats = d.etats || {}; motsPublics = d.keywords || {}; rangPublic = {etageres: d.etageres || {}, niveaux: d.niveaux || {}}; } catch(e){}
    }
    if(role === "eleve") rappelEleve();
    indexer(); preparerProf(); preparerMots(); afficher();
  }
  async function rappelEleve(){
    const c = lireLS("labo.compte") || {};
    try { mesPrets = await appel("biblio-mes", {jeton: c.jeton}); } catch(e){ return; }
    const r = mesPrets.prets.filter(p => p.retard > 0), z = $("bib-annonce");
    const encours = mesPrets.prets.filter(actif).length;
    z.replaceChildren();
    if(r.length){
      z.classList.add("alerte");
      z.append(el("strong", r.some(p => p.jeu) ? "Emprunts à rendre" : (r.length > 1 ? "Livres à rendre" : "Livre à rendre")));
      r.forEach(p => z.append(el("p", p.titre + " · retour prévu le " + dateFr(p.echeance) + " (" + pluriel(p.retard, "jour") + " de retard)")));
    } else if(encours) z.append(el("p", "Tu as " + pluriel(encours, "emprunt") + " en cours."));
    else return;
    const a = el("a", "Voir mes lectures"); a.href = "/labo/#lectures"; z.append(a); z.hidden = false;
  }

  /* ---------- en-tête enseignant ---------- */
  function preparerProf(){
    const prof = role === "prof";
    racine.querySelector(".bib-vues").hidden = !prof;
    $("bib-sauve").hidden = !prof;
    if(!prof) return;
    const cls = [...new Set(S.eleves.map(e => e.classe).concat(S.prets.map(p => p.classe)).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr", {numeric: true}));
    const sel = $("bib-classe"), v = sel.value;
    sel.replaceChildren(new Option("Toutes les classes", ""), ...cls.map(c => new Option(nomClasse(c), c))); sel.value = v;
  }
  const aujourdhui = () => S ? S.aujourdhui : new Date().toISOString().slice(0, 10);
  const enRetard = p => actif(p) && p.echeance < aujourdhui();

  /* ---------- rendus ---------- */
  function couverture(b){
    const c = el(b.url ? "a" : "div", null, "bib-couv");
    if(b.url){ c.href = b.url; c.setAttribute("aria-label", "Ouvrir la fiche de " + b.title); }
    if(b.jeu){ c.append(el("span", "Jeu", "bib-couv-jeu")); return c; }
    if(!b.cover){ c.append(el("span", "Couverture indisponible", "bib-couv-vide")); return c; }
    const i = el("img"); i.src = /^\//.test(b.cover) ? ORIG + b.cover : b.cover; i.alt = ""; i.loading = "lazy";
    i.addEventListener("error", () => { c.replaceChildren(el("span", "Couverture indisponible", "bib-couv-vide")); });
    c.append(i); return c;
  }
  function actionsStock(b){
    const s = stock(b.id), z = el("div", null, "bib-double");
    const p = bouton("Prêter", () => ouvrir("preter", b), "principal"); p.disabled = (b.jeu && !b.pret) || !s.libres.length;
    if(b.jeu && !b.pret) p.title = "Jeu à utiliser sur place";
    const d = el("details", null, "bib-menu"), sm = el("summary"); sm.setAttribute("aria-label", "Autres actions pour " + b.title);
    sm.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    const m = el("div", null, "bib-menu-l");
    const item = (t, f) => m.append(bouton(t, () => { d.open = false; f(); }));
    item("Ajouter un exemplaire", () => ouvrir("exemplaire", b));
    if(!b.jeu) item("Rangement et mots-clés", () => ouvrir("mots", b));
    if(b.jeu) item("Modifier le jeu", () => ouvrir("jeu", b));
    if(s.tous.some(x => !s.occ.has(x.id)) || S.exemplaires.some(x => x.livre === b.id && x.etat === "replaced")) item("État des exemplaires", () => ouvrir("etat", b));
    d.append(sm, m); z.append(p, d);
    return z;
  }
  function carte(b){
    const L = etiquettes(b.id), gris = L.includes("loaned");
    const a = el("article", null, "bib-livre" + (gris ? " emprunte" : ""));
    const det = el("div", null, "bib-det"); det.append(el("h4", b.title), el("p", b.author || ""));
    if(!b.jeu) det.append(rangement(b));
    if(!b.jeu && mots(b).length) det.append(etiquettesMots(b));
    if(role === "prof"){ det.append(el("p", statut(b.id), "bib-stock")); det.append(actionsStock(b)); }
    a.append(couverture(b), det);
    if(L.length){ const c = el("div", null, "bib-cartouches"); L.forEach(k => c.append(el("span", NOMS_ET[k], "bib-cartouche " + k))); a.append(c); }
    return a;
  }
  function etiquettesMots(b){
    const z = el("div", null, "bib-mots");
    mots(b).forEach(m => { const x = bouton(m, () => filtrerMot(m), "bib-mot"); x.title = "Afficher les titres « " + m + " »"; z.append(x); });
    return z;
  }
  function filtrerMot(m){ $("bib-mot").value = cleMot(m); $("bib-q").value = ""; limite = 30; afficher(); $("bib-mot").scrollIntoView({block: "nearest"}); }
  function tableau(liste, jeux){
    const z = el("div", null, "bib-tab-z"); z.tabIndex = 0; z.setAttribute("role", "region"); z.setAttribute("aria-label", jeux ? "Inventaire des jeux" : "Tableau du catalogue");
    const t = el("table", null, "bib-tab"), tr = el("tr");
    const cols = jeux ? ["Jeu", "Type", "Joueurs", "Emplacement", "Disponibilité"] : ["Titre", "Auteur", "Rangement", "Mots-clés", "Éditeur", "Année d’édition", "Pages", "ISBN", "Série", "Disponibilité"];
    if(role === "prof") cols.push("Actions");
    cols.forEach(c => { const th = el("th", c); th.scope = "col"; tr.append(th); });
    const th = el("thead"); th.append(tr); const tb = el("tbody");
    liste.forEach(b => {
      const r = el("tr", null, etiquettes(b.id).includes("loaned") ? "emprunte" : ""), h = el("th"); h.scope = "row";
      if(b.url){ const a = el("a", b.title); a.href = b.url; h.append(a); } else h.textContent = b.title;
      r.append(h);
      const st = statut(b.id);
      const vals = jeux ? [b.category, b.players, b.location, b.pret ? st : "Sur place" + (st ? " · " + st : "")] : [b.author, "", "", b.publisher, b.year, b.pages, b.isbn, b.series, st];
      vals.forEach((v, i) => {
        const td = el("td", v ? String(v) : (i === vals.length - 1 ? "" : "—")); if(!jeux && i >= 4 && i <= 6) td.className = "nowrap";
        if(!jeux && i === 1){ td.textContent = ""; td.className = "nowrap"; td.append(rangement(b)); }
        if(!jeux && i === 2 && mots(b).length){ td.textContent = ""; td.append(etiquettesMots(b)); }
        r.append(td);
      });
      if(role === "prof"){ const td = el("td"); td.append(actionsStock(b)); r.append(td); }
      tb.append(r);
    });
    t.append(th, tb); z.append(t); return z;
  }
  const livreDe = p => parId.get(p.livre) || {title: "Titre retiré", id: p.livre};
  const codeEx = p => (S.exemplaires.find(x => x.id === p.ex) || {}).code || "—";
  function pret(p){
    const b = livreDe(p), a = el("article", null, "bib-pret"), c = el("div");
    c.append(el("h4", b.title + (b.jeu ? " · jeu" : "")));
    c.append(el("p", p.nom + " · " + nomClasse(p.classe) + " · exemplaire " + codeEx(p)));
    c.append(el("p", "Prêt le " + dateFr(p.sortie) + " · échéance le " + dateFr(p.echeance), "bib-muet"));
    if(enRetard(p)){ const n = joursEntre(p.echeance, aujourdhui()); c.append(el("p", pluriel(n, "jour") + " de retard", "bib-retard")); }
    a.append(couverture(b), c, bouton("Retour ou perte", () => ouvrir("retour", b, p), "bib-b"));
    return a;
  }
  function historique(liste){
    const z = el("div", null, "bib-tab-z"); z.tabIndex = 0; z.setAttribute("role", "region"); z.setAttribute("aria-label", "Historique des prêts");
    const t = el("table", null, "bib-tab bib-hist"), tr = el("tr");
    ["Ouvrage", "Élève", "Classe", "Exemplaire", "Date du prêt", "Échéance", "Retour ou constat", "Statut", "Action"].forEach(c => { const th = el("th", c); th.scope = "col"; tr.append(th); });
    const th = el("thead"); th.append(tr); const tb = el("tbody");
    liste.forEach(p => {
      const b = livreDe(p), r = el("tr"), h = el("th"), o = el("div", null, "bib-hist-o"); h.scope = "row";
      o.append(couverture(b), el("span", b.title + (b.jeu ? " · jeu" : ""))); h.append(o);
      r.append(h, el("td", p.nom), el("td", nomClasse(p.classe), "nowrap"), el("td", codeEx(p), "nowrap"));
      [p.sortie, p.echeance, p.rendu || p.perdu].forEach(d => { const td = el("td", null, "nowrap"); if(d){ const x = el("time", dateFr(d)); x.dateTime = d; td.append(x); } else td.textContent = "—"; r.append(td); });
      let s = "En cours"; if(p.perdu) s = "Perdu"; else if(p.abime) s = "Rendu abimé"; else if(p.rendu) s = "Rendu"; else if(enRetard(p)) s = "En retard · " + joursEntre(p.echeance, aujourdhui()) + NB + "j";
      r.append(el("td", s, p.perdu || enRetard(p) ? "bib-retard" : ""));
      const td = el("td"); if(actif(p)) td.append(bouton("Retour ou perte", () => ouvrir("retour", b, p), "bib-b")); r.append(td);
      tb.append(r);
    });
    t.append(th, tb); z.append(t); return z;
  }

  function afficher(){
    const prof = role === "prof", cat = vue === "catalogue", jeux = vue === "jeux", inv = cat || jeux;
    racine.querySelectorAll(".bib-vues [data-v]").forEach(b => { if(b.dataset.v === vue) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    $("bib-titre").textContent = {catalogue: "Catalogue", jeux: "Jeux", encours: "Prêts en cours", retards: "Retards", historique: "Historique"}[vue];
    $("bib-titre").hidden = !prof;
    $("bib-f-dispo").hidden = !inv || !prof; $("bib-f-classe").hidden = inv || !prof;
    $("bib-affichage").hidden = !cat; $("bib-ajout-livre").hidden = !cat || !prof; $("bib-mots-b").hidden = !cat || !prof; $("bib-imp-b").hidden = !cat || !prof;
    $("bib-f-et").hidden = $("bib-f-niv").hidden = !cat;
    $("bib-f-mot").hidden = !cat || $("bib-mot").options.length < 2 + (prof ? 1 : 0); $("bib-ajout-jeu").hidden = !jeux || !prof;
    $("bib-q-l").textContent = cat ? "Titre, auteur, éditeur, série, mot-clé ou ISBN" : jeux ? "Jeu, type ou emplacement" : "Titre, auteur ou élève";
    if(prof){
      const a = S.prets.filter(actif);
      $("bib-nb-encours").textContent = a.length || ""; const nr = a.filter(enRetard).length; $("bib-nb-retards").textContent = nr || "";
    }
    const q = $("bib-q").value, res = $("bib-res");
    res.className = cat && dispo === "grille" ? "bib-grille" : "";
    let n = 0, noeuds = [];
    if(inv){
      const mode = prof ? $("bib-dispo").value : "";
      const qi = isbnNorm(q) || (/^(?:\d[\s-]*){10,13}$/.test(q) ? q.replace(/\D/g, "") : q);
      let L = jeux ? S.jeux.map(g => parId.get(g.id)).filter(g => correspond(q, [g.title, g.category, g.location]))
                   : tousLivres().filter(b => correspond(qi, [b.title, b.author, b.publisher, b.series, b.isbn].concat(b.isbns || [], mots(b))));
      const mc = cat ? $("bib-mot").value : "";
      if(mc) L = L.filter(b => mc === "-" ? !mots(b).length : mots(b).some(m => cleMot(m) === mc));
      const fe = cat ? $("bib-et").value : "", fn = cat ? +$("bib-niv").value : 0;
      if(fe) L = L.filter(b => etagere(b) === fe);
      if(fn) L = L.filter(b => niveau(b) === fn);
      if(cat) affiches = L;
      if(mode) L = L.filter(b => { const s = stock(b.id); return mode === "classe" ? s.tous.length : mode === "libre" ? s.libres.length : s.pb.length; });
      n = L.length; const page = L.slice(0, limite);
      if(mode === "racheter"){ const tot = L.reduce((t, b) => t + stock(b.id).pb.length, 0); annonce(n ? pluriel(tot, "exemplaire") + " perdu" + (tot > 1 ? "s" : "") + " ou abimé" + (tot > 1 ? "s" : "") + " à racheter." : ""); }
      noeuds = (jeux || dispo === "liste") && page.length ? [tableau(page, jeux)] : page.map(carte);
    } else {
      const cl = $("bib-classe").value;
      let L = (vue === "historique" ? S.prets.slice() : S.prets.filter(actif)).filter(p => (vue !== "retards" || enRetard(p)) && (!cl || p.classe === cl)
        && correspond(q, [livreDe(p).title, livreDe(p).author, p.nom]));
      L.sort((a, b) => vue === "historique" ? (b.sortie + b.id).localeCompare(a.sortie + a.id) : a.echeance.localeCompare(b.echeance));
      n = L.length;
      noeuds = vue === "historique" && L.length ? [historique(L)] : L.map(pret);
    }
    res.replaceChildren(...noeuds);
    const nom = jeux ? ["jeu", "jeux"] : inv ? ["titre", "titres"] : ["prêt", "prêts"];
    $("bib-compte").textContent = n ? n + " " + nom[n > 1 ? 1 : 0] : (jeux ? "Aucun jeu." : inv ? "Aucun titre trouvé." : "Aucun prêt.");
    $("bib-plus").hidden = !inv || n <= limite;
  }

  /* ---------- fenêtres d'action (enseignant) ---------- */
  function champ(nom, lib, ctl, requis = true){ ctl.name = nom; ctl.required = requis; const l = el("label"); l.append(el("span", lib), ctl); return l; }
  function choix(items, vide){ const s = el("select"); if(vide) s.add(new Option(vide, "")); items.forEach(i => { if(i.groupe){ const g = el("optgroup"); g.label = i.groupe; i.items.forEach(x => g.append(new Option(x.label, x.id))); s.append(g); } else s.add(new Option(i.label, i.id)); }); return s; }
  function entree(type, v = ""){ const i = el("input"); i.type = type; i.value = v; return i; }
  function ouvrir(type, b, p){
    if(role !== "prof") return;
    action = {type, b, p};
    const T = {mots: "Enregistrer", preter: "Enregistrer le prêt", exemplaire: "Ajouter un exemplaire", retour: "Clôturer le prêt", etat: "État des exemplaires", jeu: b ? "Modifier le jeu" : "Ajouter un jeu"};
    $("bib-dlg-t").textContent = type === "mots" ? "Rangement et mots-clés" : T[type]; $("bib-ok").textContent = T[type];
    $("bib-dlg-sujet").textContent = b && type !== "jeu" ? [b.title, b.author].filter(Boolean).join(" · ") : ""; $("bib-dlg-sujet").hidden = !b || type === "jeu";
    $("bib-err").hidden = true;
    const F = $("bib-champs"); F.replaceChildren();
    if(type === "jeu"){
      const t = entree("text", b ? b.title : ""); t.maxLength = 180; F.append(champ("title", "Nom du jeu", t));
      [["category", "Type de jeu"], ["players", "Nombre de joueurs"], ["location", "Emplacement dans la salle"]].forEach(([k, l]) => { const c = entree("text", b ? b[k] || "" : ""); c.maxLength = 120; F.append(champ(k, l, c, false)); });
      const c = entree("checkbox", "oui"); c.checked = b ? !!b.pret : true; const l = champ("pret", "Prêt autorisé", c, false); l.className = "bib-case"; F.append(l);
    }
    if(type === "mots"){
      const se = choix(ETAGERES.map(([id, n]) => ({id, label: n + " (" + id + ")"}))), sn = choix(Object.entries(NIVEAUX).map(([id, n]) => ({id, label: n.nom + " · " + n.gom})));
      se.value = etagere(b); sn.value = String(niveau(b));
      const d2 = el("div", null, "bib-deux"); d2.append(champ("etagere", "Étagère", se), champ("niveau", "Niveau de lecture", sn)); F.append(d2);
      const a = new Set(mots(b).map(cleMot)), L = tousMots();
      if(L.length){
        const f = el("fieldset", null, "bib-choix-mots"); f.append(el("legend", "Mots-clés existants"));
        L.forEach(m => { const c = entree("checkbox", m.nom); c.name = "mot"; c.checked = a.has(m.cle); const l = el("label"); l.append(c, el("span", m.nom)); f.append(l); });
        F.append(f);
      }
      const n = entree("text"); n.maxLength = 400; n.placeholder = "Par exemple Molière, Théâtre"; n.autocomplete = "off";
      F.append(champ("nouveaux", "Nouveaux mots-clés, séparés par des virgules", n, false));
    }
    if(type === "exemplaire"){ const c = entree("text"); c.maxLength = 40; c.placeholder = "Par exemple BIB-012"; F.append(champ("code", "Code de l’exemplaire", c)); }
    if(type === "preter"){
      const parCl = {}; S.eleves.forEach(e => (parCl[e.classe] = parCl[e.classe] || []).push({id: e.cl + "|" + e.el, label: e.nom + " · " + nomClasse(e.classe)}));
      const groupes = Object.keys(parCl).sort((a, b) => a.localeCompare(b, "fr", {numeric: true})).map(g => ({groupe: nomClasse(g), items: parCl[g].sort((x, y) => x.label.localeCompare(y.label, "fr"))}));
      const fil = entree("search"); fil.placeholder = "Filtrer par prénom"; fil.autocomplete = "off";
      const sel = choix(groupes, "Choisir un élève");
      fil.addEventListener("input", () => { const q = canon(fil.value); sel.querySelectorAll("option[value]:not([value=''])").forEach(o => { o.hidden = !!q && !canon(o.textContent).includes(q); }); const v = [...sel.options].filter(o => o.value && !o.hidden); if(v.length === 1) sel.value = v[0].value; });
      const ech = entree("date", plusJours(aujourdhui(), 21)); ech.min = aujourdhui();
      F.append(champ("ex", "Exemplaire", choix(stock(b.id).libres.map(x => ({id: x.id, label: x.code})))), champ("filtre", "Rechercher un élève", fil, false), champ("eleve", "Élève", sel), champ("echeance", "Retour prévu", ech));
    }
    if(type === "retour"){
      const d = entree("date", aujourdhui()); d.min = p.sortie; d.max = aujourdhui();
      F.append(champ("date", "Date du retour ou du constat", d), champ("issue", "État de l’exemplaire", choix([{id: "available", label: "Rendu en bon état"}, {id: "damaged", label: "Rendu abimé"}, {id: "lost", label: "Déclaré perdu"}])));
    }
    if(type === "etat"){
      const s = stock(b.id);
      const ex = S.exemplaires.filter(x => x.livre === b.id && !s.occ.has(x.id));
      const w = choix(ex.map(x => ({id: x.id, label: x.code + " · " + ETATS[x.etat || "available"]}))), e = choix(Object.entries(ETATS).map(([id, label]) => ({id, label})));
      const sync = () => { const x = ex.find(y => y.id === w.value); e.options[3].disabled = !x || !(aProbleme(x) || x.etat === "replaced"); e.value = x ? x.etat || "available" : "available"; };
      w.addEventListener("change", sync); sync();
      F.append(champ("ex", "Exemplaire", w), champ("etat", "État", e));
    }
    $("bib-dlg").showModal();
  }
  async function operer(corps, apres){
    try {
      const d = await appel("biblio-op", corps, true);
      S = d; indexer(); preparerProf(); preparerMots(); annonce(d.message || ""); if(apres) apres(d); afficher(); return true;
    } catch(e){ if(e.status === 403) annonce("Session enseignant expirée : reconnectez-vous dans l’espace professeur.", true); throw e; }
  }
  $("bib-form").addEventListener("submit", async ev => {
    ev.preventDefault(); if(!action) return;
    const FD = new FormData(ev.currentTarget), D = Object.fromEntries(FD), {type, b, p} = action, err = $("bib-err"), ok = $("bib-ok");
    let corps;
    if(type === "mots"){
      corps = {op: "motscles", livre: b.id, keywords: FD.getAll("mot").concat(String(D.nouveaux || "").split(","))};
      if(D.etagere !== etagere(b) || +D.niveau !== niveau(b)){
        try { await appel("biblio-op", {op: "ranger", livres: [b.id], etagere: D.etagere, niveau: +D.niveau}, true); }
        catch(e){ err.textContent = e.message; err.hidden = false; return; }
      }
    }
    if(type === "jeu") corps = {op: "jeu", jeu: {id: b ? b.id : "", title: D.title, category: D.category, players: D.players, location: D.location, pret: D.pret === "oui"}};
    if(type === "exemplaire") corps = {op: "exemplaire", livre: b.id, code: D.code};
    if(type === "preter"){ const [cl, elv] = String(D.eleve || "|").split("|"); corps = {op: "preter", livre: b.id, ex: D.ex, cl, el: elv, echeance: D.echeance}; }
    if(type === "retour") corps = {op: "retour", pret: p.id, date: D.date, issue: D.issue};
    if(type === "etat") corps = {op: "etat", ex: D.ex, etat: D.etat};
    ok.disabled = true;
    try { await operer(corps); $("bib-dlg").close(); }
    catch(e){ err.textContent = e.message; err.hidden = false; }
    finally { ok.disabled = false; }
  });
  $("bib-annuler").onclick = () => $("bib-dlg").close();
  $("bib-ajout-jeu").onclick = () => ouvrir("jeu");

  /* ---------- ajout d'un ouvrage par ISBN ---------- */
  const LF = $("bib-livre-f"); let brouillon = null, recherche = 0;
  const etatIsbn = t => { $("bib-isbn-etat").textContent = t || ""; };
  function vider(){ recherche++; brouillon = null; LF.hidden = true; $("bib-isbn-b").disabled = false; etatIsbn(""); }
  function apercu(){ const u = (brouillon && brouillon.image) || httpsOk(LF.elements.cover.value.trim()), i = $("bib-apercu"); i.hidden = !u; if(u) i.src = u; else i.removeAttribute("src"); }
  function remplir(isbn, n){
    brouillon = {isbn, url: n && n.url || "", image: ""}; LF.elements.isbn.value = isbn; $("bib-fichier").value = "";
    ["title", "author", "publisher", "year", "pages", "series", "cover", "keywords"].forEach(k => { LF.elements[k].value = n && n[k] || ""; });
    LF.elements.shelf.value = "R"; LF.elements.level.value = "2";
    $("bib-chasse").href = isbn ? "https://www.chasse-aux-livres.fr/search?query=" + isbn : "https://www.chasse-aux-livres.fr/recherche-par-isbn";
    LF.hidden = false; apercu();
  }
  $("bib-ajout-livre").onclick = () => { vider(); $("bib-isbn").value = ""; $("bib-dlg-livre").showModal(); $("bib-isbn").focus(); };
  $("bib-fermer").onclick = () => { vider(); $("bib-dlg-livre").close(); };
  $("bib-isbn").addEventListener("input", vider);
  $("bib-manuel").onclick = () => { if(!brouillon){ vider(); remplir(isbnNorm($("bib-isbn").value), null); } etatIsbn("Saisissez les informations dont vous disposez. Seul le titre est obligatoire."); LF.elements.title.focus(); };
  $("bib-apercu").addEventListener("error", () => { $("bib-apercu").hidden = true; etatIsbn("Cette couverture ne s’affiche pas. Essayez une autre adresse ou importez le fichier image."); });
  LF.addEventListener("change", ev => { if(ev.target.name === "cover" && brouillon){ brouillon.image = ""; $("bib-fichier").value = ""; apercu(); } });
  $("bib-fichier").addEventListener("change", () => {
    const f = $("bib-fichier").files[0], b = brouillon; if(!f || !b) return;
    if(!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 8e6){ $("bib-fichier").value = ""; etatIsbn("Choisissez une image JPEG, PNG ou WebP."); return; }
    const u = URL.createObjectURL(f), img = new Image();
    img.onload = () => {   /* réduite à 360 px de haut au plus, en JPEG : gardée avec la notice sur le serveur */
      URL.revokeObjectURL(u);
      if(img.naturalWidth < 40 || img.naturalHeight < 55){ etatIsbn("Cette image est trop petite."); return; }
      const k = Math.min(1, 360 / img.naturalHeight), c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      if(b !== brouillon) return;
      b.image = c.toDataURL("image/jpeg", .82); LF.elements.cover.value = ""; apercu(); etatIsbn("Couverture importée.");
    };
    img.onerror = () => { URL.revokeObjectURL(u); $("bib-fichier").value = ""; etatIsbn("Cette image ne peut pas être ouverte."); };
    img.src = u;
  });
  $("bib-isbn-f").addEventListener("submit", async ev => {
    ev.preventDefault(); vider();
    const isbn = isbnNorm($("bib-isbn").value);
    if(!isbn){ etatIsbn("Saisissez un ISBN-10 ou ISBN-13 valide (la clé de contrôle ne correspond pas)."); return; }
    const deja = tousLivres().find(b => [b.isbn].concat(b.isbns || []).some(v => v && isbnNorm(v) === isbn));
    if(deja){ etatIsbn("Cet ISBN figure déjà au catalogue · " + deja.title); return; }
    const n0 = ++recherche; $("bib-isbn-b").disabled = true; etatIsbn("Recherche de la notice…");
    try {
      const n = await appel("biblio-isbn", {isbn}, true); if(n0 !== recherche) return;
      if(n.deja){ etatIsbn("Cet ISBN figure déjà au catalogue · " + n.deja.title); return; }
      remplir(isbn, n);
      etatIsbn(n.indisponible ? "Recherche indisponible pour le moment. Vous pouvez saisir la notice ou relancer la recherche."
        : (n.title ? "Notice trouvée. Vérifiez les informations de cette édition." : "Notice introuvable. Vous pouvez saisir les informations de cette édition.")
        + (n.cover ? "" : " Si besoin, cherchez une couverture sur Chasse aux livres."));
    } catch(e){ if(n0 !== recherche) return; remplir(isbn, null); etatIsbn(e.message + " Vous pouvez saisir la notice."); }
    finally { if(n0 === recherche) $("bib-isbn-b").disabled = false; }
  });
  LF.addEventListener("submit", async ev => {
    ev.preventDefault(); if(!brouillon) return;
    const D = Object.fromEntries(new FormData(LF)), cov = brouillon.image || D.cover.trim();
    if(D.cover.trim() && !brouillon.image && !httpsOk(D.cover.trim())){ etatIsbn("L’adresse de la couverture doit commencer par https://."); return; }
    const isbn = isbnNorm(D.isbn);
    try {
      await operer({op: "livre", livre: {title: D.title, isbn: D.isbn, author: D.author, publisher: D.publisher, year: D.year, pages: D.pages, series: D.series, keywords: String(D.keywords || "").split(","), shelf: D.shelf, level: +D.level, cover: cov, url: isbn && isbn === brouillon.isbn ? brouillon.url : ""}},
        () => { $("bib-dispo").value = ""; $("bib-mot").value = ""; $("bib-et").value = ""; $("bib-niv").value = ""; $("bib-q").value = isbn || D.title; limite = 30; });
      vider(); $("bib-dlg-livre").close();
    } catch(e){ etatIsbn(e.message); }
  });

  /* ---------- import / export de la base (16/12/2026) ---------- */
  $("bib-export").addEventListener("click", async () => {
    try {
      const d = await appel("biblio-export", {}, true);
      const a = document.createElement("a"), u = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], {type: "application/json"}));
      a.href = u; a.download = "bibliotheque-classe-" + d.aujourdhui + ".json"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
      const x = d.donnees; annonce("Base exportée : " + pluriel(x.exemplaires.length, "exemplaire") + ", " + pluriel(x.prets.length, "prêt") + ", " + pluriel(x.livres.length, "ouvrage ajouté", "ouvrages ajoutés") + ", " + pluriel(x.jeux.length, "jeu", "jeux") + ".");
    } catch(e){ annonce(e.message, true); }
  });
  let aImporter = null;
  $("bib-import").addEventListener("click", () => { $("bib-import-f").value = ""; $("bib-import-f").click(); });
  $("bib-import-f").addEventListener("change", async () => {
    const f = $("bib-import-f").files[0]; if(!f) return;
    let x; try { x = JSON.parse(await f.text()); } catch(e){ annonce("Ce fichier n’est pas une sauvegarde lisible (JSON attendu).", true); return; }
    const d = x && x.donnees ? x.donnees : x;
    if(!d || !Array.isArray(d.exemplaires) || !Array.isArray(d.prets)){ annonce("Ce fichier n’est pas une sauvegarde de la bibliothèque.", true); return; }
    aImporter = x;
    const n = k => Array.isArray(d[k]) ? d[k].length : 0;
    $("bib-imp-resume").innerHTML = "";
    $("bib-imp-resume").append(el("p", f.name + (x.exporte ? " · exporté le " + dateFr(String(x.exporte).slice(0, 10)) : ""), "bib-dlg-sujet"),
      el("p", pluriel(n("exemplaires"), "exemplaire") + " · " + pluriel(n("prets"), "prêt") + " · " + pluriel(n("livres"), "ouvrage ajouté", "ouvrages ajoutés") + " · " + pluriel(n("jeux"), "jeu", "jeux")),
      el("p", "La base actuelle (" + pluriel(S.exemplaires.length, "exemplaire") + ", " + pluriel(S.prets.length, "prêt") + ") sera remplacée. Une copie en est gardée sur le serveur.", "bib-muet"));
    $("bib-imp-err").hidden = true; $("bib-dlg-import").showModal();
  });
  $("bib-imp-non").onclick = () => { aImporter = null; $("bib-dlg-import").close(); };
  $("bib-imp-form").addEventListener("submit", async ev => {
    ev.preventDefault(); if(!aImporter) return;
    $("bib-imp-oui").disabled = true;
    try { S = await appel("biblio-import", {base: aImporter}, true); indexer(); preparerProf(); preparerMots(); annonce(S.message || "Base importée."); afficher(); aImporter = null; $("bib-dlg-import").close(); }
    catch(e){ $("bib-imp-err").textContent = e.message; $("bib-imp-err").hidden = false; }
    finally { $("bib-imp-oui").disabled = false; }
  });

  /* ---------- gestion des mots-clés (18/12/2026) ---------- */
  function remplirGestion(){
    const n = affiches.length, tout = n === tousLivres().length;
    $("bib-lot-t").textContent = tout ? "Tous les titres du catalogue" : "Les titres affichés";
    $("bib-lot-n").textContent = pluriel(n, "titre") + (tout ? " · pour n’en viser que certains, fermez cette fenêtre et filtrez d’abord (recherche, étagère, niveau, mot-clé)." : " · ajouter ou retirer un mot-clé, ou changer l’étagère et le niveau de chacun d’eux.");
    $("bib-lot-f").querySelectorAll("button").forEach(x => { x.disabled = !n; });
    const L = tousMots(), z = $("bib-mots-tab"); z.replaceChildren();
    if(!L.length){ z.append(el("p", "Aucun mot-clé pour le moment.", "bib-muet")); return; }
    const t = el("table", null, "bib-tab"), tb = el("tbody"), tr = el("tr");
    ["Mot-clé", "Titres", "Actions"].forEach(c => { const th = el("th", c); th.scope = "col"; tr.append(th); });
    const th = el("thead"); th.append(tr);
    L.forEach(m => {
      const r = el("tr"), h = el("th", m.nom); h.scope = "row";
      const act = el("td"), ligne = el("div", null, "bib-mots-act");
      const ren = bouton("Renommer", () => {
        const i = entree("text", m.nom); i.maxLength = 40; i.setAttribute("aria-label", "Nouveau nom de « " + m.nom + " »");
        const ok = bouton("Enregistrer", () => renommer(m.nom, i.value.trim()), "bib-b principal");
        i.addEventListener("keydown", e => { if(e.key === "Enter"){ e.preventDefault(); ok.click(); } });
        ligne.replaceChildren(i, ok, bouton("Annuler", remplirGestion, "bib-b")); i.focus(); i.select();
      }, "bib-b");
      const sup = bouton("Supprimer", () => {
        if(sup.dataset.conf){ renommer(m.nom, ""); return; }
        sup.dataset.conf = "1"; sup.textContent = "Confirmer : retirer de " + pluriel(m.n, "titre"); sup.classList.add("danger");
      }, "bib-b");
      ligne.append(ren, sup); act.append(ligne);
      r.append(h, el("td", String(m.n)), act); tb.append(r);
    });
    t.append(th, tb); const w = el("div", null, "bib-tab-z"); w.append(t); z.append(w);
  }
  const msgMots = t => { $("bib-mots-msg").textContent = t || ""; $("bib-mots-msg").hidden = !t; };
  async function renommer(ancien, nouveau){
    $("bib-mots-err").hidden = true; msgMots("");
    if(nouveau === ancien){ remplirGestion(); return; }
    if(nouveau && nouveau.includes(",")){ $("bib-mots-err").textContent = "Un seul mot-clé, sans virgule."; $("bib-mots-err").hidden = false; return; }
    const sel = $("bib-mot"), etait = sel.value === cleMot(ancien);
    try { await operer({op: "motcle-renommer", ancien, nouveau}, () => { if(etait) sel.value = nouveau ? cleMot(nouveau) : ""; msgMots(S.message); }); remplirGestion(); }
    catch(e){ $("bib-mots-err").textContent = e.message; $("bib-mots-err").hidden = false; }
  }
  $("bib-mots-b").onclick = () => { $("bib-mots-err").hidden = true; msgMots(""); $("bib-lot-mot").value = ""; remplirGestion(); $("bib-dlg-mots").showModal(); };
  $("bib-mots-fermer").onclick = () => $("bib-dlg-mots").close();
  $("bib-lot-f").addEventListener("submit", async ev => {
    ev.preventDefault();
    const retirer = !!(ev.submitter && ev.submitter.dataset.retirer), mot = $("bib-lot-mot").value.trim(), err = $("bib-mots-err"); err.hidden = true; msgMots("");
    if(!mot || mot.includes(",")){ err.textContent = "Indiquez un seul mot-clé, sans virgule."; err.hidden = false; return; }
    const ids = affiches.filter(b => !b.jeu).map(b => b.id);
    try { await operer({op: "motcle-lot", mot, retirer, livres: ids}); affiches = ids.map(id => parId.get(id)).filter(Boolean); msgMots(S.message); $("bib-lot-mot").value = ""; remplirGestion(); }
    catch(e){ err.textContent = e.message; err.hidden = false; }
  });

  $("bib-lot-ranger").addEventListener("click", async () => {
    const et = $("bib-lot-et").value, nv = +$("bib-lot-niv").value, err = $("bib-mots-err"); err.hidden = true; msgMots("");
    if(!et && !nv){ err.textContent = "Choisissez une étagère ou un niveau."; err.hidden = false; return; }
    const ids = affiches.filter(b => !b.jeu).map(b => b.id), c = {op: "ranger", livres: ids};
    if(et) c.etagere = et; if(nv) c.niveau = nv;
    try { await operer(c); affiches = ids.map(id => parId.get(id)).filter(Boolean); msgMots(S.message); $("bib-lot-et").value = ""; $("bib-lot-niv").value = ""; remplirGestion(); }
    catch(e){ err.textContent = e.message; err.hidden = false; }
  });

  /* ---------- impression : étiquettes de dos, pancartes, légende (18/12/2026) ---------- */
  const echap = t => String(t ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  function imprimer(opt){
    const tri = (a, b) => cote(a).localeCompare(cote(b), "fr") || a.title.localeCompare(b.title, "fr");
    let et = [];
    if(opt.etiquettes === "exemplaires"){
      S.exemplaires.filter(x => x.etat !== "replaced" && x.etat !== "lost").forEach(x => { const b = parId.get(x.livre); if(b && !b.jeu) et.push({b, code: x.code}); });
      et.sort((x, y) => tri(x.b, y.b) || x.code.localeCompare(y.code, "fr", {numeric: true}));
    } else if(opt.etiquettes === "affiches") et = affiches.filter(b => !b.jeu).slice().sort(tri).map(b => ({b, code: ""}));
    const gom = n => `<span class="g">${picto(n)}</span>`;
    const legende = `<div class="leg">${Object.values(NIVEAUX).map((n, i) => `<p>${gom(i + 1)}<span><b>${n.nom}</b> · ${n.gom}</span></p>`).join("")}</div>`;
    let h = "";
    /* planche du modèle choisi ; contenu tourné d'un quart de tour (étiquette collée dans la hauteur de la tranche), tailles proportionnelles à la largeur de tranche */
    const M = MODELES.find(x => x.id === opt.modele) || MODELES[2], parPage = M.cols * M.rows;
    const k = M.w / M.h > 2.2 ? M.h / 15 : Math.min(M.h / 21.2, M.w / 38.1 * 1.25), titre = M.h >= 15;   /* étiquettes longues et fines : texte un peu plus grand */
    if(et.length) for(let i = 0; i < et.length; i += parPage) h += `<section class="planche">${et.slice(i, i + parPage).map(({b, code}) =>
      `<div class="et"><div class="et-in">${gom(niveau(b))}<p class="c1">${echap(etagere(b))}</p><p class="c2">${echap(lettresAuteur(b))}</p>${titre ? `<p class="t">${echap(code || b.title)}</p>` : ""}</div></div>`).join("")}</section>`;
    if(opt.pancartes){
      const utiles = new Set(tousLivres().map(etagere));
      ETAGERES.filter(([k]) => utiles.has(k)).forEach(([k, n]) => {
        const nb = tousLivres().filter(b => etagere(b) === k).length;
        const V = VISUELS_ET[k] || [];
        h += `<section class="pan${V.length > 1 ? " deux" : ""}">${V.length ? `<div class="vis">${V.map(v => `<img src="${location.origin}/bibliotheque/pancartes/${v}.webp?v=3" alt="" style="width:${LARG_VIS[v] || 200}mm">`).join("")}</div><h1 class="sous"><b>${k}</b> · ${n}</h1>`
          : `<p class="k">${k}</p><h1>${n}</h1>`}<p class="nb">Rangés par ordre alphabétique d’auteur · ${nb} titre${nb > 1 ? "s" : ""} au catalogue</p>${legende}</section>`;
      });
    }
    if(opt.legende) h += `<section class="pan leg-p"><h1>Choisir un livre à son niveau</h1><p class="nb">Le pictogramme sur le dos du livre indique le niveau de lecture.</p>${legende}<p class="nb">La cote (par exemple R WOL) indique l’étagère et les trois premières lettres du nom de l’auteur.</p></section>`;
    if(!h){ annonce("Rien à imprimer : choisissez au moins un élément.", true); return; }
    const css = `@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:12px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#222;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.planche{width:210mm;height:297mm;padding:${M.top}mm 0 0 ${M.left}mm;display:grid;grid-template-columns:repeat(${M.cols},${M.w}mm);column-gap:${+(M.px - M.w).toFixed(2)}mm;grid-auto-rows:${M.h}mm;row-gap:${+(M.py - M.h).toFixed(2)}mm;align-content:start;break-after:page;overflow:hidden}
.et{position:relative;overflow:hidden;outline:.2mm dotted #ccc;outline-offset:-.1mm}
.et-in{position:absolute;left:50%;top:50%;width:${M.h}mm;height:${M.w}mm;margin:${-M.w / 2}mm 0 0 ${-M.h / 2}mm;transform:rotate(-90deg);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${(.6 * k).toFixed(2)}mm;padding:${(1.5 * k).toFixed(2)}mm ${(1 * k).toFixed(2)}mm;text-align:center}
.et-in .g{width:${(8 * k).toFixed(2)}mm;height:${(8 * k).toFixed(2)}mm;flex:none}
.c1{margin:0;font:800 ${(14 * k).toFixed(1)}pt/1 system-ui,sans-serif}.c2{margin:0;font:800 ${(11 * k).toFixed(1)}pt/1 system-ui,sans-serif;letter-spacing:.04em}.t{margin:.4mm 0 0;max-width:${(13 * k).toFixed(1)}mm;font-size:${(5 * k).toFixed(1)}pt;line-height:1.15;color:#555;overflow:hidden;display:-webkit-box;-webkit-line-clamp:4;hyphens:auto;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.g{display:inline-block;flex:none;width:8mm;height:8mm;color:#111;vertical-align:middle}.g svg{display:block;width:100%;height:100%}
@page paysage{size:A4 landscape;margin:0}
.pan{page:paysage;height:209mm;padding:10mm 14mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;break-after:page;gap:5mm;overflow:hidden}
.pan .k{margin:0;font:800 96pt/1 system-ui,sans-serif}.pan h1{margin:0;font:700 40pt/1.1 Georgia,serif}.pan .nb{margin:0;font-size:14pt;color:#555;max-width:220mm}
.pan .vis{display:flex;flex-direction:column;align-items:center;gap:4mm}.pan .vis img{display:block;max-width:260mm;height:auto}
.pan h1.sous{font:600 22pt/1.2 system-ui,sans-serif;color:#333}.pan h1.sous b{font-weight:800}
.pan .leg{display:flex;flex-wrap:wrap;justify-content:center;gap:3mm 9mm;margin-top:3mm}.pan .leg p{font-size:13pt}.pan .leg .g{width:9mm;height:9mm}
.leg-p{page:auto;height:297mm}.leg-p .leg{display:grid;justify-content:start;gap:3mm}.leg-p .leg p{font-size:22pt}
.leg{display:grid;gap:3mm;margin-top:8mm;text-align:left}.leg p{margin:0;font-size:16pt;display:flex;align-items:center;gap:4mm}
.leg-p .leg p{font-size:22pt}.leg-p .g{width:14mm;height:14mm}
section:last-child{break-after:auto}`;
    lancerImpression("étiquettes", css, h);
  }
  /* page à imprimer (ou à enregistrer en PDF depuis la fenêtre d'impression) dans un cadre invisible */
  function lancerImpression(nom, css, h){
    const f = document.createElement("iframe"); f.style.cssText = "position:fixed;width:0;height:0;border:0;right:0;bottom:0"; f.setAttribute("aria-hidden", "true");
    f.srcdoc = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Bibliothèque de la classe · ${nom}</title><style>${css}</style></head><body>${h}</body></html>`;
    f.onload = () => { try {
      /* catalogue : un texte trop long pour sa colonne est un peu réduit, pour tenir sur une seule ligne */
      f.contentDocument.querySelectorAll("td").forEach(t => { if(t.scrollWidth > t.clientWidth) t.style.fontSize = Math.max(5.4, 7.6 * t.clientWidth / t.scrollWidth).toFixed(2) + "pt"; });
      f.contentWindow.focus(); f.contentWindow.print(); } catch(e){} setTimeout(() => f.remove(), 60000); };
    document.body.append(f);
  }
  /* catalogue complet pour le collationnement (Augustin, 22/12/2026) : A4 portrait, une référence = une ligne, une case à cocher devant,
     dans l'ordre des rayons (étagère, puis cote). Pages découpées ici : entête et numéro de page identiques dans tous les navigateurs. */
  function imprimerCatalogue(){
    const PAR_PAGE = 45, livres = tousLivres();   /* 45 lignes de 5,7 mm par page */
    const tri = (a, b) => cote(a).localeCompare(cote(b), "fr") || String(a.author || "").localeCompare(String(b.author || ""), "fr") || a.title.localeCompare(b.title, "fr", {numeric: true});
    const avecEx = S.exemplaires.some(x => !(parId.get(x.livre) || {}).jeu && x.etat !== "replaced");
    const lignes = [];
    ETAGERES.forEach(([k, n]) => {
      const L = livres.filter(b => etagere(b) === k).sort(tri); if(!L.length) return;
      if(lignes.length % PAR_PAGE === PAR_PAGE - 1) lignes.push("");   /* pas de nom d'étagère seul en bas de page */
      lignes.push(`<tr class="etg"><th colspan="${avecEx ? 8 : 6}">${n} (${k}) · ${pluriel(L.length, "titre")}</th></tr>`);
      L.forEach(b => {
        const st = stock(b.id), ex = st.tous.filter(x => x.etat !== "lost").length, pr = st.tous.filter(x => st.occ.has(x.id)).length;
        lignes.push(`<tr><td><i class="case"></i></td><td>${echap(cote(b))}</td><td class="ti">${echap(b.title)}</td><td>${echap(b.author)}</td><td>${echap(b.publisher)}</td><td>${echap(b.isbn)}</td>${avecEx ? `<td class="n">${ex || ""}</td><td class="n">${pr || ""}</td>` : ""}</tr>`);
      });
    });
    if(!lignes.length){ annonce("Le catalogue est vide.", true); return; }
    const pages = Math.ceil(lignes.length / PAR_PAGE);
    let h = "";
    for(let p = 0; p < pages; p++) h += `<section><header><b>Bibliothèque de la classe · Catalogue</b><span>${pluriel(livres.length, "titre")} · imprimé le ${dateFr(aujourdhui())}</span></header>
<table><colgroup><col style="width:6mm"><col style="width:15mm"><col><col style="width:37mm"><col style="width:35mm"><col style="width:23.5mm">${avecEx ? '<col style="width:7mm"><col style="width:10mm">' : ""}</colgroup>
<thead><tr><th></th><th>Cote</th><th>Titre</th><th>Auteur</th><th>Éditeur</th><th>ISBN</th>${avecEx ? '<th class="n">Ex.</th><th class="n">Prêtés</th>' : ""}</tr></thead><tbody>${lignes.slice(p * PAR_PAGE, (p + 1) * PAR_PAGE).join("")}</tbody></table>
<footer>${p + 1} / ${pages}</footer></section>`;
    lancerImpression("catalogue", `@page{size:A4 portrait;margin:0}*{box-sizing:border-box}body{margin:0;font:7.7pt/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;color:#222;-webkit-print-color-adjust:exact;print-color-adjust:exact}
section{position:relative;width:210mm;height:296mm;padding:10mm 9mm 0;overflow:hidden;break-after:page}section:last-child{break-after:auto}
header{display:flex;justify-content:space-between;align-items:baseline;height:8mm;color:#555}header b{font-size:12pt;color:#222}
table{width:100%;border-collapse:collapse;table-layout:fixed}tr{height:5.7mm}
th,td{height:5.7mm;padding:0 .9mm;text-align:left;vertical-align:middle;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-bottom:.2mm solid #ccc}
thead th{font-size:7.5pt;color:#555;border-bottom:.4mm solid #555}.ti{font-weight:600}.n{text-align:center;padding:0}
.etg th{background:#eceef3;font-size:8.5pt}.case{display:block;width:3.4mm;height:3.4mm;border:.3mm solid #222;border-radius:.4mm}
footer{position:absolute;right:9mm;bottom:7mm;color:#555}`, h);
  }
  $("bib-imp-b").addEventListener("keydown", ev => { if(ev.key === "Escape" && $("bib-imp-b").open){ $("bib-imp-b").open = false; $("bib-imp-b").querySelector("summary").focus(); } });
  $("bib-imp-cat").addEventListener("click", () => { $("bib-imp-b").open = false; imprimerCatalogue(); });
  $("bib-imp-et").addEventListener("click", () => {
    $("bib-imp-b").open = false;
    const nbEx = S.exemplaires.filter(x => x.etat !== "replaced" && x.etat !== "lost" && !(parId.get(x.livre) || {}).jeu).length;
    $("bib-pr-ex").textContent = "Une par exemplaire de la classe (" + nbEx + ")"; $("bib-pr-af").textContent = "Une par titre affiché (" + affiches.filter(b => !b.jeu).length + ")";
    const r = $("bib-dlg-pr").querySelector('[name=etiq][value="' + (nbEx ? "exemplaires" : "affiches") + '"]'); r.checked = true;
    try { const v = localStorage.getItem("biblio.modele"); if(MODELES.some(m => m.id === v)) $("bib-pr-mod").value = v; } catch(e){}
    majModele(); $("bib-dlg-pr").showModal();
  });
  function majModele(){ const m = MODELES.find(x => x.id === $("bib-pr-mod").value) || MODELES[2]; $("bib-pr-acheter").href = achatModele(m); $("bib-pr-ref").textContent = m.ref + " (" + mm(m.w) + " × " + mm(m.h) + " mm, " + m.cols * m.rows + " par feuille)"; }
  $("bib-pr-mod").addEventListener("change", majModele);
  $("bib-pr-non").onclick = () => $("bib-dlg-pr").close();
  $("bib-pr-f").addEventListener("submit", ev => {
    ev.preventDefault(); const F = new FormData(ev.currentTarget);
    try { localStorage.setItem("biblio.modele", F.get("modele")); } catch(e){}
    $("bib-dlg-pr").close(); imprimer({etiquettes: F.get("etiq"), pancartes: !!F.get("pan"), legende: !!F.get("leg"), modele: F.get("modele")});
  });

  /* ---------- navigation ---------- */
  racine.querySelectorAll(".bib-vues [data-v]").forEach(b => b.addEventListener("click", () => { if(b.dataset.v === "jeux" || vue === "jeux") $("bib-dispo").value = ""; vue = b.dataset.v; $("bib-q").value = ""; limite = 30; annonce(""); afficher(); }));
  racine.querySelectorAll("[data-d]").forEach(b => b.addEventListener("click", () => { dispo = b.dataset.d; racine.querySelectorAll("[data-d]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); afficher(); }));
  $("bib-q").addEventListener("input", () => { limite = 30; afficher(); });
  $("bib-dispo").addEventListener("change", () => { limite = 30; annonce(""); afficher(); });
  $("bib-mot").addEventListener("change", () => { limite = 30; afficher(); });
  $("bib-et").addEventListener("change", () => { limite = 30; afficher(); });
  $("bib-niv").addEventListener("change", () => { limite = 30; afficher(); });
  $("bib-classe").addEventListener("change", afficher);
  document.addEventListener("click", ev => { racine.querySelectorAll("details.bib-menu[open]").forEach(d => { if(!d.contains(ev.target)) d.open = false; }); });
  $("bib-plus").addEventListener("click", () => { limite += 30; afficher(); });
  charger();
}
window.BIBLIO = {monter, isbnNorm};
})();
