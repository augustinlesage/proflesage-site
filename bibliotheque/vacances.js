/* Lectures de vacances (Augustin, 22/12/2026) : des conseils pour chaque niveau et chaque vacances, pour les trois profils de lecteurs.
   Monté par la page d'accueil (index.html, preparerContenu) dans <div data-vacances> de la page « Lecture › Lectures de vacances ».
   Les livres et les choix sont dans vacances.json, écrit par site-classe/vacances/gen_vacances.py (projet).
   Au départ : la classe de l'élève connecté et les vacances en cours ou les prochaines (ANNEE_AB, index.html). */
(function(){
"use strict";
if(window.VACANCES) return;
const ORIG = location.hostname.endsWith("proflesage.fr") ? "" : "https://proflesage.fr";
const CLE = "classe.vacances";
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
const svg = (d, cl) => '<svg class="' + cl + '" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
const NIVEAUX = [["6", "6ᵉ"], ["5", "5ᵉ"], ["4", "4ᵉ"], ["3", "3ᵉ"]];
const PERIODES = [
  ["toussaint", "Toussaint", "Frissons et mystères", "Les nuits s’allongent : des maisons étranges, des enquêtes et des histoires à faire peur."],
  ["noel", "Noël", "Contes et merveilles", "Des contes d’hiver, des mondes magiques et des histoires de famille, à lire au chaud."],
  ["hiver", "Hiver", "Neige et grand froid", "La montagne, la banquise et les loups : des histoires où il faut tenir bon."],
  ["printemps", "Printemps", "Nature et premiers amours", "La nature se réveille : des animaux, des arbres et des cœurs qui battent."],
  ["ete", "Été", "Le large et l’aventure", "Deux mois devant toi : plus de livres, des iles, des voyages et de longues séries."]];
/* les mêmes pictogrammes que dans la bibliothèque de la classe */
const PROFILS = [
  ["Pour se lancer", "Des livres courts ou faciles à suivre, si tu lis peu ou si tu reprends la lecture.", "#d6e6f5", '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><path d="M16 8 2 22"/><path d="M17.5 15H9"/>'],
  ["Pour avancer", "Des livres qui se lisent bien, si tu lis de temps en temps.", "#f1e6cc", '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z"/>'],
  ["Pour aller loin", "Des livres plus longs ou plus exigeants, si tu aimes déjà beaucoup lire.", "#e3dcf1", '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>']];
const LIVRE = '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>';
const SOURCES = {m: "Sélection du ministère", j: "Sélection de <em>Lecture Jeune</em>", l: "Sélection de <em>Lecture Jeune</em>"};

const iso = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const dateFr = s => s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4);
/* {toussaint: [début, fin], …} d'après le calendrier de l'année ; l'été n'a pas de date de fin */
function dates(annee){
  if(!annee) return {};
  const D = {ete: [annee.finCours, ""]};
  const MOT = {toussaint: "Toussaint", noel: "Noël", hiver: "hiver", printemps: "printemps"};
  for(const k in MOT){ const v = annee.vacances.find(x => x[2].includes(MOT[k])); if(v) D[k] = v; }
  return D;
}
function periodeDuJour(D){
  const j = iso(), p = PERIODES.find(([k]) => D[k] && (!D[k][1] || D[k][1] >= j));
  return p ? p[0] : "ete";
}
function niveauDeLEleve(classe){
  const m = /^\s*([3-6])/.exec(classe || "");
  return m ? m[1] : "6";
}

function carte(b){
  const im = b.c ? '<img src="' + ORIG + "/lire/couvertures/" + esc(b.c) + '.jpg?v=2" alt="" loading="lazy" width="72" height="108">' : '<span class="vac-sans">' + svg(LIVRE, "vac-p") + '</span>';
  const infos = [b.g, b.p ? b.p + "\u00a0pages" : ""].filter(Boolean).join(" · ");
  /* le lien du titre couvre toute la carte ; le cartouche de Lecture Jeune reste un bouton à part, au-dessus */
  const titre = b.u ? '<a class="vac-lien" href="' + ORIG + "/lire/" + esc(b.u.replace("/lire/", "")) + '" title="Voir la fiche dans Lire au collège">' + esc(b.t) + '</a>' : esc(b.t);
  const critique = window.LECTURE_JEUNE && LECTURE_JEUNE.a(b.i);
  const corps = im + '<div><h5>' + titre + '</h5>' + (b.a ? '<p class="vac-a">' + esc(b.a) + '</p>' : "") + '<p class="vac-g">' + esc(infos) + '</p><p class="vac-x">' + esc(b.x) + '</p>'
    + (b.s && !(critique && b.s === "l") ? '<p class="vac-s">' + SOURCES[b.s] + '</p>' : "")
    + (critique ? '<button type="button" class="vac-s" data-critique="' + esc(b.i) + '" data-titre="' + esc(b.t) + '" aria-haspopup="dialog" title="Lire la critique de la revue">' + SOURCES.l + '</button>' : "") + '</div>';
  const cl = /^(Bande dessinée|Manga)$/.test(b.g) && !b.u ? "vac-l vac-bd" : "vac-l";
  return '<li><div class="' + cl + '">' + corps + '</div></li>';
}

let base = null;
async function monter(z, o){
  if(!base){
    try{ const r = await fetch(ORIG + "/bibliotheque/vacances.json?v=5"); if(!r.ok) throw 0; base = await r.json(); }
    catch(e){ z.innerHTML = '<p>Les conseils ne se chargent pas. Recharge la page.</p>'; return; }
  }
  /* les critiques : sans elles, le cartouche reste un simple texte */
  if(!window.LECTURE_JEUNE) await new Promise(ok => { const sc = document.createElement("script"); sc.src = ORIG + "/bibliotheque/lecture-jeune.js?v=1"; sc.onload = sc.onerror = ok; document.head.appendChild(sc); });
  const D = dates((o || {}).annee);
  let choix = null; try{ choix = JSON.parse(sessionStorage.getItem(CLE)); }catch(e){}
  if(!choix || !base.sel[choix.n] || !base.sel[choix.n][choix.p]) choix = {n: niveauDeLEleve((o || {}).classe), p: periodeDuJour(D)};
  const barre = (cle, nom, L) => '<div class="vac-seg" role="group" aria-label="' + nom + '">' + L.map(x => '<button type="button" data-' + cle + '="' + x[0] + '">' + x[1] + '</button>').join("") + '</div>';
  z.innerHTML = '<div class="vac-choix">' + barre("n", "Niveau", NIVEAUX) + barre("p", "Vacances", PERIODES) + '</div><div class="vac-r" aria-live="polite"></div>';
  const vue = z.querySelector(".vac-r");
  function dessiner(){
    z.querySelectorAll(".vac-seg button").forEach(b => {
      const on = b.dataset.n ? b.dataset.n === choix.n : b.dataset.p === choix.p;
      b.setAttribute("aria-pressed", String(on));
      const g = b.parentNode; if(on && g.scrollWidth > g.clientWidth) g.scrollLeft = b.offsetLeft - g.offsetLeft - 20;
    });
    const p = PERIODES.find(x => x[0] === choix.p), d = D[choix.p];
    const quand = !d ? "" : d[1] ? "Du " + dateFr(d[0]) + " au " + dateFr(d[1]) : "À partir du " + dateFr(d[0]);
    vue.innerHTML = '<div class="vac-theme"><h3>' + p[2] + '</h3><p>' + p[3] + '</p>' + (quand ? '<p class="vac-d">' + quand + '</p>' : "") + '</div>'
      + PROFILS.map((f, i) => '<section class="vac-f"><div class="vac-ft"><span class="vac-rond" style="background:' + f[2] + '">' + svg(f[3], "vac-p") + '</span><div><h4>' + f[0] + '</h4><p>' + f[1] + '</p></div></div><ul class="vac-liste">'
        + base.sel[choix.n][choix.p][i].map(k => carte(base.livres[k])).join("") + '</ul></section>').join("");
  }
  z.querySelector(".vac-r").addEventListener("click", e => { const c = e.target.closest("[data-critique]"); if(c) LECTURE_JEUNE.ouvrir(c.dataset.critique, c.dataset.titre); });
  z.querySelectorAll(".vac-seg button").forEach(b => b.addEventListener("click", () => {
    if(b.dataset.n) choix.n = b.dataset.n; else choix.p = b.dataset.p;
    try{ sessionStorage.setItem(CLE, JSON.stringify(choix)); }catch(e){}
    dessiner();
  }));
  dessiner();
}
window.VACANCES = {monter};
})();
