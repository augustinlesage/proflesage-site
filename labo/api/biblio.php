<?php
/* =====================================================================
   Bibliothèque de la classe (Augustin, 15/12/2026) : catalogue public, exemplaires, prêts, jeux, ajout par ISBN.
   Inclus par api.php (labo/api/index.php). Données : bibliotheque.json dans le dossier privé du Laboratoire
   (jamais dans le site) ; notices ISBN en cache dans biblio-isbn/.
   - Le catalogue de base est /bibliotheque/catalogue.json (366 titres de « Lire au collège », Benjamin Martin, CC BY-NC-SA 4.0) ;
     les ouvrages ajoutés par l'enseignant sont dans bibliotheque.json (livres), avec une clé stable (isbn-… ou livre-…).
   - Public : seulement l'état des titres qui n'ont plus d'exemplaire libre (« Emprunté », « Perdu », « Indisponible »),
     jamais les quantités, les dates ni l'identité des emprunteurs.
   - Élève : ses propres emprunts, identité tirée du jeton de session.
   - Enseignant (mot de passe vérifié par traiter() pour toute action prof/…) : inventaire, prêts, retours, états, jeux, notices.
   Dates : jour civil à Paris (aaaa-mm-jj). Un prêt est en retard si l'échéance est antérieure à aujourd'hui.
   ===================================================================== */
declare(strict_types=1);

const BIBLIO_ETATS = ['available', 'lost', 'damaged', 'replaced'];

function biblioAuj(): string { return (new DateTimeImmutable('now', new DateTimeZone('Europe/Paris')))->format('Y-m-d'); }
function biblioJourOk($d): bool { return is_string($d) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $d) === 1 && checkdate((int) substr($d, 5, 2), (int) substr($d, 8, 2), (int) substr($d, 0, 4)); }
function biblioPlusJours(string $d, int $n): string { return (new DateTimeImmutable($d, new DateTimeZone('Europe/Paris')))->modify(($n >= 0 ? '+' : '') . $n . ' days')->format('Y-m-d'); }
function biblioId(string $p): string { return $p . '-' . bin2hex(random_bytes(6)); }
function biblioTxt($s, int $max): string { return mb_substr(trim(preg_replace('/\s+/u', ' ', str_replace(['<', '>', '`'], '', (string) $s))), 0, $max); }

/* ---------- ISBN ---------- */
function isbnCle(string $b): int { $t = 0; for ($i = 0; $i < 12; $i++) $t += (int) $b[$i] * ($i % 2 ? 3 : 1); return (10 - $t % 10) % 10; }
function isbnNorm($v): string {
  $c = strtoupper(preg_replace('/[\s-]/', '', (string) $v));
  if (preg_match('/^\d{9}[\dX]$/', $c)) {
    $s = 0; for ($i = 0; $i < 10; $i++) $s += ($c[$i] === 'X' ? 10 : (int) $c[$i]) * (10 - $i);
    if ($s % 11 !== 0) return '';
    $b = '978' . substr($c, 0, 9); return $b . isbnCle($b);
  }
  if (preg_match('/^97[89]\d{10}$/', $c) && (int) $c[12] === isbnCle(substr($c, 0, 12))) return $c;
  return '';
}

/* ---------- données ---------- */
function biblioBase(): array {
  static $B = null;
  if ($B === null) { $B = json_decode((string) @file_get_contents(dirname(__DIR__, 2) . '/bibliotheque/catalogue.json'), true); if (!is_array($B)) $B = []; }
  return $B;
}
function biblioLire(): array {
  $d = lireJ('bibliotheque.json', []); $d = is_array($d) ? $d : [];
  foreach (['livres', 'jeux', 'exemplaires', 'prets', 'keywords', 'etageres', 'niveaux'] as $k) if (!is_array($d[$k] ?? null)) $d[$k] = [];
  foreach ($d['etageres'] as $k => $v) $d['etageres'][$k] = biblioEtagere($v);
  return $d;
}
/* mots-clés (Augustin, 18/12/2026 : « une colonne mots clefs pour filtrer les livres », par ex. « Molière », « contes »).
   catalogue.json porte des mots-clés de départ (thèmes et genres de Lire au collège) ; $D['keywords'][id] les remplace
   dès que l'enseignant modifie ceux d'un titre (ouvrages ajoutés compris). */
function biblioMots($v): array {
  $L = is_array($v) ? $v : explode(',', (string) $v); $R = []; $vus = [];
  foreach ($L as $m) foreach (explode(',', is_scalar($m) ? (string) $m : '') as $x) {
    $x = biblioTxt($x, 40); $k = mb_strtolower($x);
    if ($x === '' || isset($vus[$k])) continue; $vus[$k] = 1; $R[] = $x; if (count($R) >= 15) break 2;
  }
  return $R;
}
/* rangement (Augustin, 18/12/2026 : « étagères par genre + une gommette par niveau de lecture ») :
   étagère = genre (cote « R WOL »), niveau 1 simple · 2 courant · 3 exigeant. catalogue.json porte shelf et level de départ. */
