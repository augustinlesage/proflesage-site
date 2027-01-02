/* Atelier « Pourquoi faut-il lire ? » (demande d'Augustin, 02/01/2027), page Quart d'heure lecture.
   Approfondi le soir même à sa demande : neuf quarts d'heure (parcours court de cinq), d'après Lecture Jeune n° 157 et 116, la NRP n° 688, les académies de Versailles, Grenoble et Lille.
   Monté par index.html (preparerContenu) dans <div class="lec" data-atelier-lire>. Styles : bibliotheque/lecture.css.
   Sauvegarde : localStorage « lecture.atelier-lire » et, pour un élève connecté, dans son dossier (action biblio-lecture).
   Textes cités : domaine public (Hugo, Leroux, Verne, Descartes, Montesquieu, Rousseau, Vallès, Cervantès traduit par Viardot) ; Douglass traduit pour cette page ; Pennac : une courte citation. */
(function(){
"use strict";
if(window.ATELIER_LIRE) return;
const ORIG = location.hostname.endsWith("proflesage.fr") ? "" : "https://proflesage.fr";
const NB = "\u202f", MOD = "atelier-lire", CLE = "lecture." + MOD;
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
/* espaces insécables : ne touche ni aux balises ni aux adresses */
const typo = h => String(h).replace(/(<[^>]*>)|([^<]+)/g, (m, b, t) => b || t.replace(/ ([:;!?»])/g, NB + "$1").replace(/« /g, "«" + NB));
let Z = null, CTX = {}, D = {}, minuteur = 0;

const AVIS = ["Pas du tout d’accord", "Plutôt pas d’accord", "Je ne sais pas", "Plutôt d’accord", "Tout à fait d’accord"];
const RAISONS = [["c", "Je préfère les vidéos, c’est plus rapide."], ["c", "Lire me fatigue, je perds le fil."], ["c", "On me force, et cela m’enlève l’envie."], ["c", "Je ne vois pas à quoi cela sert pour mon métier."],
  ["p", "Je me sens ailleurs, j’oublie le temps."], ["p", "J’apprends des mots et des choses que je ne savais pas."], ["p", "Je comprends mieux ce que les autres ressentent."], ["p", "Je peux en parler avec quelqu’un."]];
const IDEES = {ami: "parler avec quelqu’un d’absent", chagrin: "se consoler", libre: "devenir libre", droit: "choisir soi-même"};
const VOIX = [
  {k: "descartes", bonne: "ami", q: "La lecture de tous les bons livres est comme une conversation avec les plus honnêtes gens des siècles passés.", a: "René Descartes", s: "<cite>Discours de la méthode</cite>, 1637",
    e: "Un livre permet d’écouter quelqu’un qui a vécu il y a longtemps, ou très loin. « Honnêtes gens » voulait dire « personnes cultivées et de bonne compagnie »."},
  {k: "montesquieu", bonne: "chagrin", q: "L’étude a été pour moi le souverain remède contre les dégoûts de la vie.", a: "Montesquieu", s: "<cite>Pensées</cite>, n° 213, 18ᵉ siècle",
    e: "Montesquieu ajoute qu’une heure de lecture a toujours suffi à chasser ses chagrins. « Souverain » veut dire ici « le plus efficace »."},
  {k: "douglass", bonne: "libre", q: "Dès cet instant, je compris quel chemin menait de l’esclavage à la liberté.", a: "Frederick Douglass", s: "<cite>La Vie de Frederick Douglass, esclave américain</cite>, 1845, chapitre 6",
    e: "Enfant esclave, Douglass commence à apprendre à lire. Son maitre l’interdit : un esclave qui lit, dit-il, ne voudra plus être esclave. Douglass comprend alors ce qu’il lui reste à faire."},
  {k: "pennac", bonne: "droit", q: "Le verbe lire ne supporte pas l’impératif.", a: "Daniel Pennac", s: "<cite>Comme un roman</cite>, Gallimard, 1992",
    e: "L’impératif sert à donner un ordre. Pennac donne au lecteur dix droits, dont le droit de ne pas lire, celui de sauter des pages et celui de ne pas finir un livre."}];
/* la question que posent les sociologues : non pas « combien de temps ? » mais « est-ce que cela te manquerait ? » */
const MANQUE = [["videos", "Les vidéos et les séries"], ["musique", "La musique"], ["jeux", "Les jeux vidéo"], ["sport", "Le sport"], ["lire", "Lire : romans, mangas, BD, magazines, documentaires"]];
const MQ = ["Beaucoup", "Un peu", "Pas du tout"];
const FACONS = {evader: "s’évader", apprendre: "apprendre", grandir: "se comprendre et grandir", beau: "savourer les mots"};
const CAS = [
  {k: "manga", q: "Quand je lis ma série de mangas, on peut me parler : je n’entends rien.", bonne: "evader", e: "Ce lecteur est parti ailleurs. Il a oublié le temps et le bruit."},
  {k: "volcan", q: "Avant d’aller en Auvergne, j’ai lu trois livres sur les volcans.", bonne: "apprendre", e: "Ce lecteur cherche des connaissances. Une notice, un journal ou un documentaire se lisent aussi pour cela."},
  {k: "seule", q: "Dans ce roman, l’héroïne cache qu’elle est timide, comme moi. Je croyais être la seule.", bonne: "grandir", e: "Cette lectrice se compare au personnage. Le livre lui parle d’elle, sans que personne la regarde."},
  {k: "vers", q: "J’ai recopié ce vers dans mon agenda. Je ne sais pas l’expliquer, mais je le trouve beau.", bonne: "beau", e: "Ce lecteur s’arrête sur la phrase elle-même, comme on réécoute une chanson."}];
const DEBATS = [["obliger", "Il faut obliger les élèves à lire."], ["jeu", "Un bon jeu vidéo vaut un bon roman."], ["meilleur", "Lire rend meilleur."]];

const AFF = [
  {k: "aiment", t: "« Les jeunes n’aiment plus lire. »", bonne: "faux", e: "Dans l’enquête de 2026, 81 % des 7-19 ans disent qu’ils aiment lire. Mais les mêmes jeunes lisent de moins en moins longtemps : c’est le temps qui manque, plus que l’envie.", s: "cnl"},
  {k: "dix", t: "« Les jeunes passent dix fois plus de temps devant un écran qu’à lire pour leur plaisir. »", bonne: "vrai", e: "En moyenne, 3 h 01 d’écran par jour, et 18 minutes de lecture. Fais le calcul : 181 minutes divisées par 18, cela fait bien dix.", s: "cnl"},
  {k: "maths", t: "« Lire pour le plaisir fait progresser, même en mathématiques. »", bonne: "nuance", e: "Des chercheurs ont suivi environ 6 000 jeunes Britanniques. Ceux qui lisaient souvent ont plus progressé entre 10 et 16 ans, surtout en vocabulaire, mais aussi en mathématiques. Attention : deux choses qui vont ensemble ne prouvent pas que l’une cause l’autre. Les chercheurs parlent d’un lien probable.", s: "ucl"},
  {k: "autres", t: "« Lire des romans aide à comprendre les autres. »", bonne: "nuance", e: "En 2018, deux chercheurs ont réuni les résultats de quatorze études. Après avoir lu une fiction, les lecteurs comprennent un peu mieux ce que les autres pensent ou ressentent. L’effet existe, mais il est petit, et personne ne sait encore s’il dure.", s: "empathie"},
  {k: "famille", t: "« Pour aimer lire, il faut être né dans une famille qui lit. »", bonne: "faux", e: "Cela aide : en France, les élèves des familles les plus aisées disent plus souvent qu’ils aiment lire, et l’écart est l’un des plus grands des pays étudiés. Mais ce n’est pas une condition. L’anthropologue Michèle Petit a écouté pendant plus de vingt ans des personnes qui ont grandi presque sans livres et qui sont devenues lectrices. Souvent, quelqu’un leur avait tendu le premier : un professeur, une bibliothécaire, un ami.", s: "pisa"},
  {k: "stress", t: "« Six minutes de lecture font baisser le stress de 68 %. »", bonne: "nuance", e: "Ce chiffre est partout sur internet. Ceux qui le citent renvoient à un document de 2009 appelé <i>Galaxy Stress Research</i>. Galaxy, c’est une marque de chocolat. Nous n’avons pas trouvé cette étude dans une revue scientifique : impossible de savoir comment le chiffre a été calculé. Un beau chiffre n’est pas une preuve.", s: "ncl"},
  {k: "manga", t: "« Les mangas et les BD, cela ne compte pas. »", bonne: "avis", e: "Ce n’est pas un fait, c’est un avis. Aucune enquête ne peut dire ce qui « compte ». En revanche, tu peux discuter cet avis avec des arguments et des exemples.", s: ""}];
const CHOIX = [["vrai", "Vrai"], ["faux", "Faux"], ["nuance", "À vérifier"], ["avis", "C’est un avis"]];
const SRC = {cnl: ["Centre national du livre et Ipsos, 2026", "https://centrenationaldulivre.fr/sites/default/files/2026-04/%C3%89tude%202026%20-%20Les%20jeunes%20Fran%C3%A7ais%20et%20la%20lecture%20-%20Synth%C3%A8se.pdf"],
  ucl: ["Alice Sullivan et Matt Brown, University College London, 2013", "https://cls.ucl.ac.uk/reading-for-pleasure-puts-children-ahead-in-the-classroom-study-finds/"],
  empathie: ["David Dodell-Feder et Diana Tamir, 2018 (en anglais)", "https://labsites.rochester.edu/scplab/wp-content/uploads/2018/06/Dodell-Feder-JEPG-inpress.pdf"],
  pisa: ["OCDE, enquête PISA 2018, note sur la France", "https://search.oecd.org:443/pisa/PISA2018_Les-lecteurs-FRANCE.pdf"],
  ncl: ["Une page qui cite ce chiffre, université de Newcastle (en anglais)", "https://blogs.ncl.ac.uk/medlit/?p=170"]};
const DEBUTS = [["fantome", "Le fantôme de l’Opéra a existé. Ce ne fut point, comme on l’a cru longtemps, une inspiration d’artistes, une superstition de directeurs…", "Gaston Leroux, <cite>Le Fantôme de l’Opéra</cite>, 1910"],
  ["mers", "L’année 1866 fut marquée par un événement bizarre, un phénomène inexpliqué et inexplicable que personne n’a sans doute oublié.", "Jules Verne, <cite>Vingt mille lieues sous les mers</cite>, 1870"],
  ["hugo", "Condamné à mort ! Voilà cinq semaines que j’habite avec cette pensée, toujours seul avec elle, toujours glacé de sa présence…", "Victor Hugo, <cite>Le Dernier Jour d’un condamné</cite>, 1829"]];
const TITRES = ["Ce que je pense", "Quatre façons de lire", "Un film dans ma tête", "Des lecteurs racontent", "Ils ont répondu", "Lire, est-ce dangereux ?", "Vrai ou faux ?", "Le débat", "Ma réponse"];
const N = TITRES.length, PHR = `<p class="lec-regle">Réponds par des phrases : reprends les mots de la question, puis donne ta raison.</p>`;

/* ---------- champs ---------- */
const area = (k, lab, ph, l = 3) => `<label class="lec-champ"><span class="lec-lab">${lab}</span><textarea class="lec-in" rows="${l}" data-k="${k}" placeholder="${esc(ph || "")}">${esc(D[k])}</textarea></label>`;
const avis = (k, lab) => `<div class="lec-champ"><span class="lec-lab" id="al-${k}">${lab}</span><div class="lec-puces" role="group" aria-labelledby="al-${k}">${AVIS.map((a, i) => `<button type="button" class="lec-puce" data-un="${k}" data-v="${i}" aria-pressed="${D[k] === String(i)}">${a}</button>`).join("")}</div></div>`;
const quiz = (k, choix, bonne, expl) => { const r = D[k];
  return `<div class="lec-puces" role="group" aria-label="Ta réponse">${choix.map(([v, t]) => `<button type="button" class="lec-puce" data-quiz="${k}" data-v="${v}" aria-pressed="${r === v}">${t}</button>`).join("")}</div>
    <p class="lec-a al-retour" role="status" ${r ? "" : "hidden"}>${r ? `<b>${r === bonne ? "Oui." : "Pas tout à fait : " + (choix.find(c => c[0] === bonne) || [])[1].toLowerCase() + "."}</b> ${expl}` : ""}</p>`; };
const lien = s => SRC[s] ? ` <a href="${SRC[s][1]}" target="_blank" rel="noopener">${SRC[s][0]}</a>` : "";

/* ---------- les quarts d'heure ---------- */
const ETAPES = [
  () => `<p class="lec-a">Tu as surement déjà posé la question : « Pourquoi faut-il lire ? » Ici, toutes les réponses sont permises, même « il ne faut pas ». Une seule règle : donner une raison.</p>
    ${avis("avant", "« Il faut lire. » Qu’en penses-tu aujourd’hui ?")}
    <div class="lec-champ"><span class="lec-lab">Quelles phrases pourraient être de toi ? Coche-les.</span><div class="lec-puces">${RAISONS.map((r, i) => `<button type="button" class="lec-puce" data-multi="raisons" data-v="${i}" aria-pressed="${(D.raisons || []).includes(String(i))}">${r[1]}</button>`).join("")}</div></div>
    ${area("souvenir", "Un souvenir de lecture, bon ou mauvais", "Un livre, un lieu, une personne qui te lisait une histoire…")}
    <div class="lec-champ"><span class="lec-lab">Imagine qu’on te l’interdise pendant un an. Est-ce que cela te manquerait ?</span>${MANQUE.map(m => `<p class="al-rang"><span id="am-${m[0]}">${m[1]}</span><span class="lec-puces" role="group" aria-labelledby="am-${m[0]}">${MQ.map((t, i) => `<button type="button" class="lec-puce" data-un="m-${m[0]}" data-v="${i}" aria-pressed="${D["m-" + m[0]] === String(i)}">${t}</button>`).join("")}</span></p>`).join("")}</div>
    ${area("manque", "Est-ce que l’activité qui te prend le plus de temps est celle qui te manquerait le plus ?", "L’activité qui me prend le plus de temps est… Celle qui me manquerait le plus est…")}
    <details class="lec-acts"><summary><b>Ce qu’ont trouvé des sociologues</b></summary><p class="lec-a">Ils ont posé cette question à des adolescents. La télévision prend beaucoup de temps, mais peu de jeunes y tiennent vraiment. La lecture prend moins de temps, mais plus de la moitié de ceux qui lisent disent qu’elle leur manquerait beaucoup.</p></details>
    <p class="lec-regle">En classe : lis ta raison à ton voisin. Il la répète avec ses mots avant de répondre.</p>`,
  () => `<p class="lec-a">« Lire » peut vouloir dire beaucoup de choses. Quatre élèves parlent. Pour quoi chacun lit-il ?</p>
    ${CAS.map(v => `<section class="lec-acts"><p class="lec-lab">« ${v.q} »</p>${quiz("f-" + v.k, Object.entries(FACONS), v.bonne, v.e)}</section>`).join("")}
    <p class="lec-a2">Des sociologues, Gérard Mauger, Claude Poliak et Bernard Pudal, ont écouté des lecteurs raconter leur vie. Ils ont trouvé ces quatre façons de lire. Une même personne passe de l’une à l’autre.</p>
    ${PHR}
    ${area("journee", "Repense à ta journée d’hier. Qu’as-tu lu, même sans livre ? Pour quoi faire ?", "Hier, j’ai lu les consignes de… pour… J’ai aussi lu…", 4)}
    ${area("sans", "Et si tu n’avais pas su lire, qu’est-ce qui aurait été impossible ou plus difficile ?", "Si je n’avais pas su lire, je n’aurais pas pu…")}
    ${area("facon", "Laquelle des quatre façons de lire te ressemble ? Laquelle aimerais-tu essayer ?", "Je lis surtout pour… parce que… J’aimerais essayer…")}`,
  () => `<p class="lec-a">Lis ce portrait deux fois. Ferme les yeux. Puis dessine le visage sur une feuille, sans regarder celle des autres.</p>
    <blockquote class="al-texte"><p>Nous n’essaierons pas de donner au lecteur une idée de ce nez tétraèdre, de cette bouche en fer à cheval, de ce petit œil gauche obstrué d’un sourcil roux en broussailles tandis que l’œil droit disparaissait entièrement sous une énorme verrue, de ces dents désordonnées, ébréchées çà et là, comme les créneaux d’une forteresse […]</p><footer>Victor Hugo, <cite>Notre-Dame de Paris</cite>, livre premier, chapitre 5, 1831</footer></blockquote>
    <p class="lec-a2">Un tétraèdre est un volume à quatre faces, comme une petite pyramide. Ce personnage s’appelle Quasimodo.</p>
    ${area("dessin", "Compare ton dessin avec celui de tes voisins. Qu’est-ce qui change ? Pourquoi ?", "Nous avons tous lu le même texte, mais…")}
    ${area("film", "Dans un film, qui choisit le visage du personnage ? Et dans un livre ?", "Dans un film, c’est… Dans un livre, c’est…")}
    <div class="lec-champ"><span class="lec-lab">Voici trois débuts de romans. Lequel as-tu envie de continuer ?</span><div class="al-debuts">${DEBUTS.map(d => `<button type="button" class="lec-carte" data-un="debut" data-v="${d[0]}" aria-pressed="${D.debut === d[0]}"><span>« ${d[1]} »</span><small>${d[2]}</small></button>`).join("")}</div></div>
    ${area("question", "Quelle question te poses-tu après ce début ?", "Je veux savoir…", 2)}`,
  () => `<p class="lec-a">Voici deux lecteurs. Lis, et cherche ce que la lecture leur fait.</p>
    <blockquote class="al-texte"><p class="al-titre">Jacques, puni, est enfermé dans une salle d’étude. Dans la fente d’un pupitre, il trouve <cite>Robinson Crusoé</cite>.</p><p>Il est nuit.<br>Je m’en aperçois tout d’un coup. Combien y a-t-il de temps que je suis dans ce livre ? — quelle heure est-il ?<br>Je ne sais pas, mais voyons si je puis lire encore ! Je frotte mes yeux, je tends mon regard, les lettres s’effacent ; les lignes se mêlent, je saisis encore le coin d’un mot, puis plus rien.<br>J’ai le cou brisé, la nuque qui me fait mal, la poitrine creuse : je suis resté penché sur les chapitres sans lever la tête, sans entendre rien, dévoré par la curiosité, collé aux flancs de Robinson, pris d’une émotion immense, remué jusqu’au fond de la cervelle et jusqu’au fond du cœur […]</p><footer>Jules Vallès, <cite>L’Enfant</cite>, chapitre 11, 1879</footer></blockquote>
    ${PHR}
    ${area("valles", "Que se passe-t-il autour de Jacques et dans son corps pendant qu’il lit ? Pourquoi ne s’en rend-il pas compte ?", "Pendant que Jacques lit, la nuit… Il ne s’en rend pas compte parce que…", 4)}
    <blockquote class="al-texte"><p class="al-titre">Le père de Rousseau lit avec son fils, qui a six ou sept ans, les romans laissés par sa mère morte.</p><p>[…] bientôt l’intérêt devint si vif que nous lisions tour à tour sans relâche, et passions les nuits à cette occupation. Nous ne pouvions jamais quitter qu’à la fin du volume. Quelquefois mon père, entendant le matin les hirondelles, disait tout honteux : Allons nous coucher ; je suis plus enfant que toi.</p><footer>Jean-Jacques Rousseau, <cite>Les Confessions</cite>, livre premier, 1782</footer></blockquote>
    ${area("rousseau", "Pourquoi le père dit-il qu’il est « plus enfant » que son fils ? Qu’est-ce que ces lectures créent entre eux ?", "Le père dit cela parce que… Ces lectures créent entre eux…")}
    <section class="lec-acts"><h3>Mon portrait de lecteur</h3><p class="lec-a">À ton tour. Raconte une fois où un livre, une BD, un album ou une histoire racontée t’a marqué. Dis où tu étais, comment tu étais installé, qui était là, et ce que tu as ressenti. Si tu n’as pas de bon souvenir, raconte le moment où lire est devenu pénible.</p>
      ${area("portrait", "Mon portrait", "Je me souviens…", 7)}</section>`,
  () => `<p class="lec-a">Ta question est très ancienne. Pour chaque auteur, trouve la raison de lire qu’il donne.</p>
    ${VOIX.map(v => `<section class="lec-acts"><blockquote class="al-texte"><p>« ${v.q} »</p><footer>${v.a}, ${v.s}</footer></blockquote>${quiz("v-" + v.k, Object.entries(IDEES), v.bonne, v.e)}</section>`).join("")}
    <section class="lec-acts"><p class="lec-a">Dans un poème de 1872, Victor Hugo s’adresse à un homme qui vient de mettre le feu à une bibliothèque. Pendant cinquante vers, il lui explique tout ce que les livres peuvent lui apporter. Voici la fin.</p>
      <blockquote class="al-texte"><p>Le livre est ta richesse à toi ! c’est le savoir,<br>Le droit, la vérité, la vertu, le devoir,<br>Le progrès, la raison dissipant tout délire.<br>Et tu détruis cela, toi !<br><span class="al-decale">— Je ne sais pas lire.</span></p><footer>Victor Hugo, « À qui la faute ? », <cite>L’Année terrible</cite>, 1872</footer></blockquote>
      ${area("hugo", "L’homme ne dit qu’une phrase, la dernière. Que change-t-elle à tout ce qui précède ? Alors, à qui la faute ?", "Je croyais que… mais…", 4)}
      <p class="lec-a2"><a href="https://fr.wikisource.org/wiki/L%E2%80%99Ann%C3%A9e_terrible/%C3%80_qui_la_faute_%3F" target="_blank" rel="noopener">Lire le poème entier</a></p></section>
    ${PHR}
    ${area("voix", "Quel auteur te convainc le plus ? Lequel te convainc le moins ? Pourquoi ?", "L’auteur qui me convainc le plus est… parce que…")}`,
  () => `<p class="lec-a">On te répète que lire fait du bien. Un grand roman commence pourtant par un lecteur que les livres ont rendu fou.</p>
    <blockquote class="al-texte"><p>Enfin, notre hidalgo s’acharna tellement à sa lecture que ses nuits se passaient en lisant du soir au matin, et ses jours, du matin au soir. Si bien qu’à force de dormir peu et de lire beaucoup, il se dessécha le cerveau, de manière qu’il vint à perdre l’esprit. Son imagination se remplit de tout ce qu’il avait lu dans les livres, enchantements, querelles, défis, batailles, blessures […] ; et il se fourra si bien dans la tête que tout ce magasin d’inventions rêvées était la vérité pure, qu’il n’y eut pour lui nulle autre histoire plus certaine dans le monde.</p><footer>Miguel de Cervantès, <cite>Don Quichotte</cite>, chapitre 1, 1605, traduction de Louis Viardot</footer></blockquote>
    <p class="lec-a2">Un hidalgo est un petit noble espagnol. Celui-ci va se croire chevalier et attaquer des moulins à vent.</p>
    ${PHR}
    ${area("quichotte", "Qu’est-ce que don Quichotte ne sait plus faire ? Aujourd’hui, à qui ou à quoi pourrait-on adresser le même reproche ?", "Don Quichotte ne sait plus… Aujourd’hui, on dit la même chose de…", 4)}
    <section class="lec-acts"><h3>Ceux qui ont eu peur des livres</h3><ul><li>Vers 1826, aux États-Unis, le maitre de Frederick Douglass interdit qu’on apprenne à lire à cet enfant esclave.</li><li>Le 10 mai 1933, à Berlin, les nazis brulent en public des milliers de livres.</li><li>Dans <cite>Fahrenheit 451</cite>, un roman de Ray Bradbury paru en 1953, les pompiers sont chargés de bruler les livres.</li></ul>
      ${area("peur", "De quoi ces hommes ont-ils peur ? Qu’est-ce que cela nous apprend sur les livres ?", "Ils ont peur que… Cela nous apprend que…", 4)}</section>
    ${area("danger", "Alors, lire est-il dangereux ? Pour qui ?", "Lire peut être dangereux pour… parce que… Mais…")}`,
  () => `<p class="lec-a">On entend beaucoup de choses sur la lecture. Avant de répéter un chiffre, demande-toi d’où il vient.</p>
    ${AFF.map(a => `<section class="lec-acts"><p class="lec-lab al-aff">${a.t}</p>${quiz("a-" + a.k, CHOIX, a.bonne, a.e + (a.s ? ` <small>Source :${lien(a.s)}</small>` : ""))}</section>`).join("")}
    <section class="lec-acts"><h3>L’enquête de la classe</h3><p class="lec-a">Note une journée ordinaire. Puis faites la moyenne de la classe au tableau.</p>
      <div class="lec-courts"><label class="lec-champ"><span class="lec-lab">Lecture (min)</span><input class="lec-in" inputmode="numeric" data-k="minLire" value="${esc(D.minLire)}"></label><label class="lec-champ"><span class="lec-lab">Écrans (min)</span><input class="lec-in" inputmode="numeric" data-k="minEcran" value="${esc(D.minEcran)}"></label></div>
      ${area("enquete", "Si tu prenais dix minutes aux écrans, que lirais-tu et à quel moment ?", "Je lirais… Je le ferais…", 2)}</section>`,
  () => `<p class="lec-a">Choisissez une phrase pour toute la classe. Chacun se place dans la salle : d’un côté ceux qui sont d’accord, de l’autre ceux qui ne le sont pas.</p>
    <div class="lec-champ"><span class="lec-lab">La phrase de notre débat</span><div class="lec-puces">${DEBATS.map(d => `<button type="button" class="lec-puce" data-un="debat" data-v="${d[0]}" aria-pressed="${D.debat === d[0]}">« ${d[1]} »</button>`).join("")}</div></div>
    <section class="lec-acts"><h3>Les règles</h3><ol><li>Avant de répondre, redis l’idée de celui qui vient de parler : « Si j’ai bien compris, tu penses que… »</li><li>Donne une raison, puis un exemple : un livre, un texte de l’atelier, un chiffre vérifié.</li><li>Si un argument te convainc, change de côté. Explique lequel t’a fait bouger.</li></ol></section>
    ${area("argument", "Mon argument et mon exemple", "Je pense que… parce que… Par exemple, …", 4)}
    ${area("objection", "Ce qu’on va me répondre, et ce que je dirai alors", "On va me dire que… Je répondrai que…", 4)}
    ${area("bouge", "Après le débat : quel argument des autres était le plus fort ?", "L’argument le plus fort était… parce que…")}`,
  () => `<p class="lec-a">À toi de répondre. Écris à un élève plus jeune qui te demande : « Pourquoi faut-il lire ? » Tu peux aussi défendre l’avis contraire.</p>
    ${avis("apres", "« Il faut lire. » Et maintenant, qu’en penses-tu ?")}
    <p class="lec-a al-compare" role="status">${compare()}</p>
    <p class="lec-regle">Ton texte fait 10 lignes environ. Il donne deux raisons, un exemple tiré d’un livre que tu as lu, et une phrase d’un auteur de l’atelier. Il répond aussi à quelqu’un qui n’est pas d’accord : « Certes, … Mais… »</p>
    ${area("texte", "Ma réponse", "Tu me demandes pourquoi il faut lire. Je te réponds…", 10)}
    ${area("phrase", "Ma phrase pour le mur de la classe, 15 mots au plus", "Lire, c’est…", 2)}
    <div class="lec-nav haut"><button type="button" class="lec-b plein" data-imprimer>Imprimer ma feuille</button><a class="lec-b" href="${ORIG}/lire/">Trouver un livre qui me plait</a></div>`];
function compare(){ const a = D.avant, b = D.apres; if(a == null || b == null) return "";
  return a === b ? "Tu n’as pas changé d’avis. As-tu de meilleures raisons qu’au début ?" : `Au début, tu étais « ${AVIS[a].toLowerCase()} ». Qu’est-ce qui t’a fait bouger ?`; }

const PROF = `<details class="lec-acts al-prof"><summary><b>Pour l’enseignant : le déroulement</b></summary>
  <p class="lec-a">Neuf quarts d’heure, de la 6ᵉ à la 3ᵉ, à la suite ou un par semaine. Pour aller plus vite, le parcours court en garde cinq : 1, 3, 5, 7 et 9. Chacun se fait au tableau, sur tablette ou avec la feuille imprimée. Les élèves rédigent leurs réponses ; les débuts de phrase proposés sont là pour cela.</p>
  <ul><li><b>1. Ce que je pense.</b> Vote à main levée, compté au tableau et gardé pour la fin. Ne pas corriger les avis : l’élève qui n’aime pas lire doit pouvoir le dire. La question « Est-ce que cela te manquerait ? » vient des enquêtes de Christine Détrez. Elle évite « Pourquoi ne lisez-vous pas ? » et distingue le temps passé de l’attachement.</li>
  <li><b>2. Quatre façons de lire.</b> Réponse attendue : « Hier, j’ai lu des messages pour savoir où retrouver mes amis et une consigne pour faire mon exercice. » L’élève qui dit ne jamais lire découvre qu’il lit toute la journée. La question devient : que lui manque-t-il encore ?</li>
  <li><b>3. Un film dans ma tête.</b> Lecture à voix haute, deux fois. Trois minutes de dessin, puis affichage. Réponse attendue : « Nos dessins sont différents parce que le texte donne des indices et que chaque lecteur fabrique sa propre image. Dans un film, c’est le réalisateur qui choisit. »</li>
  <li><b>4. Des lecteurs racontent.</b> Lire Vallès à voix haute. Réponse attendue : « La nuit tombe et Jacques a mal au cou, mais il ne sent rien parce qu’il est avec Robinson sur son île. » Pour Rousseau : « Le père a oublié l’heure comme un enfant. La lecture les réunit après la mort de la mère. » Sujet sensible : parler du deuil avec tact. Le portrait n’est pas noté ; le professeur peut lire le sien.</li>
  <li><b>5. Ils ont répondu.</b> Le poème de Hugo est lu en entier si possible, la dernière réplique par un élève. Réponse attendue : « Je croyais que l’homme était seul coupable, mais il ne sait pas lire : la faute est aussi celle d’une société qui ne le lui a pas appris. » En 1872, l’école n’est encore ni gratuite ni obligatoire.</li>
  <li><b>6. Lire, est-ce dangereux ?</b> Réponses attendues : « Don Quichotte ne sait plus distinguer le vrai de l’inventé. Aujourd’hui, on fait ce reproche aux jeux vidéo ou aux réseaux sociaux. » « Ils ont peur que les lecteurs pensent par eux-mêmes et n’obéissent plus. » En 6ᵉ, garder don Quichotte et Douglass.</li>
  <li><b>7. Vrai ou faux ?</b> Le but est de distinguer un fait, un avis et un chiffre sans source. En 6ᵉ, garder les affirmations 1, 2, 5 et 7.</li>
  <li><b>8. Le débat.</b> Deux minutes pour écrire, dix pour parler, trois pour le bilan. Deux élèves comptent les arguments et les exemples. Les élèves qui parlent peu peuvent lire leur phrase.</li>
  <li><b>9. Ma réponse.</b> Écriture, puis second vote comparé au premier. Les phrases affichées font le mur de la classe. Si l’écriture est longue, la finir à la maison ou en demi-groupe.</li></ul>
  <p class="lec-a">Bases : une raison et un exemple, avec le début de phrase « Lire, c’est… parce que… ». Défi : répondre à une objection avec une citation.</p>
  <h4>Les sources de l’atelier</h4>
  <ul><li><cite>Lecture Jeune</cite> n° 157, « Pourquoi les jeunes liraient-ils encore aujourd’hui ? », mars 2016 : Christine Détrez et Anne Barrère (p. 9), Jean-Marie Schaeffer sur la fiction (p. 25), Christine Cannard (p. 34), Martin Page (p. 37), Michèle Petit et Anne Vibert (p. 40).</li>
  <li><cite>Lecture Jeune</cite> n° 116, décembre 2005 : Michèle Petit, « J’ai même rencontré des lecteurs heureux ! » (p. 4).</li>
  <li><cite>NRP Collège</cite> n° 688, mars 2025, dossier « Lire pour bien grandir » : Agnès Perrin-Doucey (p. 12).</li>
  <li><a href="https://lettres.ac-versailles.fr/IMG/pdf/fiche-pratique-2.pdf" target="_blank" rel="noopener">Académie de Versailles, l’autobiographie de lecteur</a> et <a href="https://lettres-pedagogie.web.ac-grenoble.fr/sites/default/files/Media/document/sujet-lecteur.pdf" target="_blank" rel="noopener">académie de Grenoble, le sujet lecteur</a> : le portrait du quart d’heure 4.</li>
  <li>Deux collègues de l’académie de Lille : <a href="https://chut-on-lit.site.ac-lille.fr/wp-content/uploads/sites/67/2026/02/BERNADAT_Le-droit-de-lire_2025_VF_compressed.pdf" target="_blank" rel="noopener">Peggy Bernadat</a> et <a href="https://chut-on-lit.site.ac-lille.fr/wp-content/uploads/sites/67/2026/02/GRZESKOWIAK_Le-droit-de-lire_2025_VF.pdf" target="_blank" rel="noopener">Christelle Grzeskowiak</a>, « Le droit de lire », 2025.</li>
  <li><a href="http://boutdegomme.fr/autour-de-la-lecture-qu-est-ce-que-la-lecture-a108940872" target="_blank" rel="noopener">Bout de gomme</a>, « Un livre, ça sert à quoi ? » : l’affiche refaite à la fin et comparée à la première.</li>
  <li><a href="https://eduscol.education.gouv.fr/6336/le-quart-d-heure-de-lecture" target="_blank" rel="noopener">Éduscol, le quart d’heure de lecture</a>.</li></ul>
  <p class="lec-nav haut"><button type="button" class="lec-b" data-vierge>Imprimer la feuille vide</button></p></details>`;

/* ---------- affichage ---------- */
function rendre(haut){
  const n = Math.min(D.etape || 0, N - 1);
  Z.innerHTML = typo(`${CTX.prof ? PROF : ""}<div class="lec-seg al-seg" role="group" aria-label="Les quarts d’heure">${TITRES.map((t, i) => `<button type="button" data-etape="${i}" aria-pressed="${i === n}">${i + 1}. ${t}</button>`).join("")}</div>
  <div class="lec-ecran al-ecran"><div class="lec-haut"><span class="lec-sur">Quart d’heure ${n + 1} sur ${N}</span><span class="lec-etat" role="status"></span></div>
  <h3 class="lec-t">${TITRES[n]}</h3>${ETAPES[n]()}
  <div class="lec-nav">${n ? `<button type="button" class="lec-b" data-etape="${n - 1}">Retour</button>` : "<span></span>"}${n < N - 1 ? `<button type="button" class="lec-b plein" data-etape="${n + 1}">Quart d’heure suivant</button>` : ""}</div></div>`);
  if(haut) Z.querySelector(".al-seg").scrollIntoView({block: "start", behavior: "smooth"});
}
const etat = t => { const e = Z && Z.querySelector(".lec-etat"); if(e) e.textContent = t; };
function sauver(){ D.maj = Date.now(); try { localStorage.setItem(CLE, JSON.stringify(D)); } catch(e){} clearTimeout(minuteur); minuteur = setTimeout(envoyer, 1500); }
const api = corps => fetch(ORIG + "/labo/api/biblio-lecture", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(corps)});
function envoyer(){ const j = (CTX.compte || {}).jeton; if(!j) return etat("Enregistré sur cet appareil");
  api({jeton: j, module: MOD, donnees: D}).then(r => etat(r.ok ? "Enregistré dans ton espace" : "Enregistré sur cet appareil")).catch(() => etat("Enregistré sur cet appareil")); }

function imprimer(vide){
  const d = vide ? {} : D, l = (n, t) => t ? `<p class="rep">${esc(t).replace(/\n/g, "<br>")}</p>` : `<div class="lg">${"<i></i>".repeat(n)}</div>`;
  const vote = v => AVIS.map((a, i) => `<span class="c"><b>${String(i) === v ? "✕" : ""}</b>${a}</span>`).join("");
  const tete = `<header><span>Quart d’heure lecture</span><span>Prénom : ........................ Classe : ..........</span></header>`, cas = (v, t) => `<span class="c"><b>${v ? "✕" : ""}</b>${t}</span>`, suite = `</section><section>`;
  const page = typo(`${tete}<h1>Pourquoi faut-il lire ?</h1><p class="a">Je réponds par des phrases : je reprends les mots de la question, puis je donne ma raison.</p>
  <h2>1. « Il faut lire. » Mon avis au début</h2><p class="v">${vote(d.avant)}</p><p>Un souvenir de lecture, bon ou mauvais :</p>${l(3, d.souvenir)}
  <p>Si on me l’interdisait pendant un an, est-ce que cela me manquerait ?</p>${MANQUE.map(m => `<p class="v m"><span>${m[1]}</span>${MQ.map((t, i) => cas(d["m-" + m[0]] === String(i), t)).join("")}</p>`).join("")}
  <h2>2. Quatre façons de lire : s’évader, apprendre, se comprendre et grandir, savourer les mots</h2><p>Ce que j’ai lu hier, même sans livre, et pour quoi faire :</p>${l(5, d.journee)}<p>La façon de lire qui me ressemble, et pourquoi :</p>${l(4, d.facon)}
  ${suite}<h2>3. Un film dans ma tête</h2><div class="deux"><p class="t">« […] ce nez tétraèdre, […] cette bouche en fer à cheval, […] ce petit œil gauche obstrué d’un sourcil roux en broussailles tandis que l’œil droit disparaissait entièrement sous une énorme verrue, […] ces dents désordonnées, ébréchées çà et là, comme les créneaux d’une forteresse […] »<br><small>Victor Hugo, <i>Notre-Dame de Paris</i>, 1831</small></p><div class="cadre">Mon dessin</div></div><p>Pourquoi nos dessins sont-ils différents ?</p>${l(2, d.dessin)}
  <h2>4. Des lecteurs racontent</h2><p>Jules Vallès : que se passe-t-il autour de Jacques et dans son corps pendant qu’il lit ?</p>${l(3, d.valles)}<p>Mon portrait de lecteur : où, quand, avec qui, ce que j’ai ressenti. « Je me souviens… »</p>${l(10, d.portrait)}
  ${suite}<h2>5. Ils ont répondu</h2><p>L’homme de Victor Hugo répond : « Je ne sais pas lire. » À qui la faute ?</p>${l(3, d.hugo)}<p>L’auteur qui me convainc le plus, et pourquoi :</p>${l(2, d.voix)}
  <h2>6. Lire, est-ce dangereux ?</h2><p>Qu’est-ce que don Quichotte ne sait plus faire ?</p>${l(2, d.quichotte)}<p>Certains ont interdit ou brulé des livres. De quoi avaient-ils peur ?</p>${l(2, d.peur)}
  <h2>7. L’enquête de la classe</h2><p>Une journée ordinaire : lecture ${esc(d.minLire) || "........"} min, écrans ${esc(d.minEcran) || "........"} min. Si je prenais dix minutes aux écrans, je lirais…</p>${l(2, d.enquete)}
  <h2>8. Le débat</h2><p class="a">${DEBATS.map(x => cas(d.debat === x[0], "« " + x[1] + " »")).join(" ")}</p><p>Mon argument et mon exemple :</p>${l(2, d.argument)}<p>Ce qu’on va me répondre, et ce que je dirai alors :</p>${l(2, d.objection)}
  ${suite}<h2>9. « Il faut lire. » Mon avis à la fin</h2><p class="v">${vote(d.apres)}</p>
  <h2>Ma réponse à un élève plus jeune</h2><p class="a">Deux raisons, un exemple tiré d’un livre, une phrase d’auteur, une réponse à quelqu’un qui n’est pas d’accord.</p>${l(20, d.texte)}
  <h2>Ma phrase pour le mur de la classe</h2>${l(2, d.phrase)}`);
  const f = document.createElement("iframe"); f.style.cssText = "position:fixed;width:0;height:0;border:0"; f.setAttribute("aria-hidden", "true"); f.className = "al-impression";
  f.srcdoc = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Pourquoi faut-il lire ?</title><style>@page{size:A4;margin:14mm 15mm}body{margin:0;font:11.5pt/1.4 "Nunito Sans",Arial,sans-serif;color:#222}section+section{break-before:page}header{display:flex;justify-content:space-between;font-size:10pt;color:#555}
h1{font-size:19pt;color:#35658b;margin:3mm 0 1mm}h2{font-size:12.5pt;color:#35658b;margin:5mm 0 1.5mm;break-after:avoid}p{margin:1mm 0}.v{display:flex;justify-content:space-between;gap:2mm;font-size:9.5pt}.c b{display:inline-block;width:3.6mm;height:3.6mm;line-height:3.6mm;border:.3mm solid #35658b;margin-right:1.5mm;text-align:center;vertical-align:-.6mm}
.m span:first-child{flex:1}.m .c{width:24mm}.lg i{display:block;height:8.6mm;border-bottom:.25mm solid #aaa}.rep{border-left:.8mm solid #35658b;padding-left:3mm}.deux{display:grid;grid-template-columns:1fr 62mm;gap:5mm}.cadre{border:.3mm solid #aaa;border-radius:2mm;height:52mm;font-size:9pt;color:#777;padding:1.5mm}.a{font-size:10pt;color:#555}</style></head><body><section>${page}</section></body></html>`;
  f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch(e){} setTimeout(() => f.remove(), 60000); };
  document.body.append(f);
}

function monter(z, ctx){
  Z = z; CTX = ctx || {};
  try { D = JSON.parse(localStorage.getItem(CLE) || "null") || {}; } catch(e){ D = {}; }
  rendre();
  const j = (CTX.compte || {}).jeton;
  if(j) api({jeton: j}).then(r => r.ok ? r.json() : {}).then(r => { const s = (r.lecture || {})[MOD]; if(s && (s.maj || 0) > (D.maj || 0) && Z === z){ D = s; rendre(); } }).catch(() => {});
  if(z.dataset.pret) return; z.dataset.pret = "1";
  z.addEventListener("input", e => { const k = e.target.dataset.k; if(k){ D[k] = e.target.value; sauver(); } });
  z.addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; const s = b.dataset;
    if(s.etape != null){ D.etape = +s.etape; sauver(); return rendre(true); }
    if("imprimer" in s) return imprimer(); if("vierge" in s) return imprimer(true);
    if(s.un){ D[s.un] = s.v; b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); const c = z.querySelector(".al-compare"); if(c) c.textContent = typo(compare()); return sauver(); }
    if(s.multi){ const L = (D[s.multi] || []).filter(x => x !== s.v), on = b.getAttribute("aria-pressed") !== "true"; if(on) L.push(s.v); D[s.multi] = L; b.setAttribute("aria-pressed", on); return sauver(); }
    if(s.quiz){ D[s.quiz] = s.v; sauver(); const y = scrollY, k = s.quiz, v = s.v; rendre(); scrollTo(0, y); const n = z.querySelector(`[data-quiz="${k}"][data-v="${v}"]`); if(n) n.focus({preventScroll: true}); } });
}
window.ATELIER_LIRE = {monter};
})();
