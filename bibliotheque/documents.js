/* Documents d'une page, ouverts classe par classe (Augustin, 22/12/2026). Première page : Méthode › Méthodes.
   Monté par la page d'accueil (index.html, preparerContenu) dans <div data-documents="CLÉ"> ; clés permises : DOC_PAGES (labo/api/documents.php).
   - Visiteur : la liste, grisée. Élève (localStorage labo.compte) : les documents ouverts pour sa classe, à consulter ou à télécharger ; les autres grisés.
   - Enseignant (sessionStorage labo.prof) : pour chaque classe, Ouvert / Grisé / Caché ; ajouter, modifier, supprimer un document. */
(function(){
"use strict";
if(window.DOCUMENTS) return;
const API = (location.hostname.endsWith("proflesage.fr") ? "" : "https://proflesage.fr") + "/labo/api";
const NB = "\u202f";
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
const svg = d => '<svg class="dpg-p" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
const FICHE = svg('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h8M8 17h5"/>');
const CADENAS = svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>');
const CROIX = svg('<path d="M6 6l12 12M18 6 6 18"/>');
const NIVEAUX = [["6", "6ᵉ"], ["5", "5ᵉ"], ["4", "4ᵉ"], ["3", "3ᵉ"]];
const ETATS = [["ouvert", "Ouvert"], ["gris", "Grisé"], ["cache", "Caché"]];
const TYPES = {pdf: "PDF", docx: "Word", odt: "Texte", pptx: "Diaporama", odp: "Diaporama", xlsx: "Tableur", ods: "Tableur", mp3: "Audio", png: "Image", jpg: "Image", webp: "Image"};
const TOUTES = "*";

const prof = () => { try{ return sessionStorage.getItem("labo.prof") || ""; }catch(e){ return ""; } };
const compte = () => { try{ return JSON.parse(localStorage.getItem("labo.compte")) || {}; }catch(e){ return {}; } };
const niveauDe = nom => { const m = /^\s*([3-6])/.exec(nom || ""); return m ? m[1] : ""; };
const poids = o => o >= 1048576 ? (o / 1048576).toFixed(1).replace(".", ",") + "\u00a0Mo" : Math.max(1, Math.round(o / 1024)) + "\u00a0Ko";

async function appel(action, corps){
  const mdp = prof(), h = {"content-type": "application/json"}; if(mdp) h["x-prof"] = mdp; else corps.jeton = compte().jeton || "";
  let r, d = null;
  try{ r = await fetch(API + (mdp ? "/prof/" : "/") + action, {method: "POST", headers: h, body: JSON.stringify(corps)}); d = await r.json(); }catch(e){}
  if(!r || !r.ok || !d) throw new Error((d && d.erreur) || "Le serveur ne répond pas. Réessaie dans un instant.");
  return d;
}

function monter(z){
  if(z.dataset.monte) return; z.dataset.monte = "1";
  const page = z.dataset.documents, estProf = !!prof(), CLE = "classe.documents." + page;
  let D = null, quand = 0, choix = {};
  try{ choix = JSON.parse(sessionStorage.getItem(CLE)) || {}; }catch(e){}
  const garder = () => { try{ sessionStorage.setItem(CLE, JSON.stringify(choix)); }catch(e){} };
  const lien = (d, dl) => API + "/documents-fichier?page=" + encodeURIComponent(page) + "&id=" + encodeURIComponent(d.id) + "&p=" + encodeURIComponent(D.passe) + (dl ? "&dl=1" : "");

  /* ---------- état choisi ---------- */
  const visees = () => D.classes.filter(c => choix.c === TOUTES || c.id === choix.c);
  /* l'état d'un document pour la classe choisie ; "" si les classes n'ont pas le même */
  const etat = d => { if(!estProf) return d.etat; const E = new Set(visees().map(c => d.etats[c.id] || "gris")); return E.size === 1 ? [...E][0] : ""; };
  function dansLeFiltre(d){
    if(!choix.n || d.niv.includes(choix.n)) return true;
    /* un document ouvert pour la classe se voit toujours au niveau de cette classe */
    const cl = estProf ? (visees().length === 1 ? visees()[0].nom : "") : D.classe;
    return choix.n === niveauDe(cl) && etat(d) === "ouvert";
  }

  /* ---------- affichage ---------- */
  function carte(d){
    const e = etat(d), ouvert = estProf || e === "ouvert";
    const infos = [TYPES[d.ext] || d.ext.toUpperCase(), d.pages ? d.pages + "\u00a0page" + (d.pages > 1 ? "s" : "") : "", d.taille ? poids(d.taille) : ""].filter(Boolean).join(" · ");
    const niv = NIVEAUX.filter(n => d.niv.includes(n[0])).map(n => '<span>' + n[1] + '</span>').join("");
    let bas = "";
    if(ouvert && d.taille) bas = (d.lire ? '<a class="dpg-b' + (estProf ? "" : " principal") + '" target="_blank" rel="noopener" href="' + esc(lien(d)) + '" aria-label="Consulter' + NB + ': ' + esc(d.titre) + '">Consulter</a>' : "")
      + '<a class="dpg-b" download="' + esc(d.titre.replace(/[\\/:*?"<>|]+/g, " ").trim() + "." + d.ext) + '" href="' + esc(lien(d, 1)) + '" aria-label="Télécharger' + NB + ': ' + esc(d.titre) + '">Télécharger</a>';
    if(estProf) bas += '<button type="button" class="dpg-b" data-modifier="' + esc(d.id) + '" aria-label="Modifier' + NB + ': ' + esc(d.titre) + '">Modifier</button>';
    return '<li class="dpg-c ' + (estProf ? "dpg-e-" + (e || "varie") : ouvert ? "dpg-e-ouvert" : "dpg-e-gris") + '" data-id="' + esc(d.id) + '"><div class="dpg-h"><span class="dpg-i">' + (e === "ouvert" || estProf ? FICHE : CADENAS) + '</span><div><h3>' + esc(d.titre) + '</h3>'
      + (d.desc ? '<p class="dpg-x">' + esc(d.desc) + '</p>' : "") + '<p class="dpg-m"><span class="dpg-n">' + niv + '</span><span>' + infos + '</span></p></div></div>'
      + (estProf && visees().length ? '<div class="dpg-et"><div class="dpg-seg" role="group" aria-label="État pour la classe choisie">' + ETATS.map(x => '<button type="button" data-etat="' + x[0] + '" aria-pressed="' + (x[0] === e) + '">' + x[1] + '</button>').join("") + '</div>' + (e ? "" : '<span class="dpg-v">Différent selon les classes</span>') + '</div>' : "")
      + (bas ? '<div class="dpg-a">' + bas + '</div>' : '<p class="dpg-f">Pas encore ouvert</p>') + '</li>';
  }
  function dessiner(){
    const L = D.docs.filter(dansLeFiltre), vue = z.querySelector(".dpg-r");
    z.querySelectorAll("[data-n]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.n === choix.n)));
    if(!estProf) L.sort((a, b) => (b.etat === "ouvert") - (a.etat === "ouvert"));
    const nb = e => L.filter(d => etat(d) === e).length, p = (n, s) => n + "\u00a0" + s + (n > 1 ? "s" : "");
    z.querySelector(".dpg-k").textContent = !L.length ? "" : estProf ? (visees().length ? [p(nb("ouvert"), "ouvert"), p(nb("gris"), "grisé"), p(nb("cache"), "caché")].join(" · ") : p(L.length, "document"))
      : D.classe ? p(nb("ouvert"), "document") + " ouvert" + (nb("ouvert") > 1 ? "s" : "") + " pour ta classe" : p(L.length, "document");
    vue.innerHTML = L.length ? '<ul class="dpg-l">' + L.map(carte).join("") + '</ul>' : '<p class="dpg-vide">Aucun document pour ce niveau.</p>';
  }
  function structure(){
    if(estProf){
      if(choix.c !== TOUTES && !D.classes.some(c => c.id === choix.c)){ choix.c = D.classes.length ? D.classes[0].id : TOUTES; choix.n = niveauDe((D.classes[0] || {}).nom); }
    } else if(choix.n === undefined || choix.de !== (D.classe || "")){ choix.n = niveauDe(D.classe); choix.de = D.classe || ""; }
    const seg = '<div class="dpg-seg" role="group" aria-label="Niveau">' + [["", "Tous"]].concat(NIVEAUX).map(n => '<button type="button" data-n="' + n[0] + '">' + n[1] + '</button>').join("") + '</div>';
    let haut = "";
    if(estProf) haut = '<div class="dpg-g">' + (D.classes.length ? '<label>Classe<select class="dpg-s">' + D.classes.map(c => '<option value="' + esc(c.id) + '">' + esc(c.nom) + '</option>').join("") + (D.classes.length > 1 ? '<option value="*">Toutes mes classes</option>' : "") + '</select></label>'
        : '<p class="dpg-x">Crée d’abord une classe dans l’espace enseignant du Laboratoire.</p>') + '<button type="button" class="dpg-b principal dpg-plus">Ajouter un document</button></div>'
      + '<p class="dpg-x dpg-aide"><b>Ouvert</b>' + NB + ': les élèves de la classe consultent et téléchargent. <b>Grisé</b>' + NB + ': ils voient seulement le titre. <b>Caché</b>' + NB + ': ils ne le voient pas.</p>';
    else if(!D.classe) haut = '<div class="dpg-g"><p>' + (D.expire ? "Ta session a expiré" + NB + ": reconnecte-toi pour ouvrir les documents de ta classe." : "Connecte-toi pour ouvrir les documents de ta classe.") + '</p><button type="button" class="dpg-b principal dpg-co">Se connecter</button></div>';
    z.innerHTML = haut + '<div class="dpg-t">' + seg + '<p class="dpg-k"></p></div><p class="dpg-err" role="alert" hidden></p><div class="dpg-r"></div>'
      + (estProf && D.retires ? '<p class="dpg-ret">' + D.retires + "\u00a0fiche" + (D.retires > 1 ? "s" : "") + ' de départ retirée' + (D.retires > 1 ? "s" : "") + '. <button type="button" class="dpg-lien dpg-remet">Remettre</button></p>' : "");
    const s = z.querySelector(".dpg-s"); if(s) s.value = choix.c;
    dessiner();
  }
  const dire = m => { const p = z.querySelector(".dpg-err"); if(p){ p.textContent = m || ""; p.hidden = !m; } };
  async function charger(){
    try{ D = await appel("documents", {page}); quand = Date.now(); structure(); }
    catch(e){ if(!D) z.innerHTML = '<p role="alert">' + esc(e.message) + '</p>'; }
  }

  /* ---------- actions ---------- */
  z.addEventListener("click", async e => {
    const b = e.target.closest("button"); if(!b) return;
    if(b.dataset.n !== undefined){ choix.n = b.dataset.n; garder(); dessiner(); }
    else if(b.classList.contains("dpg-co")){ if(window.CONNEXION) CONNEXION.ouvrir(); else location.href = "/labo/?retour=/"; }
    else if(b.classList.contains("dpg-plus")) fenetre(null);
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

  /* ---------- fenêtre « Ajouter » / « Modifier » ---------- */
  function fenetre(d){
    const w = document.createElement("dialog"); w.className = "dpg-d"; w.setAttribute("aria-labelledby", "dpg-dt");
    const nivs = d ? d.niv : choix.n ? [choix.n] : [], une = choix.c !== TOUTES ? choix.c : "";
    w.innerHTML = '<form><div class="dpg-dh"><h2 id="dpg-dt">' + (d ? "Modifier le document" : "Ajouter un document") + '</h2><button type="button" class="dpg-dx" aria-label="Fermer">' + CROIX + '</button></div><div class="dpg-db">'
      + '<label>' + (d ? "Remplacer le fichier (facultatif)" : "Fichier") + '<input type="file" name="f" accept=".pdf,.png,.jpg,.jpeg,.webp,.mp3,.docx,.pptx,.xlsx,.odt,.odp,.ods"' + (d ? "" : " required") + '><small>PDF, image, Word, PowerPoint, Excel, OpenDocument ou MP3, ' + Math.floor(D.max / 1048576) + '\u00a0Mo au plus</small></label>'
      + '<label>Titre<input type="text" name="titre" maxlength="120" required value="' + esc(d ? d.titre : "") + '"></label>'
      + '<label>Description (facultatif)<textarea name="desc" rows="2" maxlength="300">' + esc(d ? d.desc : "") + '</textarea></label>'
      + '<fieldset><legend>Niveaux</legend>' + NIVEAUX.map(n => '<label class="dpg-ca"><input type="checkbox" name="niv" value="' + n[0] + '"' + (nivs.includes(n[0]) ? " checked" : "") + '>' + n[1] + '</label>').join("") + '</fieldset>'
      + (d || !D.classes.length ? "" : '<fieldset><legend>Ouvrir tout de suite pour</legend>' + D.classes.map(c => '<label class="dpg-ca"><input type="checkbox" name="cl" value="' + esc(c.id) + '"' + (c.id === une ? " checked" : "") + '>' + esc(c.nom) + '</label>').join("") + '</fieldset>')
      + '<p class="dpg-err" role="alert" hidden></p></div><div class="dpg-df">' + (d ? '<button type="button" class="dpg-b dpg-sup">Supprimer</button>' : "") + '<button type="submit" class="dpg-b principal">' + (d ? "Enregistrer" : "Ajouter") + '</button></div></form>';
    document.body.appendChild(w);
    const f = w.querySelector("form"), er = w.querySelector(".dpg-err"), ok = f.querySelector("[type=submit]");
    const mal = m => { er.textContent = m; er.hidden = !m; if(m) er.scrollIntoView({block: "nearest"}); };
    const occupe = o => w.querySelectorAll(".dpg-df button").forEach(b => { b.disabled = o; });
    w.addEventListener("close", () => w.remove());
    w.querySelector(".dpg-dx").addEventListener("click", () => w.close());
    /* le nom du fichier propose un titre : « Méthode | Le champ lexical.pdf » donne « Le champ lexical » */
    f.f.addEventListener("change", () => { const x = f.f.files[0]; if(x && !f.titre.value.trim()) f.titre.value = x.name.normalize("NFC").replace(/\.[^.]+$/, "").split("|").pop().replace(/_/g, " ").trim().slice(0, 120); });
    f.addEventListener("submit", async e => {
      e.preventDefault(); mal("");
      const x = f.f.files[0], coches = n => [...f.querySelectorAll('[name="' + n + '"]:checked')].map(c => c.value);
      if(!coches("niv").length) return mal("Choisis au moins un niveau.");
      if(x && x.size > D.max) return mal("Ce fichier est trop lourd" + NB + ": " + poids(x.size) + ".");
      occupe(true); const mot = ok.textContent; ok.textContent = x ? "Envoi…" : mot;
      try{
        const corps = {page, id: d ? d.id : "", titre: f.titre.value, desc: f.desc.value, niv: coches("niv"), classes: coches("cl")};
        if(x){ corps.nom = x.name; corps.contenu = await new Promise((oui, non) => { const l = new FileReader(); l.onload = () => oui(l.result.split(",")[1] || ""); l.onerror = () => non(new Error("Ce fichier ne se lit pas.")); l.readAsDataURL(x); }); }
        D = await appel("documents-enregistrer", corps); structure(); w.close();
      }catch(err){ mal(err.message); occupe(false); ok.textContent = mot; }
    });
    const sup = w.querySelector(".dpg-sup");
    if(sup) sup.addEventListener("click", async () => {
      if(!sup.dataset.sur){ sup.dataset.sur = "1"; sup.textContent = "Confirmer la suppression"; mal(d.base ? "La fiche disparaitra de la liste pour toutes les classes. Tu pourras la remettre ensuite." : "Le document et son fichier seront supprimés pour toutes les classes. C’est définitif."); return; }
      occupe(true);
      try{ D = await appel("documents-supprimer", {page, id: d.id}); structure(); w.close(); }catch(err){ mal(err.message); occupe(false); }
    });
    w.showModal(); (d ? f.titre : f.f).focus();
  }

  /* l'enseignant ouvre une fiche pendant le cours : la liste se met à jour quand l'élève revient sur la page */
  document.addEventListener("visibilitychange", function suivre(){
    if(!z.isConnected) return document.removeEventListener("visibilitychange", suivre);
    if(!estProf && D && !document.hidden && Date.now() - quand > 20000) charger();
  });
  charger();
}
window.DOCUMENTS = {monter};
})();