const BIBLIO_ETAGERES = ['R', 'RP', 'RC', 'F', 'H', 'SF', 'C', 'AM', 'HC', 'T', 'P', 'BD', 'DOC', 'A', 'M'];
/* 18/12/2026 soir (Augustin) : nouvelle étagère AM « Antiquité et mythes », C devient « Contes » */
/* étagères retirées le 18/12/2026 (Augustin) : Nouvelles → Histoires courtes, Récits de vie et Livres-jeux → Romans */
const BIBLIO_ETAGERES_ANCIENNES = ['N' => 'HC', 'RV' => 'R', 'LJ' => 'R', 'FH' => 'F'];   /* 18/12/2026 soir : FH séparée en F et H */
function biblioEtagere($v): string { $v = (string) $v; return BIBLIO_ETAGERES_ANCIENNES[$v] ?? $v; }
function biblioRanger(array &$D, array $b, ?string $et, ?int $niv): bool {
  if (!empty($b['jeu'])) return false; $id = $b['id']; $fait = false;
  if ($et !== null) { if (($b['shelf'] ?? 'R') === $et) unset($D['etageres'][$id]); else $D['etageres'][$id] = $et; $fait = true; }
  if ($niv !== null) { if ((int) ($b['level'] ?? 2) === $niv) unset($D['niveaux'][$id]); else $D['niveaux'][$id] = $niv; $fait = true; }
  return $fait;
}
function biblioMotsDe(array $D, array $b): array { return array_key_exists($b['id'], $D['keywords']) ? $D['keywords'][$b['id']] : biblioMots($b['keywords'] ?? []); }
/* enregistre les mots-clés d'un titre ; identiques à ceux du catalogue de départ : rien à garder */
function biblioPoserMots(array &$D, array $b, array $mots): void {
  if (!empty($b['jeu'])) return;
  $ajoute = in_array($b['id'], array_column($D['livres'], 'id'), true);
  if ($ajoute ? !$mots : biblioMots($b['keywords'] ?? []) === $mots) unset($D['keywords'][$b['id']]);
  else $D['keywords'][$b['id']] = $mots;
}
/* tous les titres connus (base + ajouts + jeux), par identifiant */
function biblioTitres(array $D): array {
  $T = [];
  foreach (biblioBase() as $b) if (isset($b['id'])) $T[$b['id']] = $b;
  foreach ($D['livres'] as $b) $T[$b['id']] = $b;
  foreach ($D['jeux'] as $g) $T[$g['id']] = $g + ['jeu' => true];
  return $T;
}
function biblioActif(array $p): bool { return empty($p['rendu']) && empty($p['perdu']); }
function biblioRetard(array $p, string $auj): bool { return biblioActif($p) && ($p['echeance'] ?? '') < $auj; }
function biblioJoursRetard(array $p, string $auj): int { return (int) round((strtotime($auj . 'T12:00:00Z') - strtotime(($p['echeance'] ?? $auj) . 'T12:00:00Z')) / 86400); }
/* stock d'un titre : exemplaires courants (hors « Remplacé »), libres, à problème */
function biblioStock(array $D, string $id): array {
  $occ = []; foreach ($D['prets'] as $p) if (biblioActif($p)) $occ[$p['ex']] = 1;
  $tous = array_values(array_filter($D['exemplaires'], fn($x) => $x['livre'] === $id && ($x['etat'] ?? 'available') !== 'replaced'));
  $pb = array_values(array_filter($tous, fn($x) => in_array($x['etat'] ?? 'available', ['lost', 'damaged'], true)));
  $libres = array_values(array_filter($tous, fn($x) => ($x['etat'] ?? 'available') === 'available' && !isset($occ[$x['id']])));
  return ['tous' => $tous, 'libres' => $libres, 'pb' => $pb, 'occ' => $occ];
}
/* cartouches publics : rien tant qu'un exemplaire est libre ; titre sans exemplaire = neutre */
function biblioEtiquettes(array $s): array {
  if (!$s['tous'] || $s['libres']) return [];
  $L = [];
  if (count($s['tous']) > count($s['pb'])) $L[] = 'loaned';
  foreach ($s['pb'] as $x) if (($x['etat'] ?? '') === 'lost') { $L[] = 'lost'; break; }
  if (!$L && $s['pb']) $L[] = 'unavailable';
  return $L;
}
function biblioLivrePublic(array $b): array {
  return array_intersect_key($b, array_flip(['id', 'isbn', 'isbns', 'title', 'author', 'publisher', 'year', 'pages', 'series', 'cover', 'url']));
}
function biblioEleves(): array {
  $R = [];
  foreach (classes()['list'] as $c) foreach (($c['eleves'] ?? []) as $e) $R[] = ['cl' => $c['id'], 'el' => $e['id'], 'nom' => (string) ($e['prenom'] ?? ''), 'classe' => (string) ($c['nom'] ?? '')];
  return $R;
}
/* un prêt lu par l'élève ou dans sa fiche : titre, couverture, dates, état */
function biblioPretEleve(array $p, array $T, string $auj): array {
  $b = $T[$p['livre']] ?? ['title' => 'Titre retiré'];
  return ['titre' => (string) ($b['title'] ?? ''), 'auteur' => (string) ($b['author'] ?? ''), 'cover' => (string) ($b['cover'] ?? ''), 'url' => (string) ($b['url'] ?? ''),
    'jeu' => !empty($b['jeu']), 'livre' => $p['livre'], 'sortie' => $p['sortie'], 'echeance' => $p['echeance'], 'rendu' => $p['rendu'] ?? null, 'perdu' => $p['perdu'] ?? null,
    'abime' => !empty($p['abime']), 'retard' => biblioRetard($p, $auj) ? biblioJoursRetard($p, $auj) : 0];
}
function biblioDeLEleve(string $cl, string $el): array {
  $D = biblioLire(); $T = biblioTitres($D); $auj = biblioAuj();
  $P = array_values(array_filter($D['prets'], fn($p) => ($p['cl'] ?? '') === $cl && ($p['el'] ?? '') === $el));
  usort($P, fn($a, $b) => strcmp($b['sortie'] . $b['id'], $a['sortie'] . $a['id']));
  return ['aujourdhui' => $auj, 'prets' => array_map(fn($p) => biblioPretEleve($p, $T, $auj), $P), 'liste' => biblioListeLire($D, $cl, $el)];
}
/* « Ma liste » de Lire au collège (Augustin, 18/12/2026 : « dans Mes lectures de l'espace élève, ajouter les livres retenus dans Ma liste ») :
   la page /lire/ enregistre les ISBN retenus dans le dossier de l'élève connecté (rec['lireListe'], action biblio-liste) ;
   Mes lectures les montre avec leur disponibilité dans la bibliothèque de la classe (libre, emprunté, indisponible). */
