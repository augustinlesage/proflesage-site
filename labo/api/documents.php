<?php
/* =====================================================================
   Documents des pages du site (Augustin, 22/12/2026) : « ajouter des documents à certaines pages, les rendre accessibles,
   inaccessibles ou grisés », classe par classe. Première page : Méthode › Méthodes (clé « methodes »).
   Inclus par index.php. Côté page : bibliotheque/documents.js, monté dans <div data-documents="methodes">.

   États, pour chaque document et chaque classe : « ouvert » (consulter, télécharger), « gris » (titre visible, fichier fermé ;
   état de départ) ou « cache » (absent de la liste des élèves de cette classe).
   - Visiteur : la liste, tout en grisé. Un document caché pour toutes les classes n'y est pas.
   - Élève : la liste pour SA classe, tirée du jeton de session (jamais envoyée par la page).
   - Enseignant (mot de passe vérifié par traiter() pour toute action prof/…) : tout, avec les états de toutes les classes.

   Fichiers : jamais dans le dossier public. Ceux que l'enseignant ajoute sont dans documents/ du dossier privé ; les fiches de
   départ (documents-base.json) sont dans documents-base/, chiffrées dans le dépôt et interdites par .htaccess.
   Lecture d'un fichier : GET documents-fichier?page=…&id=…&p=<passe>. Le passe est signé, donné avec la liste, limité à une
   classe et à 12 h ; l'état du document est revérifié à chaque lecture.

   documents.json : { page: { docs: {id: fiche}, modifs: {id de départ: fiche}, retires: [id de départ], etats: {id: {classe: état}} } }
   ===================================================================== */
declare(strict_types=1);

const DOC_PAGES = ['methodes' => 'Méthodes'];
const DOC_ETATS = ['ouvert', 'gris', 'cache'];
const DOC_NIVEAUX = ['6', '5', '4', '3'];
const DOC_MAX = 15 * 1024 * 1024;
const DOC_TYPES = [
  'pdf' => 'application/pdf', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'webp' => 'image/webp', 'mp3' => 'audio/mpeg',
  'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'pptx' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'odt' => 'application/vnd.oasis.opendocument.text', 'odp' => 'application/vnd.oasis.opendocument.presentation', 'ods' => 'application/vnd.oasis.opendocument.spreadsheet',
];
const DOC_A_LIRE = ['pdf', 'png', 'jpg', 'webp', 'mp3'];   /* s'ouvrent dans le navigateur ; les autres se téléchargent */

/* ---------- données ---------- */
function docPage(array $body): string {
  $p = $body['page'] ?? ''; if (!is_string($p) || !isset(DOC_PAGES[$p])) erreur('Page inconnue.', 404);
  return $p;
}
function docBase(string $page): array {
  $B = json_decode((string) @file_get_contents(__DIR__ . '/documents-base.json'), true);
  return is_array($B[$page] ?? null) ? $B[$page] : [];
}
function docLire(string $page): array {
  $T = lireJ('documents.json', []); $d = is_array($T[$page] ?? null) ? $T[$page] : [];
  foreach (['docs', 'modifs', 'retires', 'etats'] as $k) if (!is_array($d[$k] ?? null)) $d[$k] = [];
  return $d;
}
/* modifie les données d'une page sous verrou ; $fn reçoit la page par référence */
function docModifier(string $page, callable $fn) {
  return avecVerrou('documents', function () use ($page, $fn) {
    $d = docLire($page); $r = $fn($d);
    $T = lireJ('documents.json', []); if (!is_array($T)) $T = [];
    $T[$page] = $d; ecrireJ('documents.json', $T);
    return $r;
  });
}
/* tous les documents de la page, dans l'ordre : fiches de départ, puis ajouts (du plus ancien au plus récent) */
function docTous(string $page, array $d): array {
  $R = [];
  foreach (docBase($page) as $b) {
    if (in_array($b['id'], $d['retires'], true)) continue;
    $R[$b['id']] = array_merge($b, is_array($d['modifs'][$b['id']] ?? null) ? $d['modifs'][$b['id']] : [], ['base' => true]);
  }
  foreach ($d['docs'] as $id => $x) if (is_array($x)) $R[$id] = array_merge($x, ['id' => (string) $id]);
  return $R;
}
function docFichier(array $x): string {
  if (!empty($x['fichier'])) return chemin('documents/' . basename((string) $x['fichier']));
  return __DIR__ . '/documents-base/' . basename((string) $x['id']) . '.' . $x['ext'];
}
function docEtat(array $d, string $id, string $cl): string {
  $e = $d['etats'][$id][$cl] ?? 'gris'; return in_array($e, DOC_ETATS, true) ? $e : 'gris';
}
/* ce que la page reçoit ; jamais le nom du fichier sur le serveur */
function docVue(array $x): array {
  $f = docFichier($x);
  return ['id' => $x['id'], 'titre' => $x['titre'], 'desc' => $x['desc'] ?? '', 'niv' => array_values($x['niv'] ?? []), 'ext' => $x['ext'],
    'pages' => (int) ($x['pages'] ?? 0), 'taille' => is_file($f) ? (int) filesize($f) : 0, 'lire' => in_array($x['ext'], DOC_A_LIRE, true)];
}

