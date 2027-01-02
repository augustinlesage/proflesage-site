#!/usr/bin/env python3
"""Prépare le site brouillon (proflesage.fr/brouillon/) à partir d'une copie du dépôt.

Usage : python3 outils/brouillon.py DOSSIER_COPIE

Le dossier DOSSIER_COPIE est une copie du site (sans .git ni .github) qui sera publiée
dans www/brouillon/. Le script :
  1. ajoute « /brouillon » devant les adresses absolues du site (/labo/, /mots/, /…),
     y compris dans labo/flashcards-prof/page.html.gz ;
  2. isole le stockage du navigateur (localStorage et sessionStorage) : dans le brouillon,
     chaque clé reçoit le préfixe « brouillon: », pour ne jamais toucher aux données du vrai site ;
     les évènements « storage » (changement fait dans un autre onglet) arrivent aux pages avec la clé
     sans préfixe, et ceux du vrai site sont ignorés (audit 23/12/2026 : la garde « un seul compte
     par navigateur » de sync.js compare e.key à 'labo.compte' et ne se déclenchait jamais dans le brouillon) ;
  3. ajoute un bandeau « Brouillon » en haut de chaque page (dans le flux, sans rien recouvrir)
     et « Brouillon · » devant le titre de l'onglet.

  4. si la variable d'environnement PROF_MDP est donnée (workflow deploy-brouillon.yml) :
     - labo/api/config.php avec le même mot de passe enseignant, mais un dossier de données à part,
       labo-donnees-brouillon/ à côté de www/ (jamais les données des élèves) ;
     - l'accès réservé : entree.php (mot de passe = mot de passe enseignant) pose un cookie,
       et le .htaccess refuse toute page sans ce cookie.
"""
import hashlib
import os
import gzip
import re
import sys
from pathlib import Path

PREFIXE = "/brouillon"
DOSSIERS = r"cinema|labo|fiches|ma-classe|mots|lire|flashcards|bibliotheque|histoire-du-francais|outils|polices|classe-nav\.js|connexion\.js|vue-eleve\.js|index\.html|version\.txt"

# /labo/… précédé d'un guillemet, d'une parenthèse, d'un « = » ou d'une accolade (gabarits `${…}/labo`)
R_CHEMIN = re.compile(r"(?<=[\"'`(=}])/(" + DOSSIERS + r")(?=[/\"'`?#)\s])")
# lien du plan du site (barre latérale) : « - Laboratoire | Parcours… | /labo/ »
R_PLAN = re.compile(r"(?<= \| )/(" + DOSSIERS + r")(?=/)")
# expressions régulières écrites dans le code : /^\/labo\//
R_REGEX = re.compile(r"(?<=\^)\\/(" + DOSSIERS + r")\\/")
# base des liens de la barre latérale commune (classe-nav.js) : window.CLASSE_BASE = "/" → "/brouillon/"
# (audit 23/12/2026 : sinon, depuis le Labo, Lire, les mots ou les flashcards du brouillon, les rubriques de l'accueil menaient au vrai site)
R_BASE = re.compile(r"(?<=CLASSE_BASE = [\"'])/(?=[\"'])")
# adresses complètes vers le site (catalogue de la bibliothèque, lots des Entrainements, lien des flashcards) :
# https://proflesage.fr/lire/… → https://proflesage.fr/brouillon/lire/… (audit 23/12/2026 : « Mes lectures » et
# le lien « Lire au collège » des Entrainements menaient au vrai site)
R_ABSOLU = re.compile(r"(?<=https://proflesage\.fr)/(" + DOSSIERS + r")(?=[/\"'`?#)\s])")
# lien vers l'accueil : href="/" ou href="/#…"
R_ACCUEIL = re.compile(r"(?<=href=[\"'])/(?=[#\"'])|(?<=href=\\[\"'])/(?=[#\\])")

