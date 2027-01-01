/* Programme de l’année (Augustin, 01/01/2027) : toute l’année jour par jour, pour l’enseignant.
   Les données (emploi du temps compris) ne sont PAS dans ce dépôt public : c’est le document « programme-annee » (json, chiffré) de la page
   p-ma-classe-programme-de-l-annee, construit par progressions/programme-annee/programme.py et lu avec le mot de passe de l’enseignant.
   Les liens vers une séance ou une fiche ajoutent l’identifiant du document à l’adresse de la page (#page--onglet--document) : documents.js l’ouvre. */
window.PROGRAMME = (() => {
"use strict";
const API = "/labo/api", LABO = "/labo/", ROUTES = {"mots": "/mots/", "lire/poesie": "/lire/poesie/", "histoire-du-francais": "/histoire-du-francais/", "flashcards": "/flashcards/"};
const PAGE = "p-ma-classe-programme-de-l-annee", CLE = "classe.programme.an", NB = "\u202f", INS = "\u00a0";
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"], MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Aout", "Septembre", "Octobre", "Novembre", "Décembre"];
const TYPES = {inst: "Installation", nat: "Évaluation nationale", labo: "Laboratoire", dg: "Demi-groupe", vdc: "Vie de classe", eval: "Évaluation", marge: "Heure libre", evt: "À noter"};
const FILTRES = [["", "Tout"], ["ch", "Chantiers"], ["ev", "Évaluations"], ["dg", "Demi-groupes"], ["vdc", "Vie de classe"], ["me", "Fiches méthode"]];
const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
/* titres : *italique* et 1ᵉʳ en vrai exposant */
const mef = t => esc(t).replace(/\*([^*]+)\*/g, "<i>$1</i>").replace(/1ᵉʳ/g, "1<sup>er</sup>").replace(/(\d)ᵉ/g, "$1<sup>e</sup>");
const p2 = n => String(n).padStart(2, "0"), date = iso => { const [a, m, j] = iso.split("-"); return new Date(+a, +m - 1, +j); };
const fr = d => p2(d.getDate()) + "/" + p2(d.getMonth() + 1) + "/" + d.getFullYear(), iso = d => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()), plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const adresse = l => l.k === "labo" ? LABO + l.v : l.k === "route" ? ROUTES[l.v] : l.k === "ext" ? l.v : "#" + l.v;
const dehors = l => l.k === "labo" || l.k === "route" || l.k === "ext";
const lien = (l, c) => '<a' + (c ? ' class="' + c + '"' : "") + ' href="' + esc(adresse(l)) + '"' + (dehors(l) ? ' target="_blank" rel="noopener"' : "") + '>' + mef(l.t) + '</a>';