function biblioIsbnsListe($v): array {
  $R = [];
  foreach (is_array($v) ? $v : [] as $x) { $x = is_string($x) ? strtoupper(preg_replace('/[\s-]/', '', $x)) : ''; if (preg_match('/^(\d{13}|\d{9}[\dX])$/', $x) && !in_array($x, $R, true)) $R[] = $x; }
  return array_slice($R, 0, 500);
}
function biblioListeLire(array $D, string $cl, string $el): array {
  $rec = lireJ(recRel($cl, $el)); $L = biblioIsbnsListe(is_array($rec) ? ($rec['lireListe'] ?? []) : []);
  if (!$L) return [];
  $par = []; foreach (biblioBase() as $b) foreach (($b['isbns'] ?? [$b['isbn'] ?? '']) as $i) if ($i !== '' && !isset($par[$i])) $par[$i] = $b;
  $R = [];
  foreach ($L as $i) {
    $b = $par[$i] ?? null; if (!$b) continue;
    $e = biblioEtiquettes(biblioStock($D, $b['id']));
    $R[] = ['titre' => (string) ($b['title'] ?? ''), 'auteur' => (string) ($b['author'] ?? ''), 'cover' => (string) ($b['cover'] ?? ''), 'url' => (string) ($b['url'] ?? ''),
      'livre' => $b['id'], 'dispo' => !$e ? 'libre' : (in_array('loaned', $e, true) ? 'emprunte' : 'indisponible')];
  }
  return $R;
}

/* ---------- actions publiques et élève (appelées depuis eleve()) ---------- */
function biblioEleve(string $action, array $body): void {
  if ($action === 'biblio-catalogue') {
    $D = biblioLire(); $E = [];
    foreach (array_keys(biblioTitres($D)) as $id) { $L = biblioEtiquettes(biblioStock($D, $id)); if ($L) $E[$id] = $L; }
    repondre(['ajouts' => array_map('biblioLivrePublic', $D['livres']), 'etats' => $E ?: new stdClass(), 'keywords' => $D['keywords'] ?: new stdClass(),
      'etageres' => $D['etageres'] ?: new stdClass(), 'niveaux' => $D['niveaux'] ?: new stdClass()]);
  }
  if ($action === 'biblio-mes') {
    $j = lireJeton($body['jeton'] ?? ''); if (!$j) erreur('Session expirée : reconnecte-toi.', 401);
    $rec = lireJ(recRel($j['cl'], $j['el']));
    if (!$rec || (int) ($rec['pv'] ?? 0) !== $j['pv']) erreur('Session expirée : reconnecte-toi.', 401);
    repondre(biblioDeLEleve($j['cl'], $j['el']));
  }
  /* biblio-liste : sans « liste », renvoie la liste de l'élève ; avec, la remplace (page /lire/, élève connecté au Laboratoire) */
  if ($action === 'biblio-liste') {
    $j = lireJeton($body['jeton'] ?? ''); if (!$j) erreur('Session expirée : reconnecte-toi.', 401);
    avecVerrou("{$j['cl']}-{$j['el']}", function () use ($j, $body) {
      $rec = lireJ(recRel($j['cl'], $j['el']));
      if (!$rec || (int) ($rec['pv'] ?? 0) !== $j['pv']) erreur('Session expirée : reconnecte-toi.', 401);
      if (array_key_exists('liste', $body)) {
        if (!is_array($body['liste'])) erreur('Liste invalide.');
        $rec['lireListe'] = biblioIsbnsListe($body['liste']); ecrireJ(recRel($j['cl'], $j['el']), $rec);
      }
      repondre(['liste' => biblioIsbnsListe($rec['lireListe'] ?? [])]);
    });
  }
  /* biblio-lecture : brouillons des modules « Comptes-rendus et exposés » et du carnet de lecture (31/12/2026).
     Sans « donnees », renvoie tous les brouillons de l'élève ; avec, remplace celui du module (100 Ko au plus). */
  if ($action === 'biblio-lecture') {
    $j = lireJeton($body['jeton'] ?? ''); if (!$j) erreur('Session expirée : reconnecte-toi.', 401);
    avecVerrou("{$j['cl']}-{$j['el']}", function () use ($j, $body) {
      $rec = lireJ(recRel($j['cl'], $j['el']));
      if (!$rec || (int) ($rec['pv'] ?? 0) !== $j['pv']) erreur('Session expirée : reconnecte-toi.', 401);
      $L = is_array($rec['lecture'] ?? null) ? $rec['lecture'] : [];
      if (array_key_exists('donnees', $body)) {
        $m = (string) ($body['module'] ?? '');
        if (!preg_match('/^[a-z0-9-]{1,30}$/', $m) || !is_array($body['donnees'])) erreur('Données invalides.');
        if (strlen(json_encode($body['donnees'])) > 100000) erreur('Brouillon trop long.');
        if (count($L) >= 40 && !isset($L[$m])) erreur('Trop de brouillons.');
        $L[$m] = $body['donnees']; $rec['lecture'] = $L; ecrireJ(recRel($j['cl'], $j['el']), $rec);
      }
      repondre(['lecture' => $L ?: new stdClass()]);
    });
  }
}