TETE = """<script>/* site brouillon : stockage séparé du vrai site */(function(){try{var P="brouillon:",S=Storage.prototype,g=S.getItem,s=S.setItem,r=S.removeItem;S.getItem=function(k){return g.call(this,P+k)};S.setItem=function(k,v){return s.call(this,P+k,v)};S.removeItem=function(k){return r.call(this,P+k)};var W=new WeakSet();addEventListener("storage",function(e){if(W.has(e)||e.key===null)return;e.stopImmediatePropagation();if(e.key.indexOf(P)===0){var n=new StorageEvent("storage",{key:e.key.slice(P.length),oldValue:e.oldValue,newValue:e.newValue,url:e.url,storageArea:e.storageArea});W.add(n);dispatchEvent(n)}},true);if(document.title.indexOf("Brouillon")<0)document.addEventListener("DOMContentLoaded",function(){document.title="Brouillon · "+document.title;if(self!==top)return;var b=document.createElement("div");b.id="bandeau-brouillon";b.setAttribute("role","note");b.style.cssText="position:static;margin:0;padding:4px 12px;background:#fdf3d7;color:#5c4400;border-bottom:1px solid #e8d49a;font:600 13px/1.4 system-ui,sans-serif;text-align:center";b.textContent="Brouillon : cette version n’est pas encore publiée. Les données sont des données de test.";document.body.insertBefore(b,document.body.firstChild)})}catch(e){}})();</script>"""


def reecrire(texte: str, html: bool, php: bool = False) -> str:
    def chemin(m):
        # en PHP, un chemin de fichier sur le disque (__DIR__ . '/bibliotheque/…') ne change pas
        if php and re.search(r"(__DIR__|dirname\()[^;\n]*$", texte[max(0, m.start() - 120):m.start()]):
            return m.group(0)
        return PREFIXE + "/" + m.group(1)
    texte = R_ABSOLU.sub(PREFIXE + r"/\1", texte)
    texte = R_CHEMIN.sub(chemin, texte)
    texte = R_PLAN.sub(PREFIXE + r"/\1", texte)
    texte = R_REGEX.sub(r"\\/brouillon\\/\1\\/", texte)
    texte = R_ACCUEIL.sub(PREFIXE + "/", texte)
    texte = R_BASE.sub(PREFIXE + "/", texte)
    if html and "bandeau-brouillon" not in texte:
        m = re.search(r"<meta charset=[\"']?utf-8[\"']?\s*/?>", texte, re.I) or re.search(r"<head[^>]*>", texte, re.I)
        if m:
            texte = texte[: m.end()] + TETE + texte[m.end():]
    return texte


ENTREE = r"""<?php
/* Site brouillon : entrée avec le mot de passe enseignant du Laboratoire (cookie de 60 jours, seulement pour /brouillon/). */
$conf = @include __DIR__ . '/labo/api/config.php';
$mdp = is_array($conf) ? (string) ($conf['prof_mdp'] ?? '') : '';
$jeton = $mdp === '' ? '' : hash('sha256', 'brouillon|' . $mdp);
$retour = (string) ($_POST['retour'] ?? $_SERVER['REDIRECT_URL'] ?? '/brouillon/');
if (strpos($retour, '/brouillon/') !== 0 || strpos($retour, '/brouillon/entree.php') === 0) $retour = '/brouillon/';
$erreur = '';
if (!isset($_SERVER['REDIRECT_STATUS']) || $_SERVER['REDIRECT_STATUS'] == 200) {
  if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && isset($_POST['mdp'])) {
    if ($jeton !== '' && hash_equals($mdp, (string) $_POST['mdp'])) {
      setcookie('brouillon_acces', $jeton, ['expires' => time() + 60 * 86400, 'path' => '/brouillon/', 'secure' => true, 'httponly' => true, 'samesite' => 'Lax']);
      header('Location: ' . $retour, true, 303); exit;
    }
    usleep(800000); $erreur = 'Mot de passe incorrect.';
  }
}
http_response_code(403);
header('Cache-Control: no-store');
header('Content-Type: text/html; charset=utf-8');
$h = fn($s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
?><!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Brouillon · proflesage.fr</title>
<style>body{margin:0;font:16px/1.5 system-ui,sans-serif;background:#f3f5f8;color:#1e293b;display:grid;place-items:center;min-height:100vh}main{background:#fff;border:1px solid #d5dbe3;border-radius:12px;padding:28px 32px;max-width:380px;width:calc(100% - 48px)}h1{font-size:1.25rem;margin:0 0 6px}p{margin:0 0 16px;color:#475569}form{display:flex;gap:8px;align-items:flex-end}label{flex:1;display:flex;flex-direction:column;gap:4px;font-size:.9rem}input{font:inherit;padding:8px 10px;border:1px solid #b8c2cf;border-radius:8px}button{font:inherit;padding:8px 14px;border:0;border-radius:8px;background:#46607e;color:#fff;cursor:pointer}.err{color:#a3261b;margin:12px 0 0}</style></head>
<body><main><h1>Site brouillon</h1><p>Version de travail de proflesage.fr, pas encore publiée.</p>
<form method="post" action="/brouillon/entree.php"><input type="hidden" name="retour" value="<?= $h($retour) ?>"><label>Mot de passe enseignant<input type="password" name="mdp" autocomplete="current-password" autofocus required></label><button type="submit">Entrer</button></form>
<?php if ($erreur) echo '<p class="err">' . $h($erreur) . '</p>'; ?>
<?php if ($jeton === '') echo '<p class="err">Le mot de passe enseignant n’est pas configuré.</p>'; ?>
</main></body></html>
"""

