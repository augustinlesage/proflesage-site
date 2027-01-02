/* « Vue élève » (Augustin, 02/01/2027) : l'enseignant voit le site exactement comme un élève qu'il choisit.
   Ce fichier doit être chargé AVANT tous les autres scripts de la page.
   - La vue vit dans cet onglet seulement (sessionStorage « vue.* »). Tant qu'elle est active, tout ce que les pages lisent ou écrivent
     dans localStorage passe par une copie propre à l'onglet : ni le navigateur de l'enseignant ni les autres onglets ne changent,
     et le mot de passe enseignant (labo.prof) est caché aux pages.
   - Le serveur donne un jeton de lecture (« v1 », 4 h) : tout fonctionne comme pour l'élève, mais rien n'est enregistré dans son compte.
   - Un bandeau reste en haut de chaque page. « Quitter » rend la vue enseignant ; l'espace enseignant la ferme aussi. */
(function(){
  "use strict";
  if(window.VUE_ELEVE) return;
  let L, O; try{ L = window.localStorage; O = window.sessionStorage; }catch(e){ return; }
  const P = Storage.prototype, lit = P.getItem, met = P.setItem, ote = P.removeItem, NB = "\u202f";
  const CLE = "vue.eleve", LOC = "vue.l:";
  const esc = s => String(s==null?"":s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const nomClasse = n => { const m = /^\s*([3-6])\s*(?:e|è|ème|eme|ᵉ)\s*[-_.\s]?\s*([0-9A-Za-zÀ-ÿ]+)\s*$/i.exec(String(n||"")); return m ? m[1]+"ᵉ\u00a0"+m[2] : String(n||""); };
  function effacer(){
    const noms = []; for(let i=0;i<O.length;i++){ const k = String(O.key(i)).replace(/^brouillon:/, ""); if(k===CLE || k.indexOf(LOC)===0) noms.push(k); }
    noms.forEach(k=>ote.call(O,k));
  }
  let V = null; try{ V = JSON.parse(lit.call(O,CLE)); }catch(e){}
  /* l'espace enseignant ne se regarde jamais en vue élève : y aller la ferme */
  if(V && /\/labo\/(prof\.html|flashcards-prof)/.test(location.pathname)){ effacer(); V = null; }

  if(V){
    let finie = false;
    P.getItem = function(k){ if(this===L) return lit.call(O, LOC+k); if(this===O && String(k)==="labo.prof") return null; return lit.call(this, k); };
    P.setItem = function(k, v){
      if(this===O && String(k)==="labo.prof") return;
      if(this!==L) return met.call(this, k, v);
      if(!finie) met.call(O, LOC+k, v);
    };
    P.removeItem = function(k){
      if(this===O && String(k)==="labo.prof") return;
      if(this!==L) return ote.call(this, k);
      /* « Se déconnecter » (ou session expirée) : la vue se termine, la page rechargée redevient celle de l'enseignant */
      if(String(k)==="labo.compte"){ finie = true; effacer(); }
      if(!finie) ote.call(O, LOC+k);
    };
    addEventListener("storage", e=>{ if(e.storageArea===L) e.stopImmediatePropagation(); }, true);
    /* envois qui ne passent pas par le jeton de l'élève */
    const f0 = window.fetch;
    if(f0) window.fetch = function(u, o){
      const a = /\/labo\/api\/(bilan|connexion|connexion-id|changer-code)(?:[?#]|$)/.test(String(u && u.url || u));
      return a ? Promise.resolve(new Response(JSON.stringify({erreur:"Vue élève"+NB+": rien n’est envoyé."}), {status:403, headers:{"content-type":"application/json"}})) : f0.apply(this, arguments);
    };
  }

  const CSS = `
html.vue-eleve{--vue-h:44px;padding-top:var(--vue-h);scroll-padding-top:var(--vue-h)}
#vue-eleve{position:fixed;inset:0 0 auto;z-index:1900;box-sizing:border-box;height:var(--vue-h);display:flex;align-items:center;justify-content:center;gap:6px 14px;padding:0 max(12px,env(safe-area-inset-right,0px)) 0 max(12px,env(safe-area-inset-left,0px));background:#7c4a03;color:#fff;font:600 14px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left}
#vue-eleve span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#vue-eleve small{font-size:13px;font-weight:400}
#vue-eleve button{flex:none;min-height:30px;margin:0;padding:3px 12px;border:1px solid #fff;border-radius:999px;background:none;color:#fff;font:inherit;font-size:13px;cursor:pointer}
#vue-eleve button.vue-q{background:#fff;color:#5c3600}
#vue-eleve button:focus-visible{outline:2px solid #fff;outline-offset:2px}
html.vue-eleve header.top,html.vue-eleve .top,html.vue-eleve header.el-top,html.vue-eleve .fs-haut{top:var(--vue-h)!important}
html.vue-eleve .side{top:var(--vue-h)!important;height:calc(100vh - var(--vue-h))!important}
html.vue-eleve .onglets.long,html.vue-eleve .sommaire{top:calc(var(--vue-h) + 8px)}
html.vue-eleve .sea-l{top:calc(var(--vue-h) + 76px);max-height:calc(100vh - 136px)}
html.vue-eleve .lec-feuille{top:calc(var(--vue-h) + 76px)}
html.vue-eleve #labo .layout-step aside,html.vue-eleve #labo .memos-toc{top:calc(var(--haut,0px) + var(--vue-h) + 12px);max-height:calc(100vh - var(--haut,0px) - var(--vue-h) - 24px)}
html.vue-eleve body.vue-plein{height:calc(100dvh - var(--vue-h))!important}
html.vue-eleve .lt-col-t,html.vue-eleve .ree-deux>div:first-child{top:calc(var(--haut,64px) + var(--vue-h) + 10px)}
html.vue-eleve .lt-texte.releve{top:calc(var(--haut,64px) + var(--vue-h) + 4px)}
html.vue-eleve #flu-zone.colle{top:calc(var(--flu-entete,0px) + var(--vue-h) + 8px)}
@media (max-width:640px){#vue-eleve small{display:none}#vue-eleve{justify-content:space-between;gap:8px}#vue-eleve button{padding:3px 9px}}
@media print{html.vue-eleve{padding-top:0}#vue-eleve{display:none}}
#vue-choix{box-sizing:border-box;width:min(760px,calc(100vw - 32px));max-height:calc(100dvh - 32px);margin:auto;padding:24px;overflow:auto;border:1px solid var(--line,#eadfd1);border-radius:16px;background:var(--card,var(--panel,#fffdf9));color:var(--ink,#373e56);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left;box-shadow:0 18px 60px rgb(0 0 0 / .28)}
#vue-choix::backdrop{background:rgb(20 22 30 / .5)}
#vue-choix *{box-sizing:border-box}
#vue-choix .vc-h{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 6px}
#vue-choix h2{margin:0;font:700 1.35rem/1.25 var(--f-titre,ui-rounded,system-ui,sans-serif);color:inherit}
#vue-choix p{margin:0 0 16px;max-width:none;color:var(--muted,#62666f);font-size:.95rem}
#vue-choix .vc-x{flex:none;display:grid;place-items:center;width:36px;height:36px;padding:0;border:1px solid var(--line,#eadfd1);border-radius:50%;background:none;color:inherit;cursor:pointer}
#vue-choix .vc-f{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 16px}
#vue-choix input{flex:1 1 190px;min-width:0;margin:0;padding:8px 12px;font:400 1rem/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:inherit;background:var(--paper,var(--bg,#fbf5ee));border:1px solid var(--muted,#62666f);border-radius:10px}
#vue-choix .vc-f button,#vue-choix .vc-l button{margin:0;font:600 .95rem/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:inherit;background:none;border:1px solid var(--line,#eadfd1);cursor:pointer}
#vue-choix .vc-f button{padding:8px 14px;border-radius:999px}
#vue-choix .vc-f button[aria-pressed=true]{background:var(--ink,#373e56);border-color:var(--ink,#373e56);color:var(--card,var(--panel,#fffdf9))}
#vue-choix h3{margin:0 0 8px;font:700 1rem/1.3 var(--f-titre,ui-rounded,system-ui,sans-serif);color:inherit}
#vue-choix .vc-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin:0 0 18px}
#vue-choix .vc-l button{padding:10px 12px;border-radius:10px;text-align:left;overflow-wrap:anywhere}
#vue-choix .vc-l button:hover{border-color:var(--ink,#373e56)}
#vue-choix .vc-l button[disabled]{opacity:.55;cursor:default}
#vue-choix :focus-visible{outline:2px solid var(--ink,#373e56);outline-offset:2px}
#vue-choix .vc-m{color:#a8443a;font-weight:600}
#vue-choix .vc-m:empty{display:none}
:root[data-theme="dark"]:not(.dys) #vue-choix .vc-m{color:#ec8f85}`;
  let style = false; const poserStyle = () => { if(style) return; style = true; const s = document.createElement("style"); s.textContent = CSS; (document.head||document.documentElement).appendChild(s); };

  async function prof(action, corps){
    let r; const mdp = lit.call(O, "labo.prof") || "";
    try{ r = await fetch("/labo/api/prof/"+action, {method:"POST", headers:{"content-type":"application/json","x-prof":mdp}, body:JSON.stringify(corps||{})}); }
    catch(e){ throw new Error("Pas de connexion à Internet."); }
    const d = await r.json().catch(()=>({})); if(!r.ok) throw new Error(d.erreur || "Erreur du serveur."); return d;
  }
  async function voir(cl, el){
    const d = await prof("vue-eleve", {cl, el}), S = d.etat||{}, avant = {};
    ["classe.theme","flashcards.theme"].forEach(k=>{ const t = V ? null : lit.call(L,k); if(t) avant[k] = t; });
    if(V) ["classe.theme","flashcards.theme"].forEach(k=>{ const t = lit.call(O,LOC+k); if(t) avant[k] = t; });
    /* même préparation que la connexion de l'élève sur un ordinateur vide (connexion.js) */
    const labo = Object.assign({}, S.labo, {_compte:d.cl+"/"+d.el, prenom:d.prenom});
    if(avant["classe.theme"]) labo.theme = avant["classe.theme"];
    if(!labo.niveau){ const m = /([3456])/.exec(d.classe||""); if(m) labo.niveau = m[1]; }
    const fc = Object.assign({}, S.fc); fc.lv = labo.niveau||fc.lv; fc.dys = labo.dys;
    effacer();
    const poser = (k,v) => met.call(O, LOC+k, typeof v==="string" ? v : JSON.stringify(v));
    Object.keys(avant).forEach(k=>poser(k, avant[k]));
    poser("labo", labo); poser("flashcards.eleve", fc);
    poser("labo.compte", {cl:d.cl, el:d.el, prenom:d.prenom, classe:d.classe, jeton:d.jeton});
    met.call(O, CLE, JSON.stringify({cl:d.cl, el:d.el, prenom:d.prenom, classe:d.classe}));
    window.LABO_FIGE = true; /* la page encore ouverte n'écrit plus la progression de l'élève précédent */
    if(/^#gestion/.test(location.hash)) history.replaceState(null, "", "#accueil");
    location.reload();
  }
  function quitter(){ window.LABO_FIGE = true; effacer(); location.reload(); }

  let boite = null;
  async function choisir(){
    poserStyle();
    if(!boite){
      boite = document.createElement("dialog"); boite.id = "vue-choix"; boite.setAttribute("aria-labelledby","vc-t"); document.body.appendChild(boite);
      boite.addEventListener("keydown", e=>e.stopPropagation());
      boite.addEventListener("pointerdown", e=>{ const r = boite.getBoundingClientRect(); if(e.target===boite && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) boite.close(); });
    }
    if(boite.open) return;
    boite.innerHTML = '<div class="vc-h"><h2 id="vc-t">Vue élève</h2><button type="button" class="vc-x" aria-label="Fermer" title="Fermer"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>'+
      '<p>Choisir un élève pour voir le site comme lui. Rien ne sera enregistré dans son compte.</p><p class="vc-m" role="alert"></p><div class="vc-f"></div><div class="vc-c">Chargement…</div>';
    boite.querySelector(".vc-x").addEventListener("click", ()=>boite.close());
    const dire = t => { boite.querySelector(".vc-m").textContent = t; }, C = boite.querySelector(".vc-c"), F = boite.querySelector(".vc-f");
    boite.showModal();
    let T; try{ T = ((await prof("classes")).list||[]).filter(c=>(c.eleves||[]).length); }catch(e){ C.textContent = ""; return dire(e.message); }
    if(!T.length){ C.textContent = "Aucun élève dans les classes enregistrées (Laboratoire, « Classes et élèves »)."; return; }
    let cl = "", q = "";
    const simple = s => String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
    F.innerHTML = '<button type="button" data-c="" aria-pressed="true">Toutes</button>'+T.map(c=>'<button type="button" data-c="'+esc(c.id)+'" aria-pressed="false">'+esc(nomClasse(c.nom))+'</button>').join("")+'<input type="search" placeholder="Chercher un prénom" aria-label="Chercher un prénom" autocomplete="off">';
    const montrer = () => {
      const h = T.filter(c=>!cl||c.id===cl).map(c=>{ const E = c.eleves.filter(e=>simple(e.prenom).includes(simple(q))).sort((a,b)=>String(a.prenom).localeCompare(String(b.prenom),"fr"));
        return E.length ? '<h3>'+esc(nomClasse(c.nom))+'</h3><div class="vc-l">'+E.map(e=>'<button type="button" data-cl="'+esc(c.id)+'" data-el="'+esc(e.id)+'">'+esc(e.prenom)+'</button>').join("")+'</div>' : ""; }).join("");
      C.innerHTML = h || "Aucun élève ne correspond.";
    };
    montrer();
    F.querySelector("input").addEventListener("input", e=>{ q = e.target.value.trim(); montrer(); });
    F.querySelectorAll("button").forEach(b=>b.addEventListener("click", ()=>{ cl = b.dataset.c; F.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed", String(x===b))); montrer(); }));
    C.addEventListener("click", async e=>{ const b = e.target.closest("button[data-el]"); if(!b || b.disabled) return; dire(""); b.disabled = true;
      try{ await voir(b.dataset.cl, b.dataset.el); }catch(x){ dire(x.message); b.disabled = false; } });
  }

  if(V && self===top){
    document.documentElement.classList.add("vue-eleve"); poserStyle();
    const poser = () => {
      const b = document.createElement("div"); b.id = "vue-eleve"; b.setAttribute("role","region"); b.setAttribute("aria-label","Vue élève");
      b.innerHTML = '<span>Vue élève'+NB+': '+esc(V.prenom)+(V.classe?' · '+esc(nomClasse(V.classe)):'')+' <small>· rien n’est enregistré</small></span><button type="button" class="vue-c">Changer</button><button type="button" class="vue-q">Quitter</button>';
      document.body.insertBefore(b, document.body.firstChild);
      b.querySelector(".vue-c").title = "Choisir un autre élève"; b.querySelector(".vue-c").addEventListener("click", choisir);
      b.querySelector(".vue-q").title = "Revenir à la vue enseignant"; b.querySelector(".vue-q").addEventListener("click", quitter);
    };
    if(document.body) poser(); else document.addEventListener("DOMContentLoaded", poser);
  }
  window.VUE_ELEVE = {actif:V, choisir, quitter};
})();