/* ---------- notices par ISBN (serveur, avec cache) ---------- */
function biblioHttp(string $url, int $max = 2000000): ?string {
  $ctx = stream_context_create(['http' => ['timeout' => 5, 'follow_location' => 1, 'max_redirects' => 4, 'ignore_errors' => true,
    'header' => "User-Agent: proflesage-bibliotheque/1.0\r\nAccept: */*\r\n"], 'ssl' => ['verify_peer' => true]]);
  $t = @file_get_contents($url, false, $ctx, 0, $max);
  if ($t === false) return null;
  $code = 0; foreach ($http_response_header ?? [] as $h) if (preg_match('#^HTTP/\S+\s+(\d{3})#', $h, $m)) $code = (int) $m[1];
  return $code >= 200 && $code < 300 ? $t : null;
}
function biblioHttps($u): string { $u = preg_replace('#^http:#i', 'https:', (string) $u); return (filter_var($u, FILTER_VALIDATE_URL) && stripos($u, 'https://') === 0 && !preg_match('#^https://[^/]*@#', $u)) ? $u : ''; }
function biblioImageOk(string $u): bool {
  if ($u === '') return false;
  $t = biblioHttp($u, 3000000); if ($t === null || strlen($t) < 400) return false;
  $s = @getimagesizefromstring($t); return is_array($s) && $s[0] >= 40 && $s[1] >= 55;
}
function biblioNotice(string $isbn): array {
  $cache = "biblio-isbn/$isbn.json"; $c = lireJ($cache);
  if (is_array($c) && ($c['t'] ?? 0) > time() - 30 * 86400) return $c['n'];
  $cle = "ISBN:$isbn";
  $ol = json_decode((string) biblioHttp('https://openlibrary.org/api/books?' . http_build_query(['bibkeys' => $cle, 'format' => 'json', 'jscmd' => 'data'])), true);
  $gb = json_decode((string) biblioHttp('https://www.googleapis.com/books/v1/volumes?' . http_build_query(['q' => "isbn:$isbn", 'maxResults' => 10, 'projection' => 'lite'])), true);
  $r = is_array($ol) ? ($ol[$cle] ?? null) : null; $info = null;
  foreach ((is_array($gb) ? ($gb['items'] ?? []) : []) as $it) {   /* Google : l'ISBN exact doit figurer dans les identifiants */
    foreach (($it['volumeInfo']['industryIdentifiers'] ?? []) as $x) if (isbnNorm($x['identifier'] ?? '') === $isbn) { $info = $it['volumeInfo']; break 2; }
  }
  $noms = fn($l) => implode(', ', array_filter(array_map(fn($a) => (string) ($a['name'] ?? ''), is_array($l) ? $l : [])));
  $titre = $r && !empty($r['title']) ? trim($r['title'] . (!empty($r['subtitle']) ? ' : ' . $r['subtitle'] : '')) : (string) ($info['title'] ?? '');
  $annee = preg_match('/\b(\d{4})\b/', (string) ($r['publish_date'] ?? $info['publishedDate'] ?? ''), $m) ? $m[1] : '';
  $cands = [$r['cover']['medium'] ?? $r['cover']['large'] ?? $r['cover']['small'] ?? '', "https://covers.openlibrary.org/b/isbn/$isbn-M.jpg?default=false",
    $info['imageLinks']['medium'] ?? $info['imageLinks']['small'] ?? $info['imageLinks']['thumbnail'] ?? $info['imageLinks']['smallThumbnail'] ?? '',
    "https://openapi.bnf.fr/couverture/image/image/recupererImage?EAN=$isbn&couverture=1", "https://api.thebooksapi.com/v1/covers/$isbn-M.jpg?default=false"];
  $couv = ''; foreach ($cands as $u) { $u = biblioHttps($u); if ($u && biblioImageOk($u)) { $couv = $u; break; } }
  $n = ['trouve' => (bool) ($titre || $couv), 'title' => $titre, 'author' => $r ? $noms($r['authors'] ?? []) : '', 'publisher' => $r ? $noms($r['publishers'] ?? []) : '',
    'year' => $annee, 'pages' => (string) ($r['number_of_pages'] ?? $info['pageCount'] ?? ''), 'cover' => $couv, 'url' => biblioHttps($r['url'] ?? '') ?: biblioHttps($info['infoLink'] ?? '')];
  if ($n['author'] === '' && !empty($info['authors'])) $n['author'] = implode(', ', $info['authors']);
  if ($n['publisher'] === '' && !empty($info['publisher'])) $n['publisher'] = (string) $info['publisher'];
  if ($ol !== null || $gb !== null) ecrireJ($cache, ['t' => time(), 'n' => $n]);   /* pas de cache si les deux sources sont tombées */
  return $n + ['indisponible' => $ol === null && $gb === null];
}
function biblioIsbnPris(array $D, string $isbn, string $sauf = ''): ?array {
  foreach (array_merge(biblioBase(), $D['livres']) as $b) {
    if (($b['id'] ?? '') === $sauf) continue;
    foreach (array_merge([$b['isbn'] ?? ''], is_array($b['isbns'] ?? null) ? $b['isbns'] : []) as $v) if ($v && isbnNorm($v) === $isbn) return $b;
  }
  return null;
}
/* couverture : adresse https ou image importée (data:image/jpeg|png|webp, < 300 Ko, lisible) */
function biblioCouv($v): string {
  $v = (string) $v; if ($v === '') return '';
  if (preg_match('#^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$#', $v, $m)) {
    if (strlen($v) > 400000) erreur('Image trop lourde (300 Ko au plus).');
    $s = @getimagesizefromstring((string) base64_decode($m[2], true)); if (!is_array($s) || $s[0] < 40 || $s[1] < 55) erreur('Cette image ne peut pas être ouverte.');
    return $v;
  }
  $u = biblioHttps($v); if ($u === '' || strlen($u) > 1000) erreur('Adresse de couverture invalide (https://… attendu).'); return $u;
}

