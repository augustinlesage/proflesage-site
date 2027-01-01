/* Programme de l’année (Augustin, 01/01/2027) : toute l’année jour par jour, pour l’enseignant.
   Les données (emploi du temps compris) ne sont PAS dans ce dépôt public : c’est le document « programme-annee » (json, chiffré) de la page
   p-ma-classe-programme-de-l-annee, construit par progressions/programme-annee/programme.py et lu avec le mot de passe de l’enseignant.
   Les liens vers une séance ou une fiche ajoutent l’identifiant du document à l’adresse de la page (#page--onglet--document) : documents.js l’ouvre. */
window.PROGRAMME = (() => {
"use strict";
const API = "/labo/api", LABO = "/labo/", ROUTES = {"mots": "/mots/", "lire/poesie": "/lire/poesie/", "histoire-du-francais": "/histoire-du-francais/", "flashcards": "/flashcards/"};
const PAGE = "p-ma-classe-programme-de-l-annee", CLE = "classe.programme", NB = "\u202f", INS = "\u00a0";
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"], MOIS = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "aout", "sept.", "oct.", "nov.", "déc."];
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

/* une heure de la journée */
const GROUPES = [["chantier", "Chantier"], ["seance", "Séance"], ["eval", "Documents"], ["fiche", "Fiche méthode"], ["labo", "Laboratoire"], ["autre", "À ouvrir"]];
function heure(e, D, nom){
  const sq = e.s && D.sequences[e.s], g = {};
  (e.l || []).forEach(l => { const k = ["chantier", "seance", "eval", "fiche", "labo"].includes(l.k) ? l.k : "autre"; (g[k] = g[k] || []).push(l); });
  const quand = e.dg ? e.dg.map(x => x[0] + INS + "(" + x[1].replace(" ", INS) + ")").join(", ") : e.h;
  const et = [e.ch ? "Chantier" : "", e.ev && e.ty !== "nat" && e.ty !== "eval" ? "Évaluation" : "", e.dg && e.ty !== "dg" ? "Demi-groupes" : "", TYPES[e.ty] || ""].filter(Boolean);
  const premier = !e.se && (e.l || [])[0];
  return '<li class="pga-e" data-c="' + e.c + '" data-t="' + [e.ty, e.ch ? "ch" : "", e.ev ? "ev" : "", e.dg ? "dg" : "", g.fiche ? "me" : ""].join(" ") + '"' + (sq ? ' style="--s:' + sq.c + '"' : "") + '>'
    + '<p class="pga-q"><b>' + mef(nom(e.c)) + '</b> ' + (quand ? esc(quand) : "heure à préciser") + '</p>'
    + (et.length || e.prop ? '<p class="pga-et">' + et.map(x => '<span>' + x + '</span>').join("") + (e.prop ? '<span class="pga-pr">Heure proposée</span>' : "") + '</p>' : "")
    + (sq ? '<p class="pga-sq">' + "Séquence" + INS + e.s.slice(-1) + " · séance" + (/et/.test(e.num) ? "s" : "") + INS + e.num + '</p>' : e.ty === "vdc" ? '<p class="pga-sq">' + "Vie de classe · séance" + INS + e.num + '</p>' : "")
    + '<p class="pga-t">' + (e.se ? e.se.map(s => lien({k: "s", t: s.t, v: s.v})).join('<br>') : premier ? lien(Object.assign({}, premier, {t: e.t})) : mef(e.t)) + '</p>'
    + (e.lieu ? '<p class="pga-n">' + esc(e.lieu) + '</p>' : "") + (e.n ? '<p class="pga-n">' + mef(e.n.replace(/^Heure proposée, à poser dans Pronote\.\s*/, "")) + '</p>' : "")
    + GROUPES.filter(x => g[x[0]]).map(x => '<p class="pga-l"><b>' + (x[0] === "fiche" && g.fiche.length > 1 ? "Fiches méthode" : x[1]) + '</b>' + g[x[0]].map(l => lien(l)).join("") + '</p>').join("") + '</li>';
}

/* ---------- vue ---------- */
function dessiner(z, D){
  let E = {c: "", f: ""}; try{ E = Object.assign(E, JSON.parse(sessionStorage.getItem(CLE))); }catch(e){}
  const garder = () => { try{ sessionStorage.setItem(CLE, JSON.stringify(E)); }catch(e){} };
  const nom = c => (D.classes.find(x => x.id === c) || {}).nom || "", auj = iso(new Date()), SEM = D.semaines;
  const cette = SEM.find(s => iso(plus(date(s.l), 6)) >= auj) || SEM[SEM.length - 1], enCours = cette.l <= auj;
  /* frise : une colonne par semaine de cours, une ligne par classe, une barre par séquence */
  const col = l => SEM.findIndex(s => s.l === l) + 2, lundi = j => { const d = date(j); return iso(plus(d, -((d.getDay() + 6) % 7))); };
  let tetes = "", m0 = -1, deb = 0; const mois = [];
  SEM.forEach((s, i) => { const d = plus(date(s.l), 3).getMonth(); if(d !== m0 && i < SEM.length - 1){ mois.push({m: d, i, l: s.l, n: 1}); m0 = d; } else mois[mois.length - 1].n++; });
  tetes = mois.map(x => '<button type="button" class="pga-m" data-va="' + x.l + '" style="grid-row:1;grid-column:' + (x.i + 2) + ' / span ' + x.n + '">' + MOIS[x.m] + '</button>').join("");
  const lignes = D.classes.map((c, k) => { const b = {}; Object.keys(D.jours).forEach(j => D.jours[j].forEach(e => { if(e.c === c.id && e.s){ const w = col(lundi(j)); b[e.s] = b[e.s] || [w, w, lundi(j)]; b[e.s][0] = Math.min(b[e.s][0], w); b[e.s][1] = Math.max(b[e.s][1], w); } }));
    return '<span class="pga-fc" data-fc="' + c.id + '" style="grid-row:' + (k + 2) + '"><span>' + mef(c.nom) + '</span></span>' + Object.keys(b).map(s => '<button type="button" class="pga-b" data-fc="' + c.id + '" data-va="' + b[s][2] + '" title="' + esc(D.sequences[s].t) + '" style="--s:' + D.sequences[s].c + ';grid-row:' + (k + 2) + ';grid-column:' + b[s][0] + ' / ' + (b[s][1] + 1) + '"><b>' + s.slice(-1) + '.</b> ' + mef(D.sequences[s].t) + '</button>').join(""); }).join("");
  const frise = '<div class="pga-fz" tabindex="0" role="group" aria-label="L’année en une ligne"><div class="pga-f" style="--n:' + SEM.length + '"><span class="pga-ici" style="grid-row:1 / span ' + (D.classes.length + 1) + ';grid-column:' + col(cette.l) + '" title="' + (enCours ? "Cette semaine" : "Prochaine semaine de cours") + '"></span>' + tetes + lignes + '</div></div>';
  /* semaines */
  let h = "";
  SEM.forEach((s, i) => {
    const l = date(s.l), av = i && D.vacances.find(v => v.du > SEM[i - 1].l && v.au < iso(plus(l, 1)));
    if(av) h += '<p class="pga-v"><b>' + esc(av.t) + '</b> du ' + fr(date(av.du)) + " au " + fr(date(av.au)) + '</p>';
    let js = "";
    for(let k = 0; k < 5; k++){
      const j = iso(plus(l, k)), L = D.jours[j] || [], F = D.feries[j]; if(k === 4 && !L.length && !F) continue;
      if(!L.length && !F && s.l === SEM[0].l && k === 0) continue;
      js += '<section class="pga-d' + (j === auj ? " auj" : "") + '"' + (F ? ' data-ferie' : "") + '><h4>' + JOURS[k] + " " + p2(plus(l, k).getDate()) + "/" + p2(plus(l, k).getMonth() + 1) + (j === auj ? '<span>Aujourd’hui</span>' : "") + '</h4>'
        + (F ? '<p class="pga-n">' + "Férié" + NB + ": " + esc(F) + '</p>' : "") + (L.length ? '<ol>' + L.map(e => heure(e, D, nom)).join("") + '</ol>' : F ? "" : '<p class="pga-n">Pas de cours.</p>') + '</section>';
    }
    h += '<section class="pga-s' + (s.l === cette.l && enCours ? " cette" : "") + '" id="pga-' + s.l + '" tabindex="-1"><h3>Semaine du ' + fr(l) + ' <small>semaine ' + s.s + (s.s === "A" ? ", demi-groupes" : "") + (s.l === cette.l && enCours ? " · cette semaine" : "") + '</small></h3><div class="pga-j">' + js + '</div></section>';
  });
  const seg = (k, t, L) => '<div class="pga-seg" role="group" aria-label="' + t + '">' + L.map(x => '<button type="button" data-' + k + '="' + x[0] + '">' + mef(x[1]) + '</button>').join("") + '</div>';
  z.innerHTML = '<div class="pga">' + frise + '<div class="pga-o">' + seg("k", "Classe", [["", "Toutes"]].concat(D.classes.map(c => [c.id, c.nom]))) + seg("f", "Contenu", FILTRES)
    + '<button type="button" class="pga-va" data-va="' + cette.l + '">' + (enCours ? "Cette semaine" : "Semaine du " + fr(date(cette.l))) + '</button></div><p class="pga-vide" role="status" hidden>Aucune heure ne correspond à ces deux choix.</p>' + h + '</div>';
  const R = z.firstElementChild;
  function filtrer(){
    if(!D.classes.some(c => c.id === E.c)) E.c = ""; if(!FILTRES.some(f => f[0] === E.f)) E.f = "";
    R.querySelectorAll("[data-k]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.k === E.c)));
    R.querySelectorAll("button[data-f]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.f === E.f)));
    R.querySelectorAll("[data-fc]").forEach(b => b.classList.toggle("pale", !!E.c && b.dataset.fc !== E.c));
    R.classList.toggle("trie", !!E.f); let n = 0;
    R.querySelectorAll(".pga-e").forEach(e => { e.hidden = !!E.c && e.dataset.c !== E.c || !!E.f && !e.dataset.t.split(" ").includes(E.f); if(!e.hidden) n++; });
    R.querySelectorAll(".pga-d").forEach(d => { const v = !!d.querySelector(".pga-e:not([hidden])"); d.classList.toggle("rien", !v); d.hidden = !v && !!E.f; });
    R.querySelectorAll(".pga-s").forEach(s => { s.hidden = !!E.f && !s.querySelector(".pga-d:not([hidden])"); });
    R.querySelector(".pga-vide").hidden = n > 0;
  }
  function aller(l){ let s = R.querySelector("#pga-" + l); while(s && (s.hidden || !s.matches(".pga-s"))) s = s.nextElementSibling; if(s){ s.scrollIntoView({block: "start"}); s.focus({preventScroll: true}); } }
  R.addEventListener("click", ev => {
    const a = ev.target.closest("a"), b = ev.target.closest("button");
    /* le bouton Précédent du navigateur ramène au même endroit */
    if(a){ if(a.getAttribute("href")[0] === "#"){ E.y = Math.round(window.scrollY); garder(); } return; }
    if(!b) return;
    if(b.dataset.va) aller(b.dataset.va);
    else { if(b.dataset.k !== undefined) E.c = b.dataset.k; else if(b.dataset.f !== undefined) E.f = b.dataset.f; else return; delete E.y; garder(); filtrer(); }
  });
  filtrer();
  const fz = R.querySelector(".pga-fz"), ici = R.querySelector(".pga-ici"); if(fz.scrollWidth > fz.clientWidth) fz.scrollLeft = ici.offsetLeft - fz.clientWidth / 2;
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