/* le détail d'une heure, montré seulement en infobulle (Augustin, 01/01/2027 : « une vue beaucoup plus synthétique avec un calendrier de l'année ») */
const GROUPES = [["chantier", "Chantier"], ["seance", "Séance"], ["eval", "Documents"], ["fiche", "Fiche méthode"], ["labo", "Laboratoire"], ["autre", "À ouvrir"]];
const principal = e => e.se ? {k: "s", t: e.se[0].t, v: e.se[0].v} : (e.l || [])[0];
function detail(e, D, nom, j){
  const g = {}, sq = e.s && D.sequences[e.s], d = date(j), p = principal(e);
  (e.l || []).forEach(l => { const k = ["chantier", "seance", "eval", "fiche", "labo"].includes(l.k) ? l.k : "autre"; (g[k] = g[k] || []).push(l); });
  const quand = e.dg ? e.dg.map(x => x[0] + INS + "(" + x[1].replace(" ", INS) + ")").join(", ") : e.h || "heure à préciser";
  const quoi = sq ? "Séquence" + INS + e.s.slice(-1) + " · séance" + (/et/.test(e.num) ? "s" : "") + INS + e.num + (e.ev ? " · évaluation" : "") : e.ty === "vdc" ? "Vie de classe · séance" + INS + e.num : TYPES[e.ty];
  return '<p class="pga-q"><b>' + mef(nom(e.c)) + '</b> · ' + JOURS[d.getDay() - 1].toLowerCase() + " " + fr(d) + " · " + esc(quand) + '</p><p class="pga-sq">' + quoi + '</p>'
    + '<p class="pga-t">' + (e.se ? e.se.map(s => lien({k: "s", t: s.t, v: s.v})).join("<br>") : p ? lien(Object.assign({}, p, {t: e.t})) : mef(e.t)) + '</p>'
    + (e.n || e.lieu ? '<p class="pga-n">' + [e.lieu ? esc(e.lieu) + "." : "", e.n ? mef(e.n) : ""].filter(Boolean).join(" ") + '</p>' : "")
    + GROUPES.filter(x => g[x[0]]).map(x => '<p class="pga-l"><b>' + (x[0] === "fiche" && g.fiche.length > 1 ? "Fiches méthode" : x[1]) + '</b>' + g[x[0]].map(l => lien(l)).join("") + '</p>').join("");
}
/* étiquette d'une heure : numéro de la séance, ou un mot court */
const court = e => e.ch ? "C" + (/--c(\d)-/.exec(e.l.find(l => l.k === "chantier").v) || [])[1] : e.s ? e.num.replace(" et ", "+") : {inst: "Inst.", nat: "Nat.", labo: "Labo", dg: "½ gr.", vdc: "VC", eval: "Éval.", marge: "", evt: ""}[e.ty];
/* titre écrit dans la case, sans ce que l’étiquette dit déjà */
const CHANT = ["Le son [é]", "L’accord du verbe avec son sujet", "Le groupe nominal", "Les compléments circonstanciels", "L’imparfait et le passé simple", "Les types de phrases"];
const titre = e => { if(e.ch){ const l = e.l.filter(x => x.k === "chantier"); return CHANT[+court(e)[1]] + " (" + l.map(x => +x.v.slice(-2)).join(" et ") + ")"; }
  return (e.se ? e.se.map(x => x.t).join(" / ") : e.t.replace(/^(Laboratoire|Installation \(\d\))\s*:\s*/, "").replace(/^Évaluation (de |sur les )/, "")).replace(/^./, c => c.toUpperCase()); };
const genre = e => e.ev ? "ev" : e.ch ? "ch" : e.s ? "se" : e.ty === "labo" || e.ty === "dg" ? "dg" : e.ty;