CONFIG = """<?php
/* Site brouillon : même mot de passe enseignant, données de test à part (à côté de www/, jamais celles des élèves). */
return [
  'prof_mdp' => %s,
  'code_eleve' => false,
  'donnees' => dirname(__DIR__, 4) . '/labo-donnees-brouillon',
  'classes_essai' => [
    ['id' => 'essai-66', 'nom' => '6e6', 'code' => 'ESSAI66', 'eleves' => [['id' => 'essai-a', 'prenom' => 'Essai A'], ['id' => 'essai-b', 'prenom' => 'Essai B']]],
    ['id' => 'essai-68', 'nom' => '6e8', 'code' => 'ESSAI68', 'eleves' => [['id' => 'essai-c', 'prenom' => 'Essai C'], ['id' => 'essai-d', 'prenom' => 'Essai D']]],
    ['id' => 'essai-lca', 'nom' => '5e LCA', 'code' => 'ESSAILCA', 'eleves' => [['id' => 'essai-e', 'prenom' => 'Essai E'], ['id' => 'essai-f', 'prenom' => 'Essai F']]],
  ],
];
"""


def php_chaine(s: str) -> str:
    return "'" + s.replace("\\", "\\\\").replace("'", "\\'") + "'"


def acces(racine: Path, mdp: str) -> None:
    (racine / "labo/api/config.php").write_text(CONFIG % php_chaine(mdp), encoding="utf-8")
    (racine / "entree.php").write_text(ENTREE, encoding="utf-8")
    jeton = hashlib.sha256(("brouillon|" + mdp).encode("utf-8")).hexdigest()
    ht = racine / ".htaccess"
    ht.write_text(ht.read_text(encoding="utf-8") + f"""
# Site brouillon : réservé à l'enseignant (cookie posé par entree.php avec le mot de passe enseignant)
<RequireAny>
  Require expr "%{{HTTP_COOKIE}} =~ /(^|;\\s*)brouillon_acces={jeton}(;|$)/"
</RequireAny>
<Files "entree.php">
  Require all granted
</Files>
ErrorDocument 403 /brouillon/entree.php
""", encoding="utf-8")


def main(racine: Path) -> None:
    n = 0
    for f in sorted(racine.rglob("*")):
        if not f.is_file():
            continue
        if f.suffix in {".html", ".js", ".css", ".php", ".json", ".webmanifest"} or f.name == ".htaccess":
            avant = f.read_text(encoding="utf-8")
            apres = reecrire(avant, f.suffix == ".html", f.suffix == ".php")
        elif f.name.endswith(".html.gz"):
            avant = gzip.decompress(f.read_bytes()).decode("utf-8")
            apres = reecrire(avant, True)
            if apres != avant:
                f.write_bytes(gzip.compress(apres.encode("utf-8"), 9))
                n += 1
            continue
        else:
            continue
        if apres != avant:
            f.write_text(apres, encoding="utf-8")
            n += 1
    # redirection https / sans www : rester dans /brouillon/
    ht = racine / ".htaccess"
    ht.write_text(ht.read_text(encoding="utf-8").replace("https://proflesage.fr/$1", "https://proflesage.fr/brouillon/$1"), encoding="utf-8")
    # appli des flashcards hors connexion (audit 23/12/2026) : même origine que le vrai site, donc mêmes caches ;
    # sans préfixe propre, chaque service worker effacerait à son activation les caches « fc-… » de l'autre
    sw = racine / "flashcards" / "sw.js"
    if sw.is_file():
        sw.write_text(sw.read_text(encoding="utf-8").replace("'fc-", "'brouillon-fc-"), encoding="utf-8")
    print(f"brouillon : {n} fichiers adaptés dans {racine}")
    mdp = os.environ.get("PROF_MDP", "")
    if mdp:
        acces(racine, mdp)
        print("brouillon : accès réservé et config.php écrits")


if __name__ == "__main__":
    if len(sys.argv) != 2 or not Path(sys.argv[1]).is_dir():
        sys.exit(__doc__)
    main(Path(sys.argv[1]))
