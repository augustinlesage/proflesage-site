/* Documents d'une page, ouverts classe par classe (Augustin, 22/12/2026). Première page : Méthode › Méthodes.
   Monté par la page d'accueil (index.html, preparerContenu) dans <div data-documents="CLÉ">, CLÉ = la vue de la page dans le plan (p-rubrique-page).
   data-vide : page sans contenu propre (« En cours de construction » tant qu'il n'y a pas de document) ;
   data-suite : documents ajoutés sous le contenu d'une page (rien si la page n'a pas de document).
   - Visiteur : la liste, grisée. Élève (localStorage labo.compte) : les documents ouverts pour sa classe, à consulter ou à télécharger ; les autres grisés.
   - Enseignant (sessionStorage labo.prof) : pour chaque classe, Ouvert / Grisé / Caché ; ajouter, modifier, ranger, supprimer un document ou un lien ;
     texte de présentation de la page. Toutes les pages se gèrent aussi dans DOCUMENTS.gestion (page #gestion, 23/12/2026). */
(function(){
"use strict";
if(window.DOCUMENTS) return;
const API = (location.hostname.endsWith("proflesage.fr") ? "" : "https://proflesage.fr") + "/labo/api";
const NB = "\u202f";
const MOI = (document.currentScript && document.currentScript.src) || "/bibliotheque/documents.js";
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
const svg = d => '<svg class="dpg-p" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
const FICHE = svg('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h8M8 17h5"/>');
const LIEN = svg('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>');
const HAUT = svg('<path d="M12 19V5M6 11l6-6 6 6"/>'), BAS = svg('<path d="M12 5v14M6 13l6 6 6-6"/>');
const CADENAS = svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>');
const CROIX = svg('<path d="M6 6l12 12M18 6 6 18"/>');
const NIVEAUX = [["6", "6ᵉ"], ["5", "5ᵉ"], ["4", "4ᵉ"], ["3", "3ᵉ"]];
const ETATS = [["ouvert", "Ouvert"], ["gris", "Grisé"], ["cache", "Caché"]];
const TYPES = {pdf: "PDF", docx: "Word", odt: "Texte", pptx: "Diaporama", odp: "Diaporama", xlsx: "Tableur", ods: "Tableur", mp3: "Audio", png: "Image", jpg: "Image", webp: "Image", md: "Texte (.md)", lien: "Lien"};
const TOUTES = "*", CLASSE = "classe.documents.classe";

/* ---------- Méthode › Méthodes : les 15 fiches de référence et leur progression (Augustin, 23/12/2026,
   d'après « Les outils pour réussir en français – De la 6ᵉ à la 3ᵉ ») ----------
   Chaque document porte le numéro de sa fiche (d.fiche) ; les documents sont rangés et numérotés par fiche (9.1, 9.2…). */
const M_FICHES = ["", "Lire et comprendre un texte", "Identifier les genres et les formes littéraires", "Lire et analyser une image", "Analyser un document audiovisuel",
  "Préparer son travail au brouillon", "Organiser et rédiger un texte", "Se relire et améliorer son écrit", "Écrire selon une consigne et un type de texte",
  "Lire et dire un texte à voix haute", "Réussir une présentation orale et un exposé", "Prendre des notes et réaliser un diaporama",
  "Rendre compte de ses lectures", "Utiliser les outils de la langue", "Apprendre une leçon et mémoriser", "S’organiser pour travailler"];
/* cinq domaines : [lettre, intitulé, fiches, verbe affiché, complément, couleur, pictogramme] */
const M_PARTIES = [
  ["A", "Lire et comprendre", [1, 2, 3, 4], "Lire", "et comprendre", "sarcelle", '<path d="M2 5.5A1.5 1.5 0 0 1 3.5 4H9a3 3 0 0 1 3 3v13a2.5 2.5 0 0 0-2.5-2.5h-6A1.5 1.5 0 0 1 2 16z"/><path d="M22 5.5A1.5 1.5 0 0 0 20.5 4H15a3 3 0 0 0-3 3v13a2.5 2.5 0 0 1 2.5-2.5h6a1.5 1.5 0 0 0 1.5-1.5z"/>'],
  ["B", "Écrire et améliorer ses textes", [5, 6, 7, 8], "Écrire", "et améliorer ses textes", "bleu", '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/><path d="M14 20h6"/>'],
  ["C", "Dire et présenter", [9, 10, 11], "Dire", "et présenter", "rose", '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8"/>'],
  ["D", "Lire pour soi et développer ses outils", [12, 13], "Lire pour soi", "et développer ses outils", "prune", '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>'],
  ["E", "Apprendre et travailler efficacement", [14, 15], "Apprendre", "et travailler efficacement", "ocre", '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>']];
/* montée en compétences : [6ᵉ, 5ᵉ, 4ᵉ, 3ᵉ] ; "" = fiche non travaillée à ce niveau */
const M_PALIERS = [null, ["Initiation", "Approfondissement", "Analyse", "Interprétation"], ["Reconnaitre", "Distinguer", "Caractériser", "Mobiliser"],
  ["Décrire", "Interpréter", "Analyser", "Argumenter"], ["Découverte", "Initiation", "Analyse", "Analyse approfondie"], ["Chercher", "Organiser", "Planifier", "Construire"],
  ["Structurer", "Développer", "Argumenter", "Maitriser"], ["Corriger", "Améliorer", "Réviser", "Autocorriger"], ["Imiter", "Produire", "Adapter", "Maitriser"],
  ["Lire distinctement", "Expressivité", "Interprétation", "Mise en voix"], ["Présenter", "Structurer", "Argumenter", "Captiver"], ["", "Initiation", "Réalisation", "Synthèse"],
  ["Garder une trace", "Présenter", "Analyser", "Porter un jugement"], ["Consulter", "Enrichir", "Affiner", "Autonomie"], ["Mémoriser", "Organiser", "Réviser", "Optimiser"],
  ["S’installer", "Planifier", "Anticiper", "Être autonome"]];
const M_COL = {"6": 0, "5": 1, "4": 2, "3": 3};
/* progression annuelle : [période, fiche, objectif] */
const M_ANNEE = {
  "6": {but: "Acquérir les méthodes fondamentales", prio: "apprendre à faire", comp: "comprendre une consigne, travailler avec méthode, rédiger un texte organisé, lire avec fluidité et apprendre une leçon", l: [
    ["Septembre", 15, "Préparer son matériel et son travail"], ["Septembre-octobre", 1, "Repérer les informations explicites"], ["Octobre", 13, "Chercher un mot, comprendre une consigne"],
    ["Novembre", 2, "Reconnaitre conte, récit, poésie, théâtre"], ["Décembre", 14, "Mémoriser et restituer"], ["Janvier", 5, "Chercher et organiser des idées"],
    ["Février", 6, "Construire des phrases et des paragraphes"], ["Mars", 3, "Décrire précisément"], ["Avril", 9, "Articuler et respecter la ponctuation"],
    ["Mai", 12, "Tenir un carnet de lecture"], ["Juin", 7, "Repérer et corriger ses erreurs"]]},
  "5": {but: "Développer ses capacités d’analyse et d’expression", prio: "approfondir et enrichir", comp: "interpréter, justifier, enrichir ses écrits, organiser un discours et exprimer un jugement personnel", l: [
    ["Septembre", 15, "Gérer son travail avec davantage d’autonomie"], ["Septembre-octobre", 1, "Comprendre l’implicite et justifier"], ["Octobre", 13, "Enrichir son vocabulaire"],
    ["Novembre", 2, "Distinguer les sous-genres et leurs caractéristiques"], ["Décembre", 5, "Construire un plan simple"], ["Janvier", 6, "Développer et articuler ses paragraphes"],
    ["Février", 8, "Rédiger une description, une lettre, une suite de texte"], ["Mars", 3, "Interpréter et justifier"], ["Avril", 9, "Travailler l’expressivité"],
    ["Mai", 10, "Présenter un travail de manière structurée"], ["Juin", 12, "Donner un avis argumenté"]]},
  "4": {but: "Gagner en autonomie et en précision", prio: "analyser et argumenter", comp: "analyser des procédés, interpréter des documents, argumenter, construire un écrit long et préparer une présentation autonome", l: [
    ["Septembre", 15, "Planifier un travail long"], ["Septembre-octobre", 1, "Analyser les procédés et interpréter"], ["Octobre", 2, "Comprendre les caractéristiques et les enjeux des genres"],
    ["Novembre", 3, "Interpréter les choix artistiques"], ["Décembre", 4, "Analyser plans, cadrage, montage et son"], ["Janvier", 5, "Élaborer un plan détaillé"],
    ["Février", 6, "Construire une argumentation cohérente"], ["Mars", 7, "Réviser et améliorer un texte de façon autonome"], ["Avril", 11, "Sélectionner et organiser l’information"],
    ["Mai", 10, "Présenter un exposé argumenté"], ["Juin", 12, "Construire une présentation critique"]]},
  "3": {but: "Maitriser les méthodes et préparer le lycée", prio: "maitriser et réinvestir", comp: "analyser avec précision, argumenter, rédiger de façon structurée, synthétiser des informations et travailler de manière autonome", l: [
    ["Septembre", 15, "Organiser ses révisions et son travail personnel"], ["Septembre-octobre", 1, "Analyser, interpréter et citer précisément"], ["Octobre", 2, "Mobiliser ses connaissances littéraires"],
    ["Novembre", 4, "Construire une analyse complète"], ["Décembre", 5, "Concevoir un plan pertinent et détaillé"], ["Janvier", 6, "Construire un développement argumenté"],
    ["Février", 7, "Effectuer une révision méthodique et autonome"], ["Mars", 3, "Construire une interprétation argumentée"], ["Avril", 10, "Maitriser un oral construit et vivant"],
    ["Mai", 11, "Synthétiser des documents et présenter une recherche"], ["Juin", 14, "Mettre en place des stratégies de révision efficaces"]]}
};
/* « Distinguer les fiches de référence des entrainements » : un entrainement porte la partie « Entrainement » (d.rub) */
const mEx = d => /^entra[iî]nement/i.test(d.rub || "");
const mFiche = d => { const n = +d.fiche || 0; return n >= 1 && n < M_FICHES.length ? n : 0; };
const prof = () => { try{ return sessionStorage.getItem("labo.prof") || ""; }catch(e){ return ""; } };
const compte = () => { try{ return JSON.parse(localStorage.getItem("labo.compte")) || {}; }catch(e){ return {}; } };
const niveauDe = nom => { const m = /^\s*([3-6])/.exec(nom || ""); return m ? m[1] : ""; };
const poids = o => o >= 1048576 ? (o / 1048576).toFixed(1).replace(".", ",") + "\u00a0Mo" : Math.max(1, Math.round(o / 1024)) + "\u00a0Ko";

/* ---------- Documents .md (Augustin, 31/12/2026 : « donner accès aux .md dans l’espace enseignant pour les progressions ») ----------
   Un .md s'affiche mis en forme : titres, tableaux, listes, citations, gras, italique, liens. Les sections de niveau 3 se déplient.
   La ligne de tableau dont les dates (jj/mm/aaaa – jj/mm/aaaa) contiennent aujourd'hui est surlignée, et rappelée en tête. */
const MD_RANGE = /(\d{2})\/(\d{2})\/(\d{4})\s*[–—-]\s*(\d{2})\/(\d{2})\/(\d{4})/;
/* exposants en vrai HTML (Augustin, 31/12/2026 : « revois tous les 1ᵉʳ et 1ʳᵉ qui ne sont pas en exposant html ») :
   lettres Unicode ᵉ ʳ ˢ… et ordinaux tapés 1er, 1re, 2e… deviennent <sup>, hors balises */
const SUP_U = {"ᵃ":"a","ᵇ":"b","ᶜ":"c","ᵈ":"d","ᵉ":"e","ᶠ":"f","ᵍ":"g","ʰ":"h","ⁱ":"i","ʲ":"j","ᵏ":"k","ˡ":"l","ᵐ":"m","ⁿ":"n","ᵒ":"o","ᵖ":"p","ʳ":"r","ˢ":"s","ᵗ":"t","ᵘ":"u","ᵛ":"v","ʷ":"w","ˣ":"x","ʸ":"y","ᶻ":"z"};
const SUP_RE = new RegExp("(<[^>]*>)|([" + Object.keys(SUP_U).join("") + "]+)|\\b(1)(ers?|res?)\\b", "g");
const mdSup = t => t.replace(SUP_RE, (m, tag, u, n, o) => tag || (u ? "<sup>" + [...u].map(c => SUP_U[c]).join("") + "</sup>" : n + "<sup>" + o + "</sup>"));
/* « 1re période (1er trimestre) » : le trimestre passe dessous, petit, gris, sans parenthèses, sur une ligne (Augustin, 31/12/2026) */
const mdPeriode = c => { const m = /^\s*(\S+\s+période)\s*\(([^()]*trimestre)\)\s*$/.exec(c); return m ? '<span class="dpg-per">' + mdEnLigne(m[1]) + '<small>' + mdEnLigne(m[2]) + '</small></span>' : mdEnLigne(c); };
function mdEnLigne(t){
  const echap = []; t = String(t).replace(/\\([\\`*_{}\[\]()#+\-.!|>~])/g, (m, c) => { echap.push(c); return "\u0001" + (echap.length - 1) + "\u0001"; });
  t = esc(t);
  const codes = []; t = t.replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return "\u0000" + (codes.length - 1) + "\u0000"; });
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, x, u) => /^https?:\/\//.test(u) ? '<a href="' + u + '" target="_blank" rel="noopener">' + x + '</a>' : x);
  t = t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*\w])\*(?!\s)(.+?)\*(?!\w)/g, "$1<em>$2</em>").replace(/(^|[^\w])_(?!\s)(.+?)_(?!\w)/g, "$1<em>$2</em>");
  t = mdSup(t);
  return t.replace(/\u0000(\d+)\u0000/g, (m, i) => "<code>" + codes[+i] + "</code>").replace(/\u0001(\d+)\u0001/g, (m, i) => esc(echap[+i])).replace(/ {2}$/, "<br>");
}
function mdAuj(cells){
  const n = new Date(), j = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  for(let i = 0; i < cells.length; i++){
    const m = MD_RANGE.exec(cells[i]); if(!m) continue;
    const a = new Date(+m[3], +m[2] - 1, +m[1]), b = new Date(+m[6], +m[5] - 1, +m[4]);
    if(j >= a && j <= b) return i;
  }
  return -1;
}
/* renvoie {html, maintenant} ; pre : préfixe des ancres */
function md2html(src, pre){
  const L = String(src || "").replace(/\r/g, "").split("\n"), out = [];
  let i = 0, ouvert = false, nTitre = 0, maintenant = "";
  const fermer = () => { if(ouvert){ out.push("</div></details>"); ouvert = false; } };
  const cellules = l => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(c => c.trim());
  const lst = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
  while(i < L.length){
    const l = L[i];
    if(!l.trim()){ i++; continue; }
    let m;
    if((m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l))){
      const n = m[1].length, id = pre + "-" + (++nTitre);
      if(n <= 3) fermer();
      if(n === 3){ out.push('<details class="dpg-sec" id="' + id + '"><summary><h3>' + mdEnLigne(m[2]) + '</h3></summary><div>'); ouvert = true; }
      else out.push("<h" + Math.max(2, n) + ' id="' + id + '">' + mdEnLigne(m[2]) + "</h" + Math.max(2, n) + ">");
      i++; continue;
    }
    if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)){ out.push("<hr>"); i++; continue; }
    if(/^\s*\|/.test(l) && i + 1 < L.length && /^\s*\|?\s*:?-{2,}/.test(L[i + 1])){
      const tete = cellules(l); i += 2; const rangs = [];
      while(i < L.length && /^\s*\|/.test(L[i])){ rangs.push(cellules(L[i])); i++; }
      out.push('<div class="dpg-tab"><table><thead><tr>' + tete.map(c => "<th>" + mdEnLigne(c) + "</th>").join("") + "</tr></thead><tbody>" + rangs.map(r => {
        const k = mdAuj(r); if(k >= 0 && !maintenant) maintenant = mdEnLigne(r[k + 1] || r[k]);
        return "<tr" + (k >= 0 ? ' class="dpg-auj"' : "") + ">" + r.map(c => "<td>" + mdPeriode(c) + "</td>").join("") + "</tr>";
      }).join("") + "</tbody></table></div>");
      continue;
    }
    if(/^\s*>/.test(l)){
      const q = []; while(i < L.length && /^\s*>/.test(L[i])){ q.push(L[i].replace(/^\s*>\s?/, "")); i++; }
      out.push("<blockquote>" + md2html(q.join("\n"), pre + "q" + i).html + "</blockquote>"); continue;
    }
    if(lst.test(l)){
      /* listes imbriquées : la profondeur suit le retrait (2 à 4 espaces) */
      const pile = [];
      while(i < L.length && (lst.test(L[i]) || (/^\s{2,}\S/.test(L[i]) && pile.length))){
        const x = lst.exec(L[i]);
        if(!x){ out.push(" " + mdEnLigne(L[i].trim())); i++; continue; }
        const r = x[1].replace(/\t/g, "    ").length, ord = /\d/.test(x[2]);
        while(pile.length && r < pile[pile.length - 1].r){ out.push("</li></" + pile.pop().t + ">"); }
        if(!pile.length || r > pile[pile.length - 1].r){ const t = ord ? "ol" : "ul"; pile.push({r, t}); out.push("<" + t + ">"); }
        else out.push("</li>");
        let txt = x[3], coche = "";
        if(/^\[[ xX]\]\s/.test(txt)){ coche = txt[1] === " " ? "☐ " : "☑ "; txt = txt.slice(4); }
        out.push("<li>" + coche + mdEnLigne(txt)); i++;
      }
      while(pile.length) out.push("</li></" + pile.pop().t + ">");
      continue;
    }
    const p = [];
    while(i < L.length && L[i].trim() && !/^(#{1,6}\s|\s*>|\s*\|)/.test(L[i]) && !lst.test(L[i])){ p.push(L[i]); i++; }
    out.push("<p>" + p.map(mdEnLigne).join("<br>") + "</p>");
  }
  fermer();
  return {html: out.join(""), maintenant};
}
const MD_TXT = {};
async function mdTexte(url, id){
  if(MD_TXT[id]) return MD_TXT[id];
  const r = await fetch(url); if(!r.ok) throw new Error("Ce document ne s’ouvre pas pour l’instant.");
  return MD_TXT[id] = await r.text();
}
/* imprime un seul bloc : copié au premier niveau de la page, le reste caché le temps de l'impression */
function mdImprimer(a){
  const c = a.cloneNode(true); c.id = "dpg-impr"; c.querySelectorAll("details").forEach(d => { d.open = true; }); c.querySelectorAll(".dpg-mdb").forEach(n => n.remove());
  document.body.appendChild(c); document.documentElement.classList.add("dpg-impr");
  const fin = () => { c.remove(); document.documentElement.classList.remove("dpg-impr"); window.removeEventListener("afterprint", fin); };
  window.addEventListener("afterprint", fin); window.print(); setTimeout(() => { if(c.isConnected && !matchMedia("print").matches) fin(); }, 60000);
}

async function appel(action, corps){
  const mdp = prof(), h = {"content-type": "application/json"}; if(mdp) h["x-prof"] = mdp; else corps.jeton = compte().jeton || "";
  let r, d = null;
  try{ r = await fetch(API + (mdp ? "/prof/" : "/") + action, {method: "POST", headers: h, body: JSON.stringify(corps)}); d = await r.json(); }catch(e){}
  if(!r || !r.ok || !d) throw new Error((d && d.erreur) || "Le serveur ne répond pas. Réessaie dans un instant.");
  return d;
}

function monter(z){
  if(z.dataset.monte) return; z.dataset.monte = "1";
  const page = z.dataset.documents, estProf = !!prof(), CLE = "classe.documents." + page, estMeth = page === "methodes";
  /* page d'une seule classe (Augustin, 31/12/2026) : un filtre par séquence (la partie du document) remplace le filtre par niveau */
  const chant = page === "p-langue-chantiers", nivPage = page === "p-latin-et-antiquite-progression" ? "5" : chant ? "6" : (/^p-litterature-([3-6])(?:--|$)/.exec(page) || [])[1] || "";
  /* groupe où un document se range : sa fiche (Méthodes) ou sa partie */
  const grp = d => estMeth ? mFiche(d) + (mEx(d) ? "e" : "r") : (d.rub || "");
  let D = null, quand = 0, choix = {};
  try{ choix = JSON.parse(sessionStorage.getItem(CLE)) || {}; }catch(e){}
  /* la classe choisie par l'enseignant est la même sur toutes les pages */
  if(estProf) try{ const c = sessionStorage.getItem(CLASSE); if(c && c !== choix.c) choix = {c}; }catch(e){}
  const garder = () => { try{ sessionStorage.setItem(CLE, JSON.stringify(choix)); if(estProf) sessionStorage.setItem(CLASSE, choix.c); }catch(e){} };
  const lien = (d, dl) => API + "/documents-fichier?page=" + encodeURIComponent(page) + "&id=" + encodeURIComponent(d.id) + "&p=" + encodeURIComponent(D.passe) + (dl ? "&dl=1" : "");

  /* ---------- état choisi ---------- */
  const visees = () => D.classes.filter(c => choix.c === TOUTES || c.id === choix.c);
  /* l'état d'un document pour la classe choisie ; "" si les classes n'ont pas le même */
  const etat = d => { if(!estProf) return d.etat; const E = new Set(visees().map(c => d.etats[c.id] || "gris")); return E.size === 1 ? [...E][0] : ""; };
  function dansLeFiltre(d){
    if(nivPage) return !choix.s || (d.rub || "") === choix.s;
    if(!choix.n || d.niv.includes(choix.n)) return true;
    /* un document ouvert pour la classe se voit toujours au niveau de cette classe */
    const cl = estProf ? (visees().length === 1 ? visees()[0].nom : "") : D.classe;
    return choix.n === niveauDe(cl) && etat(d) === "ouvert";
  }

  /* ---------- affichage ---------- */
  function carte(d, i, L){
    const e = etat(d), ouvert = estProf || e === "ouvert", nom = NB + ': ' + esc(d.titre);
    const infos = [TYPES[d.ext] || d.ext.toUpperCase(), d.pages ? d.pages + "\u00a0page" + (d.pages > 1 ? "s" : "") : "", d.taille ? poids(d.taille) : ""].filter(Boolean).join(" · ");
    const niv = nivPage ? "" : NIVEAUX.filter(n => d.niv.includes(n[0])).map(n => '<span>' + n[1] + '</span>').join("");
    let bas = "";
    if(d.url) bas = '<a class="dpg-b' + (estProf ? "" : " principal") + '" target="_blank" rel="noopener" href="' + esc(d.url) + '" aria-label="Ouvrir le lien' + nom + '">Ouvrir</a>';
    if(ouvert && d.taille) bas = (d.ext === "md" ? '<button type="button" class="dpg-b' + (estProf ? "" : " principal") + '" data-lire="' + esc(d.id) + '" aria-label="Lire' + nom + '">Lire</button>'
      : d.lire ? '<a class="dpg-b' + (estProf ? "" : " principal") + '" target="_blank" rel="noopener" href="' + esc(lien(d)) + '" aria-label="Consulter' + NB + ': ' + esc(d.titre) + '">Consulter</a>' : "")
      + '<a class="dpg-b" download="' + esc(d.titre.replace(/[\\/:*?"<>|]+/g, " ").trim() + "." + d.ext) + '" href="' + esc(lien(d, 1)) + '" aria-label="Télécharger' + NB + ': ' + esc(d.titre) + '">Télécharger</a>';
    if(estProf) bas += '<button type="button" class="dpg-b" data-modifier="' + esc(d.id) + '" aria-label="Modifier' + NB + ': ' + esc(d.titre) + '">Modifier</button>'
      + '<span class="dpg-or"><button type="button" data-monter="' + esc(d.id) + '"' + (i ? "" : " disabled") + ' title="Monter" aria-label="Monter' + nom + '">' + HAUT + '</button><button type="button" data-descendre="' + esc(d.id) + '"' + (i < L.length - 1 ? "" : " disabled") + ' title="Descendre" aria-label="Descendre' + nom + '">' + BAS + '</button></span>';
    return '<li class="dpg-c ' + (estProf ? "dpg-e-" + (e || "varie") : ouvert ? "dpg-e-ouvert" : "dpg-e-gris") + '" data-id="' + esc(d.id) + '"><div class="dpg-h"><span class="dpg-i">' + (e === "ouvert" || estProf ? (d.ext === "lien" ? LIEN : FICHE) : CADENAS) + '</span><div><h3>' + esc(d.titre) + '</h3>'
      + (d.desc ? '<p class="dpg-x">' + esc(d.desc) + '</p>' : "") + '<p class="dpg-m">' + (niv ? '<span class="dpg-n">' + niv + '</span>' : "") + '<span>' + infos + '</span></p></div></div>'
      + (estProf && !D.seul && !d.prof && visees().length ? '<div class="dpg-et"><div class="dpg-seg" role="group" aria-label="État pour la classe choisie">' + ETATS.map(x => '<button type="button" data-etat="' + x[0] + '" aria-pressed="' + (x[0] === e) + '">' + x[1] + '</button>').join("") + '</div>' + (e ? "" : '<span class="dpg-v">Différent selon les classes</span>') + '</div>' : "")
      + (bas ? '<div class="dpg-a">' + bas + '</div>' : '<p class="dpg-f">Pas encore ouvert</p>') + '</li>';
  }
  /* Méthodes : une ligne par document, sans résumé, numérotée « fiche.rang » */
  function ligne(d, num, i, G){
    const e = etat(d), ouvert = estProf || e === "ouvert", nom = NB + ': ' + esc(d.titre);
    const infos = [TYPES[d.ext] || d.ext.toUpperCase(), d.pages ? d.pages + "\u00a0page" + (d.pages > 1 ? "s" : "") : ""].filter(Boolean).join(" · ");
    const niv = NIVEAUX.filter(n => d.niv.includes(n[0])).map(n => n[1]).join(" ");
    let bas = "";
    if(d.url) bas = '<a class="dpg-b" target="_blank" rel="noopener" href="' + esc(d.url) + '" aria-label="Ouvrir le lien' + nom + '">Ouvrir</a>';
    if(ouvert && d.taille) bas = (d.lire ? '<a class="dpg-b" target="_blank" rel="noopener" href="' + esc(lien(d)) + '" aria-label="Consulter' + nom + '">Consulter</a>' : "")
      + '<a class="dpg-b" download="' + esc(d.titre.replace(/[\\/:*?"<>|]+/g, " ").trim() + "." + d.ext) + '" href="' + esc(lien(d, 1)) + '" aria-label="Télécharger' + nom + '">Télécharger</a>';
    if(estProf) bas += '<button type="button" class="dpg-b" data-modifier="' + esc(d.id) + '" aria-label="Modifier' + nom + '">Modifier</button>'
      + '<span class="dpg-or"><button type="button" data-monter="' + esc(d.id) + '"' + (i ? "" : " disabled") + ' title="Monter" aria-label="Monter' + nom + '">' + HAUT + '</button><button type="button" data-descendre="' + esc(d.id) + '"' + (i < G.length - 1 ? "" : " disabled") + ' title="Descendre" aria-label="Descendre' + nom + '">' + BAS + '</button></span>';
    return '<li class="dpg-ld ' + (estProf ? "dpg-e-" + (e || "varie") : ouvert ? "dpg-e-ouvert" : "dpg-e-gris") + '" data-id="' + esc(d.id) + '"><span class="dpg-no">' + num + '</span>'
      + '<div class="dpg-lt"><span class="dpg-lti">' + esc(d.titre) + '</span><span class="dpg-lm">' + [d.prof ? "Réservé à l’enseignant" : mEx(d) ? "Entrainement" : "Fiche de référence", infos, niv].filter(Boolean).join(" · ") + '</span></div>'
      + (bas ? '<div class="dpg-a">' + bas + '</div>' : '<span class="dpg-f">Pas encore ouvert</span>')
      + (estProf && !D.seul && !d.prof && visees().length ? '<div class="dpg-et"><div class="dpg-seg" role="group" aria-label="État pour la classe choisie">' + ETATS.map(x => '<button type="button" data-etat="' + x[0] + '" aria-pressed="' + (x[0] === e) + '">' + x[1] + '</button>').join("") + '</div>' + (e ? "" : '<span class="dpg-v">Différent selon les classes</span>') + '</div>' : "")
      + '</li>';
  }
  const ficheBtn = f => '<button type="button" class="dpg-lien" data-aller="' + f + '">' + f + '. ' + esc(M_FICHES[f]) + '</button>';
  function dessinerMeth(L, vue){
    const n = choix.n || "", col = M_COL[n];
    if(choix.v === "p"){
      if(n){
        const A = M_ANNEE[n], niv = NIVEAUX.find(x => x[0] === n)[1];
        vue.innerHTML = '<p class="dpg-pb"><b>' + niv + ' · ' + esc(A.but) + '</b><br>Priorité' + NB + ': ' + esc(A.prio) + '.</p>'
          + '<div class="dpg-tw"><table class="dpg-tb"><thead><tr><th scope="col">Période</th><th scope="col">Fiche</th><th scope="col">Objectif</th></tr></thead><tbody>'
          + A.l.map(x => '<tr><td>' + esc(x[0]) + '</td><td>' + ficheBtn(x[1]) + '</td><td>' + esc(x[2]) + '</td></tr>').join("") + '</tbody></table></div>'
          + '<p class="dpg-pc">Compétences à ' + ({"6": "installer", "3": "maitriser"}[n] || "développer") + NB + ': ' + esc(A.comp) + '.</p>';
      } else vue.innerHTML = '<p class="dpg-pb">Les mêmes méthodes de la 6ᵉ à la 3ᵉ, de plus en plus exigeantes.</p><div class="dpg-tw"><table class="dpg-tb dpg-tb4"><thead><tr><th scope="col">Fiche</th>' + NIVEAUX.map(x => '<th scope="col">' + x[1] + '</th>').join("") + '</tr></thead><tbody>'
          + M_PALIERS.slice(1).map((P, k) => '<tr><td>' + ficheBtn(k + 1) + '</td>' + P.map(x => '<td>' + (x ? esc(x) : '<span class="dpg-tiret" aria-label="non travaillée">—</span>') + '</td>').join("") + '</tr>').join("") + '</tbody></table></div>';
      return;
    }
    let h = "", frise = "";
    M_PARTIES.forEach(([l, t, F, verbe, suite, coul, pic]) => {
      const it = F.filter(f => col === undefined || M_PALIERS[f][col] || L.some(d => mFiche(d) === f)).map(f => {
        const G = L.filter(d => mFiche(d) === f && !mEx(d)).concat(L.filter(d => mFiche(d) === f && mEx(d)));
        return '<li class="dpg-fi" data-fiche="' + f + '" tabindex="-1"><div class="dpg-fh"><span class="dpg-fn">' + f + '</span><h4>' + esc(M_FICHES[f]) + '</h4></div>'
          + (G.length ? '<ol class="dpg-fl">' + G.map((d, i) => { const S = G.filter(x => mEx(x) === mEx(d)); return ligne(d, f + "." + (i + 1), S.indexOf(d), S); }).join("") + '</ol>' : '<p class="dpg-av">Fiche à venir</p>') + '</li>';
      });
      if(!it.length) return;
      const st = ' style="--g:var(--c-' + coul + ')"', ico = '<svg class="dpg-p" viewBox="0 0 24 24" aria-hidden="true">' + pic + '</svg>';
      frise += '<li' + st + '><button type="button" data-domaine="' + l + '"><span class="dpg-di">' + ico + '</span><b>' + esc(verbe) + '</b><small>' + F[0] + (F.length > 1 ? "\u2009à\u2009" + F[F.length - 1] : "") + '</small></button></li>';
      h += '<section class="dpg-pa" data-domaine="' + l + '" tabindex="-1"' + st + '><h3 class="dpg-dt"><span class="dpg-di">' + ico + '</span><span><b>' + esc(verbe) + '</b> ' + esc(suite) + '</span></h3><ol class="dpg-fs">' + it.join("") + '</ol></section>';
    });
    const A = L.filter(d => !mFiche(d));
    if(A.length) h += '<section class="dpg-pa"><h3 class="dpg-rub">Autres documents</h3><ol class="dpg-fl dpg-fl0">' + A.map((d, i) => ligne(d, String(i + 1), i, A)).join("") + '</ol></section>';
    vue.innerHTML = (frise ? '<ol class="dpg-frise" aria-label="Les domaines">' + frise + '</ol>' : "") + h;
  }
  /* progression vue par séance (01/01/2027) : module seances.js, chargé à la demande */
  const parSea = () => !estMeth && D.docs.some(d => d.sea);
  let SEA = null;
  async function vueSeances(vue){
    /* le filtre par séquence choisit la séquence montrée ; le filtre par niveau ne sert pas ici */
    z.querySelectorAll(".dpg-t [data-n]").forEach(b => { b.parentElement.hidden = true; });
    const annee = z.querySelector('.dpg-t [data-s=""]'); if(annee) annee.textContent = chant ? "Présentation" : "Progression";
    if(!window.SEANCES){
      vue.innerHTML = '<p class="dpg-x">Chargement…</p>'; const B = MOI.replace(/documents\.js.*$/, ""), V = "?v=8";
      if(!document.querySelector("link[data-sea]")){ const l = document.createElement("link"); l.rel = "stylesheet"; l.href = B + "seances.css" + V; l.dataset.sea = ""; document.head.append(l); }
      try{ await new Promise((oui, non) => { const s = document.createElement("script"); s.src = B + "seances.js" + V; s.onload = oui; s.onerror = non; document.head.append(s); }); }
      catch(e){ vue.innerHTML = '<p role="alert">La vue par séance ne se charge pas. Recharge la page.</p>'; return; }
      if(!parSea() || !vue.isConnected) return;
    }
    const direct = !!cible; cible = "";
    SEA = SEANCES.monter(vue, {page, D, direct, prof: estProf, choix, garder, filtre: !annee ? null : r => annee.parentElement.querySelectorAll("[data-s]").forEach(b => {
        const o = b.dataset.s === r, g = b.parentElement; b.setAttribute("aria-pressed", String(o)); if(o && g.scrollWidth > g.clientWidth) g.scrollLeft = b.offsetLeft - g.offsetLeft - (g.clientWidth - b.offsetWidth) / 2; }), outils: {esc, mdSup, md2html, mdTexte},
      lien: (d, dl) => API + "/documents-fichier?page=" + encodeURIComponent(d.page || page) + "&id=" + encodeURIComponent(d.id) + "&p=" + encodeURIComponent(D.passe) + (dl ? "&dl=1" : "")});
  }
  function dessiner(){
    if(!z.querySelector(".dpg-r")) return;
    /* la séquence choisie a pu être renommée ou vidée */
    if(nivPage && choix.s && !D.docs.some(d => d.rub === choix.s)) choix.s = "";
    let L = D.docs.filter(dansLeFiltre); const vue = z.querySelector(".dpg-r");
    z.querySelectorAll("[data-n]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.n === choix.n)));
    z.querySelectorAll("[data-s]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.s === (choix.s || ""))));
    z.querySelectorAll("[data-v]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === (choix.v || ""))));
    z.querySelectorAll(".dpg-t [data-n]").forEach(b => { b.parentElement.hidden = false; }); SEA = null;
    const tt = z.querySelector('.dpg-t [data-s=""]'); if(tt) tt.textContent = chant ? "Tous" : "Toutes";
    if(!estProf && !estMeth) L.sort((a, b) => (b.etat === "ouvert") - (a.etat === "ouvert"));
    const nb = e => L.filter(d => !d.prof && etat(d) === e).length, p = (n, s) => n + "\u00a0" + s + (n > 1 ? "s" : "");
    z.querySelector(".dpg-k").textContent = !L.length ? "" : estProf ? (visees().length && !D.seul ? [p(nb("ouvert"), "ouvert"), p(nb("gris"), "grisé"), p(nb("cache"), "caché")].join(" · ") : p(L.length, "document"))
      : D.classe ? p(nb("ouvert"), "document") + " ouvert" + (nb("ouvert") > 1 ? "s" : "") + " pour ta classe" : p(L.length, "document");
    if(parSea()){ z.querySelector(".dpg-k").textContent = ""; return vueSeances(vue); }
    if(estMeth){ if(choix.v === "p") z.querySelector(".dpg-k").textContent = ""; return dessinerMeth(L, vue); }
    /* .md « affiché sur la page » (d.afficher) : lu en pleine largeur, au-dessus des autres documents */
    const A = L.filter(d => d.afficher && d.ext === "md" && d.taille && (estProf || etat(d) === "ouvert")); L = L.filter(d => !A.includes(d));
    const hautMd = A.map(d => article(d, true)).join("");
    /* parties : les documents sans partie d'abord, puis chaque partie dans l'ordre de son premier document */
    const P = [""]; L.forEach(d => { if(!P.includes(d.rub || "")) P.push(d.rub); });
    vue.innerHTML = hautMd + (L.length ? P.map(r => { const l = L.filter(d => (d.rub || "") === r); return l.length ? (r ? '<h3 class="dpg-rub">' + esc(r) + '</h3>' : "") + '<ul class="dpg-l">' + l.map(carte).join("") + '</ul>' : ""; }).join("")
      : A.length ? "" : '<p class="dpg-vide">' + (D.docs.length ? "Aucun document pour ce niveau." : "Aucun document sur cette page pour l’instant.") + '</p>');
    A.forEach(d => remplir(vue.querySelector('[data-mdid="' + CSS.escape(d.id) + '"]'), d));
  }
  /* un .md mis en forme : barre (déplier, télécharger, imprimer, modifier), aujourd'hui, sommaire, texte */
  function article(d, plein){
    return '<article class="dpg-md' + (plein ? " plein" : "") + '" data-mdid="' + esc(d.id) + '"><div class="dpg-mdb">' + (plein ? '<h3 class="dpg-mdt">' + esc(d.titre) + '</h3>' : "") + '<span class="dpg-mda">'
      + '<button type="button" class="dpg-b" data-mddeplier aria-pressed="false">Tout déplier</button>'
      + '<a class="dpg-b" download="' + esc(d.titre.replace(/[\\/:*?"<>|]+/g, " ").trim() + ".md") + '" href="' + esc(lien(d, 1)) + '">Télécharger le .md</a>'
      + '<button type="button" class="dpg-b" data-mdimpr>Imprimer</button>'
      + (estProf && plein ? '<button type="button" class="dpg-b" data-modifier="' + esc(d.id) + '" aria-label="Modifier' + NB + ': ' + esc(d.titre) + '">Modifier</button>' : "")
      + '</span></div><div class="dpg-mdc"><p class="dpg-x">Chargement…</p></div></article>';
  }
  async function remplir(a, d){
    if(!a) return; const c = a.querySelector(".dpg-mdc");
    try{
      const r = md2html(await mdTexte(lien(d), page + "/" + d.id + "/" + (d.taille || 0)), "md-" + d.id.replace(/[^\w-]/g, ""));
      const div = document.createElement("div"); div.innerHTML = r.html;
      /* le titre du fichier, déjà dans la barre ou la fenêtre, n'est pas répété */
      if(div.firstElementChild && div.firstElementChild.tagName === "H2"){ div.firstElementChild.remove(); r.html = div.innerHTML; }
      const h2 = [...div.querySelectorAll("h2")];
      c.innerHTML = (r.maintenant ? '<p class="dpg-maint"><b>En ce moment</b>' + r.maintenant + '</p>' : "")
        + (h2.length >= 3 ? '<nav class="dpg-som" aria-label="Sommaire du document">' + h2.map(h => '<button type="button" data-mdaller="' + h.id + '">' + h.innerHTML + '</button>').join("") + '</nav>' : "") + r.html;
      const auj = c.querySelector(".dpg-auj"); if(auj){ const s = auj.closest("details"); if(s) s.open = true; }
    }catch(e){ c.innerHTML = '<p role="alert">' + esc(e.message) + '</p>'; }
  }
  function lire(d){
    const w = document.createElement("dialog"); w.className = "dpg-d dpg-dmd"; w.setAttribute("aria-labelledby", "dpg-dt");
    w.innerHTML = '<div class="dpg-dh"><h2 id="dpg-dt">' + esc(d.titre) + '</h2><button type="button" class="dpg-dx" aria-label="Fermer">' + CROIX + '</button></div><div class="dpg-db">' + article(d, false) + '</div>';
    document.body.appendChild(w); w.addEventListener("close", () => w.remove()); w.querySelector(".dpg-dx").addEventListener("click", () => w.close());
    w.addEventListener("click", clicMd); remplir(w.querySelector(".dpg-md"), d); w.showModal();
  }
  function clicMd(e){
    const b = e.target.closest("button"); if(!b) return;
    const a = b.closest(".dpg-md");
    if(b.dataset.mddeplier !== undefined){ const o = b.getAttribute("aria-pressed") !== "true"; a.querySelectorAll("details").forEach(x => { x.open = o; }); b.setAttribute("aria-pressed", String(o)); b.textContent = o ? "Tout replier" : "Tout déplier"; }
    else if(b.dataset.mdimpr !== undefined) mdImprimer(a);
    else if(b.dataset.mdaller){ const h = a.querySelector("#" + CSS.escape(b.dataset.mdaller)); if(h) h.scrollIntoView({block: "start", behavior: "smooth"}); }
    else return;
    e.stopPropagation();
  }
  const intro = () => D.intro ? '<div class="dpg-intro">' + D.intro.split(/\n{2,}/).map(p => '<p>' + esc(p).replace(/\n/g, "<br>") + '</p>').join("") + '</div>' : "";
  function structure(){
    if(estProf && "reserve" in z.dataset && !D.docs.length && !D.intro){ z.innerHTML = ""; return; }   /* page réservée qui a son propre contenu et aucun document */
    if(!estProf && !D.docs.length){
      if(D.intro) z.innerHTML = intro();
      else if(z.dataset.vide === undefined) z.innerHTML = "suite" in z.dataset ? "" : '<p class="dpg-vide">Aucun document sur cette page pour l’instant.</p>';
      return;
    }
    if(estProf){
      if(choix.c !== TOUTES && !D.classes.some(c => c.id === choix.c)){ choix.c = D.classes.length ? D.classes[0].id : TOUTES; choix.n = niveauDe((D.classes[0] || {}).nom); }
    } else if(choix.n === undefined || choix.de !== (D.classe || "")){ choix.n = niveauDe(D.classe); choix.de = D.classe || ""; }
    const SQ = nivPage ? [...new Set(D.docs.map(d => d.rub).filter(Boolean))] : [], court = r => chant ? r.replace(/^C(\d) · .*$/, "Chantier\u00a0$1") : (/^Séquence\s\d+/.exec(r) || [r])[0];
    const seg = nivPage ? (SQ.length > 1 ? '<div class="dpg-seg" role="group" aria-label="' + (chant ? "Chantier" : "Séquence") + '"><button type="button" data-s="">Toutes</button>' + SQ.map(r => '<button type="button" data-s="' + esc(r) + '" title="' + esc(r) + '">' + esc(court(r)) + '</button>').join("") + '</div>' : "")
      : '<div class="dpg-seg" role="group" aria-label="Niveau">' + [["", "Tous"]].concat(NIVEAUX).map(n => '<button type="button" data-n="' + n[0] + '">' + n[1] + '</button>').join("") + '</div>';
    let haut = "";
    if(estProf) haut = '<div class="dpg-g">' + (D.seul ? '<p class="dpg-x">Page réservée à l’enseignant' + NB + ': toi seul vois ces documents.</p>' : D.classes.length ? '<label>Classe<select class="dpg-s">' + D.classes.map(c => '<option value="' + esc(c.id) + '">' + esc(c.nom) + '</option>').join("") + (D.classes.length > 1 ? '<option value="*">Toutes mes classes</option>' : "") + '</select></label>'
        : '<p class="dpg-x">Crée d’abord une classe dans l’espace enseignant du Laboratoire.</p>') + '<div class="dpg-ga"><button type="button" class="dpg-b dpg-ti">' + (D.intro ? "Modifier le texte" : "Ajouter un texte") + '</button><button type="button" class="dpg-b dpg-ln">Ajouter un lien</button><button type="button" class="dpg-b principal dpg-plus">Ajouter un document</button></div></div>'
      + (D.seul ? "" : '<p class="dpg-x dpg-aide"><b>Ouvert</b>' + NB + ': les élèves de la classe consultent et téléchargent. <b>Grisé</b>' + NB + ': ils voient seulement le titre. <b>Caché</b>' + NB + ': ils ne le voient pas.</p>');
    else if(!D.classe) haut = '<div class="dpg-g"><p>' + (D.expire ? "Ta session a expiré" + NB + ": reconnecte-toi pour ouvrir les documents de ta classe." : "Connecte-toi pour ouvrir les documents de ta classe.") + '</p><button type="button" class="dpg-b principal dpg-co">Se connecter</button></div>';
    const vues = estMeth ? '<div class="dpg-seg" role="group" aria-label="Affichage"><button type="button" data-v="">Les fiches</button><button type="button" data-v="p">La progression</button></div>' : "";
    z.innerHTML = haut + (haut && D.intro ? '<div class="dpg-sep"></div>' : "") + intro() + '<div class="dpg-t">' + vues + seg + '<p class="dpg-k"></p></div><p class="dpg-err" role="alert" hidden></p><div class="dpg-r"></div>'
      + (estProf && D.retires ? '<p class="dpg-ret">' + D.retires + "\u00a0fiche" + (D.retires > 1 ? "s" : "") + ' de départ retirée' + (D.retires > 1 ? "s" : "") + '. <button type="button" class="dpg-lien dpg-remet">Remettre</button></p>' : "");
    const s = z.querySelector(".dpg-s"); if(s) s.value = choix.c;
    dessiner();
  }
  const dire = m => { const p = z.querySelector(".dpg-err"); if(p){ p.textContent = m || ""; p.hidden = !m; } };
  /* adresse directe d'un document, #page--onglet--document (programme de l'année, 01/01/2027) : la séance s'ouvre, une fiche est montrée et encadrée */
  let cible = location.hash.split("--").slice(1).pop() || "";
  function viser(){
    const d = D.docs.find(x => x.id === cible); if(!d){ cible = ""; return; }
    history.replaceState(history.state, "", location.hash.slice(0, -cible.length - 2));
    if(d.sea){ choix.e = d.id; if(nivPage) choix.s = d.rub || ""; } else { choix.v = ""; if(nivPage) choix.s = d.rub || ""; }
  }
  function montrer(){
    const sel = '.dpg-r [data-id="' + CSS.escape(cible) + '"]'; let n = z.querySelector(sel); if(!n && choix.n){ choix.n = ""; dessiner(); n = z.querySelector(sel); }
    cible = ""; if(!n) return;
    n.classList.add("dpg-vise"); n.scrollIntoView({block: "center"}); const a = n.querySelector("a,button"); if(a) a.focus({preventScroll: true});
  }
  async function charger(){
    try{ D = await appel("documents", {page}); quand = Date.now(); if(cible) viser(); structure(); if(cible && !parSea()) montrer(); }
    catch(e){ if(!D && !("suite" in z.dataset) && !("vide" in z.dataset)) z.innerHTML = '<p role="alert">' + esc(e.message) + '</p>'; }
  }

  /* ---------- actions ---------- */
  z.addEventListener("click", clicMd);
  z.addEventListener("click", async e => {
    const b = e.target.closest("button"); if(!b || b.closest(".dpg-mda,.dpg-som")) { if(b && b.dataset.modifier) fenetre(D.docs.find(d => d.id === b.dataset.modifier)); return; }
    if(b.dataset.lire){ const d = D.docs.find(x => x.id === b.dataset.lire); if(d) lire(d); return; }
    if(b.dataset.n !== undefined){ choix.n = b.dataset.n; garder(); dessiner(); }
    else if(b.dataset.s !== undefined && SEA) SEA.sequence(b.dataset.s);
    else if(b.dataset.s !== undefined){ choix.s = b.dataset.s; garder(); dessiner(); }
    else if(b.dataset.v !== undefined){ choix.v = b.dataset.v; garder(); dessiner(); }
    else if(b.dataset.domaine){ const s = z.querySelector('section[data-domaine="' + b.dataset.domaine + '"]'); if(s){ s.scrollIntoView({block: "start", behavior: "smooth"}); s.focus({preventScroll: true}); } }
    else if(b.dataset.aller){
      choix.v = ""; if(choix.n && !M_PALIERS[+b.dataset.aller][M_COL[choix.n]]) choix.n = ""; garder(); dessiner();
      const f = z.querySelector('[data-fiche="' + b.dataset.aller + '"]'); if(f){ f.scrollIntoView({block: "start", behavior: "smooth"}); f.focus({preventScroll: true}); }
    }
    else if(b.classList.contains("dpg-co")){ if(window.CONNEXION) CONNEXION.ouvrir(); else location.href = "/labo/?retour=/"; }
    else if(b.classList.contains("dpg-plus")) fenetre(null);
    else if(b.classList.contains("dpg-ln")) fenetre(null, true);
    else if(b.classList.contains("dpg-ti")) fenetreTexte();
    else if(b.dataset.monter || b.dataset.descendre) ranger(b.dataset.monter || b.dataset.descendre, b.dataset.monter ? -1 : 1);
    else if(b.dataset.modifier) fenetre(D.docs.find(d => d.id === b.dataset.modifier));
    else if(b.dataset.etat){
      const id = b.closest("[data-id]").dataset.id; dire(""); b.closest(".dpg-seg").querySelectorAll("button").forEach(x => { x.disabled = true; });
      try{ D = await appel("documents-etat", {page, id, etat: b.dataset.etat, classes: visees().map(c => c.id)}); }catch(err){ dire(err.message); }
      dessiner(); const n = z.querySelector('[data-id="' + id + '"] [data-etat="' + b.dataset.etat + '"]'); if(n) n.focus({preventScroll: true});
    }
    else if(b.classList.contains("dpg-remet")){ try{ D = await appel("documents-remettre", {page}); structure(); }catch(err){ dire(err.message); } }
  });
  z.addEventListener("change", e => {
    if(!e.target.matches(".dpg-s")) return;
    choix.c = e.target.value; const c = visees(); choix.n = c.length === 1 && choix.c !== TOUTES ? niveauDe(c[0].nom) : ""; garder(); dessiner();
  });

  /* échange un document avec son voisin affiché, dans la même partie */
  async function ranger(id, sens){
    const d = D.docs.find(x => x.id === id), V = D.docs.filter(x => dansLeFiltre(x) && grp(x) === grp(d)), v = V[V.indexOf(d) + sens]; if(!v) return;
    const ids = D.docs.map(x => x.id), i = ids.indexOf(id), j = ids.indexOf(v.id); [ids[i], ids[j]] = [ids[j], ids[i]]; dire("");
    try{ D = await appel("documents-ordre", {page, ids}); }catch(err){ dire(err.message); }
    dessiner(); const c = z.querySelector('[data-id="' + id + '"]'), n = c && (c.querySelector(sens < 0 ? "[data-monter]:enabled" : "[data-descendre]:enabled") || c.querySelector(".dpg-or button:enabled")); if(n) n.focus();
  }

  function fenetreTexte(){
    const w = document.createElement("dialog"); w.className = "dpg-d"; w.setAttribute("aria-labelledby", "dpg-dt");
    w.innerHTML = '<form><div class="dpg-dh"><h2 id="dpg-dt">Texte de la page</h2><button type="button" class="dpg-dx" aria-label="Fermer">' + CROIX + '</button></div><div class="dpg-db"><label>Texte de présentation<textarea name="t" rows="8" maxlength="3000">' + esc(D.intro) + '</textarea><small>Visible par tous, au-dessus des documents. Laisse vide pour l’enlever.</small></label><p class="dpg-err" role="alert" hidden></p></div><div class="dpg-df"><button type="submit" class="dpg-b principal">Enregistrer</button></div></form>';
    document.body.appendChild(w); w.addEventListener("close", () => w.remove()); w.querySelector(".dpg-dx").addEventListener("click", () => w.close());
    w.querySelector("form").addEventListener("submit", async e => {
      e.preventDefault(); const b = w.querySelector("[type=submit]"), er = w.querySelector(".dpg-err"); b.disabled = true;
      try{ D = await appel("documents-intro", {page, intro: w.querySelector("textarea").value}); structure(); w.close(); }catch(err){ er.textContent = err.message; er.hidden = false; b.disabled = false; }
    });
    w.showModal(); w.querySelector("textarea").focus();
  }

  /* ---------- fenêtre « Ajouter » / « Modifier » ---------- */
  function fenetre(d, unLien){
    unLien = d ? d.ext === "lien" : unLien; const quoi = unLien ? "lien" : "document";
    const w = document.createElement("dialog"); w.className = "dpg-d"; w.setAttribute("aria-labelledby", "dpg-dt");
    const nivs = d && d.niv.length ? d.niv : nivPage ? [nivPage] : choix.n ? [choix.n] : [], une = choix.c !== TOUTES ? choix.c : "";
    w.innerHTML = '<form><div class="dpg-dh"><h2 id="dpg-dt">' + (d ? "Modifier le " : "Ajouter un ") + quoi + '</h2><button type="button" class="dpg-dx" aria-label="Fermer">' + CROIX + '</button></div><div class="dpg-db">'
      + (unLien ? '<label>Adresse<input type="url" name="url" maxlength="1000" required placeholder="https://" value="' + esc(d ? d.url : "") + '"></label>' : '<label>' + (d ? "Remplacer le fichier (facultatif)" : "Fichier") + '<input type="file" name="f" accept=".pdf,.png,.jpg,.jpeg,.webp,.mp3,.docx,.pptx,.xlsx,.odt,.odp,.ods,.md"' + (d ? "" : " required") + '><small>PDF, image, Word, PowerPoint, Excel, OpenDocument, MP3 ou texte .md, ' + Math.floor(D.max / 1048576) + '\u00a0Mo au plus</small></label>')
      + '<label>Titre<input type="text" name="titre" maxlength="120" required value="' + esc(d ? d.titre : "") + '"></label>'
      + (estMeth ? '<label>Fiche<select class="dpg-s" name="fiche"><option value="0">Aucune (autres documents)</option>' + M_PARTIES.map(p => '<optgroup label="' + esc(p[1]) + '">' + p[2].map(f => '<option value="' + f + '"' + (d && mFiche(d) === f ? " selected" : "") + '>' + f + '. ' + esc(M_FICHES[f]) + '</option>').join("") + '</optgroup>').join("") + '</select><small>Le document se range sous cette fiche et prend son numéro.</small></label>'
        + '<label>Sorte de document<select class="dpg-s" name="sorte"><option value="">Fiche de référence</option><option value="Entrainement"' + (d && mEx(d) ? " selected" : "") + '>Entrainement (exercices d’application, par niveau)</option></select></label>'
      : '<label>Description (facultatif)<textarea name="desc" rows="2" maxlength="300">' + esc(d ? d.desc : "") + '</textarea></label>'
      + '<label>' + (chant ? "Chantier" : nivPage ? "Séquence" : "Partie de la page") + ' (facultatif)<input type="text" name="rub" maxlength="60" list="dpg-rubs" value="' + esc(d ? d.rub : nivPage ? choix.s || "" : "") + '"><small>Par exemple «' + "\u00a0" + (chant ? "C4 · L’enquête de Renart" : nivPage ? "Séquence 2 · Voyage au pays des géants" : '1<sup>er</sup> trimestre') + "\u00a0" + '»' + NB + ': les documents d’une même partie sont regroupés sous ce titre.</small><datalist id="dpg-rubs">' + [...new Set(D.docs.map(x => x.rub).filter(Boolean))].map(r => '<option value="' + esc(r) + '">').join("") + '</datalist></label>')
      + (!unLien && !estMeth ? '<label class="dpg-ca"><input type="checkbox" name="afficher"' + (d && d.afficher ? " checked" : "") + '>Afficher en pleine page (fichier .md seulement)</label>' : "")
      + '<fieldset' + (nivPage ? ' hidden' : "") + '><legend>Niveaux</legend>' + NIVEAUX.map(n => '<label class="dpg-ca"><input type="checkbox" name="niv" value="' + n[0] + '"' + (nivs.includes(n[0]) ? " checked" : "") + '>' + n[1] + '</label>').join("") + '</fieldset>'
      + (d || D.seul || !D.classes.length ? "" : '<fieldset><legend>Ouvrir tout de suite pour</legend>' + D.classes.map(c => '<label class="dpg-ca"><input type="checkbox" name="cl" value="' + esc(c.id) + '"' + (c.id === une ? " checked" : "") + '>' + esc(c.nom) + '</label>').join("") + '</fieldset>')
      + '<p class="dpg-err" role="alert" hidden></p></div><div class="dpg-df">' + (d ? '<button type="button" class="dpg-b dpg-sup">Supprimer</button>' : "") + '<button type="submit" class="dpg-b principal">' + (d ? "Enregistrer" : "Ajouter") + '</button></div></form>';
    document.body.appendChild(w);
    const f = w.querySelector("form"), er = w.querySelector(".dpg-err"), ok = f.querySelector("[type=submit]");
    const mal = m => { er.textContent = m; er.hidden = !m; if(m) er.scrollIntoView({block: "nearest"}); };
    const occupe = o => w.querySelectorAll(".dpg-df button").forEach(b => { b.disabled = o; });
    w.addEventListener("close", () => w.remove());
    w.querySelector(".dpg-dx").addEventListener("click", () => w.close());
    /* le nom du fichier propose un titre : « Méthode | Le champ lexical.pdf » donne « Le champ lexical » */
    if(!unLien) f.f.addEventListener("change", () => { const x = f.f.files[0]; if(x && !f.titre.value.trim()) f.titre.value = x.name.normalize("NFC").replace(/\.[^.]+$/, "").split("|").pop().replace(/_/g, " ").trim().slice(0, 120); });
    f.addEventListener("submit", async e => {
      e.preventDefault(); mal("");
      const x = unLien ? null : f.f.files[0], coches = n => [...f.querySelectorAll('[name="' + n + '"]:checked')].map(c => c.value);
      if(!coches("niv").length) return mal("Choisis au moins un niveau.");
      if(x && x.size > D.max) return mal("Ce fichier est trop lourd" + NB + ": " + poids(x.size) + ".");
      occupe(true); const mot = ok.textContent; ok.textContent = x ? "Envoi…" : mot;
      try{
        const corps = estMeth ? {page, id: d ? d.id : "", titre: f.titre.value, rub: f.sorte.value, desc: d ? d.desc : "", fiche: +f.fiche.value, niv: coches("niv"), classes: coches("cl")}
          : {page, id: d ? d.id : "", titre: f.titre.value, rub: f.rub.value, desc: f.desc.value, niv: coches("niv"), classes: coches("cl"), afficher: !!(f.afficher && f.afficher.checked)};
        if(unLien) corps.url = f.url.value.trim();
        if(x){ corps.nom = x.name; corps.contenu = await new Promise((oui, non) => { const l = new FileReader(); l.onload = () => oui(l.result.split(",")[1] || ""); l.onerror = () => non(new Error("Ce fichier ne se lit pas.")); l.readAsDataURL(x); }); }
        D = await appel("documents-enregistrer", corps); structure(); w.close();
      }catch(err){ mal(err.message); occupe(false); ok.textContent = mot; }
    });
    const sup = w.querySelector(".dpg-sup");
    if(sup) sup.addEventListener("click", async () => {
      if(!sup.dataset.sur){ sup.dataset.sur = "1"; sup.textContent = "Confirmer la suppression"; mal(d.base ? "La fiche disparaitra de la liste pour toutes les classes. Tu pourras la remettre ensuite." : (unLien ? "Le lien sera supprimé" : "Le document et son fichier seront supprimés") + " pour toutes les classes. C’est définitif."); return; }
      occupe(true);
      try{ D = await appel("documents-supprimer", {page, id: d.id}); structure(); w.close(); }catch(err){ mal(err.message); occupe(false); }
    });
    w.showModal(); (d ? f.titre : unLien ? f.url : f.f).focus();
  }

  /* l'enseignant ouvre une fiche pendant le cours : la liste se met à jour quand l'élève revient sur la page */
  document.addEventListener("visibilitychange", function suivre(){
    if(!z.isConnected) return document.removeEventListener("visibilitychange", suivre);
    if(!estProf && D && !document.hidden && Date.now() - quand > 20000) charger();
  });
  charger();
}
/* ---------- espace « Gérer les pages » (enseignant) ----------
   rubs : le plan du site [{t, col, pages: [{vue, t, d, prof, contenu, enfant}]}] ; vue : la page ouverte, ou "" pour la liste */
async function gestion(z, rubs, vue){
  const P = rubs.flatMap(r => r.pages), pg = P.find(p => p.vue === vue);
  if(pg){
    z.innerHTML = '<p class="dpg-retour"><a class="dpg-b" href="#gestion">Toutes les pages</a><a class="dpg-b" href="#' + esc(pg.vue) + '">Voir la page</a></p><h3 class="dpg-gt">' + esc(pg.parent ? pg.parent + " › " + pg.t : pg.t) + '</h3>'
      + (pg.contenu ? '<p class="dpg-x">Cette page a déjà un contenu' + NB + ': les documents s’affichent en dessous.</p>' : '<p class="dpg-x">Cette page est «' + "\u00a0" + 'en construction' + "\u00a0" + '» tant qu’elle n’a ni texte ni document.</p>')
      + '<div class="dpg" data-documents="' + esc(pg.vue) + '"><p>Chargement…</p></div>';
    return monter(z.querySelector("[data-documents]"));
  }
  z.innerHTML = '<p>Chargement…</p>';
  let r; try{ r = await appel("documents-pages", {}); }catch(e){ z.innerHTML = '<p role="alert">' + esc(e.message) + '</p>'; return; }
  const ligne = p => {
    const x = r.pages[p.vue], ouv = x ? r.classes.filter(c => x.ouverts[c.id]).map(c => esc(c.nom) + "\u00a0(" + x.ouverts[c.id] + ")") : [];
    const nb = x ? x.n + "\u00a0document" + (x.n > 1 ? "s" : "") + (x.intro ? " · texte" : "") : p.contenu ? "Contenu du site" : "Vide";
    return '<li' + (p.parent ? ' class="dpg-enf"' : "") + '><a href="#gestion--' + esc(p.vue) + '"><b>' + esc(p.t) + (p.prof ? ' <em>réservée à l’enseignant</em>' : "") + '</b><span>' + nb + (ouv.length ? '<br>Ouvert' + NB + ': ' + ouv.join(", ") : "") + '</span></a></li>';
  };
  z.innerHTML = rubs.map(r => '<section class="dpg-rb" style="--g:var(--c-' + esc(r.col) + ')"><h3>' + esc(r.t) + '</h3><ul>' + r.pages.map(ligne).join("") + '</ul></section>').join("");
}
/* pages qui ont des documents ou un texte, une seule demande par visite */
let liste = null;
const pages = () => liste = liste || window.PAGES_DOC || fetch(API + "/documents-pages", {method: "POST", body: "{}"}).then(r => r.ok ? r.json() : {pages: {}}).then(r => r.pages || {}).catch(() => ({}));
window.DOCUMENTS = {monter, gestion, pages};
})();
