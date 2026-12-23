/* Fenêtre de connexion commune du site (Augustin, 22/12/2026 : « quand on clique sur Se connecter on arrive sur la fenêtre de login,
   sans partir vers le laboratoire si on n'est pas déjà dans le laboratoire »).
   Même compte, même serveur et mêmes règles que l'écran d'arrivée du Laboratoire (sync.js) : élève (prénom + code secret) ou enseignant.
   Une fois connecté, la page où l'on est se recharge ; on ne change pas de page.
   Utilisation : window.CONNEXION.ouvrir(), ou un simple lien vers /labo/?retour=… (ouvert ici ; sans JavaScript, il mène au Laboratoire).
   Dans le Laboratoire, sync.js l'ouvre à l'arrivée d'un visiteur non connecté, avec « Continuer sans me connecter ». */
(function(){
  "use strict";
  if(window.CONNEXION) return;
  const API = "/labo/api", NB = "\u202f";
  const lire = k => { try{ return JSON.parse(localStorage.getItem(k)) || null; }catch(e){ return null; } };
  const ecrire = (k,v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
  const esc = s => String(s==null?"":s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const CSS = `
#cx{--cx-fond:var(--card,var(--panel,var(--paper,#fffdf9)));--cx-champ:var(--bg,var(--ground,var(--paper,#fbf5ee)));--cx-encre:var(--ink,#373e56);--cx-gris:var(--muted,#62666f);--cx-trait:var(--line,#eadfd1);
  box-sizing:border-box;width:min(720px,calc(100vw - 32px));max-height:calc(100dvh - 32px);margin:auto;padding:24px;overflow:auto;border:1px solid var(--cx-trait);border-radius:16px;background:var(--cx-fond);color:var(--cx-encre);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left;box-shadow:0 18px 60px rgb(0 0 0 / .28)}
#cx::backdrop{background:rgb(20 22 30 / .5)}
#cx *{box-sizing:border-box}
#cx .cx-h{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 18px}
#cx h2{margin:0;font:700 1.35rem/1.25 var(--f-titre,ui-rounded,"SF Pro Rounded",system-ui,sans-serif);color:inherit}
#cx h3{margin:0;font:700 1.05rem/1.3 var(--f-titre,ui-rounded,"SF Pro Rounded",system-ui,sans-serif);color:inherit}
#cx .cx-x{flex:none;display:grid;place-items:center;width:36px;height:36px;padding:0;border:1px solid var(--cx-trait);border-radius:50%;background:none;color:inherit;cursor:pointer}
#cx .cx-duo{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:16px;align-items:start}
#cx form{display:flex;flex-direction:column;gap:14px;margin:0;padding:18px;border:1px solid var(--cx-trait);border-radius:14px;background:none}
#cx label{display:flex;flex-direction:column;gap:5px;margin:0;font-size:.92rem;font-weight:600;color:inherit}
#cx input{width:100%;margin:0;padding:9px 12px;font:400 1.05rem/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--cx-encre);background:var(--cx-champ);border:1px solid var(--cx-gris);border-radius:10px}
#cx .cx-b{align-self:flex-start;margin:2px 0 0;padding:9px 20px;font:700 .95rem/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--cx-fond);background:var(--cx-encre);border:1px solid var(--cx-encre);border-radius:999px;cursor:pointer}
#cx .cx-b[disabled]{opacity:.55;cursor:default}
#cx p{margin:0;max-width:none;font-size:.86rem;line-height:1.5;color:var(--cx-gris)}
#cx p b{color:var(--cx-encre)}
#cx p.cx-intro{font-size:.95rem;margin-bottom:16px}
#cx p.cx-msg{color:#a8443a;font-weight:600}
#cx p.cx-msg.cx-att{color:var(--cx-gris)}
#cx p.cx-msg:empty{display:none}
#cx .cx-lien{align-self:flex-start;margin:14px 0 0;padding:0;font:inherit;font-size:.9rem;color:inherit;background:none;border:0;text-decoration:underline;cursor:pointer}
#cx p.cx-invite{margin-top:16px;font-size:.92rem}
#cx p.cx-invite .cx-lien{display:inline;margin:0;font-weight:700;font-size:inherit;color:var(--cx-encre)}
#cx :focus-visible{outline:2px solid var(--cx-encre);outline-offset:2px}
html.dys #cx,html.dys #cx form,html.dys #cx input{border:2px solid var(--cx-encre)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]):not(.dys) #cx p.cx-msg:not(.cx-att){color:#ec8f85}}
:root[data-theme="dark"]:not(.dys) #cx p.cx-msg:not(.cx-att){color:#ec8f85}
@media (max-width:480px){#cx{padding:18px}#cx form{padding:15px}}`;

  let boite = null, ident = "", code = "", opts = {}, fini = false;

  async function appel(action, body, entetes){
    let r;
    try{ r = await fetch(API+"/"+action, {method:"POST", headers:Object.assign({"content-type":"application/json"}, entetes||{}), body:JSON.stringify(body||{})}); }
    catch(e){ throw new Error("Pas de connexion à Internet. Réessaie."); }
    const d = await r.json().catch(()=>({}));
    if(!r.ok) throw new Error(d.erreur || "Erreur du serveur. Réessaie plus tard.");
    return d;
  }

  const entete = t => '<div class="cx-h"><h2 id="cx-t">'+t+'</h2><button type="button" class="cx-x" data-cx="fermer" aria-label="Fermer" title="Fermer"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>';
  const CODE = 'type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4"';
  function ecranConnexion(){
    boite.innerHTML = entete("Se connecter")+'<div class="cx-duo">'+
      '<form data-cx="eleve" novalidate><h3>Élève</h3>'+
      '<label>Identifiant<input name="id" autocomplete="username" autocapitalize="words" spellcheck="false" placeholder="Ton prénom"></label>'+
      '<label>Code secret<input name="pin" '+CODE+' autocomplete="current-password"></label>'+
      '<p class="cx-msg" role="alert"></p><button class="cx-b" type="submit">Entrer</button>'+
      '<p>Ton code secret a 4'+NB+'chiffres'+NB+': au départ, c’est ton jour et ton mois de naissance (par exemple <b>0703</b> si tu es né ou née le 7'+NB+'mars), sauf si tu l’as changé. Code oublié'+NB+'? Ton professeur peut le remettre à zéro.</p></form>'+
      '<form data-cx="prof" novalidate><h3>Enseignant</h3>'+
      '<label>Mot de passe enseignant<input name="mdp" type="password" autocomplete="current-password"></label>'+
      '<p class="cx-msg" role="alert"></p><button class="cx-b" type="submit">Entrer</button></form></div>'+
      (opts.invite ? '<p class="cx-invite"><button type="button" class="cx-lien" data-cx="fermer">Continuer sans me connecter</button> (ta progression restera seulement sur cet ordinateur).</p>' : '');
    if(opts.message) boite.querySelector(".cx-msg").textContent = opts.message;
    boite.querySelector("input").focus();
  }
  /* première connexion d'un élève sans code : il tape deux fois celui qu'il choisit */
  function ecranNouveau(prenom){
    boite.innerHTML = entete("Bonjour "+esc(prenom)+NB+"!")+
      '<p class="cx-intro">C’est ta première connexion. Le code que tu viens de taper sera ton <b>code secret</b>'+NB+': retiens-le bien, il te servira à chaque connexion. Ne le dis à personne.</p>'+
      '<form data-cx="creer" novalidate><label>Tape-le une deuxième fois<input name="pin2" '+CODE+' autocomplete="off"></label>'+
      '<p class="cx-msg" role="alert"></p><button class="cx-b" type="submit">Créer mon code</button></form>'+
      '<button type="button" class="cx-lien" data-cx="retour">← Ce n’est pas moi</button>';
    boite.querySelector("input").focus();
  }

  /* Même règle que le Laboratoire : ce navigateur contient le travail de cet élève, ou un travail fait sans compte et le compte est vide
     → on l'envoie, et le serveur le fusionne avec ce qu'il a ; sinon (autre élève sur cet ordinateur) → seulement le serveur. */
  async function connecter(pin, nouveau){
    const d = await appel("connexion-id", {identifiant:ident, pin, nouveau});
    if(d.nouveau){ code = pin; ecranNouveau(d.prenom || ident); return false; }
    const id = d.cl+"/"+d.el, L = lire("labo")||{}, F = lire("flashcards.eleve")||{}, S = d.etat||{};
    const n = o => Object.keys(o||{}).length;
    const vide = !n((S.labo||{}).ceintures) && !n(((S.labo||{}).parcours||{}).prog) && !n((S.fc||{}).res);
    let labo = S.labo||{}, fc = S.fc||{};
    if(L._compte===id || (!L._compte && vide)){
      labo = Object.assign({}, L, {_compte:id}); fc = F;
      /* envoi impossible : on garde le travail de ce navigateur, le Laboratoire l'enverra à sa prochaine ouverture */
      try{ const r = await appel("sauver", {jeton:d.jeton, etat:{labo, fc}}); if(r.etat){ labo = r.etat.labo||labo; fc = r.etat.fc||fc; } }catch(e){}
    } else {
      try{ ["labo.gammes","labo.gammesmot","labo.diagok"].forEach(k=>localStorage.removeItem(k)); }catch(e){}
    }
    labo = Object.assign({}, labo, {_compte:id, prenom:d.prenom, theme:L.theme, dys:L.dys});
    if(!labo.niveau){ const m = /([3456])/.exec(d.classe||""); if(m) labo.niveau = m[1]; }
    window.LABO_FIGE = true; /* dans le Laboratoire : la page encore ouverte n'écrit plus sa progression d'invité par-dessus */
    ecrire("labo", labo);
    ecrire("flashcards.eleve", Object.assign({}, fc, {lv:labo.niveau||fc.lv, dys:L.dys}));
    ecrire("labo.compte", {cl:d.cl, el:d.el, prenom:d.prenom, classe:d.classe, jeton:d.jeton});
    try{ sessionStorage.removeItem("labo.invite"); }catch(e){}
    return true;
  }

  const partir = prof => { fini = true; if(opts.apres) opts.apres(prof); else location.reload(); };
  async function envoi(f){
    const m = f.querySelector(".cx-msg"), b = f.querySelector(".cx-b"), quoi = f.dataset.cx;
    const dire = (t, attente) => { m.classList.toggle("cx-att", !!attente); m.textContent = t; };
    if(b.disabled) return;
    if(quoi==="eleve"){
      ident = f.elements.namedItem("id").value.trim(); code = f.elements.namedItem("pin").value.trim();
      if(!ident) return dire("Tape ton identifiant (ton prénom).");
      if(!/^\d{4}$/.test(code)) return dire("Le code secret, c’est 4"+NB+"chiffres.");
    } else if(quoi==="creer"){
      if(f.elements.namedItem("pin2").value.trim()!==code) return dire("Les deux codes ne sont pas pareils. Recommence.");
    } else if(!f.elements.namedItem("mdp").value) return dire("Tapez le mot de passe enseignant.");
    b.disabled = true; dire(quoi==="prof" ? "Vérification…" : "Connexion…", true);
    try{
      if(quoi==="prof"){
        const mdp = f.elements.namedItem("mdp").value;
        await appel("prof/classes", {}, {"x-prof":mdp});
        try{ sessionStorage.setItem("labo.prof", mdp); }catch(e){}
        partir(true);
      } else if(await connecter(code, quoi==="creer")) partir(false);
    }catch(e){ dire(e.message); b.disabled = false; }
  }

  /* o (Laboratoire) : invite = proposer de continuer sans se connecter ; message ; ferme() = fenêtre fermée sans connexion ; apres(prof) = où aller ensuite */
  function ouvrir(o){
    if(boite && boite.open) return;
    opts = o || {};
    if(!boite){
      const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s);
      boite = document.createElement("dialog"); boite.id = "cx"; boite.setAttribute("aria-labelledby", "cx-t");
      if(!boite.showModal){ boite = null; location.href = "/labo/?retour="+encodeURIComponent(location.pathname); return; } /* navigateur trop ancien */
      document.body.appendChild(boite);
      boite.addEventListener("submit", ev=>{ ev.preventDefault(); envoi(ev.target); });
      boite.addEventListener("click", ev=>{
        const a = ev.target.closest("button[data-cx]");
        if(a) return a.dataset.cx==="fermer" ? boite.close() : ecranConnexion();
      });
      /* clic à côté de la fenêtre : on ferme (l'appui doit aussi commencer à côté, pour ne pas fermer en sélectionnant du texte) */
      boite.addEventListener("pointerdown", ev=>{ const r = boite.getBoundingClientRect();
        if(ev.target===boite && (ev.clientX<r.left || ev.clientX>r.right || ev.clientY<r.top || ev.clientY>r.bottom)) boite.close(); });
      boite.addEventListener("close", ()=>{ boite.innerHTML = ""; code = ""; if(!fini && opts.ferme) opts.ferme(); });
      boite.addEventListener("keydown", ev=>ev.stopPropagation()); /* pas les raccourcis de la page pendant la saisie */
    }
    boite.showModal(); ecranConnexion();
  }

  document.addEventListener("click", ev=>{
    const a = ev.target.closest && ev.target.closest('a[href*="/labo/?retour="]');
    if(!a || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault(); ouvrir();
  });
  window.CONNEXION = {ouvrir, possible:typeof HTMLDialogElement==="function" && !!HTMLDialogElement.prototype.showModal};
})();