/* ---------- passe de lecture ---------- */
function docPasse(string $qui): string { $b = 'd1.' . $qui . '.' . (time() + 12 * 3600); return $b . '.' . signe('document/' . $b); }
/* renvoie « * » (enseignant), l'identifiant de la classe, ou null */
function docPasseLu($t): ?string {
  $p = explode('.', is_string($t) ? $t : ''); if (count($p) !== 4 || $p[0] !== 'd1') return null;
  if (!hash_equals(signe('document/' . implode('.', array_slice($p, 0, 3))), $p[3]) || (int) $p[2] < time()) return null;
  return $p[1];
}

/* ---------- lecture d'un fichier (GET, appelé par traiter()) ---------- */
function docServir(): void {
  $page = docPage($_GET); $id = $_GET['id'] ?? '';
  $qui = docPasseLu($_GET['p'] ?? '');
  if ($qui === null) erreur('Ce lien n’est plus valable : retourne sur la page et recharge-la.', 401);
  $d = docLire($page); $x = okId($id) ? (docTous($page, $d)[$id] ?? null) : null;
  if (!$x || ($qui !== '*' && docEtat($d, $id, $qui) !== 'ouvert')) erreur('Ce document n’est pas ouvert pour ta classe.', 403);
  $f = docFichier($x); if (!is_file($f)) erreur('Fichier introuvable.', 404);
  $nom = trim(preg_replace('#[\\\\/:*?"<>|\x00-\x1f]+#u', ' ', (string) $x['titre'])) . '.' . $x['ext'];
  $joint = isset($_GET['dl']) || !in_array($x['ext'], DOC_A_LIRE, true);
  while (ob_get_level()) ob_end_clean();
  header('Content-Type: ' . DOC_TYPES[$x['ext']]);
  header('Content-Length: ' . filesize($f));
  header('Content-Disposition: ' . ($joint ? 'attachment' : 'inline') . '; filename="document.' . $x['ext'] . '"; filename*=UTF-8\'\'' . rawurlencode($nom));
  header('X-Content-Type-Options: nosniff'); header('X-Robots-Tag: noindex'); header('Referrer-Policy: no-referrer');
  header('Cache-Control: private, no-store');
  readfile($f); exit;
}