/* ---------- actions enseignant (appelées depuis prof()) ---------- */
function biblioEtatProf(array $D): array {
  return ['aujourdhui' => biblioAuj(), 'livres' => $D['livres'], 'jeux' => $D['jeux'], 'exemplaires' => $D['exemplaires'], 'prets' => $D['prets'], 'eleves' => biblioEleves(), 'keywords' => $D['keywords'] ?: new stdClass(),
    'etageres' => $D['etageres'] ?: new stdClass(), 'niveaux' => $D['niveaux'] ?: new stdClass()];
}
function biblioProf(string $action, array $body): void {
  if ($action === 'biblio') repondre(biblioEtatProf(biblioLire()));
  if ($action === 'biblio-eleve') {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; if (!okId($cl) || !okId($el)) erreur('Élève inconnu.');
    repondre(biblioDeLEleve($cl, $el));
  }
  if ($action === 'biblio-isbn') {
    $isbn = isbnNorm($body['isbn'] ?? ''); if ($isbn === '') erreur('ISBN invalide : vérifiez les chiffres et la clé de contrôle.');
    $deja = biblioIsbnPris(biblioLire(), $isbn); if ($deja) repondre(['isbn' => $isbn, 'deja' => ['id' => $deja['id'], 'title' => $deja['title'] ?? '']]);
    repondre(['isbn' => $isbn] + biblioNotice($isbn));
  }
  /* sauvegarde de la base (Augustin, 16/12/2026 : « fonction import/export base de données ») : tout bibliotheque.json, sans les fiches élèves du Labo */
  if ($action === 'biblio-export') repondre(['format' => 'proflesage-bibliotheque', 'version' => 1, 'exporte' => maintenant(), 'aujourdhui' => biblioAuj(), 'donnees' => biblioLire()]);
  if ($action === 'biblio-import') {
    $X = is_array($body['base'] ?? null) ? $body['base'] : []; $X = is_array($X['donnees'] ?? null) ? $X['donnees'] : $X;
    if (($body['base']['format'] ?? 'proflesage-bibliotheque') !== 'proflesage-bibliotheque') erreur('Ce fichier n’est pas une sauvegarde de la bibliothèque.');
    $N = biblioNettoyer($X);
    $res = avecVerrou('bibliotheque', function () use ($N) {
      $avant = biblioLire();
      if ($avant['livres'] || $avant['jeux'] || $avant['exemplaires'] || $avant['prets'])   /* l'ancienne base est gardée à côté, au cas où */
        ecrireJ('biblio-sauvegardes/avant-import-' . (new DateTimeImmutable('now', new DateTimeZone('Europe/Paris')))->format('Y-m-d-His') . '.json', $avant);
      ecrireJ('bibliotheque.json', $N); return $N;
    });
    repondre(biblioEtatProf($res) + ['message' => sprintf('Base importée : %d ouvrage(s) ajouté(s), %d jeu(x), %d exemplaire(s), %d prêt(s).', count($res['livres']), count($res['jeux']), count($res['exemplaires']), count($res['prets']))]);
  }
  if ($action !== 'biblio-op') return;
  $op = chaine($body['op'] ?? '');
  $res = avecVerrou('bibliotheque', function () use ($op, $body) {
    $D = biblioLire(); $T = biblioTitres($D); $auj = biblioAuj(); $msg = ''; $nouveau = null;
    $titre = function ($id) use ($T) { if (!is_string($id) || !isset($T[$id])) erreur('Titre inconnu.'); return $T[$id]; };
    $exIdx = function ($id) use (&$D) { foreach ($D['exemplaires'] as $i => $x) if ($x['id'] === $id) return $i; erreur('Exemplaire inconnu.'); };
    $codeLibre = function (string $code) use (&$D) { foreach ($D['exemplaires'] as $x) if (mb_strtolower($x['code']) === mb_strtolower($code)) return false; return true; };
    if ($op === 'exemplaire') {
      $b = $titre($body['livre'] ?? null); $code = biblioTxt($body['code'] ?? '', 40);
      if ($code === '' || !$codeLibre($code)) erreur('Choisissez un code d’exemplaire unique.');
      $D['exemplaires'][] = ['id' => biblioId('ex'), 'livre' => $b['id'], 'code' => $code, 'etat' => 'available', 'cree' => $auj]; $msg = 'Exemplaire ajouté.';
    } elseif ($op === 'preter') {
      $b = $titre($body['livre'] ?? null);
      if (!empty($b['jeu']) && empty($b['pret'])) erreur('Ce jeu est réservé à une utilisation sur place.');
      $i = $exIdx($body['ex'] ?? ''); $x = $D['exemplaires'][$i]; $s = biblioStock($D, $b['id']);
      if ($x['livre'] !== $b['id'] || !in_array($x['id'], array_column($s['libres'], 'id'), true)) erreur('Cet exemplaire n’est plus disponible.');
      $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $qui = null;
      foreach (biblioEleves() as $e) if ($e['cl'] === $cl && $e['el'] === $el) $qui = $e;
      if (!$qui) erreur('Choisissez un élève de la liste.');
      $ech = $body['echeance'] ?? ''; if (!biblioJourOk($ech) || $ech < $auj) erreur('Vérifiez la date de retour prévue.');
      $D['prets'][] = ['id' => biblioId('pret'), 'ex' => $x['id'], 'livre' => $b['id'], 'cl' => $cl, 'el' => $el, 'nom' => $qui['nom'], 'classe' => $qui['classe'],
        'sortie' => $auj, 'echeance' => $ech, 'rendu' => null];
      $msg = 'Prêt enregistré.';
    } elseif ($op === 'retour') {
      $k = null; foreach ($D['prets'] as $i => $p) if ($p['id'] === ($body['pret'] ?? '') && biblioActif($p)) $k = $i;
      if ($k === null) erreur('Le prêt est déjà clôturé.');
      $p = &$D['prets'][$k]; $d = $body['date'] ?? ''; $issue = $body['issue'] ?? 'available';
      if (!biblioJourOk($d) || $d < $p['sortie'] || $d > $auj) erreur('Vérifiez la date.');
      if (!in_array($issue, ['available', 'damaged', 'lost'], true)) erreur('Vérifiez l’état de l’exemplaire.');
      $i = $exIdx($p['ex']); $D['exemplaires'][$i]['etat'] = $issue;
      if ($issue === 'lost') $p['perdu'] = $d; else { $p['rendu'] = $d; if ($issue === 'damaged') $p['abime'] = true; }
      unset($p); $msg = 'Prêt clôturé.';
    } elseif ($op === 'etat') {
      $i = $exIdx($body['ex'] ?? ''); $x = $D['exemplaires'][$i]; $e = $body['etat'] ?? '';
      foreach ($D['prets'] as $p) if (biblioActif($p) && $p['ex'] === $x['id']) erreur('Cet exemplaire est prêté : enregistrez d’abord son retour.');
      if (!in_array($e, BIBLIO_ETATS, true) || ($e === 'replaced' && !in_array($x['etat'] ?? 'available', ['lost', 'damaged'], true))) erreur('Choisissez un état valide.');
      $D['exemplaires'][$i]['etat'] = $e; $msg = 'État de l’exemplaire enregistré.';
    } elseif ($op === 'livre') {
      $L = is_array($body['livre'] ?? null) ? $body['livre'] : []; $t = biblioTxt($L['title'] ?? '', 300);
      if ($t === '') erreur('Le titre est obligatoire.');
      $brut = trim((string) ($L['isbn'] ?? '')); $isbn = $brut === '' ? '' : isbnNorm($brut);
      if ($brut !== '' && $isbn === '') erreur('Corrigez l’ISBN ou laissez ce champ vide.');
      if ($isbn && biblioIsbnPris($D, $isbn)) erreur('Cet ISBN figure déjà au catalogue.');
      $an = preg_match('/^\d{1,4}$/', (string) ($L['year'] ?? '')) ? (string) $L['year'] : ''; $pg = preg_match('/^\d{1,5}$/', (string) ($L['pages'] ?? '')) ? (string) $L['pages'] : '';
      $id = $isbn ? "isbn-$isbn" : biblioId('livre');
      $D['livres'][] = ['id' => $id, 'isbn' => $isbn, 'isbns' => $isbn ? [$isbn] : [], 'title' => $t, 'author' => biblioTxt($L['author'] ?? '', 240), 'publisher' => biblioTxt($L['publisher'] ?? '', 160),
        'year' => $an, 'pages' => $pg, 'series' => biblioTxt($L['series'] ?? '', 160) ?: null, 'cover' => biblioCouv($L['cover'] ?? ''), 'url' => biblioHttps($L['url'] ?? ''), 'ajoute' => $auj];
      if ($m = biblioMots($L['keywords'] ?? [])) $D['keywords'][$id] = $m;
      $et = (string) ($L['shelf'] ?? ''); $nv = (int) ($L['level'] ?? 0);
      biblioRanger($D, ['id' => $id], in_array($et, BIBLIO_ETAGERES, true) ? $et : null, $nv >= 1 && $nv <= 3 ? $nv : null);
      $msg = 'Ouvrage ajouté. Vous pouvez maintenant ajouter un exemplaire.';
      $nouveau = $id;
    } elseif ($op === 'jeu') {
      $G = is_array($body['jeu'] ?? null) ? $body['jeu'] : []; $t = biblioTxt($G['title'] ?? '', 180); if ($t === '') erreur('Indiquez le nom du jeu.');
      $f = ['title' => $t, 'category' => biblioTxt($G['category'] ?? '', 120), 'players' => biblioTxt($G['players'] ?? '', 120), 'location' => biblioTxt($G['location'] ?? '', 120), 'pret' => !empty($G['pret'])];
      $id = (string) ($G['id'] ?? '');
      if ($id !== '') {
        $ok = false; foreach ($D['jeux'] as &$g) if ($g['id'] === $id) { $g = array_merge($g, $f); $ok = true; } unset($g);
        if (!$ok) erreur('Ce jeu n’est plus dans l’inventaire.'); $msg = 'Jeu modifié.';
      } else {
        $id = biblioId('jeu'); $D['jeux'][] = ['id' => $id] + $f; $n = count($D['exemplaires']) + 1; while (!$codeLibre("JEU-$n")) $n++;
        $D['exemplaires'][] = ['id' => biblioId('ex'), 'livre' => $id, 'code' => "JEU-$n", 'etat' => 'available', 'cree' => $auj]; $msg = 'Jeu et premier exemplaire ajoutés.';
      }
    } elseif ($op === 'motscles') {
      $b = $titre($body['livre'] ?? null); if (!empty($b['jeu'])) erreur('Les mots-clés concernent les livres.');
      biblioPoserMots($D, $b, biblioMots($body['keywords'] ?? [])); $msg = 'Mots-clés enregistrés.';
    } elseif ($op === 'ranger') {   /* étagère et/ou niveau d'un ou plusieurs titres */
      $et = $body['etagere'] ?? null; $nv = $body['niveau'] ?? null;
      if ($et !== null && !in_array($et, BIBLIO_ETAGERES, true)) erreur('Choisissez une étagère de la liste.');
      if ($nv !== null && !in_array((int) $nv, [1, 2, 3], true)) erreur('Choisissez un niveau de lecture.');
      if ($et === null && $nv === null) erreur('Rien à ranger.');
      $ids = is_array($body['livres'] ?? null) ? array_slice(array_unique(array_filter($body['livres'], 'is_string')), 0, 2000) : [];
      $n = 0; foreach ($ids as $id) if (isset($T[$id]) && biblioRanger($D, $T[$id], $et, $nv === null ? null : (int) $nv)) $n++;
      $msg = $n ? sprintf('%d titre(s) rangé(s).', $n) : 'Aucun titre à ranger.';
    } elseif ($op === 'motcle-lot') {   /* ajouter ou retirer un mot-clé sur les titres affichés */
      $m = biblioMots($body['mot'] ?? ''); if (count($m) !== 1) erreur('Indiquez un seul mot-clé.'); $m = $m[0]; $k = mb_strtolower($m);
      $ids = is_array($body['livres'] ?? null) ? array_slice(array_unique(array_filter($body['livres'], 'is_string')), 0, 2000) : [];
      $n = 0; $retirer = !empty($body['retirer']);
      foreach ($ids as $id) {
        if (!isset($T[$id]) || !empty($T[$id]['jeu'])) continue;
        $a = biblioMotsDe($D, $T[$id]); $dedans = in_array($k, array_map('mb_strtolower', $a), true);
        if ($retirer && $dedans) $a = array_values(array_filter($a, fn($x) => mb_strtolower($x) !== $k));
        elseif (!$retirer && !$dedans && count($a) < 15) $a[] = $m;
        else continue;
        biblioPoserMots($D, $T[$id], $a); $n++;
      }
      $msg = $n ? sprintf($retirer ? 'Mot-clé « %s » retiré de %d titre(s).' : 'Mot-clé « %s » ajouté à %d titre(s).', $m, $n) : 'Aucun titre à modifier.';
    } elseif ($op === 'motcle-renommer') {   /* renommer ou supprimer un mot-clé partout */
      $anc = mb_strtolower(biblioTxt($body['ancien'] ?? '', 40)); $nv = biblioMots($body['nouveau'] ?? ''); $nv = $nv ? $nv[0] : '';
      if ($anc === '') erreur('Mot-clé inconnu.');
      $n = 0;
      foreach ($T as $id => $b) {
        if (!empty($b['jeu'])) continue;
        $a = biblioMotsDe($D, $b); if (!in_array($anc, array_map('mb_strtolower', $a), true)) continue;
        $r = []; foreach ($a as $x) $r[] = mb_strtolower($x) === $anc ? $nv : $x;
        biblioPoserMots($D, $b, biblioMots(array_filter($r, 'strlen'))); $n++;
      }
      $msg = $nv === '' ? sprintf('Mot-clé supprimé de %d titre(s).', $n) : sprintf('Mot-clé renommé « %s » sur %d titre(s).', $nv, $n);
    } else erreur('Opération inconnue.');
    ecrireJ('bibliotheque.json', $D);   /* écrit sous le verrou : deux prêts simultanés du même exemplaire, un seul aboutit */
    return ['D' => $D, 'msg' => $msg, 'id' => $nouveau];
  });
  repondre(biblioEtatProf($res['D']) + ['message' => $res['msg']] + ($res['id'] ? ['id' => $res['id']] : []));
}