/* ---------- vue ---------- */
function dessiner(z, D){
  let E = {c: D.classes[0].id, f: ""};   /* une classe à la fois : la vue reste courte */ try{ E = Object.assign(E, JSON.parse(sessionStorage.getItem(CLE))); }catch(e){}
  const garder = () => { try{ sessionStorage.setItem(CLE, JSON.stringify(E)); }catch(e){} };
  const nom = c => (D.classes.find(x => x.id === c) || {}).nom || "", auj = iso(new Date()), SEM = new Map(D.semaines.map(s => [s.l, s.s]));
  const enVac = j => D.vacances.find(v => v.du <= j && j <= v.au), T = [];   /* T : toutes les heures, l'étiquette porte leur rang */
  const corps = e => { const n = court(e); return '<span class="pga-x">' + (n ? '<b>' + n + '</b> ' : "") + mef(titre(e)) + '</span>'; };
  const puce = (e, j) => { const p = principal(e), i = T.push([e, j]) - 1, sq = e.s && D.sequences[e.s];
    const at = ' class="pga-p g-' + genre(e) + '" data-i="' + i + '" data-t="' + [e.ty, e.ch ? "ch" : "", e.ev ? "ev" : "", e.dg ? "dg" : "", (e.l || []).some(l => l.k === "fiche") ? "me" : ""].join(" ") + '"' + (sq ? ' style="--s:' + sq.c + '"' : "") + ' aria-label="' + esc(nom(e.c) + ", " + fr(date(j)) + NB + ": " + (e.se ? e.se.map(x => x.t).join(" ; ") : e.t)) + '"';
    return p ? '<a' + at + ' href="' + esc(adresse(p)) + '"' + (dehors(p) ? ' target="_blank" rel="noopener"' : "") + '>' + corps(e) + '</a>' : '<button type="button"' + at + '>' + corps(e) + '</button>'; };
  /* un mois : une ligne par semaine, du lundi au jeudi (aucun cours le vendredi) */
  const mois = (a, m) => {
    let d = new Date(a, m, 1), h = ""; d = plus(d, -((d.getDay() + 6) % 7)); let vac = "";
    for(; d < new Date(a, m + 1, 1); d = plus(d, 7)){
      const J = [0, 1, 2, 3].map(k => plus(d, k)), dans = x => x.getMonth() === m || m === 5 && x.getMonth() === 6;
      /* repère du jour quand il n’a pas de case : vendredi, week-end ou vacances */
      const ici = () => { const k = (date(auj) - d) / 864e5; if(Math.round(k) >= 0 && Math.round(k) < 7 && dans(date(auj)) && (k > 3.5 || enVac(auj))){ const V = enVac(auj); h += '<p class="pga-ici"><b>Aujourd’hui</b> ' + ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"][date(auj).getDay()] + " " + fr(date(auj)) + (V ? " · " + esc(V.t.toLowerCase().replace("noël", "Noël").replace("toussaint", "Toussaint")) : "") + '</p>'; } };
      if(!J.some(dans)){ ici(); continue; }
      const v = enVac(iso(J[0])), w = v && J.every(x => !dans(x) || enVac(iso(x)));
      if(w){ if(vac !== v.t) h += '<p class="pga-v">' + esc(v.t) + '</p>'; vac = v.t; ici(); continue; }
      h += '<span class="pga-ab" title="Semaine ' + (SEM.get(iso(d)) || "") + '">' + (SEM.get(iso(d)) || "") + '</span>' + J.map(x => { const j = iso(x), L = D.jours[j] || [], F = D.feries[j];
        if(!dans(x)) return '<div class="pga-d hors"></div>';
        return '<div class="pga-d' + (j === auj ? " auj" : j < auj ? " passe" : "") + (F ? " ferie" : "") + '"' + (F ? ' title="' + "Férié" + NB + ": " + esc(F) + '"' : "") + '><span class="pga-no">' + (x.getDate() === 1 && x.getMonth() !== m ? "1<sup>er</sup>" + INS + "juil." : x.getDate()) + (j === auj ? ' <b>Aujourd’hui</b>' : "") + (F ? " · " + esc(F) : "") + '</span>'
          + D.classes.map(c => { const H = L.filter(e => e.c === c.id); return H.length ? '<div class="pga-c" data-c="' + c.id + '"><span class="pga-cn">' + mef(c.nom.replace(" ", INS)) + '</span><span class="pga-ps">' + H.map(e => puce(e, j)).join("") + '</span></div>' : ""; }).join("") + '</div>'; }).join(""); ici();
    }
    return '<section class="pga-m' + (a + "-" + p2(m + 1) === auj.slice(0, 7) ? " cours" : "") + '"><h3>' + MOIS[m] + " " + a + '</h3><div class="pga-g"><span></span>' + ["Lundi", "Mardi", "Mercredi", "Jeudi"].map(x => '<span class="pga-jt">' + x + '</span>').join("") + h + '</div></section>';
  };
  const seg = (k, t, L) => '<div class="pga-seg" role="group" aria-label="' + t + '">' + L.map(x => '<button type="button" data-' + k + '="' + x[0] + '">' + mef(x[1]) + '</button>').join("") + '</div>';
  const A = +D.semaines[0].l.slice(0, 4), sequences = (pre, c) => '<p class="pga-sl" data-sl="' + c + '">' + Object.keys(D.sequences).filter(s => s.startsWith(pre)).sort().map(s => '<a href="#' + esc(D.sequences[s].v) + '" style="--s:' + D.sequences[s].c + '"><b>' + s.slice(-1) + '</b>' + mef(D.sequences[s].t) + '</a>').join("") + '</p>';
  z.innerHTML = '<div class="pga"><div class="pga-o">' + seg("k", "Classe", D.classes.map(c => [c.id, c.nom]).concat([["", "Les trois"]])) + seg("f", "Contenu à mettre en valeur", FILTRES) + '<button type="button" class="pga-va">Aujourd’hui</button></div>'
    + '<div class="pga-sls">' + sequences("l6", "68 66") + sequences("l5", "5") + '</div>'
    + '<div class="pga-an">' + [8, 9, 10, 11, 0, 1, 2, 3, 4, 5].map(m => mois(m > 7 ? A : A + 1, m)).join("") + '<p class="pga-le"><span><i class="pga-p g-se">5</i> séance</span><span><i class="pga-p g-ch">C3</i> chantier</span><span><i class="pga-p g-ev">8</i> évaluation</span><span><i class="pga-p g-dg">Labo</i> demi-groupes</span><span><i class="pga-p g-vdc">VC</i> vie de classe</span><span><i class="pga-p g-inst">Inst.</i> installation</span><span><i class="pga-p g-marge">&nbsp;</i> autre heure</span><span>A, B : semaines</span></p></div></div>';
  const R = z.firstElementChild;
  function filtrer(){
    if(!D.classes.some(c => c.id === E.c)) E.c = ""; if(!FILTRES.some(f => f[0] === E.f)) E.f = "";
    R.querySelectorAll("[data-k]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.k === E.c)));
    R.querySelectorAll("button[data-f]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.f === E.f)));
    R.classList.toggle("une", !!E.c);
    /* une colonne presque vide pour cette classe laisse sa place aux autres */
    const n = [0, 0, 0, 0]; Object.keys(D.jours).forEach(j => { if(D.jours[j].some(e => e.c === E.c)) n[date(j).getDay() - 1]++; });
    R.style.setProperty("--cols", n.map(x => E.c && x < 8 ? "minmax(0,.6fr)" : "minmax(0,1fr)").join(" "));
    R.querySelectorAll("[data-c]").forEach(d => { d.hidden = !!E.c && d.dataset.c !== E.c; });
    R.querySelectorAll("[data-sl]").forEach(d => { d.hidden = !!E.c && !d.dataset.sl.split(" ").includes(E.c); });
    R.querySelectorAll("[data-i]").forEach(p => p.classList.toggle("pale", !!E.f && !p.dataset.t.split(" ").includes(E.f)));
  }
  /* ---------- infobulle : au survol, au clavier, ou au premier toucher sur une tablette ---------- */
  const B = document.createElement("div"); B.className = "pga-i"; B.hidden = true; B.id = "pga-i"; B.setAttribute("role", "group"); B.setAttribute("aria-label", "Détail"); let qui = null, t = 0, doigt = false;
  const fermer = () => { clearTimeout(t); if(qui) qui.removeAttribute("aria-describedby"); B.hidden = true; qui = null; };
  function ouvrir(p){
    clearTimeout(t); if(qui === p) return; fermer(); qui = p; const [e, j] = T[+p.dataset.i], sq = e.s && D.sequences[e.s];
    B.innerHTML = detail(e, D, nom, j); B.style.setProperty("--s", sq ? sq.c : "var(--muted)"); p.after(B); B.hidden = false; p.setAttribute("aria-describedby", "pga-i");
    B.style.left = B.style.top = "0"; const o = B.getBoundingClientRect(), r = p.getBoundingClientRect(), lar = document.documentElement.clientWidth, main = R.getBoundingClientRect();
    const x = Math.max(Math.max(8, main.left), Math.min(r.left + r.width / 2 - o.width / 2, Math.min(lar - 8, main.right) - o.width)), y = r.bottom + o.height + 6 > innerHeight && r.top - o.height - 6 > 0 ? r.top - o.height - 4 : r.bottom + 4;
    B.style.left = x - o.left + "px"; B.style.top = y - o.top + "px";
  }
  const plusTard = () => { clearTimeout(t); t = setTimeout(fermer, 220); };
  R.addEventListener("pointerover", ev => { if(ev.pointerType === "touch") return; const p = ev.target.closest("[data-i]"); if(p){ clearTimeout(t); if(qui) ouvrir(p); else t = setTimeout(() => ouvrir(p), 90); } else if(ev.target.closest(".pga-i")) clearTimeout(t); });
  R.addEventListener("pointerout", ev => { if(ev.pointerType !== "touch" && ev.target.closest("[data-i],.pga-i")) plusTard(); });
  R.addEventListener("pointerdown", ev => { doigt = ev.pointerType === "touch"; });
  R.addEventListener("focusin", ev => { const p = ev.target.closest("[data-i]"); if(p && p.matches(":focus-visible") && !doigt) ouvrir(p); });
  R.addEventListener("focusout", ev => { if(!doigt && qui && !(ev.relatedTarget && (B.contains(ev.relatedTarget) || ev.relatedTarget === qui))) plusTard(); });
  R.addEventListener("keydown", ev => { doigt = false; if(ev.key === "Escape" && qui){ const p = qui; p.focus(); fermer(); } });
  R.addEventListener("click", ev => {
    const p = ev.target.closest("[data-i]"), a = ev.target.closest("a"), b = ev.target.closest("button");
    if(p && (doigt || !a)){ ev.preventDefault(); if(qui === p && doigt) fermer(); else ouvrir(p); return; }
    /* le bouton Précédent du navigateur ramène au même endroit */
    if(a){ if(a.getAttribute("href")[0] === "#"){ E.y = Math.round(window.scrollY); garder(); } return; }
    if(!ev.target.closest(".pga-i")) fermer();
    if(!b) return;
    if(b.classList.contains("pga-va")){ const c = R.querySelector(".pga-d.auj,.pga-ici") || R.querySelector(".pga-d:not(.passe):not(.hors)"); if(c) c.scrollIntoView({block: "center", behavior: "smooth"}); return; }
    if(b.dataset.k !== undefined) E.c = b.dataset.k; else if(b.dataset.f !== undefined) E.f = b.dataset.f; else return;
    garder(); filtrer();
  });
  filtrer();
  /* après afficher(), qui remonte en haut de la page */
  if(E.y){ const y = E.y; delete E.y; garder(); setTimeout(() => window.scrollTo(0, y), 30); }
}

let PRET = null;   /* données gardées tant que la page du site reste ouverte */
async function monter(z){
  if(z.dataset.monte) return; z.dataset.monte = "1";
  if(PRET) return dessiner(z, PRET);
  z.innerHTML = '<p>Chargement…</p>';
  try{
    const prof = sessionStorage.getItem("labo.prof") || "";
    const r = await fetch(API + "/prof/documents", {method: "POST", headers: {"content-type": "application/json", "x-prof": prof}, body: JSON.stringify({page: PAGE})});
    const D = await r.json().catch(() => null); if(!r.ok || !D) throw new Error((D && D.erreur) || "Le programme ne se charge pas. Recharge la page.");
    const d = D.docs.find(x => x.ext === "json"); if(!d) throw new Error("Le programme de l’année n’est pas encore en ligne.");
    const f = await fetch(API + "/documents-fichier?page=" + PAGE + "&id=" + encodeURIComponent(d.id) + "&p=" + encodeURIComponent(D.passe)); if(!f.ok) throw new Error("Le programme ne se charge pas. Recharge la page.");
    PRET = await f.json(); if(z.isConnected) dessiner(z, PRET);
  }catch(e){ z.innerHTML = '<p role="alert"></p>'; z.firstChild.textContent = e.message; }
}
return {monter};
})();