/* ---------- visiteurs et élèves ---------- */
function docEleve(string $action, array $body): void {
  if ($action !== 'documents') return;
  $page = docPage($body); $d = docLire($page); $cl = ''; $expire = false;
  if (!empty($body['jeton'])) {
    $j = lireJeton($body['jeton']); $rec = $j ? lireJ(recRel($j['cl'], $j['el'])) : null;
    if ($rec && (int) ($rec['pv'] ?? 0) === $j['pv']) $cl = $j['cl']; else $expire = true;
  }
  $ids = array_column(classes()['list'], 'id'); $L = [];
  foreach (docTous($page, $d) as $id => $x) {
    if ($cl !== '') $e = docEtat($d, (string) $id, $cl);
    else $e = $ids && !array_filter($ids, fn($c) => docEtat($d, (string) $id, (string) $c) !== 'cache') ? 'cache' : 'gris';
    if ($e !== 'cache') $L[] = docVue($x) + ['etat' => $e];
  }
  repondre(['docs' => $L, 'classe' => $cl !== '' ? (string) (classeParId($cl)['nom'] ?? '') : null, 'expire' => $expire, 'passe' => $cl !== '' ? docPasse($cl) : null]);
}

/* ---------- enseignant ---------- */
function docMax(): int {
  $v = trim((string) ini_get('post_max_size')); $n = (float) $v;
  $n *= ['k' => 1024, 'm' => 1048576, 'g' => 1073741824][strtolower(substr($v, -1))] ?? 1;
  return $n > 0 ? min(DOC_MAX, (int) ($n * .72)) : DOC_MAX;   /* l'envoi en base64 pèse un tiers de plus */
}
function docListeProf(string $page): array {
  $d = docLire($page); $L = [];
  foreach (docTous($page, $d) as $id => $x) $L[] = docVue($x) + ['base' => !empty($x['base']), 'etats' => (object) ($d['etats'][$id] ?? [])];
  return ['docs' => $L, 'classes' => array_map(fn($c) => ['id' => $c['id'], 'nom' => $c['nom']], classes()['list']),
    'retires' => count(array_intersect(array_column(docBase($page), 'id'), $d['retires'])), 'passe' => docPasse('*'), 'max' => docMax()];
}
/* le contenu doit correspondre à l'extension : un fichier renommé est refusé */
function docExt(string $nom, string $b): string {
  $e = strtolower(pathinfo($nom, PATHINFO_EXTENSION)); if ($e === 'jpeg') $e = 'jpg';
  if (!isset(DOC_TYPES[$e])) erreur('Type de fichier non accepté. Formats possibles : PDF, image (PNG, JPG, WebP), Word, PowerPoint, Excel, OpenDocument ou MP3.');
  $ok = match ($e) {
    'pdf' => strpos(substr($b, 0, 1024), '%PDF-') !== false,
    'png' => strncmp($b, "\x89PNG\r\n\x1a\n", 8) === 0,
    'jpg' => strncmp($b, "\xff\xd8\xff", 3) === 0,
    'webp' => strncmp($b, 'RIFF', 4) === 0 && substr($b, 8, 4) === 'WEBP',
    'mp3' => strncmp($b, 'ID3', 3) === 0 || (strlen($b) > 1 && $b[0] === "\xff" && (ord($b[1]) & 0xe0) === 0xe0),
    default => strncmp($b, "PK\x03\x04", 4) === 0,
  };
  if (!$ok) erreur('Le contenu du fichier ne correspond pas à son extension (.' . $e . ').');
  return $e;
}
function docTxt($s, int $max): string { return mb_substr(trim(preg_replace('/\s+/u', ' ', is_scalar($s) ? (string) $s : '')), 0, $max); }