/* contrôle complet d'une base importée : mêmes règles que les opérations une à une */
function biblioNettoyer(array $X): array {
  $id = fn($v) => is_string($v) && preg_match('/^[A-Za-z0-9_-]{1,60}$/', $v) === 1;
  $jour = fn($v) => biblioJourOk($v) ? $v : null;
  $liste = fn($k) => is_array($X[$k] ?? null) ? array_values(array_filter($X[$k], 'is_array')) : [];
  $D = ['livres' => [], 'jeux' => [], 'exemplaires' => [], 'prets' => [], 'keywords' => [], 'etageres' => [], 'niveaux' => []];
  $connus = []; foreach (biblioBase() as $b) if (isset($b['id'])) $connus[$b['id']] = 1;
  $isbns = []; foreach (biblioBase() as $b) foreach (array_merge([$b['isbn'] ?? ''], $b['isbns'] ?? []) as $v) if ($v && ($n = isbnNorm($v))) $isbns[$n] = 1;
  foreach ($liste('livres') as $L) {
    $t = biblioTxt($L['title'] ?? '', 300); if (!$id($L['id'] ?? null) || $t === '' || isset($connus[$L['id']])) erreur('Ouvrage invalide ou en double dans le fichier : ' . ($t ?: '(sans titre)') . '.');
    $isbn = isbnNorm($L['isbn'] ?? ''); if ($isbn && isset($isbns[$isbn])) erreur("ISBN en double dans le fichier : $isbn.");
    if ($isbn) $isbns[$isbn] = 1; $connus[$L['id']] = 1;
    $D['livres'][] = ['id' => $L['id'], 'isbn' => $isbn, 'isbns' => $isbn ? [$isbn] : [], 'title' => $t, 'author' => biblioTxt($L['author'] ?? '', 240), 'publisher' => biblioTxt($L['publisher'] ?? '', 160),
      'year' => preg_match('/^\d{1,4}$/', (string) ($L['year'] ?? '')) ? (string) $L['year'] : '', 'pages' => preg_match('/^\d{1,5}$/', (string) ($L['pages'] ?? '')) ? (string) $L['pages'] : '',
      'series' => biblioTxt($L['series'] ?? '', 160) ?: null, 'cover' => biblioCouv($L['cover'] ?? ''), 'url' => biblioHttps($L['url'] ?? ''), 'ajoute' => $jour($L['ajoute'] ?? null)];
  }
  foreach ($liste('jeux') as $G) {
    $t = biblioTxt($G['title'] ?? '', 180); if (!$id($G['id'] ?? null) || $t === '' || isset($connus[$G['id']])) erreur('Jeu invalide ou en double dans le fichier : ' . ($t ?: '(sans nom)') . '.');
    $connus[$G['id']] = 1;
    $D['jeux'][] = ['id' => $G['id'], 'title' => $t, 'category' => biblioTxt($G['category'] ?? '', 120), 'players' => biblioTxt($G['players'] ?? '', 120), 'location' => biblioTxt($G['location'] ?? '', 120), 'pret' => !empty($G['pret'])];
  }
  $ex = []; $codes = [];
  foreach ($liste('exemplaires') as $x) {
    $c = biblioTxt($x['code'] ?? '', 40);
    if (!$id($x['id'] ?? null) || isset($ex[$x['id']]) || !isset($connus[$x['livre'] ?? '']) || $c === '' || isset($codes[mb_strtolower($c)])) erreur('Exemplaire invalide, en double ou rattaché à un titre inconnu : ' . ($c ?: '(sans code)') . '.');
    $e = in_array($x['etat'] ?? 'available', BIBLIO_ETATS, true) ? ($x['etat'] ?? 'available') : 'available';
    $ex[$x['id']] = $x['livre']; $codes[mb_strtolower($c)] = 1;
    $D['exemplaires'][] = ['id' => $x['id'], 'livre' => $x['livre'], 'code' => $c, 'etat' => $e, 'cree' => $jour($x['cree'] ?? null)];
  }
  $actifs = []; $pids = [];
  foreach ($liste('prets') as $p) {
    if (!$id($p['id'] ?? null) || isset($pids[$p['id']]) || !isset($ex[$p['ex'] ?? '']) || !$id($p['cl'] ?? null) || !$id($p['el'] ?? null) || !$jour($p['sortie'] ?? null) || !$jour($p['echeance'] ?? null))
      erreur('Prêt invalide dans le fichier' . (isset($p['id']) && is_string($p['id']) ? ' (' . mb_substr($p['id'], 0, 40) . ')' : '') . '.');
    $q = ['id' => $p['id'], 'ex' => $p['ex'], 'livre' => $ex[$p['ex']], 'cl' => $p['cl'], 'el' => $p['el'], 'nom' => biblioTxt($p['nom'] ?? '', 80), 'classe' => biblioTxt($p['classe'] ?? '', 60),
      'sortie' => $p['sortie'], 'echeance' => $p['echeance'], 'rendu' => $jour($p['rendu'] ?? null)];
    if ($jour($p['perdu'] ?? null)) $q['perdu'] = $p['perdu']; if (!empty($p['abime'])) $q['abime'] = true;
    if (biblioActif($q)) { if (isset($actifs[$q['ex']])) erreur('Deux prêts en cours pour le même exemplaire dans le fichier.'); $actifs[$q['ex']] = 1; }
    $pids[$q['id']] = 1; $D['prets'][] = $q;
  }
  $jeux = array_flip(array_column($D['jeux'], 'id'));
  foreach ((is_array($X['keywords'] ?? null) ? $X['keywords'] : []) as $k => $v) if ($id((string) $k) && isset($connus[$k]) && !isset($jeux[$k])) $D['keywords'][$k] = biblioMots(is_array($v) ? $v : []);
  foreach ((is_array($X['etageres'] ?? null) ? $X['etageres'] : []) as $k => $v) if ($id((string) $k) && isset($connus[$k]) && !isset($jeux[$k]) && in_array(biblioEtagere($v), BIBLIO_ETAGERES, true)) $D['etageres'][$k] = biblioEtagere($v);
  foreach ((is_array($X['niveaux'] ?? null) ? $X['niveaux'] : []) as $k => $v) if ($id((string) $k) && isset($connus[$k]) && !isset($jeux[$k]) && in_array((int) $v, [1, 2, 3], true)) $D['niveaux'][$k] = (int) $v;
  return $D;
}
