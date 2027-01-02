/* « Le cinéma au collège » (demande d'Augustin, 02/01/2027), sur le modèle de « Lire au collège ».
   Données : films.js. Carnet : localStorage « cinema.carnet » et, pour un élève connecté, son dossier (action biblio-lecture, module « cinema »).
   Une image par film : images/<id>.webp (560 × 350), photogrammes des dossiers pédagogiques et des bandes-annonces (sources dans la page « Sources »). */
(function(){
"use strict";
const F = window.FILMS, NB = "\u202f", $ = s => document.querySelector(s);
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
const typo = h => String(h).replace(/(<[^>]*>)|([^<]+)/g, (m, b, t) => b || t.replace(/ ([:;!?»])/g, NB + "$1").replace(/« /g, "«" + NB));
const plat = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const CL = {6: "6ᵉ", 5: "5ᵉ", 4: "4ᵉ", 3: "3ᵉ"};
const ENT = {
  "6o": ["Créer, recréer le monde", "Récits des origines", "#5f706e"], "6p": ["Chanter et enchanter le monde", "Poésie, mots et merveilles", "#7a5b86"], "6r": ["Se masquer, jouer, déjouer", "Ruses en action", "#94614b"], "6a": ["Partir à l’aventure !", "Récits d’aventures", "#3f6f86"], "6m": ["Rencontrer des monstres", "L’autre et soi-même", "#373e56"],
  "5h": ["Devenir héroïne, devenir héros", "Récits d’apprentissage et de bravoure", "#a3503d"], "5v": ["Voyager en poésie", "Regarder le monde autrement", "#3f6f86"], "5t": ["La société sens dessus dessous", "La comédie, de Molière aux burlesques", "#94614b"], "5i": ["Imaginer, sentir, raisonner", "Contes et fables", "#7a5b86"],
  "4a": ["Dire l’amour", "", "#a3503d"], "4v": ["Individu et société", "Quand des valeurs s’affrontent", "#5f706e"], "4f": ["La fiction pour interroger le réel", "Fantastique et réalisme", "#373e56"], "4i": ["Informer, s’informer, déformer ?", "", "#94614b"], "4w": ["La ville, lieu de tous les possibles ?", "", "#3f6f86"],
  "3r": ["Se raconter, se représenter", "", "#7a5b86"], "3d": ["Dénoncer les travers de la société", "", "#94614b"], "3p": ["Visions poétiques du monde", "", "#3f6f86"], "3c": ["Agir dans la cité", "Individu et pouvoir", "#a3503d"], "3s": ["Progrès et rêves scientifiques", "", "#373e56"]};
const ENVIE = {rire: "rire", peur: "avoir un peu peur", voyage: "partir loin", emotion: "être ému", merveille: "voir des merveilles", reflexion: "réfléchir et discuter"};
const MOTS = {
  cadre: ["Le cadre", "Ce que la caméra choisit de montrer, et la place de chaque chose dans l’image. Cadrer, c’est aussi choisir ce qu’on ne montre pas."],
  champ: ["Le champ et le hors-champ", "Le champ est ce que l’on voit. Le hors-champ est ce que l’on devine autour : une voix, un bruit, un regard vers un endroit que l’image ne montre pas. Le champ-contrechamp montre tour à tour deux personnes qui se parlent."],
  mouvement: ["Le mouvement", "Dans un travelling, la caméra se déplace. Dans un panoramique, elle pivote sur place. En animation, le mouvement se fabrique image par image."],
  montage: ["Le montage", "L’ordre et la durée des plans, mis bout à bout. Deux images rapprochées créent une idée que chacune n’avait pas seule."],
  lumiere: ["La lumière", "Elle guide l’œil, sculpte les visages et crée une ambiance. Une ombre peut raconter plus qu’un visage."],
  couleur: ["La couleur", "Elle crée une ambiance, oppose deux lieux, annonce un changement. Le noir et blanc aussi est un choix."],
  decor: ["Le décor", "Un lieu réel ou construit. Il dit souvent qui sont les personnages avant qu’ils parlent."],
  son: ["Le son", "Les voix, les bruits, la musique et le silence. Écoute une scène les yeux fermés : le son raconte déjà."],
  musique: ["La musique", "Elle accompagne une émotion, annonce un danger ou dit le contraire de l’image. Un thème peut appartenir à un personnage."],
  trucage: ["Le trucage et l’animation", "Tout ce qui fait croire à l’impossible : maquettes, marionnettes, dessins, ordinateur. En animation, 12 ou 24 images font souvent une seconde de film."],
  comique: ["Le comique", "Un gag visuel se prépare, surprend, se répète. Au théâtre, on parle de comique de gestes, de mots, de caractère et de situation : cherche-les à l’écran."],
  jeu: ["Le jeu des acteurs", "La voix, les gestes, le regard, le rythme. Au cinéma, un gros plan montre ce qu’une salle de théâtre ne verrait pas."]};
/* ---------- la même scène, filmée de plusieurs façons ---------- */
const SCENE = `<symbol id="sc" viewBox="0 0 800 500"><rect width="800" height="500" fill="#2c334b"/><circle cx="640" cy="90" r="38" fill="#f7cc73"/><g fill="#fbf5ee"><circle cx="90" cy="70" r="3"/><circle cx="210" cy="120" r="2.5"/><circle cx="330" cy="50" r="3"/><circle cx="480" cy="110" r="2.5"/><circle cx="740" cy="190" r="3"/><circle cx="150" cy="200" r="2"/></g>
<path d="M0 360Q200 250 420 330T800 300V500H0z" fill="#4d665a"/><path d="M0 420Q260 350 520 400T800 390V500H0z" fill="#5f7d6c"/><g><rect x="590" y="235" width="86" height="72" fill="#94614b"/><path d="M578 237 633 190l55 47z" fill="#6c4434"/><rect x="620" y="258" width="24" height="24" fill="#ffcf71"/></g>
<path d="M120 400V300" stroke="#6c4434" stroke-width="16"/><circle cx="120" cy="262" r="56" fill="#3c5347"/>
<g id="enf"><path d="M378 420l-6 46M402 420l6 46" stroke="#2b2f40" stroke-width="12" stroke-linecap="round"/><path d="M362 424q-2-72 28-72t28 72z" fill="#e67660"/><path d="M414 372l34 18" stroke="#e67660" stroke-width="11" stroke-linecap="round"/><circle cx="450" cy="404" r="26" fill="#ffcf71" opacity=".35"/><rect x="441" y="392" width="18" height="24" rx="4" fill="#ffcf71"/><circle cx="390" cy="326" r="29" fill="#f0c9a8"/><path d="M360 326q-2-36 30-36t30 34q-14-16-30-14t-30 16z" fill="#4a2f25"/><circle cx="381" cy="328" r="3.600" fill="#2b2f40"/><circle cx="401" cy="328" r="3.600" fill="#2b2f40"/><path d="M384 342q7 5 14 0" stroke="#a3503d" stroke-width="3" fill="none" stroke-linecap="round"/></g></symbol>`;
const vue = (b, lab) => `<svg viewBox="${b}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${lab}"><use href="#sc" width="800" height="500"/></svg>`;
const PLANS = [
  [vue("0 0 800 500", "La colline, l’arbre, la maison et un enfant tout petit, la nuit"), "Le plan d’ensemble", "On voit tout le lieu. Le personnage est petit : où est-il ? Est-il seul ?"],
  [vue("250 276 328 205", "L’enfant en entier, une lanterne à la main"), "Le plan moyen", "On voit le personnage en entier. On comprend ce qu’il fait."],
  [vue("322 285 150 94", "L’enfant jusqu’aux épaules"), "Le plan rapproché", "On est près de lui, comme dans une conversation."],
  [vue("352 300 76 48", "Le visage de l’enfant"), "Le gros plan", "Le visage remplit l’image. On lit une émotion, et on oublie le reste."],
  [`<svg viewBox="0 0 160 100" role="img" aria-label="L’enfant vu d’en haut"><rect width="160" height="100" fill="#5f7d6c"/><ellipse cx="92" cy="62" rx="34" ry="7" fill="#3c5347" opacity=".6" transform="rotate(24 92 62)"/><circle cx="96" cy="56" r="14" fill="#ffcf71" opacity=".3"/><ellipse cx="78" cy="52" rx="15" ry="10" fill="#e67660"/><path d="M88 52l9 4" stroke="#e67660" stroke-width="5" stroke-linecap="round"/><circle cx="98" cy="56" r="4" fill="#ffcf71"/><circle cx="78" cy="48" r="9" fill="#4a2f25"/></svg>`, "La plongée", "La caméra regarde d’en haut. Le personnage peut sembler petit, fragile ou surveillé."],
  [`<svg viewBox="0 0 160 100" role="img" aria-label="L’enfant vu d’en bas, devant le ciel"><rect width="160" height="100" fill="#2c334b"/><circle cx="126" cy="20" r="9" fill="#f7cc73"/><path d="M38 100 62 42q18-12 36 0l24 58z" fill="#e67660"/><path d="M98 52l22 20" stroke="#e67660" stroke-width="12" stroke-linecap="round"/><rect x="113" y="70" width="17" height="22" rx="3" fill="#ffcf71"/><ellipse cx="80" cy="27" rx="13" ry="12" fill="#f0c9a8"/><path d="M66 25q0-15 14-15t14 15q-6-8-14-8t-14 8z" fill="#4a2f25"/><circle cx="76" cy="25" r="1.600" fill="#2b2f40"/><circle cx="84" cy="25" r="1.600" fill="#2b2f40"/></svg>`, "La contre-plongée", "La caméra regarde d’en bas. Le personnage peut sembler grand, fort ou menaçant."]];

/* ---------- carnet ---------- */
let C = {}; try { C = JSON.parse(localStorage.getItem("cinema.carnet") || "null") || {}; } catch(e){}
C.f = C.f || {};
const jeton = () => { try { return (JSON.parse(localStorage.getItem("labo.compte") || "null") || {}).jeton; } catch(e){ return null; } };
const api = c => fetch("/labo/api/biblio-lecture", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(c)});
let min = 0;
function sauver(){ C.maj = Date.now(); try { localStorage.setItem("cinema.carnet", JSON.stringify(C)); } catch(e){} compteur(); clearTimeout(min); min = setTimeout(() => { const j = jeton(); if(j) api({jeton: j, module: "cinema", donnees: C}).catch(() => {}); }, 1500); }
const compteur = () => { $("#count").textContent = F.filter(f => C.f[f.id]).length; };

/* ---------- morceaux ---------- */
const duree = m => m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + String(m % 60).padStart(2, "0") : "");
const coul = f => (ENT[f.e[0]] || [])[2] || "#373e56";
const pel = f => `<span class="pel" style="--c:${coul(f)}"><img src="images/${f.id}.webp" width="560" height="350" alt="" loading="lazy" decoding="async"></span>`;
const tuile = f => `<a class="tile" href="#film-${f.id}">${pel(f)}<b class="t">${f.t}</b><span class="a">${f.r}, ${f.an}</span><span class="n">${f.anim ? "Animation · " : ""}dès la ${CL[f.n]}</span></a>`;
const grille = L => L.length ? `<div class="grid films">${L.map(tuile).join("")}</div>` : `<p class="empty">Aucun film ne correspond. Enlève un filtre.</p>`;
const ic = {guide: '<path d="M9 9a3 3 0 1 1 4 2.800c-.7.300-1 .9-1 1.700M12 17h0"/><circle cx="12" cy="12" r="10"/>', prog: '<path d="M4 5h16M4 12h16M4 19h10"/>', anim: '<path d="m4 20 4-1L20 7l-3-3L5 16z"/>', muet: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6"/>', oeil: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', de: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h0M15 15h0M12 12h0"/>'};
const way = (h, i, t, d, m) => `<a class="way${m ? " main" : ""}" href="${h}"><span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true">${ic[i]}</svg></span><span><b>${t}</b><span>${d}</span></span></a>`;

const V = {};
V.accueil = () => `<section class="hero"><div class="ill nuit"><svg viewBox="0 0 320 400" role="img" aria-label="Un cinéma en plein air, la nuit : deux enfants regardent un grand écran"><rect width="320" height="400" fill="#2c334b"/><g fill="#fbf5ee"><circle cx="30" cy="40" r="2"/><circle cx="90" cy="22" r="1.500"/><circle cx="160" cy="44" r="2"/><circle cx="250" cy="24" r="1.500"/><circle cx="296" cy="60" r="2"/></g><path d="M0 250q90-50 180-20t140-10v180H0z" fill="#4d665a"/><path d="M58 238v60M262 238v60" stroke="#6c4434" stroke-width="8"/><rect x="38" y="82" width="244" height="160" rx="6" fill="#6c4434"/><rect x="48" y="92" width="224" height="140" fill="#ffcf71"/><path d="M48 200q60-50 112-16t112-22v70H48z" fill="#e67660"/><circle cx="222" cy="124" r="15" fill="#fbf5ee"/><path d="M118 190c-4-30 8-44 20-44l4-10 6 9c16 3 20 20 16 45z" fill="#373e56"/><circle cx="146" cy="160" r="3" fill="#ffcf71"/><path d="m272 232-90 120h-42L48 232z" fill="#ffcf71" opacity=".12"/><path d="M0 330q160-46 320 0v70H0z" fill="#3c5347"/><g><path d="M92 400q0-62 28-62t28 62z" fill="#b27560"/><circle cx="120" cy="322" r="20" fill="#4a2f25"/><path d="M176 400q0-54 25-54t25 54z" fill="#6b8174"/><circle cx="201" cy="332" r="18" fill="#94614b"/><path d="M185 326q16-18 32 0l3 20h-38z" fill="#2b2f40"/></g></svg></div>
  <div><h1>Le cinéma au collège</h1><p class="sub">Un guide pour choisir un film, et apprendre à le regarder</p><p class="lead">${F.length} films pour rire, trembler, voyager et réfléchir, de 1902 à aujourd’hui. Chacun a un lien avec ce que tu lis en français.</p><p class="tools"><a class="btn primary" href="#guide">Trouver un film</a><a class="btn" href="#regarder">Apprendre à regarder</a></p></div></section>
  <h2>Six façons de chercher</h2><div class="ways">${way("#guide", "guide", "Me laisser guider", "Trois questions, et le guide te propose des films.", 1)}${way("#programme", "prog", "Par classe", "Les monstres, l’aventure, la comédie… comme en français.")}${way("#films-anime", "anim", "Cinéma d’animation", `${F.filter(f => f.anim).length} films dessinés, sculptés ou découpés.`)}${way("#films-muet", "muet", "Films muets", "Sans paroles, mais pas sans histoire : Chaplin, Keaton, Méliès.")}${way("#regarder", "oeil", "Apprendre à regarder", "Plans, son, montage : les mots pour parler d’un film.")}${way("#hasard", "de", "Au hasard", "Ouvre une page au hasard et laisse-toi surprendre.")}</div>`;

let G = {};
const QG = [["n", "Tu es dans quelle classe ?", Object.entries(CL).sort((a, b) => b[0] - a[0])], ["h", "Ce soir, tu as envie de…", Object.entries(ENVIE)], ["g", "Plutôt…", [["a", "un film d’animation"], ["p", "un film avec des acteurs"], ["v", "un film ancien, en noir et blanc ou muet"], ["x", "peu importe"]]]];
V.guide = () => { const i = QG.findIndex(q => !(q[0] in G));
  if(i >= 0){ const q = QG[i]; return `<div class="card"><p class="trail nonimp">Question ${i + 1} sur 3</p><h1>${q[1]}</h1><div class="choices">${q[2].map(([v, t]) => `<button type="button" class="choice" data-guide="${q[0]}" data-v="${v}">${t}</button>`).join("")}</div>${i ? `<p class="tools"><button type="button" class="btn" data-recom>Recommencer</button></p>` : ""}</div>`; }
  const n = +G.n, ok = f => f.n >= n && f.h.includes(G.h) && (G.g === "x" || (G.g === "a" ? f.anim : G.g === "v" ? f.nb || f.muet : !f.anim));
  /* les films conseillés à sa classe ou à une classe plus jeune ; ceux de son programme d'abord */
  let L = F.filter(f => ok(f)), large = false; if(L.length < 3){ large = true; L = F.filter(f => f.n >= n && f.h.includes(G.h)); }
  L.sort((a, b) => b.e.some(e => +e[0] === n) - a.e.some(e => +e[0] === n) || a.n - b.n); L.sort((a, b) => (b.n === n) - (a.n === n));
  return `<div class="card"><h1>Le guide te propose</h1><p class="sub">${CL[n]}, envie de ${ENVIE[G.h]}</p>${large ? `<p class="note">Peu de films correspondent à toutes tes réponses. En voici d’autres qui vont avec ton envie.</p>` : ""}${grille(L.slice(0, 6))}<p class="tools" style="margin-top:22px"><button type="button" class="btn primary" data-recom>Recommencer</button><a class="btn" href="#films">Voir tous les films</a></p></div>`; };

V.programme = a => { const n = +(a || 6); return `<div class="card"><h1>Par classe</h1><p class="sub">Les films suivent les grands thèmes du programme de français.</p><div class="filters" role="group" aria-label="Classe">${[6, 5, 4, 3].map(c => `<button type="button" class="chip" data-va="programme-${c}" aria-pressed="${c === n}">${CL[c]}</button>`).join("")}</div>
  ${Object.entries(ENT).filter(([k]) => +k[0] === n).map(([k, e]) => { const L = F.filter(f => f.e.includes(k)).sort((x, y) => (x.e[0] === k ? 0 : 1) - (y.e[0] === k ? 0 : 1)).filter(f => f.n >= n); return L.length ? `<section class="bloc"><h2>${e[0]}</h2>${e[1] ? `<p class="sub">${e[1]}</p>` : ""}${grille(L)}</section>` : ""; }).join("")}</div>`; };

let R = {q: "", n: "", g: "", h: ""};
const chips = (k, L) => L.map(([v, t]) => `<button type="button" class="chip" data-filtre="${k}" data-v="${v}" aria-pressed="${R[k] === v}">${t}</button>`).join("");
const choisis = () => F.filter(f => (!R.q || plat(f.t + " " + f.r + " " + f.p + " " + f.pays).includes(plat(R.q))) && (!R.n || f.n >= +R.n) && (!R.g || (R.g === "a" ? f.anim : R.g === "m" ? f.muet : f.nb)) && (!R.h || f.h.includes(R.h))).sort((a, b) => plat(a.t).replace(/^(le|la|les|l’|un|une) ?/, "").localeCompare(plat(b.t).replace(/^(le|la|les|l’|un|une) ?/, "")));
const liste = () => { const L = choisis(); return `<p class="nbres" role="status">${L.length} film${L.length > 1 ? "s" : ""}</p>${grille(L)}`; };
V.films = a => { if(a) R = {q: "", n: "", h: "", g: a === "anime" ? "a" : a === "muet" ? "m" : ""};
  return `<div class="card"><h1>Tous les films</h1><div class="filters"><input type="search" class="search" id="q" placeholder="Un titre, un nom, un mot de l’histoire" aria-label="Chercher un film" value="${esc(R.q)}"></div>
  <div class="filters" role="group" aria-label="Classe">${chips("n", [["6", "Pour la 6ᵉ"], ["5", "Pour la 5ᵉ"], ["4", "Pour la 4ᵉ"]])}</div><div class="filters" role="group" aria-label="Genre et envie">${chips("g", [["a", "Animation"], ["n", "Noir et blanc"], ["m", "Muet"]])}${chips("h", Object.entries(ENVIE).map(([k, v]) => [k, v[0].toUpperCase() + v.slice(1)]))}</div><div id="liste">${liste()}</div></div>`; };

V.film = id => { const f = F.find(x => x.id === id); if(!f) return V.films(); const c = C.f[id];
  const src = {e: "École et cinéma 2026-2027", c: "Collège au cinéma", l: "Lycéens et apprentis au cinéma"};
  return `<article class="card"><div class="film"><div>${pel(f).replace('alt=""', `alt="Une image du film"`)}<ul class="faits"><li>${f.pays}, ${f.an}</li><li>${duree(f.min)}${f.anim ? ", animation" : ""}${f.muet ? ", muet" : ""}${f.nb ? ", noir et blanc" : ""}</li><li>Conseillé dès la ${CL[f.n]}</li>${f.src ? `<li>Choisi pour les classes : ${[...f.src].map(s => src[s]).join(", ")}</li>` : ""}</ul></div>
  <div><h1><em>${f.t}</em></h1><p class="by">${f.r}</p><p>${f.p}</p>${f.a ? `<p class="alerte"><b>À savoir avant</b>${f.a}</p>` : ""}
  <div class="oeil"><h3>Ouvre l’œil : ${MOTS[f.mot][0].toLowerCase()}</h3><p>${f.q}</p><p><a href="#regarder-${f.mot}">Revoir ce mot du cinéma</a></p></div>
  <h3>Du film au livre</h3><p>${f.l}</p><h3>En français</h3><p>${f.e.map(e => `<a class="tag" style="text-decoration:none" href="#programme-${e[0]}">${CL[e[0]]} · ${ENT[e][0]}</a>`).join(" ")}</p>
  <p class="tools nonimp"><button type="button" class="save" data-garde="${id}" aria-pressed="${!!c}">${c ? "Dans mon carnet" : "Ajouter à mon carnet"}</button></p></div></div></article>
  ${c ? fiche(f, c) : ""}`; };
const fiche = (f, c) => `<section class="card soft carnet"><h2>Ma page de carnet</h2><p class="note">Remplis-la après le film. Trois phrases suffisent.</p>
  ${[["im", "L’image que je garde : ce qu’on y voit, et comment elle est filmée"], ["ou", "Ma réponse à la question « Ouvre l’œil »"], ["av", "Mon avis, avec une raison et un exemple précis"]].map(([k, l]) => `<label>${l}<textarea rows="3" data-note="${k}" data-film="${f.id}">${esc(c[k])}</textarea></label>`).join("")}<p class="tools"><button type="button" class="btn" data-imprime>Imprimer cette page</button></p></section>`;

V.regarder = a => `<div class="card"><h1>Apprendre à regarder</h1><p class="sub">La même scène, filmée de six façons</p><p>Une nuit, un enfant marche avec une lanterne. Il ne se passe rien de plus. Et pourtant, chaque image raconte autre chose.</p><svg width="0" height="0" style="position:absolute" aria-hidden="true">${SCENE}</svg>
  <div class="plans">${PLANS.map(p => `<figure class="plan">${p[0]}<figcaption><b>${p[1]}</b>${p[2]}</figcaption></figure>`).join("")}</div></div>
  <div class="card"><h2>À toi de filmer</h2><p>Avec un cadre découpé dans du carton, ou un téléphone si un adulte est d’accord, raconte cette histoire en quatre images : quelqu’un cherche une clé, entend un bruit, se retourne, sourit.</p><ol><li>Choisis un plan différent pour chaque image, et dis pourquoi.</li><li>Ne montre pas ce qui fait le bruit : c’est le hors-champ.</li><li>Change l’ordre des images. L’histoire est-elle encore la même ?</li></ol></div>
  <div class="card"><h2>Les mots pour parler d’un film</h2><dl class="mots">${Object.entries(MOTS).map(([k, m]) => `<dt id="m-${k}">${m[0]}</dt><dd>${m[1]} <a href="#film-${(F.filter(f => f.mot === k)[0] || F[0]).id}">Un exemple</a></dd>`).join("")}</dl></div>
  <div class="card soft"><h2>Le film ou le livre ?</h2><p>Quand un film adapte un livre, ne cherche pas seulement ce qui manque. Pose-toi trois questions.</p><ol><li>Qu’est-ce que le film a dû montrer, alors que le livre le laissait imaginer ?</li><li>Comment fait-il entendre ce que le personnage pense ?</li><li>Que raconte-t-il autrement, et pourquoi ?</li></ol></div>`;

V["ma-liste"] = () => { const L = F.filter(f => C.f[f.id]), vu = f => C.f[f.id].im || C.f[f.id].av || C.f[f.id].ou; const li = f => `<li><div class="info"><a href="#film-${f.id}"><em>${f.t}</em></a><br><span class="note">${f.r}, ${f.an}</span></div><button type="button" class="x" data-retire="${f.id}">Retirer</button></li>`;
  const A = L.filter(f => !vu(f)), B = L.filter(vu);
  return `<div class="card"><h1>Mon carnet de spectateur</h1>${L.length ? `${A.length ? `<h2>À voir</h2><ul class="list">${A.map(li).join("")}</ul>` : ""}${B.length ? `<h2 style="margin-top:24px">Mes pages remplies</h2><ul class="list">${B.map(li).join("")}</ul>` : ""}` : `<p>Ton carnet est vide. Ouvre un film et clique sur « Ajouter à mon carnet ». Après la séance, tu écriras ici ce que tu en gardes.</p><p class="tools"><a class="btn primary" href="#guide">Trouver un film</a></p>`}</div>`; };
V.credits = () => `<div class="card credits"><h1>Sources et remarques</h1><p>Les titres, les dates et les durées viennent des catalogues du Centre national du cinéma et d’Unifrance. Les durées sont arrondies. Les textes, les questions et les dessins ont été faits pour ce site. Les images des films appartiennent à leurs ayants droit. Elles sont montrées en petit format, pour donner envie de voir le film et pour apprendre à le regarder. Elles viennent des dossiers de <a href="https://transmettrelecinema.com/">Transmettre le cinéma</a>, de <a href="https://nanouk-ec.com/">Nanouk</a> et des bandes-annonces.</p>
  <ul><li><a href="https://transmettrelecinema.com/media/2026-27/EEC-2026-2027.pdf">Catalogue <em>École et cinéma</em> 2026-2027</a></li><li><a href="https://www.archipel-lucioles.fr/sites/default/files/2021-01/CNC-catalogue%20coll%C3%A8ge%20et%20cin%C3%A9ma-2021-2022.pdf">Catalogue <em>Collège au cinéma</em> 2021-2022</a></li><li><a href="https://www.cnc.fr/cinema/actualites/ma-classe-au-cinema--les-nouveaux-films-de-la-rentree-20262027_2650188"><em>Ma classe au cinéma</em>, les nouveaux films de 2026-2027</a></li><li><a href="https://www.cnc.fr/professionnels/enseignants/college-au-cinema/dossiers-maitre">Les dossiers du CNC pour les enseignants</a></li></ul>
  <h2>La classe conseillée</h2><p>C’est un conseil de professeur, pas une règle. Lis « À savoir avant », et choisis le film avec un adulte de ta famille.</p><h2>Où voir ces films ?</h2><p>Au cinéma, à la médiathèque, au CDI ou à la télévision. Demande d’abord au professeur documentaliste.</p></div>`;

/* ---------- navigation ---------- */
let dernier = "";
function route(garde){
  let h = decodeURIComponent(location.hash.slice(1)) || "accueil";
  if(h === "hasard"){ let f; do f = F[Math.floor(Math.random() * F.length)]; while(f.id === dernier); dernier = f.id; history.replaceState(null, "", "#film-" + f.id); h = "film-" + f.id; }
  let v = h, a = ""; if(!V[h]){ const i = h.indexOf("-"); v = h.slice(0, i); a = h.slice(i + 1); } if(!V[v]){ v = "accueil"; a = ""; }
  if(v === "guide" && garde !== true && QG.every(q => q[0] in G) === false) G = {};
  $("#view").innerHTML = typo(V[v](a));
  const nav = v === "film" ? "films" : v; document.querySelectorAll("[data-nav]").forEach(x => x.dataset.nav === nav ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"));
  const t = $("#view h1"); document.title = (v === "accueil" || !t ? "" : t.textContent + " · ") + "Le cinéma au collège";
  const c = v === "regarder" && a && document.getElementById("m-" + a);
  if(c) c.scrollIntoView({block: "center"}); else if(garde !== true || v === "guide") scrollTo(0, 0);
  if(garde !== undefined && t){ t.tabIndex = -1; t.focus({preventScroll: true}); }
}
document.addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; const d = b.dataset;
  if(d.guide){ G[d.guide] = d.v; route(true); }
  else if("recom" in d){ G = {}; route(true); }
  else if(d.va) location.hash = d.va;
  else if(d.filtre){ const on = R[d.filtre] === d.v; R[d.filtre] = on ? "" : d.v; document.querySelectorAll(`[data-filtre="${d.filtre}"]`).forEach(x => x.setAttribute("aria-pressed", R[d.filtre] === x.dataset.v)); $("#liste").innerHTML = typo(liste()); }
  else if(d.garde){ const c = C.f[d.garde]; if(c && (c.im || c.ou || c.av)) return toast("Ta page est remplie. Retire ce film depuis ton carnet."); if(c) delete C.f[d.garde]; else C.f[d.garde] = {t: Date.now()}; sauver(); const y = scrollY; route(); scrollTo(0, y); toast(c ? "Retiré de ton carnet" : "Ajouté à ton carnet"); }
  else if(d.retire){ const c = C.f[d.retire]; if((c.im || c.ou || c.av) && b.dataset.sur !== "1"){ b.dataset.sur = "1"; b.textContent = "Effacer aussi ma page ?"; return; } delete C.f[d.retire]; sauver(); route(); }
  else if("imprime" in d) print(); });
document.addEventListener("input", e => { const t = e.target; if(t.id === "q"){ R.q = t.value; $("#liste").innerHTML = typo(liste()); } else if(t.dataset.note){ C.f[t.dataset.film][t.dataset.note] = t.value; sauver(); } });
let tt; function toast(m){ const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2200); }
addEventListener("hashchange", () => route(false));
compteur(); route();
const j = jeton(); if(j) api({jeton: j}).then(r => r.ok ? r.json() : {}).then(r => { const s = (r.lecture || {}).cinema; if(s && s.f && (s.maj || 0) > (C.maj || 0)){ C = s; compteur(); if(/^#(ma-liste|film-)/.test(location.hash)) route(); } }).catch(() => {});
})();