function docProf(string $action, array $body): void {
  if ($action !== 'documents' && strpos($action, 'documents-') !== 0) return;
  $page = docPage($body);
  if ($action === 'documents') repondre(docListeProf($page));

  /* état d'un document, pour une ou plusieurs classes */
  if ($action === 'documents-etat') {
    $id = $body['id'] ?? ''; $e = $body['etat'] ?? '';
    if (!in_array($e, DOC_ETATS, true)) erreur('État inconnu.');
    $cls = array_values(array_intersect(array_column(classes()['list'], 'id'), is_array($body['classes'] ?? null) ? $body['classes'] : []));
    if (!$cls) erreur('Classe inconnue.');
    docModifier($page, function (&$d) use ($page, $id, $e, $cls) {
      if (!okId($id) || !isset(docTous($page, $d)[$id])) erreur('Document inconnu.', 404);
      foreach ($cls as $c) { if ($e === 'gris') unset($d['etats'][$id][$c]); else $d['etats'][$id][$c] = $e; }
      if (empty($d['etats'][$id])) unset($d['etats'][$id]);
    });
    repondre(docListeProf($page));
  }

  /* ajout (sans id) ou modification ; le fichier est facultatif pour une modification */
  if ($action === 'documents-enregistrer') {
    $id = $body['id'] ?? ''; if ($id !== '' && !okId($id)) erreur('Document inconnu.', 404);
    $titre = docTxt($body['titre'] ?? '', 120); if ($titre === '') erreur('Donnez un titre au document.');
    $niv = array_values(array_intersect(DOC_NIVEAUX, is_array($body['niv'] ?? null) ? array_map('strval', $body['niv']) : []));
    if (!$niv) erreur('Choisissez au moins un niveau.');
    $x = ['titre' => $titre, 'desc' => docTxt($body['desc'] ?? '', 300), 'niv' => $niv]; $neuf = null;
    if (!empty($body['contenu'])) {
      $b = base64_decode((string) $body['contenu'], true); if ($b === false || $b === '') erreur('Fichier illisible.');
      if (strlen($b) > DOC_MAX) erreur('Fichier trop lourd : 15 Mo au plus.', 413);
      $ext = docExt((string) ($body['nom'] ?? ''), $b);
      $neuf = bin2hex(random_bytes(12)) . '.' . $ext; $f = chemin('documents/' . $neuf);
      if (!is_dir(dirname($f))) mkdir(dirname($f), 0700, true);
      if (file_put_contents($f, $b, LOCK_EX) !== strlen($b)) { @unlink($f); erreur('Le fichier n’a pas pu être enregistré.', 500); }
      $x += ['ext' => $ext, 'fichier' => $neuf, 'pages' => 0];
    } elseif ($id === '') erreur('Choisissez un fichier.');
    $ouvre = $id === '' ? array_values(array_intersect(array_column(classes()['list'], 'id'), is_array($body['classes'] ?? null) ? $body['classes'] : [])) : [];
    $vieux = docModifier($page, function (&$d) use ($page, $id, $x, $neuf, $ouvre) {
      if ($id === '') {
        $id = 'doc-' . bin2hex(random_bytes(6)); $d['docs'][$id] = $x + ['date' => maintenant()];
        foreach ($ouvre as $c) $d['etats'][$id][$c] = 'ouvert';
        return null;
      }
      $T = docTous($page, $d); if (!isset($T[$id])) { if ($neuf) @unlink(chemin('documents/' . $neuf)); erreur('Document inconnu.', 404); }
      $o = empty($T[$id]['base']) ? 'docs' : 'modifs'; $avant = $d[$o][$id]['fichier'] ?? null;
      $d[$o][$id] = array_merge(is_array($d[$o][$id] ?? null) ? $d[$o][$id] : [], $x);
      return $neuf ? $avant : null;
    });
    if ($vieux) @unlink(chemin('documents/' . basename((string) $vieux)));
    repondre(docListeProf($page));
  }

  /* un ajout est supprimé avec son fichier ; une fiche de départ est seulement retirée (documents-remettre la rend) */
  if ($action === 'documents-supprimer') {
    $id = $body['id'] ?? '';
    $f = docModifier($page, function (&$d) use ($page, $id) {
      $x = okId($id) ? (docTous($page, $d)[$id] ?? null) : null; if (!$x) erreur('Document inconnu.', 404);
      unset($d['etats'][$id]);
      if (!empty($x['base'])) { $d['retires'][] = $id; return null; }
      unset($d['docs'][$id]); return $x['fichier'] ?? null;
    });
    if ($f) @unlink(chemin('documents/' . basename((string) $f)));
    repondre(docListeProf($page));
  }
  if ($action === 'documents-remettre') {
    docModifier($page, function (&$d) { $d['retires'] = []; });
    repondre(docListeProf($page));
  }
}
