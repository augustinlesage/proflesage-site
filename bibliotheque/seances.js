/* Progression vue par séance (Augustin, 01/01/2027 : « une vue plus linéaire regroupée par séance, et un panneau où on visualise pour chaque
   séance son déroulé […] afficher tous les documents liés, on les fait défiler avec les flèches et on peut toujours les voir en plein écran »).
   Chargé par documents.js sur les pages dont des documents portent « sea » (numéro, semaine, durée, documents liés : outils/sequences.py).
   Les PDF sont dessinés par pdf.js 4.10.38 (Mozilla, licence Apache 2.0), rangé dans pdfjs/. */
(function(){
"use strict";
if(window.SEANCES) return;
const ICI = (document.currentScript && document.currentScript.src || "").replace(/seances\.js.*$/, "");
const NB = "\u202f", INS = "\u00a0";
const svg = d => '<svg class="dpg-p" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
const G = svg('<path d="m15 5-7 7 7 7"/>'), DR = svg('<path d="m9 5 7 7-7 7"/>'), X = svg('<path d="M6 6l12 12M18 6 6 18"/>');
const CRAYON = svg('<path d="M4 20l1-4.5L16.5 4a1.8 1.8 0 0 1 2.5 0l1 1a1.8 1.8 0 0 1 0 2.5L8.5 19z"/><path d="M14.5 6l3.5 3.5"/>'), PLEIN = svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), LARG = svg('<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>'), TEL = svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>');
/* documents du professeur : en plein écran, les flèches ne les montrent jamais à la classe */
const RESERVE = d => d.ext === "md" || /corrig|grille-notation|grille de notation|conduite|bilan-68/i.test(d.id + " " + d.titre);
/* page Langue › Chantiers (01/01/2027) : une partie « C3 · titre » par chantier, conduite.md en vue d’ensemble, deux séances */
const CH = "p-langue-chantiers", nomRub = r => r.replace(/^C(\d) · /, "Chantier" + INS + "$1 · ");
const court = t => t.replace(/^Fiche · (Fiche \d+ — )?/, "").replace(/^Diaporama · /, "");
const numFiche = t => (/^Fiche · Fiche (\d+)/.exec(t) || [])[1];

/* ---------- lecteur de PDF ---------- */
let lib = null; const PDFS = new Map();
const pdfjs = () => lib = lib || import(ICI + "pdfjs/pdf.min.js?v=1").then(m => { m.GlobalWorkerOptions.workerSrc = ICI + "pdfjs/pdf.worker.min.js?v=1"; return m; }).catch(e => { lib = null; throw e; });
function pdf(url, cle){
  if(!PDFS.has(cle)){
    const p = (async () => { const L = await pdfjs(), r = await fetch(url); if(!r.ok) throw new Error("Ce document ne s’ouvre pas pour l’instant."); return L.getDocument({data: new Uint8Array(await r.arrayBuffer()), isEvalSupported: false}).promise; })();
    PDFS.set(cle, p); p.catch(() => PDFS.delete(cle));
    if(PDFS.size > 8){ const k = PDFS.keys().next().value; PDFS.get(k).then(d => d.destroy()).catch(() => {}); PDFS.delete(k); }
  }
  return PDFS.get(cle);
}

/* ctx : {page, D, lien(d, dl), choix, garder, filtre(rub) ou null, outils:{esc, mdSup, md2html, mdTexte}}
   filtre (Augustin, 01/01/2027) : la page a un filtre par séquence au-dessus de la vue ; la liste ne montre que la séquence choisie.
   Renvoie {sequence(rub)}, appelé par ce filtre ("" : progression de l'année). */
function monter(z, ctx){
  const {D, choix, garder} = ctx, {esc, mdSup, md2html, mdTexte} = ctx.outils, sup = t => mdSup(esc(t));
  const chant = ctx.page === CH, nomDoc = t => chant ? court(t).replace(/^C\d · /, "") : court(t);
  const parId = new Map(D.docs.map(d => [d.id, d]));
  const lier = x => typeof x === "string" ? parId.get(x) : Object.assign({desc: "", rub: "", taille: 1, lire: true}, x);
  /* ---------- plan : une entrée « Vue d’ensemble » par séquence, puis ses séances ---------- */
  const SQ = [], parRub = new Map();
  D.docs.forEach(d => { const r = d.rub || ""; if(!parRub.has(r)){ const s = {rub: r, seances: [], autres: []}; parRub.set(r, s); SQ.push(s); } const s = parRub.get(r); (d.sea ? s.seances : s.autres).push(d); });
  const E = [];  /* toutes les entrées, dans l’ordre de l’année */
  SQ.sort((a, b) => (a.rub ? 1 : 0) - (b.rub ? 1 : 0)).forEach(s => {
    s.seances.sort((a, b) => a.sea.n - b.sea.n);
    const pris = new Set(s.seances.flatMap(d => d.sea.liens.map(x => typeof x === "string" ? x : x.page + x.id)));
    const reste = s.autres.filter(d => chant || !pris.has(d.id)), vue = reste.find(d => /-(sequence|conduite)$/.test(d.id)) || (s.rub ? null : reste.find(d => d.ext === "md"));
    s.entrees = [];
    if(reste.length) s.entrees.push({k: (s.rub ? s.seances[0] ? s.seances[0].id.replace(/-seance-\d+$/, "") : s.rub : "annee") + "-vue", titre: s.rub ? "Vue d’ensemble" : chant ? "Chantiers de grammaire" : "Progression", md: vue, docs: reste.filter(d => d !== vue), s});
    s.seances.forEach(d => s.entrees.push({k: d.id, n: d.sea.n, titre: d.titre.replace(/^Séance \d+\s*—\s*/, ""), md: d, docs: d.sea.liens.map(lier).filter(Boolean), sem: d.sea.sem, du: d.sea.du, s}));
    E.push(...s.entrees);
  });
  const date = s => { const m = /(\d\d)\/(\d\d)\/(\d{4})/.exec(s || ""); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
  const auj = new Date(); auj.setHours(0, 0, 0, 0);
  const cette = e => { const d = date(e.sem); return !!d && auj >= d && auj - d < 7 * 864e5; };
  const prochaine = () => E.find(cette) || E.find(e => { const d = date(e.sem); return d && d >= auj; }) || E.find(e => e.n) || E[0];
  /* ce qu'une séquence ouvre : sa séance de la semaine ou la prochaine, sinon sa première entrée */
  const entreeDe = r => { const s = SQ.find(x => x.rub === r && x.entrees.length), p = prochaine(); return !s ? null : p && p.s === s ? p : s.entrees[0]; };
  let cour = E.find(e => e.k === choix.e) || (ctx.filtre && choix.s && entreeDe(choix.s)) || prochaine();
  if(ctx.filtre && choix.s && cour && cour.s.rub !== choix.s) cour = entreeDe(choix.s) || cour;
  let onglet = "", rang = 0, pg = 1, sens = 0, large = false, plein = false, jeton = 0, SEC = [], ITEMS = [];
  if(!cour){ z.innerHTML = '<p class="dpg-vide">Aucune séance sur cette page pour l’instant.</p>'; return null; }

  z.innerHTML = '<div class="sea"><nav class="sea-l" aria-label="Séances">' + SQ.filter(s => s.entrees.length).map(s => {
      const li = s.entrees.map(e => '<li><button type="button" data-e="' + esc(e.k) + '"><span class="sea-n">' + (e.n || "") + '</span><span class="sea-t">' + sup(e.titre) + (e.sem ? '<small>' + (cette(e) ? "Cette semaine · " : "") + e.sem + '</small>' : "") + '</span></button></li>').join("");
      if(!s.rub) return '<div class="sea-sq" data-sq=""><ol>' + li + '</ol></div>';
      const [a, b] = nomRub(s.rub).split(" · ");
      return '<div class="sea-sq" data-sq="' + esc(s.rub) + '"><p class="sea-sqt"><b>' + esc(a) + '</b>' + (b ? '<span>' + esc(b) + '</span>' : "") + '</p><ol>' + li + '</ol></div>';
    }).join("") + '</nav><section class="sea-p" tabindex="-1"></section></div>';
  const racine = z.firstElementChild, P = racine.querySelector(".sea-p");

  /* ---------- panneau d’une séance ---------- */
  function choisir(e, o){
    cour = e; choix.e = e.k; if(ctx.filtre) choix.s = e.s.rub; garder(); onglet = ""; rang = 0; pg = 1; SEC = [];
    racine.querySelectorAll("[data-e]").forEach(b => { const c = b.dataset.e === e.k; c ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"); });
    if(ctx.filtre){ racine.querySelectorAll(".sea-sq").forEach(d => { d.hidden = d.dataset.sq !== e.s.rub; }); ctx.filtre(e.s.rub); }
    /* une seule entrée (progression de l'année) : pas de liste, le panneau prend toute la largeur */
    const seul = !!ctx.filtre && e.s.entrees.length < 2; racine.classList.toggle("seul", seul); o = o || seul && racine.classList.contains("lu");
    racine.classList.toggle("lu", !!o);
    panneau(); if(o){ const t = racine.getBoundingClientRect().top; if(t < 0 || getComputedStyle(racine.querySelector(".sea-l")).display === "none") racine.scrollIntoView({block: "start"}); }
  }
  async function panneau(){
    const e = cour, i = E.indexOf(e), moi = ++jeton;
    const [a] = nomRub(e.s.rub).split(" · ");
    P.innerHTML = '<header class="sea-h"><button type="button" class="dpg-b sea-ret" data-retour>' + "Toutes les séances" + '</button><div class="sea-ht"><p class="sea-m">' + [esc(a), e.n ? "séance" + INS + e.n : "", e.sem ? "semaine du" + INS + e.sem : "", e.du ? esc(e.du).replace(/ /g, INS) : ""].filter(Boolean).join(" · ") + '</p><h3>' + sup(e.titre) + '</h3></div>'
      + '<span class="sea-nav"><button type="button" data-seance="-1"' + (i > 0 ? "" : " disabled") + ' title="Séance précédente" aria-label="Séance précédente">' + G + '</button><button type="button" data-seance="1"' + (i < E.length - 1 ? "" : " disabled") + ' title="Séance suivante" aria-label="Séance suivante">' + DR + '</button></span></header>'
      + '<div class="sea-o"></div><div class="sea-c" aria-live="polite"><p class="dpg-x">Chargement…</p></div>';
    let txt = "";
    if(e.md) try{ txt = await mdTexte(ctx.lien(e.md), ctx.page + "/" + e.md.id + "/" + (e.md.taille || 0)); }
      catch(err){ if(moi === jeton) P.querySelector(".sea-c").innerHTML = '<p role="alert">' + esc(err.message) + '</p>'; }
    if(moi !== jeton) return;
    decouper(txt.replace(/\r/g, "")); onglets(); ouvrir(onglet || (SEC.length ? SEC[0].k : "docs"));
  }
  /* parties du .md : titres de niveau 2 ; ce qui précède (objectif, repères) va en tête du déroulé */
  function decouper(t){
    SEC = []; let tete = "";
    if(t) if(cour.n){
      const M = t.split(/^## /m); tete = M.shift().replace(/^# .*$/m, "").replace(/^\s*\*?[^\n|>]*semaine du[^\n]*$/m, "").trim();
      M.forEach(s => { const k = s.indexOf("\n"), titre = s.slice(0, k < 0 ? undefined : k).trim(), corps = k < 0 ? "" : s.slice(k + 1).trim(); SEC.push({titre, corps}); });
      const d = SEC.find(s => /^Documents/.test(s.titre)); SEC = SEC.filter(s => s !== d); cour.mat = d ? d.corps : "";
      const r = SEC.find(s => /^Déroulé/.test(s.titre)); if(r){ SEC = [r].concat(SEC.filter(s => s !== r)); r.titre = "Déroulé"; r.corps = tete + "\n\n" + r.corps; } else if(tete) SEC.unshift({titre: "Présentation", corps: tete});
    } else SEC.push({titre: /^Vie de classe/.test(cour.s.rub) ? "Programme de l’année" : chant ? (cour.s.rub ? "Conduite du chantier" : "Présentation") : cour.s.rub ? "Plan de la séquence" : "Calendrier", corps: t.replace(/^# .*$/m, "")});
    SEC.forEach((s, i) => { s.k = "s" + i; });
    ITEMS = cour.docs.slice().sort((a, b) => RESERVE(a) - RESERVE(b));
    const tr = SEC.find(s => /^Trace écrite/.test(s.titre));
    if(tr && cour.n){ const t2 = {id: "trace", titre: "Trace écrite", ext: "trace", md: tr.corps.replace(/^>\s?/gm, "")}; const k = ITEMS.findIndex(RESERVE); k < 0 ? ITEMS.push(t2) : ITEMS.splice(k, 0, t2); }
  }
  function onglets(){
    const nb = cour.docs.length, O = SEC.map(s => [s.k, sup(s.titre)]); if(ITEMS.length) O.splice(Math.min(1, O.length), 0, ["docs", "Documents" + (nb ? '<span class="sea-nb">' + nb + '</span>' : "")]);
    P.querySelector(".sea-o").innerHTML = '<div class="dpg-seg" role="group" aria-label="Parties de la séance">' + O.map(o => '<button type="button" data-o="' + o[0] + '">' + o[1] + '</button>').join("") + '</div>';
  }
  function ouvrir(o){
    onglet = o; P.querySelectorAll("[data-o]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.o === o)));
    const c = P.querySelector(".sea-c");
    if(o === "docs") return lecteur(c);
    const s = SEC.find(x => x.k === o); c.innerHTML = s ? '<div class="dpg-md"><div class="dpg-mdc">' + md2html(s.corps, "sea-" + cour.k.replace(/[^\w-]/g, "") + s.k).html + '</div></div>' : '<p class="dpg-vide">Cette séance n’a pas de déroulé écrit.</p>';
    if(s && ctx.prof && cour.md) c.insertAdjacentHTML("beforeend", '<p class="sea-src"><button type="button" class="dpg-lien" data-modifier="' + esc(cour.md.id) + '">Modifier ce texte</button><a class="dpg-lien" href="' + esc(ctx.lien(cour.md, 1)) + '">Télécharger le .md</a></p>');
    /* chaque document cité dans le texte ouvre le document */
    c.querySelectorAll("code").forEach(n => { const k = n.textContent, d = ITEMS.findIndex(x => x.id.endsWith("-" + k)); if(d >= 0){ const b = document.createElement("button"); b.type = "button"; b.className = "dpg-lien"; b.dataset.doc = d; b.innerHTML = sup(nomDoc(ITEMS[d].titre)); n.replaceWith(b); } });
    if(s && /^Déroulé/.test(s.titre) && ITEMS.length){ const l = document.createElement("div"); l.className = "sea-ch"; l.innerHTML = pastilles(-1); c.prepend(l); }
  }

  /* ---------- documents liés : pastilles, page affichée, flèches, plein écran ---------- */
  const pastilles = r => ITEMS.map((d, i) => '<button type="button" data-doc="' + i + '"' + (i === r ? ' aria-current="true"' : "") + (RESERVE(d) ? ' class="sea-res" title="Pour le professeur"' : "") + '>' + (numFiche(d.titre) ? '<b>' + numFiche(d.titre) + '</b>' : /^Diaporama/.test(d.titre) ? '<b>Diaporama</b>' : "") + '<span>' + sup(nomDoc(d.titre)) + '</span></button>').join("");
  const MAT = () => cour.mat ? '<div class="sea-mat"><h4>À prévoir</h4><div class="dpg-md"><div class="dpg-mdc">' + md2html(cour.mat.replace(/`([\w-]+)`/g, (m, k) => { const d = ITEMS.find(x => x.id.endsWith("-" + k)); return d ? "**" + court(d.titre) + "**" : m; }), "mat").html + '</div></div></div>' : "";
  function lecteur(c){
    c.innerHTML = '<div class="sea-ch">' + pastilles(rang) + '</div><div class="sea-v" tabindex="0" aria-label="Document affiché. Flèches gauche et droite pour tourner les pages.">'
      + '<div class="sea-b"><p class="sea-vt"></p><span class="sea-va"><button type="button" data-larg aria-pressed="false" title="Pleine largeur" aria-label="Pleine largeur">' + LARG + '</button><button type="button" data-mod title="Modifier ou supprimer" aria-label="Modifier ou supprimer ce document">' + CRAYON + '</button><a data-tel title="Télécharger" aria-label="Télécharger">' + TEL + '</a><button type="button" class="sea-pl" data-plein>' + PLEIN + '<span>Plein écran</span></button></span></div>'
      + '<div class="sea-z"></div><div class="sea-f"><button type="button" data-pas="-1" aria-label="Page précédente">' + G + '</button><p class="sea-k" aria-live="polite"></p><button type="button" data-pas="1" aria-label="Page suivante">' + DR + '</button></div></div>' + MAT();
    const v = c.querySelector(".sea-v"), zp = v.querySelector(".sea-z"); let x0 = null;
    zp.addEventListener("touchstart", e => { x0 = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, {passive: true});
    zp.addEventListener("touchend", e => { if(!x0) return; const t = e.changedTouches[0], dx = t.clientX - x0[0], dy = t.clientY - x0[1]; x0 = null; if(Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && zp.scrollWidth <= zp.clientWidth + 2) tourner(dx < 0 ? 1 : -1); }, {passive: true});
    montrer();
  }
  /* le document s’affiche en entier dans la fenêtre */
  const voir = () => { const v = vis(); if(v && v.getBoundingClientRect().top > innerHeight * .35) P.scrollIntoView({block: "start", behavior: "smooth"}); };
  const vis = () => P.querySelector(".sea-v");
  const pagesDe = d => d.nbp || d.pages || 1;
  async function montrer(){
    const v = vis(); if(!v) return; const d = ITEMS[rang], moi = ++sens, zp = v.querySelector(".sea-z"), L = onPeut();
    P.querySelectorAll(".sea-ch [data-doc]").forEach(b => { +b.dataset.doc === rang ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"); });
    v.querySelector(".sea-vt").innerHTML = sup(nomDoc(d.titre)); const tel = v.querySelector("[data-tel]"); const mod = v.querySelector("[data-mod]"); mod.hidden = !ctx.prof || !parId.has(d.id); mod.dataset.modifier = d.id; tel.hidden = d.ext === "trace" || !!d.url; if(!tel.hidden){ tel.href = ctx.lien(d, 1); tel.download = d.titre.replace(/[\\/:*?"<>|]+/g, " ").trim() + "." + d.ext; }
    const compter = () => { v.querySelector(".sea-k").textContent = (pagesDe(d) > 1 ? "Page" + INS + pg + INS + "sur" + INS + pagesDe(d) : "") + (L.length > 1 && L.includes(rang) ? (pagesDe(d) > 1 ? " · " : "") + "document" + INS + (L.indexOf(rang) + 1) + INS + "sur" + INS + L.length : "");
      v.querySelector('[data-pas="-1"]').disabled = pg <= 1 && !L.some(i => i < rang); v.querySelector('[data-pas="1"]').disabled = pg >= pagesDe(d) && !L.some(i => i > rang); };
    v.classList.toggle("large", large); v.querySelector("[data-larg]").setAttribute("aria-pressed", String(large)); compter();
    const fin = setTimeout(() => { if(moi === sens) zp.classList.add("att"); }, 250);
    try{
      let n;
      if(d.ext === "pdf"){
        const doc = await pdf(ctx.lien(d), (d.page || ctx.page) + "/" + d.id); if(moi !== sens) return;
        d.nbp = doc.numPages; pg = Math.min(pg, d.nbp); const p = await doc.getPage(pg), u = p.getViewport({scale: 1});
        const W = Math.max(200, zp.clientWidth - 2 - 2 * parseFloat(getComputedStyle(zp).paddingLeft)), H = plein ? zp.clientHeight : Math.min(innerHeight * .74, W * u.height / u.width), e = large ? W / u.width : Math.min(W / u.width, H / u.height), r = Math.min(3, (devicePixelRatio || 1));
        const t = p.getViewport({scale: e * r}); n = document.createElement("canvas"); n.width = Math.round(t.width); n.height = Math.round(t.height); n.style.width = Math.round(u.width * e) + "px"; n.style.height = Math.round(u.height * e) + "px"; n.setAttribute("role", "img"); n.setAttribute("aria-label", d.titre + ", page " + pg);
        await p.render({canvasContext: n.getContext("2d"), viewport: t}).promise; if(moi !== sens) return;
        if(pg < d.nbp) doc.getPage(pg + 1).catch(() => {}); else { const s = ITEMS[L[L.indexOf(rang) + 1]]; if(s && s.ext === "pdf") pdf(ctx.lien(s), (s.page || ctx.page) + "/" + s.id).catch(() => {}); }
      } else if(/^(png|jpe?g|webp)$/.test(d.ext)){ n = new Image(); n.alt = d.titre; n.src = ctx.lien(d); await n.decode(); }
      else if(d.ext === "md" || d.ext === "trace"){ const t = d.md || (await mdTexte(ctx.lien(d), (d.page || ctx.page) + "/" + d.id + "/" + (d.taille || 0))).replace(/^# .*$/m, ""); n = document.createElement("div"); n.className = "sea-texte" + (d.ext === "trace" ? " sea-trace" : " dpg-md"); n.innerHTML = (d.ext === "trace" ? "<h3>Trace écrite</h3>" : "") + '<div class="dpg-mdc">' + md2html(t, "doc" + rang).html + '</div>'; n.querySelectorAll("details").forEach(x => { x.open = true; }); }
      else if(d.ext === "mp3"){ n = document.createElement("audio"); n.controls = true; n.src = ctx.lien(d); }
      else if(d.url){ n = document.createElement("p"); n.className = "sea-dl"; n.innerHTML = '<a class="dpg-b principal" target="_blank" rel="noopener" href="' + esc(d.url) + '">Ouvrir le lien</a>'; }
      else { n = document.createElement("p"); n.className = "sea-dl"; n.textContent = "Ce document ne s’affiche pas ici" + NB + ": télécharge-le pour l’ouvrir."; }
      if(moi !== sens) return; zp.replaceChildren(n); zp.scrollTop = 0; compter();
    }catch(err){ if(moi === sens) zp.innerHTML = '<p role="alert">' + esc(err && err.message && /[éè’]/.test(err.message) ? err.message : "Ce document ne s’affiche pas. Télécharge-le pour l’ouvrir.") + '</p>'; }
    finally{ clearTimeout(fin); if(moi === sens) zp.classList.remove("att"); }
  }
  /* rangs accessibles aux flèches : en plein écran, les documents du professeur sont sautés, sauf si on est parti de l’un d’eux */
  const onPeut = () => { const T = ITEMS.map((d, i) => i); return plein && !RESERVE(ITEMS[rang]) ? T.filter(i => !RESERVE(ITEMS[i])) : plein ? [rang] : T; };
  function tourner(s){
    const d = ITEMS[rang], n = pagesDe(d); if(s > 0 ? pg < n : pg > 1){ pg += s; return montrer(); }
    const L = onPeut(), c = s > 0 ? L.find(i => i > rang) : L.filter(i => i < rang).pop(); if(c === undefined) return;
    rang = c; pg = s > 0 ? 1 : pagesDe(ITEMS[c]); montrer();
  }
  function enPlein(o){
    const v = vis(); if(!v || plein === o) return; plein = o; v.classList.toggle("plein", o); document.documentElement.classList.toggle("sea-plein", o);
    const b = v.querySelector("[data-plein]"); b.innerHTML = (o ? X : PLEIN) + "<span>" + (o ? "Quitter" : "Plein écran") + "</span>"; if(!o) large = false;
    if(o){ if(v.requestFullscreen) v.requestFullscreen().catch(() => {}); v.focus({preventScroll: true}); } else if(document.fullscreenElement) document.exitFullscreen().catch(() => {});
    montrer();
  }

  racine.addEventListener("click", e => {
    const b = e.target.closest("button"); if(!b) return; const q = b.dataset;
    if(q.e) choisir(E.find(x => x.k === q.e), true);
    else if(q.seance) choisir(E[E.indexOf(cour) + +q.seance], true);
    else if("retour" in q){ racine.classList.remove("lu"); const c = racine.querySelector('.sea-l [aria-current]'); if(c){ c.scrollIntoView({block: "center"}); c.focus({preventScroll: true}); } }
    else if(q.o){ ouvrir(q.o); if(q.o === "docs") voir(); }
    else if(q.doc){ rang = +q.doc; pg = 1; if(onglet === "docs") montrer(); else { ouvrir("docs"); voir(); } }
    else if(q.pas) tourner(+q.pas);
    else if("larg" in q){ large = !large; montrer(); }
    else if("plein" in q) enPlein(!plein);
    else return; e.stopPropagation();
  });
  const clavier = e => {
    if(!racine.isConnected) return nettoyer(); const v = vis(); if(!v || e.altKey || e.ctrlKey || e.metaKey) return;
    if(!plein && (document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || (e.target !== document.body && !v.contains(e.target) && !racine.contains(e.target)))) return;
    const k = e.key; let fait = true;
    if(k === "ArrowRight" || (plein && (k === "PageDown" || (k === " " && e.target.tagName !== "BUTTON")))) tourner(1);
    else if(k === "ArrowLeft" || (plein && k === "PageUp")) tourner(-1);
    else if(plein && k === "Escape") enPlein(false); else fait = false;
    if(fait) e.preventDefault();
  };
  const sortie = () => { if(!racine.isConnected) return nettoyer(); if(!document.fullscreenElement && plein) enPlein(false); else if(plein) montrer(); };
  let rt = 0, lw = innerWidth; const taille = () => { if(!racine.isConnected) return nettoyer(); if(!plein && innerWidth === lw) return; lw = innerWidth; clearTimeout(rt); rt = setTimeout(montrer, 150); };
  function nettoyer(){ document.removeEventListener("keydown", clavier); document.removeEventListener("fullscreenchange", sortie); window.removeEventListener("resize", taille); document.documentElement.classList.remove("sea-plein"); }
  document.addEventListener("keydown", clavier); document.addEventListener("fullscreenchange", sortie); window.addEventListener("resize", taille);
  /* adresse directe (programme de l’année) : le panneau de la séance, pas la liste */
  choisir(cour, !!ctx.direct);
  /* séquence choisie dans le filtre ; sur un écran étroit, la liste de ses séances d'abord */
  return {sequence(r){ const e = cour.s.rub === r ? cour : entreeDe(r); if(e){ choisir(e, false); racine.querySelector(".sea-l").scrollTop = 0; } }};
}
window.SEANCES = {monter};
})();
