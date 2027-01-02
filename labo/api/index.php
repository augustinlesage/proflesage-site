<?php
/* =====================================================================
   Laboratoire de la langue : serveur de sauvegarde (PHP, hébergement OVH de proflesage.fr).
   Remplace la fonction Netlify (api.mjs) à l'identique pour les pages, et ajoute :
   - un journal par élève (une ligne par série de flashcards, ceinture, étape de parcours, test, exercice, bilan),
     déduit des différences entre deux sauvegardes : l'historique n'est jamais écrasé ;
   - l'import des données de l'ancien serveur Netlify, l'export complet (sauvegarde) et le tableau de bord.
   Données : fichiers JSON dans un dossier privé (hors du site si possible), jamais accessibles par le web.
   Élèves : prénom (identifiant) + code secret haché ; la classe est retrouvée par le serveur (04/12/2026). Ni nom, ni e-mail, ni adresse IP.
   Configuration : config.php (créé à la publication à partir des secrets GitHub) :
     return ['prof_mdp' => '…', 'code_connexion' => true];
   ===================================================================== */
declare(strict_types=1);
date_default_timezone_set('Europe/Paris'); /* dates « jj/mm/aaaa » des gammes et des écrits au jour de Paris, quel que soit le réglage du serveur (audit 23/12/2026) */
mb_internal_encoding('UTF-8');

const JOURS_JETON = 60;
const MAX_ETAT = 300 * 1024;
const MAX_BILAN = 60 * 1024;
const BILANS_PAR_ELEVE = 60;
const ORIGINES = ['https://proflesage.fr', 'https://www.proflesage.fr'];
require_once __DIR__ . '/biblio.php';   /* Bibliothèque de la classe (15/12/2026) */
require_once __DIR__ . '/poesie.php';   /* Poésie au collège : textes réservés aux connectés (22/12/2026) */
require_once __DIR__ . '/critiques.php';   /* Critiques complètes de Lecture Jeune, réservées aux connectés (23/12/2026) */
require_once __DIR__ . '/documents.php';   /* Documents des pages, ouverts classe par classe (22/12/2026) */

/* ---------------------------- configuration et dossiers ---------------------------- */
function config(): array {
  static $c = null;
  if ($c === null) { $f = __DIR__ . '/config.php'; $c = is_file($f) ? (array) require $f : []; }
  return $c;
}
function dossier(): string {
  static $d = null;
  if ($d !== null) return $d;
  $cands = [];
  if (!empty(config()['donnees'])) $cands[] = config()['donnees'];
  $cands[] = dirname(__DIR__, 3) . '/labo-donnees';   /* hors du site : …/www/labo/api → …/labo-donnees */
  $cands[] = __DIR__ . '/donnees';                      /* repli : dans le site, protégé par .htaccess */
  foreach ($cands as $x) {
    if (!is_dir($x)) @mkdir($x, 0700, true);
    if (is_dir($x) && is_writable($x)) {
      if (strpos(realpath($x), realpath(dirname(__DIR__, 2))) === 0 && !is_file("$x/.htaccess"))
        @file_put_contents("$x/.htaccess", "Require all denied\nDeny from all\n");
      return $d = realpath($x);
    }
  }
  throw new RuntimeException('Dossier de données impossible à créer.');
}
function secret(): string {
  static $s = null;
  if ($s !== null) return $s;
  if (!empty(config()['secret'])) return $s = (string) config()['secret'];
  $f = dossier() . '/secret.key';
  if (!is_file($f)) { file_put_contents($f, bin2hex(random_bytes(32)), LOCK_EX); @chmod($f, 0600); }
  return $s = trim((string) file_get_contents($f));
}
/* Code secret à la connexion : demandé à tous les élèves depuis le 23/11/2026 (Augustin : « mettre le mot de passe dès l’entrée dans le profil élève »).
   L’ancien réglage code_eleve (false, 19/11) n’est plus lu ; seul code_connexion => false dans config.php le couperait. */
function avecCode(): bool { return (config()['code_connexion'] ?? true) !== false; }

/* ---------------------------- fichiers JSON ---------------------------- */
function chemin(string $rel): string { return dossier() . '/' . $rel; }
/* « Vue élève » (Augustin, 02/01/2027) : l'enseignant regarde le site comme un élève, avec un jeton « v1 » donné par prof/vue-eleve.
   Dès qu'un tel jeton est lu, plus rien n'est écrit : ecrireJ() et ajouterJournal() ne font rien, les réponses restent normales.
   Un élève qui ne s'est jamais connecté est montré avec une progression vide. */
function enVue(): bool { return !empty($GLOBALS['VUE_ELEVE']); }
function lireJ(string $rel, $defaut = null) {
  $f = chemin($rel); if (!is_file($f)) return enVue() && $rel === $GLOBALS['VUE_ELEVE'] ? ['etat' => ['labo' => new stdClass(), 'fc' => new stdClass()], 'pv' => 0] : $defaut;
  $h = fopen($f, 'r'); flock($h, LOCK_SH); $t = stream_get_contents($h); flock($h, LOCK_UN); fclose($h);
  $v = json_decode((string) $t, true); return $v === null ? $defaut : $v;
}
function ecrireJ(string $rel, $v): void {
  if (enVue()) return;
  $f = chemin($rel); if (!is_dir(dirname($f))) mkdir(dirname($f), 0700, true);
  $tmp = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
  file_put_contents($tmp, json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX);
  rename($tmp, $f);
}
function ajouterJournal(string $cl, string $el, array $evts): void {
  if (!$evts || enVue()) return;
  $f = chemin("journal/$cl/$el.jsonl"); if (!is_dir(dirname($f))) mkdir(dirname($f), 0700, true);
  $t = ''; foreach ($evts as $e) $t .= json_encode($e, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n";
  file_put_contents($f, $t, FILE_APPEND | LOCK_EX);
}
function lireJournal(string $cl, string $el): array {
  $f = chemin("journal/$cl/$el.jsonl"); if (!is_file($f)) return [];
  $out = []; foreach (file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) { $v = json_decode($l, true); if (is_array($v) && is_string($v['ts'] ?? null)) $out[] = evenementPropre($v); }
  return $out;
}
/* ligne du journal relue avec les bons types (audit 07/12/2026) : voir typer() */
function evenementPropre(array $e): array {
  if (is_bool($e['ok'] ?? null)) $e['ok'] = (int) $e['ok']; /* événements « gamme » écrits avec ok booléen : gardés (08/12/2026) */
  $e = typer(objA($e), ['ok', 'n', 'sec', 'tot', 'nb', 'best', 'score', 'total', 'lots', 'val', 'ia'], ['ts', 't', 'id', 'date', 'mode', 'nom', 'etat', 'txt', 'q', 'cls', 'cle', 'quoi', 'valide']);
  $e = typerNiv($e);
  if (isset($e['doms'])) { $d = typerDoms($e['doms']); $e['doms'] = is_array($d) ? array_filter($d, 'is_string') ?: new stdClass() : $d; }
  return $e;
}
/* verrou par élève pour les lectures-modifications-écritures */
function avecVerrou(string $nom, callable $fn) {
  $f = chemin('verrous/' . preg_replace('/[^a-z0-9_-]/i', '_', $nom) . '.lock');
  if (!is_dir(dirname($f))) mkdir(dirname($f), 0700, true);
  $h = fopen($f, 'c'); flock($h, LOCK_EX);
  try { return $fn(); } finally { flock($h, LOCK_UN); fclose($h); }
}

/* ---------------------------- outils ---------------------------- */
function repondre($d, int $status = 200): void {
  http_response_code($status);
  header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
  echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
}
function erreur(string $m, int $s = 400): void { repondre(['erreur' => $m], $s); }
/* texte reçu du client : un tableau ou un objet à la place d'un texte devient '' (audit 23/12/2026 : plus d'avertissement « Array to string conversion ») */
function chaine($v): string { return is_scalar($v) ? (string) $v : ''; }
function okId($s): bool { return is_string($s) && preg_match('/^[a-z0-9_-]{1,40}$/i', $s) === 1; }
function norm($s): string {
  $s = chaine($s);
  if (class_exists('Normalizer')) $s = Normalizer::normalize($s, Normalizer::FORM_D);
  $s = preg_replace('/\p{Mn}/u', '', $s);
  return strtolower(preg_replace('/[^a-z0-9]/i', '', $s));
}
function b64u(string $b): string { return rtrim(strtr(base64_encode($b), '+/', '-_'), '='); }
function signe(string $s): string { return b64u(hash_hmac('sha256', $s, secret(), true)); }
function maintenant(): string { return gmdate('Y-m-d\TH:i:s.v\Z'); }
/* réglages du professeur pour les élèves (24-25/11/2026) : lireCorrection = verso bloqué après une réponse fausse (activé par défaut),
   lireSec = durée du blocage en secondes (1 à 30, 2 par défaut). Modifiés depuis l'onglet « Réglages » des flashcards version prof.
   ecoute (05/12/2026) = bouton « Écouter » l'exemple du recto pendant les révisions (activé par défaut). */
function reglages(): array {
  $r = lireJ('reglages.json', []); $r = is_array($r) ? $r : [];
  $s = (int) ($r['lireSec'] ?? 2);
  $o = $r['ceintOrdre'] ?? 'strict';
  return ['lireCorrection' => ($r['lireCorrection'] ?? true) !== false, 'lireSec' => ($s >= 1 && $s <= 30) ? $s : 2, 'ecoute' => ($r['ecoute'] ?? true) !== false,
    'ceintSeance' => ($r['ceintSeance'] ?? true) !== false, 'ceintOrdre' => in_array($o, ['strict', 'noire', 'libre'], true) ? $o : 'strict',
    'notes' => notesReglages($r['notes'] ?? null)];
}
/* Barèmes des notes (Augustin, 17/12/2026 : onglet « Mes notes » des élèves) : réglés dans Gestion › Réglages de l'espace professeur,
   gardés ici pour que l'élève voie les mêmes notes que le professeur. null tant que le professeur ne les a pas enregistrés (barème par défaut). */
const NOTES_BAR = ['cible' => [5, 600], 'pTemps' => [0, 20], 'pPerf' => [0, 20], 'pCoh' => [0, 20], 'coef' => [1, 5], 'vMin' => [0.5, 10]];
function notesReglages($n): ?array {
  if (!is_array($n)) return null;
  $bar = [];
  foreach (NOTES_BAR as $k => [$a, $b]) { $v = $n['bar'][$k] ?? null; if (is_int($v) || is_float($v)) { if ($v < $a || $v > $b) return null; $bar[$k] = $v; } }
  return ['validees' => !empty($n['validees']), 'bar' => $bar ?: new stdClass()];
}
function majReglages(array $body): array {
  $neuf = [];
  if (array_key_exists('lireCorrection', $body)) { if (!is_bool($body['lireCorrection'])) erreur('Réglage invalide.'); $neuf['lireCorrection'] = $body['lireCorrection']; }
  if (array_key_exists('ecoute', $body)) { if (!is_bool($body['ecoute'])) erreur('Réglage invalide.'); $neuf['ecoute'] = $body['ecoute']; }
  if (array_key_exists('ceintSeance', $body)) { if (!is_bool($body['ceintSeance'])) erreur('Réglage invalide.'); $neuf['ceintSeance'] = $body['ceintSeance']; }
  if (array_key_exists('ceintOrdre', $body)) { if (!in_array($body['ceintOrdre'], ['strict', 'noire', 'libre'], true)) erreur('Réglage invalide.'); $neuf['ceintOrdre'] = $body['ceintOrdre']; }
  if (array_key_exists('notes', $body)) { $n = notesReglages($body['notes']); if ($n === null) erreur('Barème invalide.'); $neuf['notes'] = $n; }
  if (array_key_exists('lireSec', $body)) { $s = $body['lireSec']; if (!is_int($s) || $s < 1 || $s > 30) erreur('La durée doit être comprise entre 1 et 30 secondes.'); $neuf['lireSec'] = $s; }
  if ($neuf) avecVerrou('reglages', function () use ($neuf) { $r = lireJ('reglages.json', []); $r = is_array($r) ? $r : []; ecrireJ('reglages.json', array_merge($r, $neuf)); });
  return reglages();
}
/* Séances de ceintures (Augustin, 07/12/2026 : « seul l'enseignant ouvre le passage d'une ceinture, pour éviter que les élèves les passent chez eux ») :
   le professeur ouvre les tests pour une classe, ou pour un seul élève, pendant une durée limitée (À faire). Hors séance, l'élève peut seulement
   s'entrainer sans compter. Au début d'un test compté, le serveur donne un ticket (rec.ticketsC[id] = fin de validité) ; à l'enregistrement,
   un nouvel essai de ceinture sans ticket est ignoré (voir filtrerCeintures). Réglage ceintSeance = false : tests ouverts en permanence, comme avant. */
function seancesC(): array {
  $S = lireJ('seances-ceintures.json', []); $S = is_array($S) ? $S : []; $now = time(); $out = ['cl' => [], 'el' => []];
  foreach (['cl', 'el'] as $k) foreach ((is_array($S[$k] ?? null) ? $S[$k] : []) as $id => $fin) if (is_string($fin) && strtotime($fin) > $now) $out[$k][$id] = $fin;
  return $out;
}
/* Sujet adapté de l'atelier de réécriture (Augustin, 24/12/2026) : fermé à tous les élèves, sauf à ceux que le professeur désigne
   dans Gestion › Réglages. adaptes.json : {"classe/élève": date de l'ouverture}. */
function adaptes(): array { $A = lireJ('adaptes.json', []); return is_array($A) ? array_filter($A, 'is_string') : []; }
/* fin de la séance ouverte pour cet élève (la plus tardive entre la classe et l'élève seul), ou null */
function seanceDe(string $cl, string $el): ?string {
  $S = seancesC(); $f = array_filter([$S['cl'][$cl] ?? null, $S['el']["$cl/$el"] ?? null]);
  if (!$f) return null; usort($f, fn($a, $b) => strtotime($b) <=> strtotime($a)); return $f[0];
}
function isoDans(int $sec): string { return gmdate('Y-m-d\TH:i:s.000\Z', time() + $sec); }
function ticketValide(array $rec, string $id): bool { $t = $rec['ticketsC'][$id] ?? null; return is_string($t) && strtotime($t) > time(); }
/* garde côté serveur : les essais de ceinture comptés qui arrivent sans ticket valide sont remplacés par ce que le serveur sait déjà */
/* ceinture refusée par le professeur (09/12/2026, Augustin : « un bouton supprimer pour effacer une soumission que je ne veux pas valider ») :
   rec['ceintRefus'][id] = { s: « date|score|total », n: nombre d'essais notés }. Tant que l'élève renvoie ce même passage (même signature,
   pas d'essai de plus), le serveur l'ignore ; un nouveau passage réussi repasse normalement. */
function sigC($s): string { $s = objA($s); return (string) ($s['date'] ?? '') . '|' . (0 + (float) ($s['score'] ?? 0)) . '|' . (0 + (float) ($s['total'] ?? 0)); }
function ceintRefusDe($r) { $g = is_array($r['ceintRefus'] ?? null) ? $r['ceintRefus'] : []; return $g ?: new stdClass(); }
function sansRefus(array $rec, array $neuf): array {
  $R = is_array($rec['ceintRefus'] ?? null) ? $rec['ceintRefus'] : []; if (!$R) return $neuf;
  $C = objA(($neuf['labo'] ?? [])['ceintures'] ?? []); if (!$C) return $neuf;
  foreach ($R as $id => $t) { $s = isset($C[$id]) ? objA($C[$id]) : null;
    if ($s && rangC($s) >= 2 && sigC($s) === (string) ($t['s'] ?? '') && count((array) ($s['hist'] ?? [])) <= (int) ($t['n'] ?? 0)) unset($C[$id]); }
  $neuf['labo']['ceintures'] = $C ?: new stdClass();
  return $neuf;
}
function cleHist($h): string { $h = objA($h); return json_encode([$h['d'] ?? '', $h['sc'] ?? '', $h['n'] ?? '', $h['r'] ?? '']); }
function filtrerCeintures(array &$rec, array $avant, array $neuf): array {
  if (!reglages()['ceintSeance']) return $neuf;
  $Ca = objA(($avant['labo'] ?? [])['ceintures'] ?? []); $Cn = objA(($neuf['labo'] ?? [])['ceintures'] ?? []);
  if (!$Cn) return $neuf;
  foreach ($Cn as $id => $s) {
    $s = objA($s); $v = isset($Ca[$id]) ? objA($Ca[$id]) : null;
    $connus = []; foreach ((array) ($v['hist'] ?? []) as $h) $connus[cleHist($h)] = 1;
    $nouveau = false; foreach ((array) ($s['hist'] ?? []) as $h) if (!isset($connus[cleHist($h)])) { $nouveau = true; break; }
    if (!$nouveau && rangC($s) === 2 && rangC($v) < 2) $nouveau = true;
    if (!$nouveau && rangC($s) === 2 && rangC($v) === 2 && (($s['date'] ?? '') !== ($v['date'] ?? '') || (float) ($s['score'] ?? 0) > (float) ($v['score'] ?? 0))) $nouveau = true;
    if (!$nouveau) continue;
    if (ticketValide($rec, (string) $id)) { unset($rec['ticketsC'][$id]); continue; }
    if ($v) $Cn[$id] = $v; else unset($Cn[$id]);
  }
  $neuf['labo']['ceintures'] = $Cn ?: new stdClass();
  return $neuf;
}
/* liste des classes : copie de la liste précédente à chaque enregistrement (30 dernières, dossier classes-avant), audit du 30/12/2026 */
function ecrireClasses(array $v): void {
  $f = chemin('classes.json');
  if (is_file($f) && filesize($f) > 2) {
    $d = chemin('classes-avant'); if (!is_dir($d)) mkdir($d, 0700, true);
    if (@copy($f, $d . '/' . gmdate('Y-m-d-His') . '-' . bin2hex(random_bytes(2)) . '.json')) {
      $L = glob($d . '/*.json') ?: []; sort($L); foreach (array_slice($L, 0, max(0, count($L) - 30)) as $x) @unlink($x);
    }
  }
  ecrireJ('classes.json', $v);
}
function nbEleves(array $list): int { $n = 0; foreach ($list as $c) $n += count($c['eleves'] ?? []); return $n; }
function classes(): array { $c = lireJ('classes.json', null); return is_array($c) && !empty($c['list']) ? $c : ['list' => config()['classes_essai'] ?? []]; /* classes_essai : site brouillon seulement, quand aucune classe n'y est enregistrée */ }
function classeParCode($code): ?array { foreach (classes()['list'] as $c) if (!empty($c['code']) && norm($c['code']) === norm($code)) return $c; return null; }
function classeParId($id): ?array { foreach (classes()['list'] as $c) if ($c['id'] === $id) return $c; return null; }
function eleveDe(?array $c, $id): ?array { if (!$c) return null; foreach ($c['eleves'] as $e) if ($e['id'] === $id) return $e; return null; }
function recRel(string $cl, string $el): string { return "eleves/$cl/$el.json"; }

function jeton(string $cl, string $el, int $pv, bool $vue = false): string {
  $exp = (int) round(microtime(true) * 1000) + ($vue ? 4 * 3600000 : JOURS_JETON * 86400000); $base = ($vue ? 'v1' : 'k1') . ".$cl.$el.$pv.$exp";
  return $base . '.' . signe($base);
}
/* Code secret de l’élève (un seul, pour la connexion et « Mes bilans », 23/11/2026) : haché avec le secret du serveur.
   Par défaut, le JJMM de la date de naissance envoyé par le Cahier de suivi (codes-bilans.json) ; l’élève peut le changer (bperso) ;
   « Code oublié » (prof/reinit-code) revient au code par défaut. Ancien code (pin, password_hash) encore accepté s’il existe. */
function hBilans(string $el, string $code): string { return hash_hmac('sha256', "bilans/$el/$code", secret()); }
function codeDefaut(string $el): string { return (string) (lireJ('codes-bilans.json', [])[$el] ?? ''); }
function codeBilansDe(?array $rec, string $el): string { return ($rec && (!empty($rec['bperso']) || !empty($rec['pin']))) ? 'perso' : (codeDefaut($el) !== '' ? 'cahier' : ''); }
function codeJuste(array $rec, string $cl, string $el, string $code): bool {
  if (!empty($rec['bperso'])) return hash_equals((string) $rec['bperso'], hBilans($el, $code));
  if (!empty($rec['pin'])) { $k = "$cl/$el"; return strpos((string) $rec['pin'], '$') === 0 ? password_verify(secret() . $k . $code, $rec['pin']) : hash_equals((string) $rec['pin'], hash('sha256', secret() . "e/$k" . $code)); }
  $d = codeDefaut($el); return $d !== '' && hash_equals($d, hBilans($el, $code));
}
/* Code secret faux : 5 essais, puis blocage. Le blocage double à chaque série de 5 essais faux (10, 20, 40 min, puis 1 h au plus),
   pour qu'un code de 4 chiffres ne puisse pas être trouvé en essayant toutes les dates de naissance (audit 07/12/2026).
   Remis à zéro à la première connexion réussie, ou par le professeur (« Code oublié »). */
function echecCode(array &$rec, float $now): void {
  $rec['essais'] = ($rec['essais'] ?? 0) + 1;
  if ($rec['essais'] >= 5) { $rec['blocs'] = (int) ($rec['blocs'] ?? 0) + 1; $rec['bloque'] = $now + min(3600000, 600000 * 2 ** min(6, $rec['blocs'] - 1)); $rec['essais'] = 0; }
}
const MSG_BLOQUE = 'Trop d’essais. Réessaie dans %d min ou demande à ton professeur.';
function lireJeton($t): ?array {
  /* k1 : jetons donnés après le code secret (23/11/2026) ; les jetons plus anciens, donnés sans code, ne servent plus */
  $p = explode('.', chaine($t)); if (count($p) !== 6 || ($p[0] !== 'k1' && $p[0] !== 'v1')) return null;
  $base = implode('.', array_slice($p, 0, 5));
  if (!hash_equals(signe($base), $p[5]) || (float) $p[4] < microtime(true) * 1000) return null;
  if ($p[0] === 'v1') $GLOBALS['VUE_ELEVE'] = recRel($p[1], $p[2]); /* vue élève : lecture seule */
  return ['cl' => $p[1], 'el' => $p[2], 'pv' => (int) $p[3]];
}
function etatPropre($e): array {
  $e = is_array($e) ? $e : [];
  return ['labo' => (isset($e['labo']) && is_array($e['labo'])) ? typerLabo($e['labo']) : new stdClass(), 'fc' => (isset($e['fc']) && is_array($e['fc'])) ? typerFc($e['fc']) : new stdClass()];
}
/* ---------- types des données envoyées par les élèves (audit 07/12/2026) ----------
   Une progression abimée ou trafiquée (un texte à la place d'un nombre, une liste à la place d'un objet…) faisait planter
   le tableau de bord de toute la classe. Les champs lus par les pages (nombres, dates, noms) sont remis au bon type,
   les entrées illisibles sont retirées ; tout le reste est gardé tel quel. Appliqué à l'arrivée et à la lecture. */
/* Les noms, identifiants et états envoyés par un élève ne peuvent pas contenir de balise : < > " ` sont retirés
   (un élève qui trafiquait sa progression pouvait faire exécuter du code dans l'espace professeur). Textes libres (t, q, txt) : gardés, échappés à l'affichage. */
const TEXTES_LIBRES = ['t', 'q', 'txt'];
function sur(string $s): string { return str_replace(['<', '>', '"', '`'], '', $s); }
function cleSure($k): bool { $k = (string) $k; return $k !== '' && strlen($k) <= 160 && !preg_match('/[<>"`\x00-\x1f]/', $k); }
function nbOk($v) { if (is_int($v) || (is_float($v) && is_finite($v))) return $v; if (is_string($v) && is_numeric($v) && strlen($v) < 30) return $v + 0; return null; }
function typer(array $o, array $nums, array $strs = [], array $bools = []): array {
  foreach ($nums as $k) if (isset($o[$k])) { $v = nbOk($o[$k]); if ($v === null) unset($o[$k]); else $o[$k] = $v; }
  foreach ($strs as $k) if (isset($o[$k])) {
    if (!is_string($o[$k])) { if (is_int($o[$k]) || is_float($o[$k])) $o[$k] = (string) $o[$k]; else { unset($o[$k]); continue; } }
    if (!in_array($k, TEXTES_LIBRES, true)) $o[$k] = sur($o[$k]);
  }
  foreach ($bools as $k) if (isset($o[$k]) && !is_bool($o[$k])) $o[$k] = !empty($o[$k]);
  return $o;
}
/* objet { clé: entrée } : chaque entrée doit être un objet (sinon retirée), puis $f la remet en forme */
function typerCarte($m, callable $f) {
  if (!is_array($m) || !$m) return new stdClass(); /* toujours un objet {} : une liste [] vide faisait perdre les diagnostics et le temps des parcours (07/12/2026) */
  $r = []; foreach (objA($m) as $k => $v) if (is_array($v) && cleSure($k)) $r[$k] = $f(objA($v));
  return $r ?: new stdClass();
}
function typerNombres($m) { if (!is_array($m) || !$m) return new stdClass(); $r = []; foreach (objA($m) as $k => $v) { $x = nbOk($v); if ($x !== null && cleSure($k)) $r[$k] = $x; } return $r ?: new stdClass(); }
function typerNiv(array $o): array { if (isset($o['niv'])) { if (is_array($o['niv'])) $o['niv'] = array_values(array_map('sur', array_filter($o['niv'], 'is_string'))); else unset($o['niv']); } return $o; }
function typerDoms($d) { $r = []; foreach (objA($d) as $k => $v) { if (!cleSure($k)) continue; if (is_string($v)) $r[$k] = sur($v); elseif (is_array($v)) { $x = typer(objA($v), ['ok', 'n'], ['status', 'label'], ['avance']);
  foreach (['decks', 'defi'] as $q) if (isset($x[$q])) $x[$q] = typerListe($x[$q], fn($y) => typer($y, [], ['id', 'nom'])); $r[$k] = $x; } } return $r ?: new stdClass(); }
function typerListe($l, callable $f): array { $r = []; foreach (is_array($l) ? array_values($l) : [] as $v) if (is_array($v)) $r[] = $f(objA($v)); return $r; }
function typerFc(array $fc): array {
  if (array_key_exists('res', $fc)) $fc['res'] = typerCarte($fc['res'], function ($s) {
    return typerNiv(typer($s, ['ok', 'n', 'sec', 'tot', 'val', 'nb', 'best'], ['date', 'mode', 'nom'])); });
  if (array_key_exists('test', $fc)) {
    if (!is_array($fc['test'])) unset($fc['test']);
    else { $t = typer(objA($fc['test']), [], ['date', 'cls']);
      if (isset($t['doms'])) $t['doms'] = typerDoms($t['doms']);
      $fc['test'] = $t; }
  }
  return $fc;
}
function typerLabo(array $l): array {
  if (array_key_exists('ceintures', $l)) $l['ceintures'] = typerCarte($l['ceintures'], function ($s) {
    $s = typer($s, ['score', 'total'], ['etat', 'date', 'valide', 'code', 'nom']);
    if (isset($s['hist'])) $s['hist'] = typerListe($s['hist'], fn($h) => typer($h, ['sc', 'n', 'r'], ['d']));
    return $s; });
  if (array_key_exists('parcours', $l)) {
    $p = is_array($l['parcours']) ? objA($l['parcours']) : [];
    if (array_key_exists('prog', $p)) $p['prog'] = typerCarte($p['prog'], fn($s) => typer($s, ['score', 'total'], ['date', 'serie', 'defi'], ['done']));
    foreach (['diag', 'sortie'] as $k) if (array_key_exists($k, $p)) $p[$k] = typerCarte($p[$k], function ($s) { $s = typer($s, ['score', 'total', 'ok', 'n'], ['date']);
      if (isset($s['ver'])) $s['ver'] = is_array($s['ver']) ? array_map(fn($v) => max(0, min(20, (int)$v)), array_values($s['ver'])) : []; return $s; });
    if (array_key_exists('err', $p)) $p['err'] = typerCarte($p['err'], fn($s) => typer($s, ['n'], ['d', 'ex']));
    if (array_key_exists('textes', $p)) $p['textes'] = typerCarte($p['textes'], function ($s) { $s = typer($s, ['ia'], ['t', 'q', 'd', 'ts']); if (isset($s['c'])) { $s['c'] = array_values(array_unique(array_filter(array_map('intval', is_array($s['c']) ? array_slice($s['c'], 0, 20) : []), fn($i) => $i >= 0 && $i < 20))); } return $s; });
    foreach (['chrono', 'temps'] as $k) if (array_key_exists($k, $p)) $p[$k] = typerNombres($p[$k]);
    if (array_key_exists('diagH', $p)) $p['diagH'] = typerListe($p['diagH'], fn($h) => typer($h, ['ok', 'n'], ['pid', 'k', 'date']));
    if (array_key_exists('gestes', $p)) $p['gestes'] = typerCarte($p['gestes'], fn($s) => typer($s, ['score', 'total'], ['date'])); /* atelier d’ouverture (15/12/2026) */
    if (array_key_exists('encours', $p)) $p['encours'] = typerCarte($p['encours'], function ($e) { /* progression en cours (07/12/2026) */
      $e = typer($e, ['ts', 'fin']);
      if (isset($e['r'])) $e['r'] = is_array($e['r']) ? array_map(fn($v) => is_string($v) ? sur($v) : null, array_values($e['r'])) : [];
      if (isset($e['ver'])) $e['ver'] = is_array($e['ver']) ? array_map(fn($v) => max(0, min(20, (int)$v)), array_values($e['ver'])) : []; /* versions des questions du diagnostic */
      foreach (['s', 'a'] as $q) if (isset($e[$q])) { $m = [];
        foreach (objA(is_array($e[$q]) ? $e[$q] : []) as $t => $v) { if (!cleSure($t) || !is_array($v)) continue;
          if ($q === 's') { $x = []; foreach (objA($v) as $k => $b) if (cleSure($k) && is_bool($b)) $x[$k] = $b; $m[$t] = $x ?: new stdClass(); }
          else $m[$t] = array_values(array_filter(array_map(fn($k) => is_string($k) && cleSure($k) ? $k : null, array_values($v)))); }
        $e[$q] = $m ?: new stdClass(); }
      return array_intersect_key($e, array_flip(['ts', 'fin', 'r', 'ver', 's', 'a'])); });
    if (array_key_exists('last', $p) && !is_string($p['last']) && $p['last'] !== null) unset($p['last']); elseif (is_string($p['last'] ?? null)) $p['last'] = sur($p['last']);
    $l['parcours'] = $p ?: new stdClass();
  }
  foreach (['exercices', 'lecons'] as $k) if (array_key_exists($k, $l)) $l[$k] = typerCarte($l[$k], fn($s) => typer($s, ['ok', 'n', 'score', 'total', 'sec'], ['date', 'niveau'], ['done']));
  if (array_key_exists('tempsC', $l)) $l['tempsC'] = typerNombres($l['tempsC']);
  if (array_key_exists('calli', $l) && !is_array($l['calli'])) unset($l['calli']);
  if (array_key_exists('mots', $l)) $l['mots'] = typerMots($l['mots']);
  if (array_key_exists('revisions', $l)) $l['revisions'] = typerRevisions($l['revisions']);
  if (array_key_exists('fluence', $l)) $l['fluence'] = typerFluence($l['fluence']);
  if (array_key_exists('reecriture', $l)) $l['reecriture'] = typerReecriture($l['reecriture']);
  return $l;
}
/* « Les révisions de la semaine » (16/12/2026, revisions.js) : boite de chaque notion et séance de chaque semaine */
function typerRevisions($r): array {
  $r = is_array($r) ? objA($r) : [];
  return ['n' => typerCarte($r['n'] ?? [], fn($x) => array_intersect_key(typer($x, ['b', 'ts'], ['d']), array_flip(['b', 'd', 'ts']))),
          's' => typerCarte($r['s'] ?? [], fn($x) => array_intersect_key(typer($x, ['ts', 'fin', 'ok', 'n', 'sec'], ['faible', 'res']), array_flip(['ts', 'fin', 'ok', 'n', 'sec', 'faible', 'res'])))];
}
/* atelier de fluence (16/12/2026, fluence.js) : lectures d’une minute { ts, d, tx: texte, m: mode, l: mots lus, e: erreurs, p?: prosodie } */
function typerFluence($f): array {
  $f = is_array($f) ? objA($f) : [];
  return ['h' => array_slice(typerListe($f['h'] ?? [], function ($x) { $x = typer($x, ['ts', 'l', 'e', 'p'], ['d', 'tx', 'm']);
    return array_intersect_key($x, array_flip(['ts', 'd', 'tx', 'm', 'l', 'e', 'p'])); }), -60)];
}
/* atelier de réécriture (23/12/2026, reecriture.js) : { ts, d, tx: passage, m: mode, s: points, n: formes, e: erreurs de copie, t: texte de l’élève (12 derniers) } */
function typerReecriture($f): array {
  $f = is_array($f) ? objA($f) : [];
  $h = array_slice(typerListe($f['h'] ?? [], function ($x) { $x = typer($x, ['ts', 's', 'n', 'e'], ['d', 'tx', 'm', 't']); if (isset($x['t'])) $x['t'] = mb_substr($x['t'], 0, 1500);
    return array_intersect_key($x, array_flip(['ts', 'd', 'tx', 'm', 's', 'n', 'e', 't'])); }), -40);
  for ($i = 0; $i < count($h) - 12; $i++) unset($h[$i]['t']);
  return ['h' => $h];
}
/* « Les mots nouveaux » (/mots/, Augustin 10/12/2026) : passages par jour, état de chaque mot, dernières révisions */
function typerMots($m): array {
  $m = is_array($m) ? objA($m) : []; $r = [];
  $r['vis'] = typerNombres($m['vis'] ?? []);
  $r['m'] = typerCarte($m['m'] ?? [], function ($x) { $x = typer($x, ['ts'], ['s', 'd', 'mot', 'niv']); if (isset($x['mot'])) $x['mot'] = mb_substr($x['mot'], 0, 80); return array_intersect_key($x, array_flip(['s', 'd', 'ts', 'mot', 'niv'])); });
  $r['r'] = array_slice(typerListe($m['r'] ?? [], function ($x) { $x = typer($x, ['ts', 'ok', 'n', 'sec'], ['d', 'niv']);
    $x['ko'] = array_slice(array_values(array_map(fn($k) => mb_substr(sur($k), 0, 80), array_filter(is_array($x['ko'] ?? null) ? $x['ko'] : [], 'is_string'))), 0, 60);
    return array_intersect_key($x, array_flip(['ts', 'd', 'ok', 'n', 'sec', 'niv', 'ko'])); }), -60);
  return $r;
}
function etatPropreA($e): array { $p = etatPropre($e); return ['labo' => (array) $p['labo'], 'fc' => (array) $p['fc']]; }

/* ---------------------------- fusion (même logique que merge.js) ---------------------------- */
function objA($o): array { return (is_array($o) && ($o === [] || array_keys($o) !== range(0, count($o) - 1))) ? $o : []; }
function jourFr($d): int { return preg_match('/^(\d\d)\/(\d\d)\/(\d{4})$/', (string) $d, $m) ? (int) ($m[3] . $m[2] . $m[1]) : 0; }
function rangC($s): int { if (!$s) return 0; $e = $s['etat'] ?? ''; return $e === 'validee' ? 3 : ($e === 'reussie' ? 2 : 1); }
function plusRecent($s, $v): bool {
  $s = objA($s); $v = objA($v); $d = jourFr($s['date'] ?? '') - jourFr($v['date'] ?? ''); if ($d) return $d > 0;
  $n = (float) ($s['nb'] ?? 0) - (float) ($v['nb'] ?? 0); if ($n) return $n > 0; return (float) ($s['tot'] ?? 0) >= (float) ($v['tot'] ?? 0);
}
function fusion($A, $B): array {
  $A = objA($A); $B = objA($B);
  $la = objA($A['labo'] ?? []); $lb = objA($B['labo'] ?? []); $fa = objA($A['fc'] ?? []); $fb = objA($B['fc'] ?? []);
  $C = objA($la['ceintures'] ?? []);
  foreach (objA($lb['ceintures'] ?? []) as $id => $s) { $v = $C[$id] ?? null;
    $s = objA($s); $v = $v ? objA($v) : null;
    /* historique des essais notés (06/12/2026) : réunion des deux côtés, sans doublon */
    $H = []; foreach (array_merge(array_values((array) ($v['hist'] ?? [])), array_values((array) ($s['hist'] ?? []))) as $h) { $h = objA($h); $H[json_encode([$h['d'] ?? '', $h['sc'] ?? '', $h['n'] ?? '', $h['r'] ?? ''])] = $h; }
    if (!$v || rangC($s) > rangC($v) || (rangC($s) === rangC($v) && (float) ($s['score'] ?? 0) >= (float) ($v['score'] ?? 0))) $C[$id] = $s;
    if ($H) { usort($H, fn($a, $b) => jourFr($a['d'] ?? '') - jourFr($b['d'] ?? '')); $C[$id]['hist'] = array_slice(array_values($H), -40); } }
  $pa = objA($la['parcours'] ?? []); $pb = objA($lb['parcours'] ?? []);
  $P = objA($pa['prog'] ?? []);
  foreach (objA($pb['prog'] ?? []) as $k => $s) { $v = $P[$k] ?? null;
    if (!$v || (!empty($s['done']) && empty($v['done'])) || ((bool) ($s['done'] ?? false) === (bool) ($v['done'] ?? false) && (float) ($s['score'] ?? 0) >= (float) ($v['score'] ?? 0))) { $P[$k] = $s; $prisS = true; } else $prisS = false;
    /* défi de l'étape fait (17/12/2026) : gardé quel que soit le côté retenu, la date la plus ancienne */
    $dfs = array_values(array_filter([is_array($s) ? ($s['defi'] ?? null) : null, is_array($v) ? ($v['defi'] ?? null) : null], 'is_string'));
    if ($dfs && is_array($P[$k])) { usort($dfs, fn($x, $y) => strcmp(implode('', array_reverse(explode('/', $x))), implode('', array_reverse(explode('/', $y))))); $P[$k]['defi'] = $dfs[0]; }
    if (is_array($P[$k]) && !isset($P[$k]['reflexe'])) { $o = $prisS ? $v : $s; if (is_array($o) && is_array($o['reflexe'] ?? null)) $P[$k]['reflexe'] = $o['reflexe']; } }
  $labo = array_merge($la, $lb);
  $labo['ceintures'] = $C ?: new stdClass();
  /* « Mes bilans » (lot 6) : erreurs par type (compte le plus haut), historique des diagnostics (réunion), diagnostics de sortie */
  $E = objA($pa['err'] ?? []);
  foreach (objA($pb['err'] ?? []) as $t => $e) { $v = $E[$t] ?? null; if (!$v || (float) (objA($e)['n'] ?? 0) >= (float) (objA($v)['n'] ?? 0)) $E[$t] = $e; }
  $H = []; $vu = [];
  foreach (array_merge(is_array($pa['diagH'] ?? null) ? array_values($pa['diagH']) : [], is_array($pb['diagH'] ?? null) ? array_values($pb['diagH']) : []) as $h) {
    if (!is_array($h)) continue; $c = implode('|', [$h['pid'] ?? '', $h['k'] ?? '', $h['date'] ?? '', $h['ok'] ?? '']); if (isset($vu[$c])) continue; $vu[$c] = 1; $H[] = $h; }
  usort($H, fn($x, $y) => jourFr($x['date'] ?? '') <=> jourFr($y['date'] ?? ''));
  /* chronomètre des parcours (23/11/2026) : secondes par étape et par jour, le plus grand des deux */
  $maxi = function ($a, $b) { $r = objA($a); foreach (objA($b) as $k => $v) if (!isset($r[$k]) || (float) $r[$k] < (float) $v) $r[$k] = (float) $v; return $r ?: new stdClass(); };
  /* progression en cours (07/12/2026) : par clé, la plus récente ; plus de 30 jours : oubliée */
  $encours = function ($a, $b) { $r = []; $lim = (time() - 30 * 86400) * 1000;
    foreach ([objA($a), objA($b)] as $m) foreach ($m as $k => $v) { $t = (float) (is_array($v) ? ($v['ts'] ?? 0) : 0); if ($t > $lim && (!isset($r[$k]) || (float) ($r[$k]['ts'] ?? 0) <= $t)) $r[$k] = $v; }
    return $r ?: new stdClass(); };
  $labo['parcours'] = array_merge($pa, $pb, ['prog' => $P ?: new stdClass(), 'diag' => (array_merge(objA($pa['diag'] ?? []), objA($pb['diag'] ?? [])) ?: new stdClass()), 'sortie' => (array_merge(objA($pa['sortie'] ?? []), objA($pb['sortie'] ?? [])) ?: new stdClass()), 'err' => $E ?: new stdClass(), 'diagH' => array_slice($H, -30), 'chrono' => $maxi($pa['chrono'] ?? [], $pb['chrono'] ?? []), 'temps' => $maxi($pa['temps'] ?? [], $pb['temps'] ?? []), 'textes' => (array_merge(objA($pa['textes'] ?? []), objA($pb['textes'] ?? [])) ?: new stdClass()), 'last' => $pb['last'] ?? ($pa['last'] ?? null), 'encours' => $encours($pa['encours'] ?? [], $pb['encours'] ?? [])]);
  /* atelier d’ouverture « Les gestes du grammairien » (15/12/2026) : même réunion que merge.js gestes() */
  if (isset($pa['gestes']) || isset($pb['gestes'])) { $r = objA($pa['gestes'] ?? []);
    foreach (objA($pb['gestes'] ?? []) as $pid => $y) { $v = objA($r[$pid] ?? []); $y = objA($y);
      if (empty($v['date'])) { $r[$pid] = $y; continue; } if (empty($y['date'])) continue;
      $r[$pid] = array_merge($v, ['date' => jourFr($y['date']) < jourFr($v['date']) ? $y['date'] : $v['date'], 'score' => max((float) ($v['score'] ?? 0), (float) ($y['score'] ?? 0))]); }
    $labo['parcours']['gestes'] = $r ?: new stdClass(); }
  if (isset($la['tempsC']) || isset($lb['tempsC'])) $labo['tempsC'] = $maxi($la['tempsC'] ?? [], $lb['tempsC'] ?? []); /* chronomètre des ceintures (06/12/2026) */
  foreach (['exercices', 'lecons'] as $k) if (isset($la[$k]) || isset($lb[$k])) { $r = objA($la[$k] ?? []);
    foreach (objA($lb[$k] ?? []) as $i => $s) { $v = $r[$i] ?? null; if (!$v || !(!empty(objA($v)['done']) && empty(objA($s)['done']))) $r[$i] = $s; }
    $labo[$k] = $r ?: new stdClass(); }
  /* atelier de calligraphie (05/12/2026) : même réunion que merge.js calli() */
  if (isset($la['calli']) || isset($lb['calli'])) { $a = objA($la['calli'] ?? []); $b = objA($lb['calli'] ?? []);
    if (!$a || !$b) $labo['calli'] = ($a ?: $b) ?: new stdClass();
    else { $r = array_merge($a, $b); $r['c'] = array_merge(objA($a['c'] ?? []), objA($b['c'] ?? [])) ?: new stdClass();
      foreach (['d', 'f'] as $k) $r[$k] = array_merge(objA($b[$k] ?? []), objA($a[$k] ?? [])) ?: new stdClass();
      $r['rec'] = array_merge(objA($a['rec'] ?? []), objA($b['rec'] ?? []));
      foreach (['minute', 'phraseMax', 'sauts'] as $k) { $v = max((float) (objA($a['rec'] ?? [])[$k] ?? 0), (float) (objA($b['rec'] ?? [])[$k] ?? 0)); if ($v) $r['rec'][$k] = $v; }
      $r['rec'] = $r['rec'] ?: new stdClass();
      $x1 = $a['fini'] ?? ''; $x2 = $b['fini'] ?? ''; if ($x1 || $x2) $r['fini'] = $x1 && $x2 ? (jourFr($x1) <= jourFr($x2) ? $x1 : $x2) : ($x1 ?: $x2);
      $labo['calli'] = $r; } }
  /* atelier de fluence (16/12/2026) : même réunion que merge.js fluence() */
  if (isset($la['fluence']) || isset($lb['fluence'])) { $L = [];
    foreach ([objA($la['fluence'] ?? [])['h'] ?? [], objA($lb['fluence'] ?? [])['h'] ?? []] as $h) foreach (is_array($h) ? array_values($h) : [] as $x) if (is_array($x)) $L[(string) ($x['ts'] ?? '')] = $x;
    usort($L, fn($p, $q) => (float) ($p['ts'] ?? 0) <=> (float) ($q['ts'] ?? 0));
    $labo['fluence'] = ['h' => array_slice(array_values($L), -60)]; }
  /* atelier de réécriture (23/12/2026) : même réunion que merge.js reecriture() */
  if (isset($la['reecriture']) || isset($lb['reecriture'])) { $L = [];
    foreach ([objA($la['reecriture'] ?? [])['h'] ?? [], objA($lb['reecriture'] ?? [])['h'] ?? []] as $h) foreach (is_array($h) ? array_values($h) : [] as $x) if (is_array($x)) $L[(string) ($x['ts'] ?? '')] = $x;
    usort($L, fn($p, $q) => (float) ($p['ts'] ?? 0) <=> (float) ($q['ts'] ?? 0));
    $labo['reecriture'] = ['h' => array_slice(array_values($L), -40)]; }
  if (isset($la['mots']) || isset($lb['mots'])) $labo['mots'] = fusionMots($la['mots'] ?? [], $lb['mots'] ?? [], $maxi);
  /* révisions de la semaine (16/12/2026) : même réunion que merge.js revisions() */
  if (isset($la['revisions']) || isset($lb['revisions'])) { $a = objA($la['revisions'] ?? []); $b = objA($lb['revisions'] ?? []);
    $N = objA($a['n'] ?? []); foreach (objA($b['n'] ?? []) as $k => $x) { $v = $N[$k] ?? null; if (!$v || (float) (objA($x)['ts'] ?? 0) >= (float) (objA($v)['ts'] ?? 0)) $N[$k] = $x; }
    $Sm = objA($a['s'] ?? []); foreach (objA($b['s'] ?? []) as $k => $x) { $v = objA($Sm[$k] ?? []); $y = objA($x);
      $fv = !empty($v['fin']); $fy = !empty($y['fin']);
      if (!isset($Sm[$k]) || ($fy && !$fv) || ($fy === $fv && (float) (($y['fin'] ?? 0) ?: ($y['ts'] ?? 0)) >= (float) (($v['fin'] ?? 0) ?: ($v['ts'] ?? 0)))) $Sm[$k] = $x; }
    $labo['revisions'] = ['n' => $N ?: new stdClass(), 's' => $Sm ?: new stdClass()]; }
  $R = objA($fa['res'] ?? []);
  foreach (objA($fb['res'] ?? []) as $k => $s) { $v = $R[$k] ?? null; if (!$v || plusRecent($s, $v)) $R[$k] = $s; }
  $fc = array_merge($fa, $fb); $fc['res'] = $R ?: new stdClass();
  if (!empty($fa['test']) && (empty($fb['test']) || jourFr($fa['test']['date'] ?? '') > jourFr($fb['test']['date'] ?? ''))) $fc['test'] = $fa['test'];
  return ['labo' => $labo, 'fc' => $fc];
}

/* mots nouveaux : passages (le plus grand nombre par jour), état de chaque mot (le plus récent), révisions (réunion, sans doublon) — même logique que merge.js */
function fusionMots($a, $b, callable $maxi): array {
  $a = objA($a); $b = objA($b);
  $M = objA($a['m'] ?? []); foreach (objA($b['m'] ?? []) as $k => $x) { $v = $M[$k] ?? null; if (!$v || (float) (objA($x)['ts'] ?? 0) >= (float) (objA($v)['ts'] ?? 0)) $M[$k] = $x; }
  $L = []; foreach (array_merge(is_array($a['r'] ?? null) ? array_values($a['r']) : [], is_array($b['r'] ?? null) ? array_values($b['r']) : []) as $x) if (is_array($x)) $L[(string) ($x['ts'] ?? '')] = $x;
  usort($L, fn($p, $q) => (float) ($p['ts'] ?? 0) <=> (float) ($q['ts'] ?? 0));
  return ['vis' => $maxi($a['vis'] ?? [], $b['vis'] ?? []), 'm' => $M ?: new stdClass(), 'r' => array_slice(array_values($L), -60)];
}

/* ---------------------------- journal : ce qui a changé entre deux états ---------------------------- */
/* Résultats anciens envoyés d'un coup (Augustin, 14/12/2026 : 45 lignes d'Arcancia « à 12 h 06 », séries et étapes de plusieurs semaines) :
   quand le serveur ne les avait pas encore (progression faite sans être connecté, sur un autre navigateur…), un envoi les découvre tous
   et le journal les datait de l'heure de l'envoi. Un résultat daté d'un autre jour que celui de l'envoi prend sa propre date, sans heure
   (import = 1, comme les lignes reconstituées d'une sauvegarde) : il n'apparait plus comme du travail fait à cette minute. */
function reprisesDatees(array $evs): array {
  $auj = (new DateTimeImmutable('now', new DateTimeZone('Europe/Paris')))->format('d/m/Y');
  foreach ($evs as &$e) {
    $d = $e['date'] ?? null;
    if (($e['t'] ?? '') === 'visite' && preg_match('/^(\d{4})-(\d\d)-(\d\d)$/', (string) ($e['jour'] ?? ''), $m)) $d = "{$m[3]}/{$m[2]}/{$m[1]}";
    if (!is_string($d) || !preg_match('/^\d\d\/\d\d\/\d{4}$/', $d) || $d === $auj) continue;
    $e['ts'] = tsDeFr($d, $e['ts']); $e['import'] = 1;
  }
  unset($e);
  return $evs;
}
function differences(array $avant, array $apres, string $ts): array {
  $ev = [];
  $ra = objA(($avant['fc'] ?? [])['res'] ?? []); $rb = objA(($apres['fc'] ?? [])['res'] ?? []);
  foreach ($rb as $id => $s) {
    if (!is_array($s) || empty($s['n'])) continue; $v = $ra[$id] ?? null;
    $cle = fn($x) => is_array($x) ? json_encode([$x['date'] ?? '', $x['ok'] ?? 0, $x['n'] ?? 0, $x['nb'] ?? 0, $x['sec'] ?? null, $x['tot'] ?? null]) : '';
    if ($cle($v) === $cle($s)) continue;
    $e = ['ts' => $ts, 't' => 'serie', 'id' => (string) $id];
    foreach (['ok', 'n', 'date', 'sec', 'tot', 'mode', 'val', 'nb', 'best', 'nom', 'niv'] as $k) if (array_key_exists($k, $s)) $e[$k] = $s[$k];
    $ev[] = $e;
  }
  $ta = ($avant['fc'] ?? [])['test'] ?? null; $tb = ($apres['fc'] ?? [])['test'] ?? null;
  if (is_array($tb) && json_encode($tb) !== json_encode($ta)) {
    $doms = []; foreach (objA($tb['doms'] ?? []) as $k => $d) $doms[$k] = is_array($d) ? ($d['status'] ?? '') : '';
    $ev[] = ['ts' => $ts, 't' => 'test', 'date' => $tb['date'] ?? '', 'cls' => $tb['cls'] ?? '', 'doms' => $doms ?: new stdClass()];
  }
  $ca = objA(($avant['labo'] ?? [])['ceintures'] ?? []); $cb = objA(($apres['labo'] ?? [])['ceintures'] ?? []);
  foreach ($cb as $id => $s) {
    if (!is_array($s)) continue; $v = $ca[$id] ?? null;
    if ($v && rangC($v) === rangC($s) && ($v['score'] ?? null) === ($s['score'] ?? null) && ($v['date'] ?? '') === ($s['date'] ?? '')) continue;
    $e = ['ts' => $ts, 't' => 'ceinture', 'id' => (string) $id];
    foreach (['etat', 'score', 'total', 'date', 'valide', 'code'] as $k) if (array_key_exists($k, $s)) $e[$k] = $s[$k];
    $ev[] = $e;
  }
  $pa = objA((($avant['labo'] ?? [])['parcours'] ?? [])['prog'] ?? []); $pb = objA((($apres['labo'] ?? [])['parcours'] ?? [])['prog'] ?? []);
  /* doublons « étape terminée » (Augustin, 10/12/2026) : une étape n'est journalisée que si son résultat change (fin, score, date, aide, rappel, série),
     pas quand l'élève fait ensuite la série Réflexe (pr.reflexe) ou ouvre le défi (pr.ctl), ni quand seul l'ordre des clés change ;
     un nouveau meilleur score Réflexe donne une ligne à part (t = reflexe). */
  $sig = fn($s) => is_array($s) && array_diff_key($s, ['defi' => 1, 'ctl' => 1, 'reflexe' => 1]) ? json_encode([!empty($s['done']), $s['score'] ?? null, $s['total'] ?? null, $s['date'] ?? null, $s['aide'] ?? null, $s['rappel'] ?? null, $s['serie'] ?? null]) : null;
  foreach ($pb as $k => $s) { if (!is_array($s)) continue; $v = $pa[$k] ?? null;
    if ($sig($s) !== $sig($v)) {
      $sec = objA((($apres['labo'] ?? [])['parcours'] ?? [])['chrono'] ?? [])[$k] ?? null;
      $ev[] = ['ts' => $ts, 't' => 'etape', 'id' => (string) $k, 'done' => !empty($s['done']), 'score' => $s['score'] ?? null, 'total' => $s['total'] ?? null] + (is_string($s['date'] ?? null) ? ['date' => $s['date']] : []) + ($sec ? ['sec' => (int) $sec] : []);
    }
    $rf = $s['reflexe'] ?? null;
    if (is_array($rf) && count($rf) >= 2 && is_numeric($rf[0]) && is_numeric($rf[1]) && json_encode($rf) !== json_encode(is_array($v) ? ($v['reflexe'] ?? null) : null))
      $ev[] = ['ts' => $ts, 't' => 'reflexe', 'id' => (string) $k, 'ok' => (int) $rf[0], 'n' => 10, 'sec' => (int) $rf[1]];
  }
  $da = objA((($avant['labo'] ?? [])['parcours'] ?? [])['diag'] ?? []); $db = objA((($apres['labo'] ?? [])['parcours'] ?? [])['diag'] ?? []);
  foreach ($db as $k => $s) if (json_encode($s) !== json_encode($da[$k] ?? null)) $ev[] = ['ts' => $ts, 't' => 'diagnostic', 'id' => (string) $k, 'date' => is_array($s) ? ($s['date'] ?? '') : ''];
  /* lot C (29/11/2026) : explications écrites en défi (« J’explique »), 500 caractères au plus, lues par l’enseignant dans le journal */
  $xa = objA((($avant['labo'] ?? [])['parcours'] ?? [])['textes'] ?? []); $xb = objA((($apres['labo'] ?? [])['parcours'] ?? [])['textes'] ?? []);
  $sansC = fn($s) => is_array($s) ? array_diff_key($s, ['c' => 1]) : $s; /* cocher un critère n'est pas un nouvel envoi (09/12/2026) */
  foreach ($xb as $k => $s) if (is_array($s) && json_encode($sansC($s)) !== json_encode($sansC($xa[$k] ?? null))) $ev[] = ['ts' => $ts, 't' => 'explique', 'id' => (string) $k, 'txt' => mb_substr((string) ($s['t'] ?? ''), 0, 500), 'q' => mb_substr((string) ($s['q'] ?? ''), 0, 140)] + (!empty($s['ia']) ? ['ia' => (int) $s['ia']] : []); /* gamme qui semble venir de l'IA (15/12/2026) */
  /* mots nouveaux (10/12/2026) : un passage sur la page */
  $va = objA((($avant['labo'] ?? [])['mots'] ?? [])['vis'] ?? []); $vb = objA((($apres['labo'] ?? [])['mots'] ?? [])['vis'] ?? []);
  foreach ($vb as $k => $n) if (preg_match('/^\d{4}-\d\d-\d\d$/', (string) $k) && (float) $n > (float) ($va[$k] ?? 0)) $ev[] = ['ts' => $ts, 't' => 'visite', 'id' => 'mots', 'jour' => (string) $k, 'n' => (int) $n];
  /* exercices de grammaire et leçons à venir : { id: { date, ok, n, ... } } */
  foreach (['exercices' => 'exercice', 'lecons' => 'lecon'] as $col => $t) {
    $xa = objA(($avant['labo'] ?? [])[$col] ?? []); $xb = objA(($apres['labo'] ?? [])[$col] ?? []);
    foreach ($xb as $k => $s) if (is_array($s) && json_encode($s) !== json_encode($xa[$k] ?? null)) $ev[] = array_merge(['ts' => $ts, 't' => $t, 'id' => (string) $k], array_intersect_key($s, array_flip(['ok', 'n', 'score', 'total', 'date', 'sec', 'done', 'niveau'])));
  }
  return $ev;
}

/* ---------------------------- élèves ---------------------------- */
/* élèves dont le prénom correspond à l'identifiant tapé : d'abord le prénom entier, sinon son premier mot (« Yanis » pour « Yanis B. ») */
function candidats(string $id): array {
  $exacts = []; $debut = [];
  foreach (classes()['list'] as $c) foreach ($c['eleves'] as $e) {
    if (norm($e['prenom']) === $id) $exacts[] = [$c, $e];
    elseif (norm(preg_split('/\s+/u', trim((string) $e['prenom']))[0] ?? '') === $id) $debut[] = [$c, $e];
  }
  return $exacts ?: $debut;
}
/* ouvre la session d'un élève dont le code a été vérifié (ou qui crée son code à la première connexion) */
function ouvrirSession(array $c, array $e, string $pin, bool $nouveau): array {
  $cl = $c['id']; $el = $e['id'];
  return avecVerrou("$cl-$el", function () use ($cl, $el, $c, $e, $pin, $nouveau) {
    $rec = lireJ(recRel($cl, $el)) ?: ['etat' => ['labo' => new stdClass(), 'fc' => new stdClass()], 'cree' => maintenant(), 'pv' => 0];
    if (avecCode() && codeBilansDe($rec, $el) === '') {
      if (!$nouveau) repondre(['nouveau' => true, 'prenom' => $e['prenom']]);
      $rec = array_merge($rec, ['bperso' => hBilans($el, $pin), 'pv' => $rec['pv'] ?? 0]);
      ajouterJournal($cl, $el, [['ts' => maintenant(), 't' => 'code', 'quoi' => 'choisi par l’élève']]);
    }
    $rec['essais'] = 0; $rec['bloque'] = 0; unset($rec['blocs']); $rec['vu'] = maintenant(); ecrireJ(recRel($cl, $el), $rec);
    return ['jeton' => jeton($cl, $el, (int) ($rec['pv'] ?? 0)), 'etat' => etatPropre($rec['etat'] ?? []), 'prenom' => $e['prenom'], 'classe' => $c['nom'], 'cl' => $cl, 'el' => $el];
  });
}
function eleve(string $action, array $body): void {
  if (strpos($action, 'biblio-') === 0) biblioEleve($action, $body);
  if (strpos($action, 'poesie-') === 0) poesieEleve($action, $body);
  if ($action === 'critique-lj') critiqueEleve($action, $body);
  if (strpos($action, 'documents') === 0) docEleve($action, $body);
  if ($action === 'reglages') repondre(reglages());
  if ($action === 'classe') {
    $c = classeParCode($body['code'] ?? ''); if (!$c) erreur('Code de classe inconnu.', 404);
    $actifs = [];
    foreach (glob(chemin("eleves/{$c['id']}/*.json")) ?: [] as $f) { $r = json_decode((string) file_get_contents($f), true); $actifs[basename($f, '.json')] = codeBilansDe(is_array($r) ? $r : null, basename($f, '.json')) !== ''; }
    repondre(['id' => $c['id'], 'nom' => $c['nom'], 'code' => avecCode(), 'eleves' => array_map(fn($e) => ['id' => $e['id'], 'prenom' => $e['prenom'], 'actif' => avecCode() ? ($actifs[$e['id']] ?? (codeDefaut($e['id']) !== '')) : isset($actifs[$e['id']])], $c['eleves'])]);
  }
  /* Connexion par identifiant + code secret, sans code de classe (Augustin, 04/12/2026).
     L'identifiant est le prénom tel qu'il est écrit dans la liste de la classe (accents, majuscules, espaces et points ignorés ;
     « Yanis » suffit pour « Yanis B. » s'il n'y a pas d'autre Yanis exact). Deux élèves de classes différentes peuvent avoir le même
     prénom : c'est alors le code secret qui les départage. Si ce n'est pas possible (même code, ou un homonyme sans code),
     l'élève est invité à demander au professeur, qui rend les prénoms uniques dans « Classes et élèves » (une initiale, par exemple). */
  if ($action === 'connexion-id') {
    $id = norm($body['identifiant'] ?? ''); $pin = chaine($body['pin'] ?? '');
    if ($id === '' || strlen($id) > 60 || (avecCode() && !preg_match('/^\d{4}$/', $pin))) erreur('Demande incomplète.');
    $cands = candidats($id);
    if (!$cands) erreur('Cet identifiant n’est pas dans la liste. Tape ton prénom comme ton professeur l’a écrit, ou demande-lui.', 404);
    $homonymes = 'Plusieurs élèves ont cet identifiant. Demande à ton professeur de le rendre unique (il peut ajouter l’initiale de ton nom).';
    if (!avecCode()) { if (count($cands) > 1) erreur($homonymes, 409); [$c, $e] = $cands[0]; repondre(ouvrirSession($c, $e, '', false)); }
    $now = microtime(true) * 1000; $bons = []; $sans = []; $avec = []; $bloques = 0; $finBlocage = 0;
    foreach ($cands as [$c, $e]) {
      $rec = lireJ(recRel($c['id'], $e['id'])) ?: [];
      if (codeBilansDe($rec ?: null, $e['id']) === '') { $sans[] = [$c, $e]; continue; }
      if (($rec['bloque'] ?? 0) > $now) { $bloques++; $finBlocage = max($finBlocage, (float) $rec['bloque']); continue; }
      $avec[] = [$c, $e];
      if (codeJuste($rec, $c['id'], $e['id'], $pin)) $bons[] = [$c, $e];
    }
    if (count($bons) > 1) erreur($homonymes, 409);
    if (count($bons) === 1) { [$c, $e] = $bons[0]; repondre(ouvrirSession($c, $e, $pin, false)); }
    if (count($cands) === 1 && count($sans) === 1) { [$c, $e] = $sans[0]; repondre(ouvrirSession($c, $e, $pin, !empty($body['nouveau']))); }
    if ($sans && count($cands) > 1) erreur($homonymes, 409);
    foreach ($avec as [$c, $e]) avecVerrou("{$c['id']}-{$e['id']}", function () use ($c, $e, $now) {
      $rel = recRel($c['id'], $e['id']); $rec = lireJ($rel) ?: ['etat' => ['labo' => new stdClass(), 'fc' => new stdClass()], 'cree' => maintenant(), 'pv' => 0];
      echecCode($rec, $now);
      ecrireJ($rel, $rec);
    });
    if (!$avec && $bloques) erreur(sprintf(MSG_BLOQUE, ceil(($finBlocage - $now) / 60000)), 429);
    erreur('Identifiant ou code secret incorrect.', 403);
  }
  if ($action === 'connexion') {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $pin = chaine($body['pin'] ?? '');
    if (!okId($cl) || !okId($el) || (avecCode() && !preg_match('/^\d{4}$/', $pin))) erreur('Demande incomplète.');
    $c = classeParId($cl); $e = eleveDe($c, $el);
    if (!$e || empty($c['code']) || norm($c['code']) !== norm($body['code'] ?? '')) erreur('Élève inconnu.', 404);
    avecVerrou("$cl-$el", function () use ($cl, $el, $pin, $body, $c, $e) {
      $k = "$cl/$el"; $rec = lireJ(recRel($cl, $el)); $now = microtime(true) * 1000;
      if (!avecCode()) {
        $rec = $rec ?: ['etat' => ['labo' => new stdClass(), 'fc' => new stdClass()], 'cree' => maintenant(), 'pv' => 0];
      } elseif (codeBilansDe($rec, $el) === '') {
        if (empty($body['nouveau'])) repondre(['nouveau' => true]);
        $rec = $rec ?: ['etat' => ['labo' => new stdClass(), 'fc' => new stdClass()], 'cree' => maintenant()];
        $rec = array_merge($rec, ['bperso' => hBilans($el, $pin), 'pv' => $rec['pv'] ?? 0, 'essais' => 0, 'bloque' => 0]);
        ajouterJournal($cl, $el, [['ts' => maintenant(), 't' => 'code', 'quoi' => 'choisi par l’élève']]);
      } else {
        $rec = $rec ?: ['etat' => ['labo' => new stdClass(), 'fc' => new stdClass()], 'cree' => maintenant(), 'pv' => 0];
        if (($rec['bloque'] ?? 0) > $now) erreur(sprintf(MSG_BLOQUE, ceil(($rec['bloque'] - $now) / 60000)), 429);
        if (!codeJuste($rec, $cl, $el, $pin)) {
          echecCode($rec, $now);
          if (!empty($rec['etat']) || is_file(chemin(recRel($cl, $el)))) ecrireJ(recRel($cl, $el), $rec);
          erreur('Code secret incorrect.', 403);
        }
        $rec['essais'] = 0; $rec['bloque'] = 0; unset($rec['blocs']);
      }
      $rec['vu'] = maintenant(); ecrireJ(recRel($cl, $el), $rec);
      repondre(['jeton' => jeton($cl, $el, (int) ($rec['pv'] ?? 0)), 'etat' => etatPropre($rec['etat'] ?? []), 'prenom' => $e['prenom'], 'classe' => $c['nom']]);
    });
  }
  if ($action === 'charger' || $action === 'sauver' || $action === 'ceintures-statut' || $action === 'ceinture-debut' || $action === 'adapte-statut' || $action === 'journal' || $action === 'badges' || $action === 'badges-vus' || $action === 'comportement' || $action === 'travail' || $action === 'relecture' || $action === 'relecture-sauver' || $action === 'notes') {
    $j = lireJeton($body['jeton'] ?? ''); if (!$j) erreur('Session expirée : reconnecte-toi.', 401);
    avecVerrou("{$j['cl']}-{$j['el']}", function () use ($j, $action, $body) {
      $rec = lireJ(recRel($j['cl'], $j['el']));
      if (!$rec || (int) ($rec['pv'] ?? 0) !== $j['pv']) erreur('Session expirée : reconnecte-toi.', 401);
      if ($action === 'charger') { $g = (lireJ('cahier-badges.json', [])['eleves'] ?? [])[$j['el']]['graphie'] ?? null; repondre(['etat' => etatPropre($rec['etat'] ?? []), 'gammes' => gammesDe($rec), 'gammesMot' => gammesMotDe($rec), 'diagOK' => diagOKDe($rec), 'ceintRefus' => ceintRefusDe($rec)] + ($g === null ? [] : ['graphie' => (bool) $g])); }
      /* notification « Nouveau badge » (Augustin, 06/12/2026) : bvus = badges déjà montrés à l'élève (null = jamais : rien n'est annoncé la première fois) */
      if ($action === 'badges') repondre(badgesEleve($j['cl'], $j['el']) + ['vus' => isset($rec['bvus']) && is_array($rec['bvus']) ? $rec['bvus'] : null]);
      if ($action === 'badges-vus') {
        $ids = array_values(array_unique(array_filter(is_array($body['ids'] ?? null) ? $body['ids'] : [], fn($x) => is_string($x) && preg_match('/^[a-z]{1,2}:[A-Za-z0-9_-]{1,60}(#\d{1,4})?$/', $x))));
        $rec['bvus'] = array_slice($ids, 0, 500); ecrireJ(recRel($j['cl'], $j['el']), $rec); repondre(['ok' => true]);
      }
      if ($action === 'comportement') { $K = lireJ('cahier-comport.json', []); repondre(['comport' => $K['eleves'][$j['el']] ?? null, 'date' => $K['date'] ?? null]); }
      if ($action === 'travail') repondre(['plans' => plansEleve($j['cl'], $j['el'])]);
      /* « Mes notes » (Augustin, 17/12/2026) : de quoi recalculer chez l'élève les notes de l'espace professeur (serveur/notes.js),
         trimestre par trimestre : son travail, ses gammes validées, les fins de trimestre du Cahier et le barème du professeur */
      if ($action === 'notes') {
        $K = lireJ('cahier-comport.json', []); $E = is_array($K['eleves'] ?? null) ? $K['eleves'] : []; $c = classeParId($j['cl']) ?: [];
        $tr = $E[$j['el']]['trim'] ?? null;
        if (!is_array($tr) || empty($tr[0])) foreach (($c['eleves'] ?? []) as $e) { $t = $E[$e['id']]['trim'] ?? null; if (is_array($t) && !empty($t[0])) { $tr = $t; break; } }
        repondre(['etat' => etatPropre($rec['etat'] ?? []), 'gammes' => gammesDe($rec), 'trim' => is_array($tr) ? array_values($tr) : [], 'classe' => (string) ($c['nom'] ?? ''),
          'notes' => reglages()['notes'], 'maintenant' => maintenant()]);
      }
      /* « Mes erreurs » (06/12/2026) : fiche d'aide à la relecture */
      if ($action === 'relecture') repondre(['relec' => lireJ(relRel($j['cl'], $j['el'])), 'cat' => relecCatalogue()]);
      if ($action === 'relecture-sauver') { $n = relecPropre($body['relec'] ?? [], lireJ(relRel($j['cl'], $j['el'])), false); ecrireJ(relRel($j['cl'], $j['el']), $n); repondre(['relec' => $n]); }
      if ($action === 'journal') repondre(['journal' => array_slice(lireJournal($j['cl'], $j['el']), -500), 'bilans' => listeBilans($j['cl'], $j['el'])]);
      if ($action === 'adapte-statut') repondre(['ouvert' => isset(adaptes()["{$j['cl']}/{$j['el']}"])]);
      /* séances de ceintures (07/12/2026) : état de la séance pour cet élève, puis ticket au début d'un test compté */
      if ($action === 'ceintures-statut' || $action === 'ceinture-debut') {
        $g = reglages(); $fin = $g['ceintSeance'] ? seanceDe($j['cl'], $j['el']) : null;
        $c = classeParId($j['cl']); $niv = preg_match('/[3-6]/', (string) ($c['nom'] ?? ''), $m) ? $m[0] : '';
        $st = ['seance' => $g['ceintSeance'], 'ouvert' => !$g['ceintSeance'] || $fin !== null, 'fin' => $fin, 'ordre' => $g['ceintOrdre'], 'niv' => $niv, 'maintenant' => maintenant()];
        if ($action === 'ceintures-statut') repondre($st);
        $id = chaine($body['id'] ?? ''); if (!preg_match('/^[a-z]{1,20}-([3-6]-[a-z]{1,10}|expert)$/', $id)) erreur('Ceinture inconnue.');
        if (!$st['ouvert']) erreur('Le test n’est pas ouvert : ton professeur ouvre les ceintures en classe.', 403);
        $rec['ticketsC'] = array_filter(is_array($rec['ticketsC'] ?? null) ? $rec['ticketsC'] : [], fn($t) => is_string($t) && strtotime($t) > time());
        $rec['ticketsC'][$id] = isoDans(90 * 60); /* le temps de finir le test, même si la séance se ferme entretemps */
        ecrireJ(recRel($j['cl'], $j['el']), $rec); repondre($st + ['ticket' => true]);
      }
      $txt = json_encode($body['etat'] ?? new stdClass()); if (strlen((string) $txt) > MAX_ETAT) erreur('Progression trop volumineuse.', 413);
      /* progression d'un autre élève envoyée avec ce jeton (onglet resté ouvert sur un ordinateur partagé, 17/12/2026) : refusée */
      $cpt = (($body['etat'] ?? [])['labo'] ?? [])['_compte'] ?? null;
      if (is_string($cpt) && $cpt !== '' && $cpt !== "{$j['cl']}/{$j['el']}") {
        erreur('Cette progression appartient à un autre compte : recharge la page.', 409);
      }
      $avant = etatPropreA($rec['etat'] ?? []);
      $apres = fusion($avant, filtrerCeintures($rec, $avant, sansRefus($rec, etatPropreA($body['etat'] ?? []))));
      ajouterJournal($j['cl'], $j['el'], reprisesDatees(differences($avant, $apres, maintenant())));
      /* un nouveau diagnostic d'entrée referme l'autorisation donnée par le professeur (08/12/2026) */
      if (!empty($rec['diagOK']) && is_array($rec['diagOK'])) { $da = objA((($avant['labo'] ?? [])['parcours'] ?? [])['diag'] ?? []); $db = objA((($apres['labo'] ?? [])['parcours'] ?? [])['diag'] ?? []);
        foreach (array_keys($rec['diagOK']) as $pid) if (isset($db[$pid]) && json_encode($db[$pid]) !== json_encode($da[$pid] ?? null)) unset($rec['diagOK'][$pid]); }
      $rec['etat'] = $apres; $rec['maj'] = $rec['vu'] = maintenant();
      ecrireJ(recRel($j['cl'], $j['el']), $rec);
      repondre(['ok' => true, 'etat' => etatPropre($apres)]);
    });
  }
  /* changer son code secret (lien dans « Mes bilans ») : ancien code + nouveau */
  if ($action === 'changer-code') {
    $j = lireJeton($body['jeton'] ?? ''); if (!$j) erreur('Session expirée : reconnecte-toi.', 401);
    $ancien = chaine($body['ancien'] ?? ''); $code = chaine($body['code'] ?? '');
    if (!preg_match('/^\d{4}$/', $ancien) || !preg_match('/^\d{4}$/', $code)) erreur('Le code, c’est 4 chiffres.');
    avecVerrou("{$j['cl']}-{$j['el']}", function () use ($j, $ancien, $code) {
      $cl = $j['cl']; $el = $j['el']; $rec = lireJ(recRel($cl, $el)); $now = microtime(true) * 1000;
      if (!$rec || (int) ($rec['pv'] ?? 0) !== $j['pv']) erreur('Session expirée : reconnecte-toi.', 401);
      if (($rec['bloque'] ?? 0) > $now) erreur(sprintf(MSG_BLOQUE, ceil(($rec['bloque'] - $now) / 60000)), 429);
      if (codeBilansDe($rec, $el) !== '' && !codeJuste($rec, $cl, $el, $ancien)) {
        echecCode($rec, $now);
        ecrireJ(recRel($cl, $el), $rec); erreur('Ton code actuel n’est pas le bon.', 403);
      }
      $rec['bperso'] = hBilans($el, $code); unset($rec['pin']); $rec['essais'] = 0; $rec['bloque'] = 0;
      ajouterJournal($cl, $el, [['ts' => maintenant(), 't' => 'code', 'quoi' => 'changé par l’élève']]);
      ecrireJ(recRel($cl, $el), $rec); repondre(['ok' => true]);
    });
  }
  if ($action === 'bilan') {
    $c = classeParCode($body['code'] ?? ''); $e = ($c && okId($body['el'] ?? null)) ? eleveDe($c, $body['el']) : null;
    if (!$e) erreur('Élève inconnu.', 404);
    $b = $body['bilan'] ?? null;
    if (!is_array($b) || strlen((string) json_encode($b)) > MAX_BILAN) erreur('Bilan invalide.');
    $b = bilanPropre($b);
    $ts = (string) (int) round(microtime(true) * 1000);
    ecrireJ("bilans/{$c['id']}/{$e['id']}/$ts.json", ['recu' => maintenant(), 'bilan' => $b]);
    integrerBilan($c['id'], $e['id'], $b, maintenant(), [['ts' => maintenant(), 't' => 'bilan', 'cle' => $ts, 'lots' => count($b['lots'] ?? [])], ['ts' => maintenant(), 't' => 'bilan-integre', 'cle' => $ts, 'import' => 1]]);
    $fs = glob(chemin("bilans/{$c['id']}/{$e['id']}/*.json")) ?: []; sort($fs);
    foreach (array_slice($fs, 0, max(0, count($fs) - BILANS_PAR_ELEVE)) as $f) @unlink($f);
    repondre(['ok' => true, 'prenom' => $e['prenom'], 'classe' => $c['nom']]);
  }
  erreur('Action inconnue.', 404);
}
/* ---------- « Mes erreurs » : fiche d'aide à la relecture (Augustin, 06/12/2026) ----------
   relecture/<classe>/<élève>.json, à part de la progression (le professeur peut l'écrire avant la première connexion de l'élève).
   { choix, items {id: e élève | l proposé par le Labo | p professeur}, perso {p1: libellé}, ctrl [{id, nom, date, de}], res {item: {contrôle: 1|2|3}} }
   L'élève ne retire ni les items ni les contrôles ajoutés par le professeur. */
function relRel(string $cl, string $el): string { return "relecture/$cl/$el.json"; }
function relecVide(): array { return ['choix' => false, 'items' => new stdClass(), 'perso' => new stdClass(), 'ctrl' => [], 'res' => new stdClass()]; }
function relecPropre($r, $avant, bool $prof): array {
  $r = is_array($r) ? $r : []; $avant = is_array($avant) ? $avant : [];
  $txt = fn($s, int $n) => mb_substr(trim((string) preg_replace('/[ \t\r\n]+/', ' ', strip_tags((string) $s))), 0, $n);
  $perso = [];
  if ($prof) { foreach (objA($r['perso'] ?? []) as $id => $lib) { $l = $txt($lib, 120); if (preg_match('/^p\d{1,3}$/', (string) $id) && $l !== '') $perso[(string) $id] = $l; } }
  else $perso = objA($avant['perso'] ?? []);
  $items = [];
  foreach (objA($r['items'] ?? []) as $id => $v) {
    $id = (string) $id; if (!preg_match('/^[a-z0-9-]{1,30}$/', $id) || (preg_match('/^p\d+$/', $id) && !isset($perso[$id]))) continue;
    $v = in_array($v, ['e', 'l', 'p'], true) ? $v : 'e';
    if (!$prof && $v === 'p' && (objA($avant['items'] ?? [])[$id] ?? '') !== 'p') $v = 'e';
    $items[$id] = $v;
  }
  if (!$prof) foreach (objA($avant['items'] ?? []) as $id => $v) if ($v === 'p') $items[$id] = 'p';
  $items = array_slice($items, 0, 40, true);
  $ctrl = []; $ids = [];
  $avC = []; foreach ((is_array($avant['ctrl'] ?? null) ? $avant['ctrl'] : []) as $c) if (is_array($c) && isset($c['id'])) $avC[(string) $c['id']] = $c;
  foreach ((is_array($r['ctrl'] ?? null) ? $r['ctrl'] : []) as $c) {
    if (!is_array($c)) continue;
    $id = (string) ($c['id'] ?? ''); $nom = $txt($c['nom'] ?? '', 60); $d = (string) ($c['date'] ?? '');
    if (!preg_match('/^c[a-z0-9]{1,16}$/', $id) || $nom === '' || !preg_match('/^\d{4}-\d\d-\d\d$/', $d) || isset($ids[$id])) continue;
    $de = ($c['de'] ?? '') === 'p' ? 'p' : 'e'; if (!$prof && $de === 'p' && (($avC[$id]['de'] ?? '') !== 'p')) $de = 'e';
    $ids[$id] = 1; $ctrl[] = ['id' => $id, 'nom' => $nom, 'date' => $d, 'de' => $de];
  }
  if (!$prof) foreach ($avC as $id => $c) if (($c['de'] ?? '') === 'p' && !isset($ids[$id])) { $ids[$id] = 1; $ctrl[] = $c; }
  usort($ctrl, fn($a, $b) => strcmp($a['date'], $b['date'])); $ctrl = array_slice($ctrl, -40);
  $res = [];
  foreach (objA($r['res'] ?? []) as $id => $m) { if (!isset($items[(string) $id])) continue; foreach (objA($m) as $c => $v) if (isset($ids[(string) $c]) && in_array((int) $v, [1, 2, 3], true)) $res[(string) $id][(string) $c] = (int) $v; }
  return ['choix' => true, 'items' => $items ?: new stdClass(), 'perso' => $perso ?: new stdClass(), 'ctrl' => $ctrl, 'res' => $res ?: new stdClass(), 'maj' => maintenant(), 'par' => $prof ? 'prof' : 'eleve'];
}
/* items de la liste modifiés par le professeur (Réglages, 06/12/2026) : relecture-items.json */
function relecCatalogue(): array { $c = lireJ('relecture-items.json', []); return is_array($c) ? $c : []; }
function relecCataloguePropre($c): array {
  $c = is_array($c) ? $c : []; $txt = fn($s, int $n) => mb_substr(trim((string) preg_replace('/[ \t\r\n]+/', ' ', strip_tags((string) $s))), 0, $n);
  $mod = []; foreach (objA($c['mod'] ?? []) as $id => $m) { if (!preg_match('/^[a-z0-9-]{1,30}$/', (string) $id) || !is_array($m)) continue; $x = [];
    foreach (['lib' => 160, 'aide' => 300, 'ex' => 300] as $k => $n) if (isset($m[$k]) && is_string($m[$k])) { $t = $txt($m[$k], $n); if ($k !== 'lib' || $t !== '') $x[$k] = $t; }
    if ($x) $mod[(string) $id] = $x; if (count($mod) >= 200) break; }
  $aj = []; $vus = [];
  foreach ((is_array($c['ajouts'] ?? null) ? $c['ajouts'] : []) as $a) { if (!is_array($a)) continue; $id = (string) ($a['id'] ?? ''); $lib = $txt($a['lib'] ?? '', 160);
    if (!preg_match('/^a\d{1,3}$/', $id) || isset($vus[$id]) || $lib === '' || !in_array($a['g'] ?? '', ['phr', 'tps', 'acc', 'hom', 'mot', 'cop'], true)) continue;
    $vus[$id] = 1; $aj[] = ['id' => $id, 'g' => $a['g'], 'lib' => $lib, 'aide' => $txt($a['aide'] ?? '', 300), 'ex' => $txt($a['ex'] ?? '', 300)]; if (count($aj) >= 60) break; }
  $cache = array_values(array_unique(array_filter(is_array($c['cache'] ?? null) ? $c['cache'] : [], fn($x) => is_string($x) && preg_match('/^[a-z0-9-]{1,30}$/', $x))));
  return ['mod' => $mod ?: new stdClass(), 'cache' => array_slice($cache, 0, 200), 'ajouts' => $aj, 'maj' => maintenant()];
}
/* un contrôle ajouté pour toute la classe (même identifiant pour tous) ; rien n'est ajouté à qui a déjà ce nom à cette date */
function relecControleClasse(string $cl, string $nom, string $date): int {
  $c = classeParId($cl); if (!$c) erreur('Classe inconnue.', 404);
  $id = 'c' . base_convert((string) (int) (microtime(true) * 1000), 10, 36); $n = 0;
  foreach ($c['eleves'] as $e) { if (!okId($e['id'] ?? null)) continue; $el = $e['id'];
    avecVerrou("$cl-$el", function () use ($cl, $el, $nom, $date, $id, &$n) {
      $a = lireJ(relRel($cl, $el)); $a = is_array($a) ? $a : relecVide(); $a['ctrl'] = is_array($a['ctrl'] ?? null) ? $a['ctrl'] : [];
      foreach ($a['ctrl'] as $x) if (($x['nom'] ?? '') === $nom && ($x['date'] ?? '') === $date) return;
      $a['ctrl'][] = ['id' => $id, 'nom' => $nom, 'date' => $date, 'de' => 'p'];
      usort($a['ctrl'], fn($p, $q) => strcmp((string) ($p['date'] ?? ''), (string) ($q['date'] ?? '')));
      foreach (['items', 'perso', 'res'] as $k) if (empty($a[$k])) $a[$k] = new stdClass();
      ecrireJ(relRel($cl, $el), $a); $n++;
    });
  }
  return $n;
}
function listeBilans(string $cl, string $el): array {
  $out = [];
  foreach (glob(chemin("bilans/$cl/$el/*.json")) ?: [] as $f) { $r = json_decode((string) file_get_contents($f), true); if (is_array($r)) $out[] = ['cle' => "b/$cl/$el/" . basename($f, '.json'), 'el' => $el, 'recu' => is_string($r['recu'] ?? null) ? $r['recu'] : '', 'bilan' => is_array($r['bilan'] ?? null) ? bilanPropre($r['bilan']) : null]; }
  return $out;
}

/* ---------------------------- professeur ---------------------------- */
/* ---------------------------- lot D2 (29/11/2026) : plan de travail assigné par le professeur ----------------------------
   plans.json : { classe: [ { id, pid, sid, ch (bases|commun|defi), el: [élèves], date } ] }. L'élève voit les siens en tête de l'accueil. */
function plans(): array { $p = lireJ('plans.json', []); return is_array($p) ? $p : []; }
function plansClasse(string $cl): array { $p = plans(); return array_values(is_array($p[$cl] ?? null) ? $p[$cl] : []); }
function plansEleve(string $cl, string $el): array {
  return array_values(array_map(fn($x) => array_intersect_key($x, array_flip(['id', 'pid', 'sid', 'ch', 'date'])), array_filter(plansClasse($cl), fn($x) => in_array($el, $x['el'] ?? [], true))));
}
/* Gamme d'écriture validée par le professeur (Augustin, 07/12/2026) : plume sur l'étape, badge, bonus de +0,5 sur la note Parcours (au plus +2 par période).
   Gardée dans la fiche de l'élève, hors de son état synchronisé : $r['gammes'] = { "pid:étape:w0": "jj/mm/aaaa" }. */
function diagOKDe($r) { $g = is_array($r['diagOK'] ?? null) ? $r['diagOK'] : []; return $g ?: new stdClass(); }
/* écrits des défis (22/12/2026) : mot, correction et avis sur les critères comme pour une gamme, sous la clé du texte « pid:étape:dN-M » */
function okEcrit(string $id): bool { return (bool) preg_match('/^n[a-z0-9]{1,6}:[A-Za-z0-9-]{1,12}:(w\d{1,2}|d\d{1,2}-\d{1,2})$/', $id); }
function gammesDe($r) { $g = is_array($r['gammes'] ?? null) ? $r['gammes'] : []; return $g ?: new stdClass(); }
/* mot du professeur sur une gamme (08/12/2026) : $r['gammesMot'] = { "pid:étape:w0": { t: texte, d: "jj/mm/aaaa", r: 1 si à reprendre } } */
function gammesMotDe($r) { $g = is_array($r['gammesMot'] ?? null) ? $r['gammesMot'] : []; return $g ?: new stdClass(); }
function prof(string $action, array $body): void {
  if (strpos($action, 'biblio') === 0) biblioProf($action, $body);
  if (strpos($action, 'poesie-') === 0) poesieProf($action, $body);
  if ($action === 'critique-lj') critiqueProf($action, $body);
  /* fiches de l'Aide avec les réponses (« Je vérifie », exercices) : réservées à l'enseignant (23/12/2026) ;
     fiches-completes.json est déchiffré à la publication (.htaccess interdit de le lire directement) */
  if ($action === 'fiches-completes') {
    $T = json_decode((string) @file_get_contents(__DIR__ . '/fiches-completes.json'), true);
    if (!is_array($T)) erreur('Les fiches complètes ne sont pas installées sur ce serveur.', 503);
    repondre(['fiches' => $T]);
  }
  if (strpos($action, 'documents') === 0) docProf($action, $body);
  /* autoriser un élève à refaire le diagnostic d'entrée d'un parcours (08/12/2026) ; retirer = annuler */
  if ($action === 'diag-refaire') {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $pid = chaine($body['pid'] ?? ''); if (!okId($cl) || !okId($el)) erreur('Élève inconnu.');
    if (!preg_match('/^n[a-z0-9]{1,6}$/', $pid)) erreur('Parcours inconnu.');
    avecVerrou("$cl-$el", function () use ($cl, $el, $pid, $body) {
      $r = lireJ(recRel($cl, $el)); if (!$r) erreur('Élève sans progression.', 404);
      $g = is_array($r['diagOK'] ?? null) ? $r['diagOK'] : [];
      if (!empty($body['retirer'])) unset($g[$pid]); else $g[$pid] = maintenant();
      $r['diagOK'] = $g; if (!$g) unset($r['diagOK']); ecrireJ(recRel($cl, $el), $r);
      repondre(['ok' => true, 'diagOK' => diagOKDe($r)]);
    });
  }
  if ($action === 'mot-gamme') {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $id = chaine($body['id'] ?? ''); if (!okId($cl) || !okId($el)) erreur('Élève inconnu.');
    if (!okEcrit($id)) erreur('Gamme inconnue.');
    $t = trim(mb_substr(chaine($body['t'] ?? ''), 0, 1000)); $rep = !empty($body['reprendre']);
    avecVerrou("$cl-$el", function () use ($cl, $el, $id, $t, $rep) {
      $r = lireJ(recRel($cl, $el)); if (!$r) erreur('Élève sans progression.', 404);
      $g = is_array($r['gammesMot'] ?? null) ? $r['gammesMot'] : [];
      $k = array_intersect_key(is_array($g[$id] ?? null) ? $g[$id] : [], ['k' => 1, 'c' => 1, 'o' => 1, 'l' => 1, 'p' => 1, 'v' => 1]); /* l'avis sur les critères et la correction restent (09/12/2026) ; écrits de défi : lu, piège, vérification (22/12/2026) */
      if ($t === '' && !$rep) { if ($k) $g[$id] = $k; else unset($g[$id]); } else $g[$id] = ['t' => $t, 'd' => date('d/m/Y'), 'ts' => maintenant()] + ($rep ? ['r' => 1] : []) + $k;
      $r['gammesMot'] = $g; if (!$g) unset($r['gammesMot']); ecrireJ(recRel($cl, $el), $r);
      ajouterJournal($cl, $el, [['ts' => maintenant(), 't' => 'gamme-mot', 'id' => $id, 'txt' => mb_substr($t, 0, 500), 'ok' => !$rep]]);
      repondre(['ok' => true, 'gammesMot' => gammesMotDe($r)]);
    });
  }
  if ($action === 'corr-gamme') { /* mode révision : texte corrigé par le professeur (c) et texte de l'élève qu'il a corrigé (o) ; c vide = effacer (09/12/2026) */
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $id = chaine($body['id'] ?? ''); if (!okId($cl) || !okId($el)) erreur('Élève inconnu.');
    if (!okEcrit($id)) erreur('Gamme inconnue.');
    $c = mb_substr(str_replace("\r", '', chaine($body['c'] ?? '')), 0, 1000); $o = mb_substr(str_replace("\r", '', chaine($body['o'] ?? '')), 0, 1000);
    avecVerrou("$cl-$el", function () use ($cl, $el, $id, $c, $o) {
      $r = lireJ(recRel($cl, $el)); if (!$r) erreur('Élève sans progression.', 404);
      $g = is_array($r['gammesMot'] ?? null) ? $r['gammesMot'] : []; $x = is_array($g[$id] ?? null) ? $g[$id] : [];
      unset($x['c'], $x['o']); if (trim($c) !== '') $x += ['c' => $c, 'o' => $o];
      if ($x) $g[$id] = $x; else unset($g[$id]);
      $r['gammesMot'] = $g; if (!$g) unset($r['gammesMot']); ecrireJ(recRel($cl, $el), $r);
      ajouterJournal($cl, $el, [['ts' => maintenant(), 't' => 'gamme-corr', 'id' => $id, 'ok' => trim($c) !== '' ? 1 : 0]]);
      repondre(['ok' => true, 'gammesMot' => gammesMotDe($r)]);
    });
  }
  if ($action === 'crit-gamme') { /* avis du professeur sur les critères de relecture d'une gamme : k = numéros des critères qu'il valide (09/12/2026) */
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $id = chaine($body['id'] ?? ''); if (!okId($cl) || !okId($el)) erreur('Élève inconnu.');
    if (!okEcrit($id)) erreur('Gamme inconnue.');
    $K = array_values(array_unique(array_filter(array_map('intval', is_array($body['k'] ?? null) ? array_slice($body['k'], 0, 20) : []), fn($i) => $i >= 0 && $i < 20))); sort($K);
    avecVerrou("$cl-$el", function () use ($cl, $el, $id, $K) {
      $r = lireJ(recRel($cl, $el)); if (!$r) erreur('Élève sans progression.', 404);
      $g = is_array($r['gammesMot'] ?? null) ? $r['gammesMot'] : [];
      $g[$id] = array_merge(is_array($g[$id] ?? null) ? $g[$id] : [], ['k' => $K]);
      $r['gammesMot'] = $g; ecrireJ(recRel($cl, $el), $r);
      repondre(['ok' => true, 'gammesMot' => gammesMotDe($r)]);
    });
  }
  /* écrit d'un défi (22/12/2026) : lu par le professeur (l = date), piège proposé à la classe (p = 1),
     réécriture que l'élève dit juste : vérifiée juste (v = 1) ou fausse (v = 0) ; val vide = retirer */
  if ($action === 'ecrit-etat') {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $id = chaine($body['id'] ?? ''); if (!okId($cl) || !okId($el)) erreur('Élève inconnu.');
    if (!preg_match('/^n[a-z0-9]{1,6}:[A-Za-z0-9-]{1,12}:d\d{1,2}-\d{1,2}$/', $id)) erreur('Écrit inconnu.');
    $ch = chaine($body['champ'] ?? ''); if (!in_array($ch, ['l', 'p', 'v'], true)) erreur('Action inconnue.');
    $val = $body['val'] ?? null; $on = $val !== null && $val !== '' && $val !== false;
    avecVerrou("$cl-$el", function () use ($cl, $el, $id, $ch, $val, $on) {
      $r = lireJ(recRel($cl, $el)); if (!$r) erreur('Élève sans progression.', 404);
      $g = is_array($r['gammesMot'] ?? null) ? $r['gammesMot'] : []; $x = is_array($g[$id] ?? null) ? $g[$id] : [];
      unset($x[$ch]);
      if ($on) { $x[$ch] = $ch === 'l' ? date('d/m/Y') : ($ch === 'v' ? ((int) $val ? 1 : 0) : 1); if ($ch !== 'l' && empty($x['l'])) $x['l'] = date('d/m/Y'); }
      if ($x) $g[$id] = $x; else unset($g[$id]);
      $r['gammesMot'] = $g; if (!$g) unset($r['gammesMot']); ecrireJ(recRel($cl, $el), $r);
      ajouterJournal($cl, $el, [['ts' => maintenant(), 't' => 'ecrit', 'id' => $id, 'quoi' => $ch === 'l' ? 'lu' : ($ch === 'p' ? 'piege' : 'verif'), 'ok' => $on ? ($ch === 'v' ? ((int) $val ? 1 : 0) : 1) : 0] + ($on ? [] : ['val' => -1])]);
      repondre(['ok' => true, 'gammesMot' => gammesMotDe($r)]);
    });
  }
  if ($action === 'valider-gamme') {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $id = chaine($body['id'] ?? ''); if (!okId($cl) || !okId($el)) erreur('Élève inconnu.');
    if (!preg_match('/^n[a-z0-9]{1,6}:[A-Za-z0-9-]{1,12}:w\d{1,2}$/', $id)) erreur('Gamme inconnue.');
    $date = chaine($body['date'] ?? ''); if (!preg_match('#^\d{2}/\d{2}/\d{4}$#', $date)) $date = date('d/m/Y');
    avecVerrou("$cl-$el", function () use ($cl, $el, $id, $date, $body) {
      $r = lireJ(recRel($cl, $el)); if (!$r) erreur('Élève sans progression.', 404);
      $g = is_array($r['gammes'] ?? null) ? $r['gammes'] : [];
      if (!empty($body['retirer'])) unset($g[$id]); else $g[$id] = $date;
      $r['gammes'] = $g; ecrireJ(recRel($cl, $el), $r);
      ajouterJournal($cl, $el, [['ts' => maintenant(), 't' => 'gamme', 'id' => $id, 'ok' => empty($body['retirer'])]]);
      repondre(['ok' => true, 'gammes' => gammesDe($r)]);
    });
  }
  if ($action === 'plans') { if (!okId($body['cl'] ?? null)) erreur('Classe inconnue.'); repondre(['plans' => plansClasse($body['cl'])]); }
  if ($action === 'plan-ajouter' || $action === 'plan-retirer') {
    $cl = $body['cl'] ?? null; if (!okId($cl) || !classeParId($cl)) erreur('Classe inconnue.');
    avecVerrou('plans', function () use ($action, $body, $cl) {
      $P = plans(); $L = is_array($P[$cl] ?? null) ? array_values($P[$cl]) : [];
      if ($action === 'plan-retirer' && isset($body['el'])) { /* retirer un seul élève de tous les travaux donnés (23/12/2026) */
        foreach ($L as &$x) $x['el'] = array_values(array_filter($x['el'] ?? [], fn($e) => $e !== $body['el']));
        unset($x); $L = array_values(array_filter($L, fn($x) => (bool) $x['el']));
      }
      elseif ($action === 'plan-retirer') $L = array_values(array_filter($L, fn($x) => ($x['id'] ?? '') !== ($body['id'] ?? '')));
      else {
        $pid = $body['pid'] ?? ''; $sid = $body['sid'] ?? ''; $ch = $body['ch'] ?? '';
        if (!preg_match('/^n[a-z0-9]{1,6}$/', (string) $pid) || !preg_match('/^[A-Za-z0-9-]{1,12}$/', (string) $sid) || !in_array($ch, ['bases', 'commun', 'defi'], true)) erreur('Étape inconnue.');
        $ids = array_column(classeParId($cl)['eleves'], 'id');
        $el = array_values(array_unique(array_filter(is_array($body['el'] ?? null) ? $body['el'] : [], fn($e) => is_string($e) && in_array($e, $ids, true))));
        if (!$el) erreur('Aucun élève choisi.');
        $L[] = ['id' => bin2hex(random_bytes(6)), 'pid' => $pid, 'sid' => $sid, 'ch' => $ch, 'el' => $el, 'date' => maintenant()];
        $L = array_slice($L, -200);
      }
      $P[$cl] = $L; ecrireJ('plans.json', $P);
      repondre(['plans' => $L]);
    });
  }
  /* notification des nouveaux envois (Augustin, 05/12/2026) : événements du journal de toutes les classes postérieurs à « depuis ».
     Sans « depuis », renvoie seulement l'heure du serveur (point de départ, rien d'ancien n'est signalé). */
  /* « Mes erreurs » (06/12/2026) : le professeur lit et complète la fiche d'aide à la relecture d'un élève, ajoute un contrôle à toute la classe */
  if ($action === 'relecture-items') repondre(['cat' => relecCatalogue()]);
  if ($action === 'relecture-items-sauver') { $c = relecCataloguePropre($body['cat'] ?? []); avecVerrou('relecture-items', fn() => ecrireJ('relecture-items.json', $c)); repondre(['cat' => $c]); }
  if ($action === 'relecture' || $action === 'relecture-sauver' || $action === 'relecture-controle') {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; if (!okId($cl) || !okId($el)) erreur('Élève inconnu.');
    if ($action === 'relecture-controle') {
      $nom = mb_substr(trim((string) preg_replace('/[ \t\r\n]+/', ' ', strip_tags(chaine($body['nom'] ?? '')))), 0, 60); $date = chaine($body['date'] ?? '');
      if ($nom === '' || !preg_match('/^\d{4}-\d\d-\d\d$/', $date)) erreur('Nom ou date du contrôle manquant.');
      $n = relecControleClasse($cl, $nom, $date); repondre(['n' => $n, 'relec' => lireJ(relRel($cl, $el))]);
    }
    avecVerrou("$cl-$el", function () use ($action, $cl, $el, $body) {
      if ($action === 'relecture') repondre(['relec' => lireJ(relRel($cl, $el)), 'cat' => relecCatalogue()]);
      $n = relecPropre($body['relec'] ?? [], lireJ(relRel($cl, $el)), true); ecrireJ(relRel($cl, $el), $n); repondre(['relec' => $n]);
    });
  }
  /* onglet Élèves de l'espace professeur (07/12/2026) : « Mes badges » et « Mon comportement » tels que l'élève les voit */
  if ($action === 'eleve-espace') {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; if (!okId($cl) || !okId($el)) erreur('Élève inconnu.');
    $K = lireJ('cahier-comport.json', []);
    repondre(['badges' => badgesEleve($cl, $el), 'comport' => $K['eleves'][$el] ?? null, 'date' => $K['date'] ?? null]);
  }
  /* « Vue élève » (02/01/2027) : tout ce qu'il faut pour ouvrir le site comme cet élève ; rien n'est écrit, pas même « vu » */
  if ($action === 'vue-eleve') {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $c = okId($cl) ? classeParId($cl) : null; $e = okId($el) ? eleveDe($c, $el) : null; if (!$e) erreur('Élève inconnu.', 404);
    $rec = lireJ(recRel($cl, $el)) ?: [];
    repondre(['jeton' => jeton($cl, $el, (int) ($rec['pv'] ?? 0), true), 'etat' => etatPropre($rec['etat'] ?? []), 'prenom' => $e['prenom'], 'classe' => $c['nom'], 'cl' => $cl, 'el' => $el]);
  }
  if ($action === 'nouveautes') {
    $now = maintenant(); $depuis = chaine($body['depuis'] ?? '');
    if (!preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/', $depuis)) repondre(['maintenant' => $now, 'envois' => []]);
    $seuil = strtotime($depuis) - 5; $noms = []; $out = [];
    foreach (classes()['list'] as $c) foreach ($c['eleves'] as $e) $noms[$c['id']][$e['id']] = [$c['nom'], $e['prenom']];
    foreach (glob(chemin('journal/*/*.jsonl')) ?: [] as $f) {
      if (@filemtime($f) < $seuil) continue;
      $cl = basename(dirname($f)); $el = basename($f, '.jsonl'); if (!isset($noms[$cl][$el])) continue;
      $h = @fopen($f, 'rb'); if (!$h) continue; $t = (int) @filesize($f); if ($t > 65536) fseek($h, $t - 65536); $txt = (string) stream_get_contents($h); fclose($h);
      foreach (explode("\n", $txt) as $l) {
        $v = json_decode($l, true); if (!is_array($v) || !is_string($v['ts'] ?? null) || strcmp($v['ts'], $depuis) <= 0 || !empty($v['import'])) continue;
        $ty = $v['t'] ?? '';
        if ($ty === 'etape' && empty($v['done']) && !preg_match('/:[cd][23]?$/', (string) ($v['id'] ?? ''))) continue;
        if ($ty === 'ceinture' && ($v['etat'] ?? '') !== 'reussie') continue;
        if (!in_array($ty, ['serie', 'test', 'ceinture', 'etape', 'diagnostic', 'explique', 'exercice', 'lecon', 'bilan'], true)) continue;
        $out[] = ['cl' => $cl, 'el' => $el, 'classe' => $noms[$cl][$el][0], 'prenom' => $noms[$cl][$el][1], 'ev' => $v];
      }
    }
    usort($out, fn($a, $b) => strcmp($a['ev']['ts'], $b['ev']['ts']));
    repondre(['maintenant' => $now, 'envois' => array_slice($out, -100)]);
  }
  if ($action === 'seances') repondre(seancesC() + ['maintenant' => maintenant()]);
  if ($action === 'seance') { /* ouvrir (minutes > 0) ou fermer (0) la séance de ceintures d'une classe ou d'un élève */
    $cl = $body['cl'] ?? ''; $el = chaine($body['el'] ?? ''); $min = $body['minutes'] ?? 0;
    if (!okId($cl) || !($c = classeParId($cl))) erreur('Classe inconnue.');
    if ($el !== '' && !in_array($el, array_column($c['eleves'], 'id'), true)) erreur('Élève inconnu.');
    if (!is_int($min) || $min < 0 || $min > 600) erreur('Durée invalide.');
    avecVerrou('seances-ceintures', function () use ($cl, $el, $min) {
      $S = seancesC(); $k = $el === '' ? 'cl' : 'el'; $id = $el === '' ? $cl : "$cl/$el";
      if ($min > 0) $S[$k][$id] = isoDans($min * 60); else unset($S[$k][$id]);
      if ($el === '' && $min === 0) foreach (array_keys($S['el']) as $x) if (strpos($x, "$cl/") === 0) unset($S['el'][$x]); /* fermer la classe ferme aussi les élèves seuls */
      ecrireJ('seances-ceintures.json', ['cl' => $S['cl'] ?: new stdClass(), 'el' => $S['el'] ?: new stdClass()]);
    });
    repondre(seancesC() + ['maintenant' => maintenant()]);
  }
  if ($action === 'adaptes') repondre(['adaptes' => adaptes() ?: new stdClass()]);
  if ($action === 'adapte') { /* ouvrir ou fermer le sujet adapté à un élève */
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $ouvrir = $body['ouvert'] ?? null;
    if (!okId($cl) || !okId($el) || !($c = classeParId($cl)) || !in_array($el, array_column($c['eleves'], 'id'), true)) erreur('Élève inconnu.');
    if (!is_bool($ouvrir)) erreur('Réglage invalide.');
    avecVerrou('adaptes', function () use ($cl, $el, $ouvrir) {
      $A = adaptes(); if ($ouvrir) $A["$cl/$el"] = maintenant(); else unset($A["$cl/$el"]);
      ecrireJ('adaptes.json', $A ?: new stdClass());
    });
    repondre(['adaptes' => adaptes() ?: new stdClass()]);
  }
  if ($action === 'classes') repondre(classes());
  if ($action === 'reglages') repondre(majReglages($body));
  if ($action === 'composition') { $R = lireJ('cahier-classes.json', []); repondre(is_array($R) && $R ? $R : ['date' => null]); }
  if ($action === 'trimestres') { /* fins des trimestres par classe, d'après le dernier envoi du Cahier de suivi (06/12/2026) */
    $K = lireJ('cahier-comport.json', []); $E = is_array($K['eleves'] ?? null) ? $K['eleves'] : []; $out = [];
    foreach (classes()['list'] as $c) foreach (($c['eleves'] ?? []) as $e) { $t = $E[$e['id']]['trim'] ?? null; if (is_array($t) && !empty($t[0])) { $out[$c['id']] = $t; break; } }
    repondre(['classes' => $out ?: new stdClass(), 'date' => $K['date'] ?? null]);
  }
  if ($action === 'enregistrer-classes') {
    $list = $body['list'] ?? null; $ok = is_array($list);
    if ($ok) foreach ($list as $c) { if (!okId($c['id'] ?? null) || !is_string($c['nom'] ?? null) || !is_array($c['eleves'] ?? null)) { $ok = false; break; }
      foreach ($c['eleves'] as $e) if (!okId($e['id'] ?? null) || !is_string($e['prenom'] ?? null)) { $ok = false; break 2; } }
    if (!$ok) erreur('Liste de classes invalide.');
    if (!$list || (!nbEleves($list) && nbEleves(classes()['list']))) erreur('La liste de classes est vide : rien n’a été enregistré. Recharge la page.');
    ecrireClasses(['list' => array_map(fn($c) => ['id' => $c['id'], 'nom' => mb_substr($c['nom'], 0, 40), 'code' => mb_substr((string) ($c['code'] ?? ''), 0, 40),
      'eleves' => array_map(fn($e) => ['id' => $e['id'], 'prenom' => mb_substr($e['prenom'], 0, 60)] + (($e['src'] ?? '') === 'cahier' ? ['src' => 'cahier'] : []), $c['eleves'])], $list)]);
    repondre(['ok' => true]);
  }
  if ($action === 'suivi') {
    $out = [];
    foreach (glob(chemin('eleves/*/*.json')) ?: [] as $f) {
      $cl = basename(dirname($f)); $el = basename($f, '.json');
      if (!empty($body['cl']) && $body['cl'] !== $cl) continue;
      $r = json_decode((string) file_get_contents($f), true); if (!$r) continue;
      $out[] = ['cl' => $cl, 'el' => $el, 'etat' => etatPropre($r['etat'] ?? []), 'cree' => $r['cree'] ?? null, 'maj' => $r['maj'] ?? null, 'vu' => $r['vu'] ?? null, 'code' => codeBilansDe($r, $el) !== '', 'bcode' => codeBilansDe($r, $el), 'bloque' => ($r['bloque'] ?? 0) > microtime(true) * 1000, 'gammes' => gammesDe($r)];
    }
    repondre(['eleves' => $out]);
  }
  if ($action === 'bilans') {
    if (!okId($body['cl'] ?? null)) erreur('Classe inconnue.');
    $out = []; foreach (glob(chemin("bilans/{$body['cl']}/*"), GLOB_ONLYDIR) ?: [] as $d) $out = array_merge($out, listeBilans($body['cl'], basename($d)));
    repondre(['bilans' => $out]);
  }
  if ($action === 'tableau') { /* tout ce qu'il faut pour le tableau de bord d'une classe */
    if (!okId($body['cl'] ?? null)) erreur('Classe inconnue.');
    $cl = $body['cl']; $out = [];
    $c = classeParId($cl);
    foreach (($c['eleves'] ?? []) as $e) {
      reparerBilans($cl, $e['id']);
      $r = lireJ(recRel($cl, $e['id']));
      $out[] = ['el' => $e['id'], 'etat' => $r ? etatPropre($r['etat'] ?? []) : null, 'cree' => $r['cree'] ?? null, 'vu' => $r['vu'] ?? null, 'maj' => $r['maj'] ?? null, 'code' => codeBilansDe($r, $e['id']) !== '', 'bcode' => codeBilansDe($r, $e['id']),
        'journal' => lireJournal($cl, $e['id']), 'bilans' => listeBilans($cl, $e['id']), 'gammes' => $r ? gammesDe($r) : new stdClass(), 'gammesMot' => $r ? gammesMotDe($r) : new stdClass(), 'diagOK' => $r ? diagOKDe($r) : new stdClass(), 'relec' => lireJ(relRel($cl, $e['id'])), 'poesie' => poesieTableau($r)];
    }
    repondre(['eleves' => $out, 'maintenant' => maintenant()]);
  }
  if ($action === 'effacer-bilan') {
    $k = $body['cle'] ?? ''; if (!is_string($k) || !preg_match('/^b\/([a-z0-9_-]+)\/([a-z0-9_-]+)\/(\d+)$/i', $k, $m)) erreur('Bilan inconnu.');
    @unlink(chemin("bilans/{$m[1]}/{$m[2]}/{$m[3]}.json")); repondre(['ok' => true]);
  }
  /* effacer une journée de travail d'un élève (Augustin, 23/11/2026 : « dans l'espace prof, permettre de supprimer des données ») :
     événements du journal de ce jour (heure de Paris), résultats datés de ce jour (séries de flashcards, test, ceintures, étapes et séries
     des parcours, diagnostics, erreurs), bilans reçus ce jour. L'élève est déconnecté (pv + 1) : sa copie locale est effacée à la reconnexion. */
  /* effacer seulement des lignes du journal, celles d'une minute (Augustin, 14/12/2026 : « supprime tout l'historique d'Arcancia de 12 h 06,
     c'est une erreur ») : la progression de l'élève n'est pas touchée et il reste connecté */
  if ($action === 'effacer-minute') {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $jour = chaine($body['jour'] ?? ''); $heure = chaine($body['heure'] ?? '');
    if (!okId($cl) || !okId($el) || !preg_match('/^\d\d\/\d\d\/\d{4}$/', $jour) || !preg_match('/^\d\d:\d\d$/', $heure)) erreur('Demande incomplète.');
    avecVerrou("$cl-$el", function () use ($cl, $el, $jour, $heure) {
      $J = lireJournal($cl, $el); $garde = []; $n = 0;
      foreach ($J as $e) { $d = dateTs($e['ts'] ?? ''); if ($d && empty($e['import']) && $d->format('d/m/Y H:i') === "$jour $heure") { $n++; continue; } $garde[] = $e; }
      if ($n) { $t = ''; foreach ($garde as $e) $t .= json_encode($e, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n"; file_put_contents(chemin("journal/$cl/$el.jsonl"), $t, LOCK_EX); }
      repondre(['ok' => true, 'n' => $n]);
    });
  }
  /* remettre en état un compte dont la progression a été mélangée avec celle d'un autre élève (Augustin, 17/12/2026 :
     onglet resté ouvert sur un ordinateur partagé). Le professeur envoie l'état nettoyé et les lignes du journal venues de l'autre
     compte ; l'élève est déconnecté (pv + 1) pour que la copie mélangée de son navigateur soit effacée à la reconnexion. */
  if ($action === 'remplacer-etat') {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $etat = $body['etat'] ?? null;
    if (!okId($cl) || !okId($el) || !is_array($etat) || !is_array($etat['labo'] ?? null)) erreur('Demande incomplète.');
    if (strlen((string) json_encode($etat)) > MAX_ETAT) erreur('Progression trop volumineuse.', 413);
    avecVerrou("$cl-$el", function () use ($cl, $el, $etat, $body) {
      $r = lireJ(recRel($cl, $el)); if (!$r) erreur('Élève sans progression.', 404);
      $retirer = [];
      foreach ((is_array($body['retirer'] ?? null) ? $body['retirer'] : []) as $e) if (is_array($e)) { $k = json_encode(evenementPropre($e)); $retirer[$k] = ($retirer[$k] ?? 0) + 1; }
      $n = 0;
      if ($retirer) {
        $J = lireJournal($cl, $el); $garde = [];
        foreach ($J as $e) { $k = json_encode($e); if (!empty($retirer[$k])) { $retirer[$k]--; $n++; continue; } $garde[] = $e; }
        $t = ''; foreach ($garde as $e) $t .= json_encode($e, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n";
        file_put_contents(chemin("journal/$cl/$el.jsonl"), $t, LOCK_EX);
      }
      $p = etatPropreA($etat); $p['labo']['_compte'] = "$cl/$el";
      $r['etat'] = ['labo' => $p['labo'] ?: new stdClass(), 'fc' => $p['fc'] ?: new stdClass()];
      $r['pv'] = ($r['pv'] ?? 0) + 1; $r['maj'] = maintenant(); ecrireJ(recRel($cl, $el), $r);
      ajouterJournal($cl, $el, [['ts' => maintenant(), 't' => 'remise']]);
      repondre(['ok' => true, 'lignes' => $n]);
    });
  }
  if ($action === 'effacer-jour') {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $jour = chaine($body['jour'] ?? '');
    if (!okId($cl) || !okId($el) || !preg_match('/^(\d\d)\/(\d\d)\/(\d{4})$/', $jour, $m)) erreur('Demande incomplète.');
    avecVerrou("$cl-$el", function () use ($cl, $el, $jour, $m) {
      $n = 0; $cle = "{$m[3]}-{$m[2]}-{$m[1]}";
      $J = lireJournal($cl, $el); $garde = [];
      foreach ($J as $e) { $d = dateTs($e['ts'] ?? ''); if ($d && $d->format('d/m/Y') === $jour) { $n++; continue; } $garde[] = $e; }
      $f = chemin("journal/$cl/$el.jsonl");
      if (count($garde) !== count($J)) { $t = ''; foreach ($garde as $e) $t .= json_encode($e, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n"; file_put_contents($f, $t, LOCK_EX); }
      foreach (glob(chemin("bilans/$cl/$el/*.json")) ?: [] as $b) { $d = dateTs(gmdate('Y-m-d\TH:i:s\Z', (int) floor((int) basename($b, '.json') / 1000))); if ($d && $d->format('d/m/Y') === $jour) { @unlink($b); $n++; } }
      $r = lireJ(recRel($cl, $el));
      if ($r) {
        $E = etatPropreA($r['etat'] ?? []); $L = $E['labo']; $F = $E['fc'];
        $du = fn($x, string $k = 'date') => is_array($x) && (string) ($x[$k] ?? '') === $jour;
        $filtre = function ($o, string $k = 'date') use ($du, &$n) { $o = objA($o); foreach ($o as $id => $x) if ($du($x, $k)) { unset($o[$id]); $n++; } return $o ?: new stdClass(); };
        if (isset($F['res'])) $F['res'] = $filtre($F['res']);
        if ($du($F['test'] ?? null)) { unset($F['test']); $n++; }
        if (isset($L['ceintures'])) $L['ceintures'] = $filtre($L['ceintures']);
        if (isset($L['tempsC']) && is_array($L['tempsC']) && isset($L['tempsC'][$cle])) { unset($L['tempsC'][$cle]); $n++; if (!$L['tempsC']) $L['tempsC'] = new stdClass(); }
        foreach (['exercices', 'lecons'] as $k) if (isset($L[$k])) $L[$k] = $filtre($L[$k]);
        if (isset($L['mots']) && is_array($L['mots'])) { $Mo = $L['mots']; /* mots nouveaux (10/12/2026) */
          if (is_array($Mo['vis'] ?? null) && isset($Mo['vis'][$cle])) { unset($Mo['vis'][$cle]); $n++; if (!$Mo['vis']) $Mo['vis'] = new stdClass(); }
          if (isset($Mo['m'])) $Mo['m'] = $filtre($Mo['m'], 'd');
          if (is_array($Mo['r'] ?? null)) { $a = count($Mo['r']); $Mo['r'] = array_values(array_filter($Mo['r'], fn($h) => !$du($h, 'd'))); $n += $a - count($Mo['r']); }
          $L['mots'] = $Mo; }
        if (isset($L['fluence']) && is_array($L['fluence']) && is_array($L['fluence']['h'] ?? null)) { $a = count($L['fluence']['h']); /* atelier de fluence (16/12/2026) */
          $L['fluence']['h'] = array_values(array_filter($L['fluence']['h'], fn($h) => !$du($h, 'd'))); $n += $a - count($L['fluence']['h']); }
        if (isset($L['reecriture']) && is_array($L['reecriture']) && is_array($L['reecriture']['h'] ?? null)) { $a = count($L['reecriture']['h']); /* atelier de réécriture (23/12/2026) */
          $L['reecriture']['h'] = array_values(array_filter($L['reecriture']['h'], fn($h) => !$du($h, 'd'))); $n += $a - count($L['reecriture']['h']); }
        if (isset($L['parcours']) && is_array($L['parcours'])) {
          $P = $L['parcours'];
          foreach (['prog', 'diag', 'sortie'] as $k) if (isset($P[$k])) $P[$k] = $filtre($P[$k]);
          if (isset($P['err'])) $P['err'] = $filtre($P['err'], 'd');
          if (isset($P['temps']) && is_array($P['temps']) && isset($P['temps'][$cle])) { unset($P['temps'][$cle]); $n++; if (!$P['temps']) $P['temps'] = new stdClass(); }
          if (isset($P['diagH']) && is_array($P['diagH'])) { $a = count($P['diagH']); $P['diagH'] = array_values(array_filter($P['diagH'], fn($h) => !$du($h))); $n += $a - count($P['diagH']); }
          $L['parcours'] = $P;
        }
        $r['etat'] = ['labo' => $L ?: new stdClass(), 'fc' => $F ?: new stdClass()];
        $r['pv'] = ($r['pv'] ?? 0) + 1; ecrireJ(recRel($cl, $el), $r);
      }
      repondre(['ok' => true, 'n' => $n]);
    });
  }
  if (in_array($action, ['reinit-code', 'reinit-bilans', 'effacer', 'valider', 'refuser-ceinture'], true)) {
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; if (!okId($cl) || !okId($el)) erreur('Élève inconnu.');
    avecVerrou("$cl-$el", function () use ($action, $cl, $el, $body) {
      if ($action === 'effacer') {
        @unlink(chemin(recRel($cl, $el))); @unlink(chemin("journal/$cl/$el.jsonl")); @unlink(chemin(relRel($cl, $el)));
        foreach (glob(chemin("bilans/$cl/$el/*.json")) ?: [] as $f) @unlink($f); @rmdir(chemin("bilans/$cl/$el"));
        repondre(['ok' => true]);
      }
      $r = lireJ(recRel($cl, $el)); if (!$r) erreur('Élève sans progression.', 404);
      if ($action === 'reinit-code' || $action === 'reinit-bilans') { unset($r['pin'], $r['bperso']); $r['pv'] = ($r['pv'] ?? 0) + 1; $r['essais'] = 0; $r['bloque'] = 0; unset($r['blocs']);
        ajouterJournal($cl, $el, [['ts' => maintenant(), 't' => 'code', 'quoi' => codeDefaut($el) !== '' ? 'remis par défaut (date de naissance)' : 'remis à zéro']]); }
      elseif ($action === 'refuser-ceinture') {
        $id = chaine($body['ceinture'] ?? ''); $s = $r['etat']['labo']['ceintures'][$id] ?? null;
        if (!is_array($s) || ($s['etat'] ?? '') !== 'reussie') erreur('Ceinture non réussie.');
        $r['ceintRefus'] = is_array($r['ceintRefus'] ?? null) ? $r['ceintRefus'] : [];
        $r['ceintRefus'][$id] = ['s' => sigC($s), 'n' => count((array) ($s['hist'] ?? [])), 'd' => chaine($body['date'] ?? '')];
        unset($r['etat']['labo']['ceintures'][$id]); if (!$r['etat']['labo']['ceintures']) $r['etat']['labo']['ceintures'] = new stdClass();
        ajouterJournal($cl, $el, [['ts' => maintenant(), 't' => 'ceinture-refus', 'id' => $id, 'date' => (string) ($s['date'] ?? ''), 'score' => $s['score'] ?? null, 'total' => $s['total'] ?? null]]);
      }
      else {
        $avant = etatPropreA($r['etat'] ?? []);
        $s = $r['etat']['labo']['ceintures'][$body['ceinture'] ?? ''] ?? null;
        if (!$s || ($s['etat'] ?? '') !== 'reussie') erreur('Ceinture non réussie.');
        $r['etat']['labo']['ceintures'][$body['ceinture']]['etat'] = 'validee';
        $r['etat']['labo']['ceintures'][$body['ceinture']]['valide'] = chaine($body['date'] ?? '');
        ajouterJournal($cl, $el, differences($avant, etatPropreA($r['etat']), maintenant()));
      }
      ecrireJ(recRel($cl, $el), $r); repondre(['ok' => true]);
    });
  }
  if ($action === 'exporter') { /* sauvegarde complète, à garder sur l'ordinateur du professeur */
    $el = []; foreach (glob(chemin('eleves/*/*.json')) ?: [] as $f) { $cl = basename(dirname($f)); $id = basename($f, '.json'); $r = json_decode((string) file_get_contents($f), true);
      if ($r) { unset($r['pin'], $r['bperso']); $el[] = ['cl' => $cl, 'el' => $id, 'rec' => $r, 'journal' => lireJournal($cl, $id)]; } }
    $bi = []; foreach (glob(chemin('bilans/*/*/*.json')) ?: [] as $f) { $r = json_decode((string) file_get_contents($f), true);
      if ($r) $bi[] = ['cl' => basename(dirname($f, 2)), 'el' => basename(dirname($f)), 'ts' => basename($f, '.json'), 'recu' => $r['recu'] ?? '', 'bilan' => $r['bilan'] ?? null]; }
    $rl = []; foreach (glob(chemin('relecture/*/*.json')) ?: [] as $f) { $r = json_decode((string) file_get_contents($f), true); if ($r) $rl[] = ['cl' => basename(dirname($f)), 'el' => basename($f, '.json'), 'relec' => $r]; }
    repondre(['format' => 'labo-sauvegarde-1', 'date' => maintenant(), 'classes' => classes(), 'eleves' => $el, 'bilans' => $bi, 'plans' => plans() ?: new stdClass(), 'relecture' => $rl, 'relecture_items' => relecCatalogue() ?: new stdClass()]);
  }
  if ($action === 'importer') { importer($body); }
  if ($action === 'mcp-adresse') repondre(['url' => adresseMcp()]);
  erreur('Action inconnue.', 404);
}

/* Import (ancien serveur Netlify ou sauvegarde) : on fusionne, on ne remplace jamais une progression plus récente.
   Les bilans et l'état importés produisent des lignes de journal datées (marquées « import »). */
function tsDeFr($d, string $repli): string { return preg_match('/^(\d\d)\/(\d\d)\/(\d{4})$/', (string) $d, $m) ? "{$m[3]}-{$m[2]}-{$m[1]}T12:00:00.000Z" : $repli; }
/* Un bilan reçu (envoyé par l'élève sans connexion, ou importé) alimente aussi le journal (séries, test) et la progression
   de l'élève, sinon le tableau de bord afficherait « Aucune série terminée ». Sans doublon : une série déjà présente
   (même lot, date, score) n'est pas réécrite. Renvoie le nombre de lignes ajoutées au journal. */
/* Bilan envoyé depuis les flashcards : lots = [{ id, nom, ok, n, date, sec, tot, mode, val, nb, best, niv }], test = { date, cls, doms }.
   Remis en forme (audit 07/12/2026) : un bilan abimé ou trafiqué faisait planter le tableau de bord de la classe à chaque ouverture. */
function bilanPropre(array $b): array {
  $b = typer(objA($b), [], ['date', 'niveau', 'prenom', 'classe']);
  if (array_key_exists('lots', $b)) {
    $L = [];
    foreach (is_array($b['lots']) ? array_values($b['lots']) : [] as $l) {
      if (!is_array($l)) continue; $l = objA($l);
      if (isset($l['id']) && is_int($l['id'])) $l['id'] = (string) $l['id'];
      if (!is_string($l['id'] ?? null) || !cleSure($l['id'])) continue;
      $L[] = typerNiv(typer($l, ['ok', 'n', 'pct', 'sec', 'tot', 'val', 'nb', 'best', 'cartes'], ['date', 'mode', 'nom']));
    }
    $b['lots'] = $L;
  }
  if (array_key_exists('test', $b)) { $t = typerFc(['test' => $b['test']]); if (isset($t['test'])) $b['test'] = $t['test']; else unset($b['test']); }
  return $b;
}
function integrerBilan(string $cl, string $el, array $bilan, string $recu, array $evs = []): int {
  $recu = $recu ?: maintenant(); $bilan = bilanPropre($bilan);
  return avecVerrou("$cl-$el", function () use ($cl, $el, $bilan, $recu, $evs) {
    $deja = []; foreach (lireJournal($cl, $el) as $e) { $t = $e['t'] ?? '';
      if ($t === 'serie') $deja[($e['id'] ?? '') . '|' . ($e['date'] ?? '') . '|' . ($e['ok'] ?? '') . '|' . ($e['n'] ?? '')] = 1;
      if ($t === 'test') $deja['test|' . ($e['date'] ?? '')] = 1; }
    $res = [];
    foreach (($bilan['lots'] ?? []) as $l) { if (!is_array($l) || empty($l['id']) || empty($l['n'])) continue;
      $res[$l['id']] = array_intersect_key($l, array_flip(['ok', 'n', 'date', 'sec', 'tot', 'mode', 'val', 'nb', 'best', 'nom', 'niv']));
      $k = $l['id'] . '|' . ($l['date'] ?? '') . '|' . ($l['ok'] ?? '') . '|' . $l['n']; if (isset($deja[$k])) continue; $deja[$k] = 1;
      $e = ['ts' => tsDeFr($l['date'] ?? '', $recu), 't' => 'serie', 'id' => (string) $l['id'], 'import' => 1];
      foreach (['ok', 'n', 'date', 'sec', 'tot', 'mode', 'val', 'nb', 'best', 'nom', 'niv'] as $kk) if (array_key_exists($kk, $l)) $e[$kk] = $l[$kk];
      $evs[] = $e; }
    $t = $bilan['test'] ?? null;
    if (is_array($t) && !empty($t['doms']) && is_array($t['doms']) && !isset($deja['test|' . ($t['date'] ?? '')])) {
      $doms = []; foreach ($t['doms'] as $k => $d) $doms[$k] = is_array($d) ? ($d['status'] ?? '') : (string) $d;
      $evs[] = ['ts' => tsDeFr($t['date'] ?? '', $recu), 't' => 'test', 'date' => $t['date'] ?? '', 'cls' => $t['cls'] ?? '', 'doms' => $doms, 'import' => 1]; }
    /* la progression de l'élève reprend aussi ces résultats (utile quand il se connecte sur un autre appareil) */
    $neuf = ['labo' => [], 'fc' => ['res' => $res]]; if (is_array($t) && !empty($t['doms'])) $neuf['fc']['test'] = $t;
    if ($res || count($neuf['fc']) > 1) {
      $rec = lireJ(recRel($cl, $el)) ?: ['etat' => ['labo' => [], 'fc' => []], 'cree' => $recu, 'pv' => 0];
      $rec['etat'] = fusion(etatPropreA($rec['etat'] ?? []), $neuf); ecrireJ(recRel($cl, $el), $rec);
    }
    usort($evs, fn($x, $y) => strcmp($x['ts'], $y['ts']));
    ajouterJournal($cl, $el, $evs); return count($evs);
  });
}
/* Réparation (23/11/2026) : les bilans envoyés sans connexion avant ce correctif n'avaient pas produit de séries. */
function reparerBilans(string $cl, string $el): void {
  $f = chemin("bilans/$cl/$el"); if (!is_dir($f)) return;
  $J = lireJournal($cl, $el); $faits = [];
  foreach ($J as $e) if (($e['t'] ?? '') === 'bilan-integre') $faits[(string) ($e['cle'] ?? '')] = 1;
  $fs = glob("$f/*.json") ?: []; sort($fs);
  foreach ($fs as $g) { $cle = basename($g, '.json'); if (isset($faits[$cle])) continue;
    $r = json_decode((string) file_get_contents($g), true);
    $recu = is_string($r['recu'] ?? null) ? $r['recu'] : '';
    try { if (is_array($r) && is_array($r['bilan'] ?? null)) integrerBilan($cl, $el, $r['bilan'], $recu, [['ts' => $recu ?: maintenant(), 't' => 'bilan-integre', 'cle' => $cle, 'import' => 1]]); }
    catch (Throwable $e) { error_log("labo: bilan illisible $cl/$el/$cle : " . $e->getMessage()); ajouterJournal($cl, $el, [['ts' => maintenant(), 't' => 'bilan-integre', 'cle' => $cle, 'import' => 1, 'illisible' => 1]]); }
  }
}
function importer(array $D): void {
  $n = ['classes' => 0, 'eleves' => 0, 'bilans' => 0, 'journal' => 0];
  if (!empty($D['classes']['list']) && is_array($D['classes']['list'])) {
    $cur = classes(); $par = []; foreach ($cur['list'] as $c) $par[$c['id']] = $c;
    foreach ($D['classes']['list'] as $c) { if (!okId($c['id'] ?? null)) continue;
      if (!isset($par[$c['id']])) { $par[$c['id']] = $c; $n['classes']++; continue; }
      $ids = array_column($par[$c['id']]['eleves'], 'id');
      foreach ($c['eleves'] ?? [] as $e) if (okId($e['id'] ?? null) && !in_array($e['id'], $ids, true)) $par[$c['id']]['eleves'][] = ['id' => $e['id'], 'prenom' => (string) $e['prenom']];
      if (empty($par[$c['id']]['code']) && !empty($c['code'])) $par[$c['id']]['code'] = $c['code'];
    }
    ecrireClasses(['list' => array_values($par)]);
  }
  if (is_array($D['plans'] ?? null) && $D['plans'] && !plans()) ecrireJ('plans.json', $D['plans']); /* lot D2 : plans de travail */
  /* « Mes erreurs » (06/12/2026) : fiches d'aide à la relecture, seulement pour les élèves qui n'en ont pas encore ici */
  if (is_array($D['relecture_items'] ?? null) && $D['relecture_items'] && !relecCatalogue()) ecrireJ('relecture-items.json', relecCataloguePropre($D['relecture_items']));
  foreach ((is_array($D['relecture'] ?? null) ? $D['relecture'] : []) as $x) { $cl = $x['cl'] ?? ''; $el = $x['el'] ?? '';
    if (okId($cl) && okId($el) && is_array($x['relec'] ?? null) && !is_file(chemin(relRel($cl, $el)))) ecrireJ(relRel($cl, $el), relecPropre($x['relec'], null, true)); }
  $BI = is_array($D['bilans'] ?? null) ? $D['bilans'] : []; usort($BI, fn($x, $y) => strcmp((string) ($x['recu'] ?? ''), (string) ($y['recu'] ?? '')));
  foreach ($BI as $b) {
    $cl = $b['cl'] ?? ''; $el = $b['el'] ?? ''; $ts = (string) ($b['ts'] ?? '');
    if (!okId($cl) || !okId($el) || !preg_match('/^\d+$/', $ts) || !is_array($b['bilan'] ?? null)) continue;
    $rel = "bilans/$cl/$el/$ts.json"; if (is_file(chemin($rel))) continue;
    $recu = is_string($b['recu'] ?? null) ? $b['recu'] : ''; $bb = bilanPropre($b['bilan']);
    ecrireJ($rel, ['recu' => $recu, 'bilan' => $bb]); $n['bilans']++;
    $n['journal'] += integrerBilan($cl, $el, $bb, $recu, [['ts' => $recu ?: maintenant(), 't' => 'bilan', 'cle' => $ts, 'lots' => count($bb['lots'] ?? []), 'import' => 1], ['ts' => $recu ?: maintenant(), 't' => 'bilan-integre', 'cle' => $ts, 'import' => 1]]);
  }
  foreach (($D['eleves'] ?? []) as $x) {
    $cl = $x['cl'] ?? ''; $el = $x['el'] ?? ''; if (!okId($cl) || !okId($el)) continue;
    $src = $x['rec'] ?? ['etat' => $x['etat'] ?? [], 'cree' => $x['cree'] ?? null, 'maj' => $x['maj'] ?? null, 'vu' => $x['vu'] ?? null];
    avecVerrou("$cl-$el", function () use ($cl, $el, $src, $x, &$n) {
      $rec = lireJ(recRel($cl, $el)) ?: ['etat' => ['labo' => [], 'fc' => []], 'cree' => $src['cree'] ?? maintenant(), 'pv' => 0];
      $avant = etatPropreA($rec['etat'] ?? []);
      $apres = fusion($avant, etatPropreA($src['etat'] ?? []));
      /* journal : on reprend celui de la sauvegarde s'il existe, sinon on le reconstitue à partir des dates */
      if (!empty($x['journal']) && is_array($x['journal'])) {
        $deja = []; foreach (lireJournal($cl, $el) as $e) $deja[json_encode($e)] = 1;
        $evs = array_values(array_filter($x['journal'], fn($e) => is_array($e) && !isset($deja[json_encode($e)])));
      } else {
        $evs = differences($avant, $apres, maintenant());
        foreach ($evs as &$e) { $e['import'] = 1; $d = $e['date'] ?? ($e['t'] === 'etape' ? '' : ''); $e['ts'] = tsDeFr($d, $src['maj'] ?? ($src['vu'] ?? $e['ts'])); } unset($e);
        usort($evs, fn($p, $q) => strcmp($p['ts'], $q['ts']));
      }
      ajouterJournal($cl, $el, $evs); $n['journal'] += count($evs);
      $rec['etat'] = $apres;
      foreach (['cree', 'maj', 'vu'] as $k) if (!empty($src[$k]) && (empty($rec[$k]) || ($k === 'cree' ? $src[$k] < $rec[$k] : $src[$k] > $rec[$k]))) $rec[$k] = $src[$k];
      ecrireJ(recRel($cl, $el), $rec); $n['eleves']++;
    });
  }
  repondre(['ok' => true, 'importe' => $n]);
}

/* ---------------------------- badges pour le Cahier de suivi ----------------------------
   Même calcul que tdb.js (analyse) + badges.js (dates), pour toutes les classes : format « labo-cahier-1 »,
   identique au fichier « Badges pour le Cahier (JSON) » de l'espace professeur. */
function jourCle(DateTimeInterface $d): string { return $d->format('Y-m-d'); }
function dateTs($ts): ?DateTimeImmutable { if (!is_string($ts) || $ts === '') return null; try { return (new DateTimeImmutable($ts))->setTimezone(new DateTimeZone('Europe/Paris')); } catch (Throwable $e) { return null; } }
function dateFrMidi($s): ?DateTimeImmutable { return preg_match('/^(\d\d)\/(\d\d)\/(\d{4})/', (string) $s, $m) ? new DateTimeImmutable("{$m[3]}-{$m[2]}-{$m[1]} 12:00:00", new DateTimeZone('Europe/Paris')) : null; }
function ceintureInfo(string $id): array {
  if (preg_match('/^(\w+)-([3456])-(\w+)$/', $id, $m)) return ['ech' => $m[1], 'niv' => $m[2], 'coul' => $m[3]];
  if (preg_match('/^(\w+)-expert$/', $id, $m)) return ['ech' => $m[1], 'niv' => '', 'coul' => 'expert'];
  return ['ech' => '?', 'niv' => '', 'coul' => ''];
}
/* badges des parcours et « Positionné » = diagnostic d'entrée (07/12/2026) : même calcul que badges.js (parcours) ;
   parcours-ref.json (écrit par build_ovh.py) donne les étapes et les réponses attendues des diagnostics de chaque parcours. */
function refParcours(): array { static $R = null; if ($R === null) { $R = json_decode((string) @file_get_contents(__DIR__ . '/parcours-ref.json'), true); if (!is_array($R)) $R = []; } return $R; }
/* étapes ajoutées le 24/12/2026 : un badge gagné sur l’ancien parcours (sans elles) avant le 01/02/2027 reste acquis. Mêmes valeurs dans badges.js (AJOUTEES, FIN_ANCIEN). */
const ETAPES_AJOUTEES = ['3-P6', '3-P7', '3-P8', '3-V4', '4-P6', '4-P7', '4-V4', '5-L4', '5-P5', '5-P6', '5-V4', '6-G5', '6-G6', '6-H3', '6-L4', '6-P6', '6-P7', '6-V4', '6-V5', '5-G5', '5-L5', '5-P7', '5-P8', '4-P8']; /* les cinq dernières : 30/12/2026 */
function badgesParcours(array $P): array {
  $B = []; $pose = function (string $id, $d) use (&$B) { if ($d && (!isset($B[$id]) || $d < $B[$id])) $B[$id] = $d; };
  $REF = refParcours(); $prog = objA($P['prog'] ?? []);
  $juste = function ($rep, $Q) { if (!is_array($rep) || !$Q) return null; $n = 0; foreach ($Q as $i => $r) if (($rep[$i] ?? null) === $r) $n++; return $n; };
  $passes = [];
  foreach ((is_array($P['diagH'] ?? null) ? $P['diagH'] : []) as $h) if (is_array($h) && ($d = dateFrMidi($h['date'] ?? '')))
    $passes[] = ['pid' => (string) ($h['pid'] ?? ''), 'k' => (string) ($h['k'] ?? ''), 'd' => $d, 'pct' => +($h['n'] ?? 0) ? +($h['ok'] ?? 0) / +$h['n'] : null];
  foreach (['d' => 'diag', 's' => 'sortie'] as $k => $c) foreach (objA($P[$c] ?? []) as $pid => $x) { $x = objA($x); if (!($d = dateFrMidi($x['date'] ?? ''))) continue;
    $Q = $REF[$pid][$k === 'd' ? 'dg' : 'so'] ?? []; $ok = $juste($x['rep'] ?? null, $Q);
    $passes[] = ['pid' => (string) $pid, 'k' => $k, 'd' => $d, 'pct' => $ok !== null ? $ok / max(1, min(count($x['rep']), count($Q))) : null]; } /* passé avant l’ajout de questions : sur ses propres questions (16/12/2026) */
  usort($passes, fn($a, $b) => $a['d'] <=> $b['d']);
  foreach ($passes as $x) if ($x['k'] === 'd') $pose('lab-test', $x['d']);
  foreach ($passes as $x) if ($x['k'] === 's') {
    if ($x['pct'] !== null && $x['pct'] >= .8) $pose('lp-examen', $x['d']);
    foreach ($passes as $y) if ($y['k'] === 'd' && $y['pid'] === $x['pid'] && $y['pct'] !== null && $y['d'] <= $x['d']) { if ($x['pct'] !== null && $x['pct'] - $y['pct'] >= .2 - 1e-9) $pose('lp-progres', $x['d']); break; }
  }
  $fin = []; $cons = []; $parP = [];
  foreach ($prog as $k => $x) { $x = objA($x); if (!preg_match('/^([^:]+):(.+?)(?::([cd][23]?))?$/', (string) $k, $m) || !($d = dateFrMidi($x['date'] ?? ''))) continue;
    $c = substr($m[3] ?? '', 0, 1);
    if ($c === '' && !empty($x['done'])) { $fin[] = $d; $parP[$m[1]][] = [$m[2], $d]; }
    elseif ($c === 'c' && +($x['total'] ?? 0)) $cons[] = $d;
    elseif ($c === 'd' && +($x['total'] ?? 0) && +($x['score'] ?? 0) / +$x['total'] >= .8) $pose('lp-defi', $d); }
  sort($fin); sort($cons);
  /* atelier d’ouverture terminé → « Grammairien » (15/12/2026) */
  foreach (objA($P['gestes'] ?? []) as $x) $pose('lp-gestes', dateFrMidi(objA($x)['date'] ?? ''));
  if ($fin) $pose('lp-etape', $fin[0]);
  if (count($fin) >= 10) $pose('lp-10', $fin[9]);
  if (count($cons) >= 5) $pose('lp-conso', $cons[4]);
  foreach ($parP as $pid => $L) { $S = $REF[$pid]['s'] ?? []; if (!$S) continue;
    foreach ([[$S, null], [array_values(array_diff($S, ETAPES_AJOUTEES)), new DateTimeImmutable('2027-02-01 00:00:00', new DateTimeZone('Europe/Paris'))]] as [$T, $fin]) {
      $D = array_values(array_map(fn($x) => $x[1], array_filter($L, fn($x) => in_array($x[0], $T, true)))); sort($D);
      $moitie = (int) ceil(count($T) / 2); $n = count($T);
      if (count($D) >= $moitie && !($fin && $D[$moitie - 1] >= $fin)) $pose('lp-moitie', $D[$moitie - 1]);
      if (count($D) >= $n && !($fin && $D[$n - 1] >= $fin)) $pose('lp-fini', $D[$n - 1]); } }
  return $B;
}
/* « Bon relecteur » (Augustin, 11/12/2026) : date du contrôle où un 3e item de la fiche « Mes erreurs » devient acquis
   (réussi à deux contrôles notés de suite). Même calcul dans badges.js (relecture). */
function badgeRelecture(array $RL): ?DateTimeImmutable {
  $C = array_values(array_filter(is_array($RL['ctrl'] ?? null) ? $RL['ctrl'] : [], fn($c) => is_array($c) && !empty($c['id']) && preg_match('/^\d{4}-\d\d-\d\d$/', (string) ($c['date'] ?? ''))));
  usort($C, fn($a, $b) => strcmp($a['date'], $b['date']));
  $res = objA($RL['res'] ?? []); $A = [];
  foreach (array_keys(objA($RL['items'] ?? [])) as $id) { $r = objA($res[(string) $id] ?? []); $av = 0;
    foreach ($C as $c) { $v = (int) ($r[(string) $c['id']] ?? 0); if (!$v) continue; if ($v === 3 && $av === 3) { $A[] = $c['date']; break; } $av = $v; } }
  if (count($A) < 3) return null; sort($A);
  return new DateTimeImmutable($A[2] . ' 12:00:00', new DateTimeZone('Europe/Paris'));
}
/* atelier de fluence (17/12/2026) : « Lecteur fluide » = repère du niveau de la classe atteint avec le micro ou à deux ; « Lectures répétées » = même texte lu trois jours différents. Même calcul que badges.js fluence() */
function badgesFluence($F, string $niv): array {
  $B = []; $pose = function (string $id, $d) use (&$B) { if ($d && (!isset($B[$id]) || $d < $B[$id])) $B[$id] = $d; };
  $rep = [6 => 120, 5 => 130, 4 => 140, 3 => 150][(int) $niv] ?? 120; $J = [];
  $H = array_values(array_filter(is_array(objA($F)['h'] ?? null) ? objA($F)['h'] : [], 'is_array'));
  usort($H, fn($a, $b) => (float) ($a['ts'] ?? 0) <=> (float) ($b['ts'] ?? 0));
  foreach ($H as $h) { $jr = (string) ($h['d'] ?? ''); if (!($d = dateFrMidi($jr))) continue;
    if (in_array($h['m'] ?? '', ['micro', 'deux'], true) && (float) ($h['l'] ?? 0) - (float) ($h['e'] ?? 0) >= $rep) $pose('lp-fluence', $d);
    $k = (string) ($h['tx'] ?? ''); $J[$k][$jr] = 1; if (count($J[$k]) >= 3) $pose('lp-relire', $d); }
  return $B;
}
/* atelier de réécriture (23/12/2026) : « Maitre des réécritures » = 5 passages différents réussis à 80 %. Même calcul que badges.js reecriture() */
function badgeReecriture($E): ?DateTimeImmutable {
  $H = array_values(array_filter(is_array(objA($E)['h'] ?? null) ? objA($E)['h'] : [], 'is_array')); $ok = [];
  usort($H, fn($a, $b) => (float) ($a['ts'] ?? 0) <=> (float) ($b['ts'] ?? 0));
  foreach ($H as $h) { $d = dateFrMidi((string) ($h['d'] ?? '')); $n = (float) ($h['n'] ?? 0);
    if (!$d || !$n || (float) ($h['s'] ?? 0) / $n < 0.8) continue; $ok[(string) ($h['tx'] ?? '')] = 1; if (count($ok) >= 5) return $d; }
  return null;
}
function datesBadges(array $chrono, array $ceintures, string $niv, ?DateTimeImmutable $test, array $P = [], array $G = [], array $RL = [], array $F = [], array $E = []): array {
  $R = []; $pose = function (string $id, $d) use (&$R) { if (!isset($R[$id]) && $d) $R[$id] = $d; };
  $lots = []; $jours = []; $sem = []; $bas = []; $temps = 0; $ecrites = 0;
  foreach ($chrono as $e) {
    $temps += $e['t'];
    if ($temps >= 3600) $pose('lab-1h', $e['d']);
    if ($temps >= 5 * 3600) $pose('lab-5h', $e['d']);
    $s = $e['serie']; if (!$s) continue;
    $pose('lab-premier', $e['d']);
    $lots[$s['id']] = 1; if (count($lots) >= 10) $pose('lab-10lots', $e['d']);
    $jours[jourCle($e['d'])] = 1; if (count($jours) >= 5) $pose('lab-assidu', $e['d']);
    $l = $e['d']->setTime(12, 0)->modify('-' . ((int) $e['d']->format('N') - 1) . ' days'); $sem[jourCle($l)] = 1;
    if (isset($sem[jourCle($l->modify('-7 days'))], $sem[jourCle($l->modify('-14 days'))])) $pose('lab-regulier', $e['d']);
    if ($s['pct'] === 100 && $s['n'] >= 20 && $s['mode'] && $s['mode'] !== 'honneur') $pose('lab-parfaite', $e['d']);
    if ($s['mode'] === 'ecrit' && ++$ecrites >= 10) $pose('lab-plume', $e['d']);
    if ($s['pct'] < 60) $bas[$s['id']] = true; elseif ($s['pct'] >= 80 && !empty($bas[$s['id']])) $pose('lab-progres', $e['d']);
  }
  $pose('lab-test', $test);
  /* « Cinq gammes » : 5 gammes d'écriture validées par le professeur (08/12/2026) */
  $GD = array_values(array_filter(array_map('dateFrMidi', $G))); sort($GD); if (count($GD) >= 5) $pose('lp-gammes', $GD[4]);
  $pose('lp-relecture', badgeRelecture($RL));
  foreach (badgesFluence($F, $niv) as $id => $d) $pose($id, $d);
  $pose('lp-reecriture', badgeReecriture($E));
  foreach (badgesParcours($P) as $id => $d) if (!isset($R[$id]) || $d < $R[$id]) $R[$id] = $d;
  $C = array_map(fn($c) => $c + ['d' => dateFrMidi($c['s']['date'] ?? '') ?: new DateTimeImmutable('now', new DateTimeZone('Europe/Paris'))], $ceintures);
  usort($C, fn($a, $b) => $a['d'] <=> $b['d']);
  $par = []; $nc = (int) $niv;
  foreach ($C as $c) {
    $par[$c['id']] = $c; $v = array_values($par);
    $pose('lb-1', $c['d']);
    if (count($v) >= 5) $pose('lb-5', $c['d']);
    if (count($v) >= 15) $pose('lb-15', $c['d']);
    if (count(array_unique(array_column($v, 'ech'))) >= 6) $pose('lb-ech', $c['d']);
    if (isset($c['s']['score'], $c['s']['total']) && (float) $c['s']['score'] === (float) $c['s']['total']) $pose('lb-parfait', $c['d']);
    if ($nc && $c['niv'] !== '' && (int) $c['niv'] < $nc) $pose('lb-avance', $c['d']);
    if ($c['coul'] === 'noire') $pose('lb-noire', $c['d']);
    if ($c['coul'] === 'expert') $pose('lb-expert', $c['d']);
    if (count(array_filter($v, fn($x) => $x['coul'] === 'expert')) >= 5) $pose('lb-expert5', $c['d']);
    if ($c['niv'] !== '') { $tout = true; foreach (['blanche', 'jaune', 'orange', 'verte', 'bleue', 'marron', 'noire'] as $k) if (!isset($par["{$c['ech']}-{$c['niv']}-$k"])) { $tout = false; break; } if ($tout) $pose('lb-complet', $c['d']); }
  }
  return $R;
}
function eleveCahier(array $c, array $e, string $niv): array {
  $r = lireJ(recRel($c['id'], $e['id'])) ?: [];
  $etat = etatPropreA($r['etat'] ?? []);
  $J = lireJournal($c['id'], $e['id']);
  usort($J, fn($a, $b) => strcmp((string) ($a['ts'] ?? ''), (string) ($b['ts'] ?? '')));
  $vMin = 2; $parLot = []; $chrono = []; $tempsTotal = 0; $nOk = 0; $sP = 0; $nC = 0; $dates = [];
  foreach ($J as $e2) {
    $d = dateTs($e2['ts'] ?? null); if (!$d) continue;
    if (empty($e2['import'])) $dates[] = $d;
    if (($e2['t'] ?? '') !== 'serie' || empty($e2['n'])) continue;
    $id = (string) ($e2['id'] ?? ''); $prev = $parLot[$id] ?? null;
    $nouvelle = !$prev || ((isset($e2['nb']) && isset($prev['nb'])) ? +$e2['nb'] > +$prev['nb']
      : (($e2['date'] ?? null) !== ($prev['date'] ?? null) || ($e2['ok'] ?? null) !== ($prev['ok'] ?? null) || ($e2['sec'] ?? null) !== ($prev['sec'] ?? null)));
    $t = ($prev && isset($e2['tot']) && isset($prev['tot'])) ? max(0, +$e2['tot'] - +$prev['tot']) : (+($e2['sec'] ?? 0) ?: 0);
    if (!$prev && isset($e2['tot']) && +($e2['nb'] ?? 0) > 1 && !empty($e2['import'])) $t = +$e2['tot'];
    $parLot[$id] = $e2;
    $ok = +($e2['ok'] ?? 0); $n = +$e2['n']; $pct = (int) round($ok / $n * 100);
    $ec = ($e2['mode'] ?? '') === 'ecrit' ? 2 : 1;
    $suspect = $ok > $n || (isset($e2['sec']) && +$e2['sec'] / $n < $vMin * $ec);
    if (!$suspect) $tempsTotal += $t;
    $serie = $nouvelle && !$suspect ? ['id' => $id, 'pct' => $pct, 'n' => $n, 'mode' => ($e2['mode'] ?? null) ?: null] : null;
    $chrono[] = ['d' => $d, 't' => $suspect ? 0 : $t, 'serie' => $serie];
    if ($nouvelle) $dates[] = $d;
    if ($serie) { $nOk++; $sP += $pct * $n; $nC += $n; }
  }
  if (!empty($r['vu']) && ($d = dateTs($r['vu']))) $dates[] = $d;
  $C = (array) ($etat['labo']['ceintures'] ?? []); $cein = []; $ceintures = [];
  foreach ($C as $id => $s) {
    if (!is_array($s) || !in_array($s['etat'] ?? '', ['reussie', 'validee'], true)) continue;
    $cein[] = ['id' => (string) $id, 's' => $s] + ceintureInfo((string) $id);
    $ceintures[(string) $id] = ['etat' => $s['etat'], 'score' => $s['score'] ?? null, 'total' => $s['total'] ?? null, 'date' => $s['date'] ?? null, 'valide' => $s['valide'] ?? ''];
  }
  $t1 = null; foreach ($J as $x) if (($x['t'] ?? '') === 'test') { $t1 = dateTs($x['ts'] ?? null); break; }
  if (!$t1 && !empty($etat['fc']['test']['date'])) $t1 = dateFrMidi($etat['fc']['test']['date']);
  $B = datesBadges($chrono, $cein, $niv, $t1, objA($etat['labo']['parcours'] ?? []), is_array($r['gammes'] ?? null) ? $r['gammes'] : [], lireJ(relRel($c['id'], $e['id'])) ?: [], objA($etat['labo']['fluence'] ?? []), objA($etat['labo']['reecriture'] ?? []));
  foreach (poesieDe($r)['b'] as $id => $d) if ($d = dateFrMidi($d)) $B[$id] = $d; /* badges « Poésie » (23/12/2026), calculés dans poesie.php */
  rsort($dates);
  /* atelier de calligraphie : le badge « Belle écriture » (f-ecriture) n'est plus donné à la fin de l'atelier ; seul le professeur
     l'attribue, dans le Cahier de suivi (Augustin, 17/12/2026). « ateliers » reste vide pour le format labo-cahier-1. */
  $at = [];
  return ['cl' => $c['id'], 'classe' => $c['nom'], 'el' => $e['id'], 'prenom' => $e['prenom'],
    'badges' => (object) array_map('jourCle', $B), 'ceintures' => (object) $ceintures, 'ateliers' => (object) $at,
    'stats' => ['temps' => (int) round($tempsTotal / 60), 'series' => $nOk, 'reussite' => $nC ? (int) round($sP / $nC) : null, 'derniere' => $dates ? jourCle($dates[0]) : '']];
}
function pourCahier(): array {
  $out = ['format' => 'labo-cahier-1', 'date' => maintenant(), 'eleves' => []];
  foreach (classes()['list'] as $c) {
    $niv = preg_match('/([3456])/', (string) $c['nom'], $m) ? $m[1] : '';
    foreach (($c['eleves'] ?? []) as $e) $out['eleves'][] = eleveCahier($c, $e, $niv);
  }
  return $out;
}


/* ---------------------------- badges du Cahier de suivi, pour l'espace élève ----------------------------
   (Augustin, 19/11/2026 : « dans l'espace du labo, afficher aussi les badges obtenus dans le cahier »)
   Le Cahier envoie par le connecteur (outil envoyer_badges_cahier) les badges OBTENUS de chaque élève reconnu :
   cahier-badges.json = { date, eleves: { <id Labo>: { n, dif, pass, actif, badges: [...], trophees: [...] } } }, remplacé à chaque envoi.
   Le dessin de l'icône (tracés Lucide) est filtré : seules des formes SVG simples aux attributs numériques passent. */
const BG_FORMES_OK = ['cercle', 'hexagone', 'octogone', 'bouclier', 'carre', 'losange', 'etoile'];
const BG_COUL_OK = ['or', 'argent', 'bronze', 'rouge', 'orange', 'jaune', 'vert', 'menthe', 'bleu', 'ciel', 'violet', 'rose', 'nuit'];
function icoPropre($h): string {
  $out = '';
  if (!is_string($h) || strlen($h) > 6000) return '';
  preg_match_all('#<(path|circle|rect|line|polyline|polygon|ellipse)((?:\s+[a-z0-9-]+="[^"<>]*")*)\s*/?>#i', $h, $M, PREG_SET_ORDER);
  foreach ($M as $m) {
    preg_match_all('#([a-z0-9-]+)="([^"<>]*)"#i', $m[2], $A, PREG_SET_ORDER); $at = '';
    foreach ($A as $a) if (in_array(strtolower($a[1]), ['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'points'], true) && preg_match('/^[0-9a-zA-Z.,\s-]{0,3000}$/', $a[2])) $at .= ' ' . strtolower($a[1]) . '="' . $a[2] . '"';
    $out .= '<' . strtolower($m[1]) . $at . '/>';
  }
  return $out;
}
function badgePropre($b, bool $tro): ?array {
  if (!is_array($b)) return null;
  $id = (string) ($b['id'] ?? ''); if (!preg_match('/^[A-Za-z0-9_:.-]{1,80}$/', $id)) return null;
  $t = fn($k, $n) => mb_substr(trim((string) ($b[$k] ?? '')), 0, $n);
  return ['id' => $id, 'lib' => $t('lib', 60), 'desc' => $t('desc', 160), 'cat' => $tro ? 'Trophée' : $t('cat', 30),
    'forme' => in_array($b['forme'] ?? '', BG_FORMES_OK, true) ? $b['forme'] : 'cercle', 'coul' => in_array($b['coul'] ?? '', BG_COUL_OK, true) ? $b['coul'] : 'or',
    'ico' => icoPropre($b['ico'] ?? ''), 'emoji' => $t('emoji', 8), 'n' => max(1, min(999, (int) ($b['n'] ?? 1))),
    'date' => preg_match('/^\d{4}-\d\d-\d\d$/', (string) ($b['date'] ?? '')) ? $b['date'] : ''];
}
/* Composition des classes par le Cahier de suivi (Augustin, 06/12/2026 : « le cahier fait la composition des classes, avec la possibilité de
   modification si besoin, par exemple pour des élèves en tutorat »). Le Cahier envoie ses classes et ses élèves (classes [{nom, eleves [{cid, el, prenom, ini, code}]}]) ;
   le Laboratoire AJOUTE seulement ce qui manque : la classe (même nom, accents et espaces ignorés) et l'élève (id = cid, prénom rendu unique par l'initiale du nom).
   Il ne retire, ne renomme et ne déplace jamais rien : les changements faits à la main dans l'espace professeur (élève en tutorat, prénom modifié) restent. */
/* nom de classe comparé sans accents, espaces ni exposants : « 6ᵉ 6 », « 6e6 » et « 6ème 6 » sont la même classe */
function cleClasse($s): string { return preg_replace('/^(\d)(?:eme|er|re|e)/', '$1', norm(str_replace(['ᵉ', 'ʳ', 'ᵈ'], ['e', 'r', 'd'], (string) $s))); }
function composerClasses(array $CC, array &$codes): array {
  $C = classes(); $ids = []; $noms = [];
  foreach ($C['list'] as $c) foreach (($c['eleves'] ?? []) as $e) { $ids[$e['id']] = 1; $noms[norm($e['prenom'])] = 1; }
  $ajouts = []; $absents = []; $nouvClasses = []; $vus = [];
  foreach (array_slice($CC, 0, 20) as $k) {
    $nom = mb_substr(trim((string) ($k['nom'] ?? '')), 0, 40); if ($nom === '' || !is_array($k['eleves'] ?? null)) continue;
    $i = null; foreach ($C['list'] as $j => $c) if (cleClasse($c['nom']) === cleClasse($nom)) { $i = $j; break; }
    if ($i === null) { $C['list'][] = ['id' => bin2hex(random_bytes(6)), 'nom' => $nom, 'code' => preg_replace('/[^0-9a-z]/i', '', norm($nom)) . '-' . bin2hex(random_bytes(2)), 'eleves' => []]; $i = count($C['list']) - 1; $nouvClasses[] = $nom; }
    $cl = &$C['list'][$i]; $ici = []; foreach ($cl['eleves'] as $e) $ici[norm($e['prenom'])] = $e['id'];
    foreach (array_slice($k['eleves'], 0, 60) as $x) {
      $cid = (string) ($x['cid'] ?? ''); $el = (string) ($x['el'] ?? ''); $pr = mb_substr(trim((string) ($x['prenom'] ?? '')), 0, 50);
      if (!okId($cid) || $pr === '') continue;
      if (($el !== '' && isset($ids[$el])) || isset($ids[$cid])) { $vus[$el !== '' && isset($ids[$el]) ? $el : $cid] = 1; continue; }
      if (isset($ici[norm($pr)])) { $vus[$ici[norm($pr)]] = 1; continue; } /* déjà là, saisi à la main : le Cahier le reliera par classe + prénom */
      $p = $pr; $ini = mb_strtoupper(mb_substr(trim((string) ($x['ini'] ?? '')), 0, 1));
      if (isset($noms[norm($p)]) && $ini !== '') $p .= ' ' . $ini . '.';
      for ($n = 2; isset($noms[norm($p)]); $n++) $p = $pr . ' ' . $n;
      $cl['eleves'][] = ['id' => $cid, 'prenom' => $p, 'src' => 'cahier']; $ids[$cid] = 1; $noms[norm($p)] = 1; $vus[$cid] = 1;
      if (preg_match('/^\d{4}$/', (string) ($x['code'] ?? ''))) $codes[$cid] = hBilans($cid, (string) $x['code']);
      $ajouts[] = ['cl' => $cl['id'], 'el' => $cid, 'prenom' => $p, 'classe' => $cl['nom']];
    }
    foreach ($cl['eleves'] as $e) if (!isset($vus[$e['id']])) $absents[] = ['cl' => $cl['id'], 'el' => $e['id'], 'prenom' => $e['prenom'], 'classe' => $cl['nom']];
    unset($cl);
  }
  if ($ajouts || $nouvClasses) ecrireClasses($C);
  $R = lireJ('cahier-classes.json', []); $R = is_array($R) ? $R : [];
  $hist = array_slice(array_merge($R['ajouts'] ?? [], array_map(fn($a) => $a + ['le' => maintenant()], $ajouts)), -200);
  ecrireJ('cahier-classes.json', ['date' => maintenant(), 'classes' => array_values(array_map(fn($k) => (string) ($k['nom'] ?? ''), $CC)), 'ajouts' => $hist, 'absents' => $absents]);
  return ['classes' => count($nouvClasses), 'eleves' => count($ajouts)];
}
function recevoirBadgesCahier($args): array {
  $L = is_array($args['eleves'] ?? null) ? $args['eleves'] : null; if ($L === null) return ['ok' => false, 'erreur' => 'Liste « eleves » manquante.'];
  $compo = null; $codes0 = lireJ('codes-bilans.json', []); $codes0 = is_array($codes0) ? $codes0 : [];
  if (is_array($args['classes'] ?? null)) { $c0 = $codes0; $compo = avecVerrou('classes', function () use ($args, &$codes0) { return composerClasses($args['classes'], $codes0); }); if ($codes0 !== $c0) ecrireJ('codes-bilans.json', $codes0 ?: new stdClass()); }
  $connus = []; foreach (classes()['list'] as $c) foreach (($c['eleves'] ?? []) as $e) $connus[$e['id']] = 1;
  $out = []; $comp = []; $avecComp = false; $ign = 0; $codes = lireJ('codes-bilans.json', []); $codes = is_array($codes) ? $codes : []; $avant = $codes;
  foreach (array_slice($L, 0, 2000) as $x) {
    $el = (string) ($x['el'] ?? ''); if (!isset($connus[$el])) { $ign++; continue; }
    /* code par défaut de « Mes bilans » (lot 6) : JJMM de la date de naissance, envoyé par le Cahier, jamais gardé en clair */
    if (preg_match('/^\d{4}$/', (string) ($x['code'] ?? ''))) $codes[$el] = hBilans($el, (string) $x['code']);
    /* comportement (05/12/2026) : note de vie de classe par trimestre + historique daté, gardés à part dans cahier-comport.json */
    if (array_key_exists('comport', $x)) { $avecComp = true; $k = comportPropre($x['comport']); if ($k) $comp[$el] = $k; }
    $out[$el] = ['n' => max(0, (int) ($x['n'] ?? 0)), 'dif' => max(0, (int) ($x['dif'] ?? 0)), 'pass' => max(0, (int) ($x['pass'] ?? 0)), 'actif' => !empty($x['actif']),
      'graphie' => !empty($x['graphie']), /* « Problèmes de graphie ? » = Oui dans le Cahier (05/12/2026) : atelier de calligraphie mis en évidence */
      'badges' => array_values(array_filter(array_map(fn($b) => badgePropre($b, false), array_slice((array) ($x['badges'] ?? []), 0, 300)))),
      'trophees' => array_values(array_filter(array_map(fn($b) => badgePropre($b, true), array_slice((array) ($x['trophees'] ?? []), 0, 50))))];
  }
  /* catalogue complet du Cahier (22/11/2026) : pour montrer à l'élève, en gris, les badges qui restent à gagner. Absent (ancien Cahier) : on garde le précédent. */
  $K = is_array($args['catalogue'] ?? null) ? $args['catalogue'] : null;
  if ($K !== null) $cat = ['cats' => array_values(array_filter(array_map(fn($c) => mb_substr(trim((string) $c), 0, 30), array_slice((array) ($K['cats'] ?? []), 0, 30)), 'strlen')),
    'badges' => array_values(array_filter(array_map(fn($b) => badgePropre($b, false), array_slice((array) ($K['badges'] ?? []), 0, 400)))),
    'trophees' => array_values(array_filter(array_map(fn($b) => badgePropre($b, true), array_slice((array) ($K['trophees'] ?? []), 0, 60))))];
  else $cat = lireJ('cahier-badges.json', [])['catalogue'] ?? null;
  ecrireJ('cahier-badges.json', ['date' => maintenant(), 'eleves' => $out ?: new stdClass(), 'catalogue' => $cat]);
  if ($codes !== $avant) ecrireJ('codes-bilans.json', $codes ?: new stdClass());
  /* ancien Cahier (pas de « comport ») : on garde la copie précédente du comportement */
  if ($avecComp) avecVerrou('cahier-comport', fn() => ecrireJ('cahier-comport.json', ['date' => maintenant(), 'eleves' => $comp ?: new stdClass()]));
  return ['ok' => true, 'eleves' => count($out), 'ignores' => $ign, 'codes' => count(array_intersect_key($codes, $out)), 'comport' => $avecComp ? count($comp) : null, 'composition' => $compo];
}
/* « Mon comportement » (Augustin, 05/12/2026 : « un onglet Mon comportement avec un accès à la note de vie de classe (page comportement du
   cahier de suivi) avec un historique daté des actions ») : envoyé par le Cahier avec les badges, champ « comport » de chaque élève :
   { notes: [{t, note, figee, le, pts, badges}], calc: {depart, pt, tampon, passeport}, passeport, hist: [{date, t, lib, type, val, ico, emoji}] } */
function comportPropre($k): ?array {
  if (!is_array($k)) return null;
  $num = fn($v, $a, $b) => is_numeric($v) ? max($a, min($b, round((float) $v, 2))) : null;
  $jour = fn($v) => preg_match('/^\d{4}-\d\d-\d\d$/', (string) $v) ? (string) $v : '';
  $notes = [];
  foreach (array_slice((array) ($k['notes'] ?? []), 0, 3) as $n) {
    if (!is_array($n)) continue; $t = (int) ($n['t'] ?? 0); if ($t < 1 || $t > 3) continue;
    $notes[] = ['t' => $t, 'note' => $num($n['note'] ?? null, 0, 20), 'figee' => !empty($n['figee']), 'le' => $jour($n['le'] ?? ''),
      'pts' => (int) $num($n['pts'] ?? 0, -999, 999), 'badges' => (int) $num($n['badges'] ?? 0, 0, 999)];
  }
  $c = is_array($k['calc'] ?? null) ? $k['calc'] : [];
  $hist = [];
  foreach (array_slice((array) ($k['hist'] ?? []), 0, 600) as $e) {
    if (!is_array($e) || !preg_match('/^\d{4}-\d\d-\d\d(T[0-9:.]{5,12}Z?)?$/', (string) ($e['date'] ?? ''))) continue;
    $type = in_array($e['type'] ?? '', ['pos', 'neg', 'tampon'], true) ? $e['type'] : (((float) ($e['val'] ?? 0)) < 0 ? 'neg' : 'pos');
    $hist[] = ['date' => (string) $e['date'], 't' => max(0, min(3, (int) ($e['t'] ?? 0))), 'lib' => mb_substr(trim((string) ($e['lib'] ?? '')), 0, 80), 'type' => $type,
      'val' => $type === 'tampon' ? 0 : (int) $num($e['val'] ?? 0, -99, 99), 'ico' => icoPropre($e['ico'] ?? ''), 'emoji' => mb_substr(trim((string) ($e['emoji'] ?? '')), 0, 8)];
  }
  /* alertes de l'élève (05/12/2026) : choisies par le Cahier (LAB_ALERTES), texte court */
  $al = [];
  foreach (array_slice((array) ($k['alertes'] ?? []), 0, 40) as $a) {
    if (!is_array($a)) continue; $txt = mb_substr(trim((string) ($a['txt'] ?? '')), 0, 200); if ($txt === '') continue;
    $al[] = ['lab' => mb_substr(trim((string) ($a['lab'] ?? '')), 0, 40), 'txt' => $txt, 'date' => $jour($a['date'] ?? ''), 'cls' => ($a['cls'] ?? '') === 'sun' ? 'sun' : 'red'];
  }
  /* fins des trimestres 1 et 2 de la classe, réglées dans l'Accueil du Cahier (06/12/2026) : notes de ceintures par trimestre */
  $tr = array_map($jour, array_slice(array_values(is_array($k['trim'] ?? null) ? $k['trim'] : []), 0, 2));
  return ['notes' => $notes, 'passeport' => !empty($k['passeport']), 'hist' => $hist, 'alertes' => $al, 'trim' => $tr,
    'calc' => ['depart' => $num($c['depart'] ?? null, 0, 20), 'pt' => $num($c['pt'] ?? null, 0, 20), 'tampon' => $num($c['tampon'] ?? null, 0, 20), 'passeport' => $num($c['passeport'] ?? null, 0, 20), 'labDemi' => !empty($c['labDemi'])]];
}
/* Espace élève : badges du Laboratoire et des ceintures (calculés ici) + badges du Cahier */
function badgesEleve(string $cl, string $el): array {
  $c = classeParId($cl); $e = eleveDe($c, $el); if (!$c || !$e) return ['labo' => new stdClass(), 'cahier' => null];
  $niv = preg_match('/([3456])/', (string) $c['nom'], $m) ? $m[1] : '';
  $x = eleveCahier($c, $e, $niv); $C = lireJ('cahier-badges.json', []); $moi = $C['eleves'][$el] ?? null;
  return ['labo' => $x['badges'], 'stats' => $x['stats'], 'cahier' => $moi, 'cahierDate' => $C['date'] ?? null, 'cahierCatalogue' => $C['catalogue'] ?? null];
}

/* ---------------------------- connecteur MCP pour le Cahier de suivi ----------------------------
   Adresse secrète : /labo/api/mcp/<jeton> (jeton dérivé de secret.key, affiché dans l'espace professeur).
   À ajouter une fois dans claude.ai (Réglages › Connecteurs › connecteur personnalisé, nom « Laboratoire ») :
   le Cahier appelle alors l'outil badges_cahier à chaque ouverture. Lecture seule. */
function jetonMcp(): string { return substr(b64u(hash_hmac('sha256', 'mcp-cahier', secret(), true)), 0, 32); }
function adresseMcp(): string { return 'https://' . ($_SERVER['HTTP_HOST'] ?? 'proflesage.fr') . '/labo/api/mcp/' . jetonMcp(); }
function mcp(string $jeton): void {
  if (!hash_equals(jetonMcp(), $jeton)) { usleep(400000); erreur('Adresse inconnue.', 404); }
  $m = $_SERVER['REQUEST_METHOD'] ?? '';
  if ($m === 'GET' || $m === 'DELETE') { header('Allow: POST'); http_response_code(405); exit; }
  if ($m !== 'POST') erreur('Méthode non permise.', 405);
  $req = json_decode((string) file_get_contents('php://input'), true);
  if (!is_array($req)) repondre(['jsonrpc' => '2.0', 'id' => null, 'error' => ['code' => -32700, 'message' => 'Parse error']], 400);
  $lot = isset($req[0]); $rep = [];
  foreach ($lot ? $req : [$req] as $q) { $r = mcpUn(is_array($q) ? $q : []); if ($r !== null) $rep[] = $r; }
  if (!$rep) { http_response_code(202); exit; }
  repondre($lot ? $rep : $rep[0]);
}
function mcpUn(array $q): ?array {
  $id = $q['id'] ?? null; $meth = (string) ($q['method'] ?? ''); $p = is_array($q['params'] ?? null) ? $q['params'] : [];
  if (!array_key_exists('id', $q)) return null; /* notification */
  $ok = fn($res) => ['jsonrpc' => '2.0', 'id' => $id, 'result' => $res];
  $ko = fn(int $c, string $msg) => ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $c, 'message' => $msg]];
  $outil = ['name' => 'badges_cahier', 'title' => 'Badges et ceintures du Laboratoire',
    'description' => "Badges du Laboratoire (avec leur date d'obtention), ceintures réussies ou validées et quelques chiffres (temps de travail, séries, réussite) de tous les élèves de toutes les classes. Format labo-cahier-1, lu par le Cahier de suivi.",
    'inputSchema' => ['type' => 'object', 'properties' => new stdClass(), 'additionalProperties' => false],
    'annotations' => ['title' => 'Badges et ceintures du Laboratoire', 'readOnlyHint' => true, 'destructiveHint' => false, 'idempotentHint' => true, 'openWorldHint' => false]];
  $b = ['type' => 'object', 'properties' => ['id' => ['type' => 'string'], 'lib' => ['type' => 'string'], 'desc' => ['type' => 'string'], 'cat' => ['type' => 'string'], 'forme' => ['type' => 'string'], 'coul' => ['type' => 'string'],
    'ico' => ['type' => 'string', 'description' => 'Tracés SVG de l’icône (viewBox 24)'], 'emoji' => ['type' => 'string'], 'n' => ['type' => 'integer'], 'date' => ['type' => 'string', 'description' => 'YYYY-MM-DD']], 'required' => ['id', 'lib']];
  $envoi = ['name' => 'envoyer_badges_cahier', 'title' => 'Envoyer les badges du Cahier au Laboratoire',
    'description' => "Remplace la copie des badges du Cahier de suivi gardée par le Laboratoire (badges obtenus et trophées de chaque élève, identifié par son id Laboratoire, catalogue complet des badges, et comportement : notes de vie de classe et historique daté), pour que chaque élève les voie dans son espace.",
    'inputSchema' => ['type' => 'object', 'properties' => ['eleves' => ['type' => 'array', 'items' => ['type' => 'object', 'properties' => ['el' => ['type' => 'string'], 'n' => ['type' => 'integer'], 'dif' => ['type' => 'integer'], 'pass' => ['type' => 'integer'], 'actif' => ['type' => 'boolean'], 'code' => ['type' => 'string', 'description' => 'Code par défaut de « Mes bilans » : 4 chiffres, JJMM de la date de naissance (gardé haché)'],
      'badges' => ['type' => 'array', 'items' => $b], 'trophees' => ['type' => 'array', 'items' => $b],
      'comport' => ['type' => 'object', 'description' => 'Comportement de l’élève pour son onglet « Mon comportement » : notes de vie de classe par trimestre (notes [{t, note, figee, le YYYY-MM-DD, pts, badges}]), réglages du calcul (calc {depart, pt, tampon, passeport}), passeport (booléen) historique daté (hist [{date ISO, t, lib, type pos|neg|tampon, val, ico, emoji}]) et alertes de l’élève (alertes [{lab, txt, date YYYY-MM-DD, cls red|sun}])']], 'required' => ['el']]],
      'classes' => ['type' => 'array', 'description' => 'Composition des classes du Cahier : le Laboratoire ajoute les classes et les élèves qui lui manquent (jamais de retrait). cid = 12 premiers caractères hexadécimaux de sha256("labo:" + id du Cahier), el = id Laboratoire s’il est déjà relié, ini = initiale du nom, code = JJMM de naissance',
        'items' => ['type' => 'object', 'properties' => ['nom' => ['type' => 'string'], 'eleves' => ['type' => 'array', 'items' => ['type' => 'object', 'properties' => ['cid' => ['type' => 'string'], 'el' => ['type' => 'string'], 'prenom' => ['type' => 'string'], 'ini' => ['type' => 'string'], 'code' => ['type' => 'string']], 'required' => ['cid', 'prenom']]]], 'required' => ['nom', 'eleves']]],
      'catalogue' => ['type' => 'object', 'description' => 'Catalogue complet du Cahier (badges obtenus ou non), pour montrer en gris ceux qui restent à gagner',
        'properties' => ['cats' => ['type' => 'array', 'items' => ['type' => 'string']], 'badges' => ['type' => 'array', 'items' => $b], 'trophees' => ['type' => 'array', 'items' => $b]]]], 'required' => ['eleves']],
    'annotations' => ['title' => 'Envoyer les badges du Cahier au Laboratoire', 'readOnlyHint' => false, 'destructiveHint' => false, 'idempotentHint' => true, 'openWorldHint' => false]];
  switch ($meth) {
    case 'initialize':
      return $ok(['protocolVersion' => is_string($p['protocolVersion'] ?? null) ? $p['protocolVersion'] : '2025-06-18', 'capabilities' => ['tools' => ['listChanged' => false]],
        'serverInfo' => ['name' => 'laboratoire', 'title' => 'Laboratoire de la langue', 'version' => '1.0.0'],
        'instructions' => 'Lecture seule : badges et ceintures des élèves du Laboratoire de la langue (proflesage.fr/labo), pour le Cahier de suivi.']);
    case 'ping': return $ok(new stdClass());
    case 'tools/list': return $ok(['tools' => [$outil, $envoi]]);
    case 'tools/call':
      if (($p['name'] ?? '') === 'envoyer_badges_cahier') { $r = avecVerrou('cahier-badges', fn() => recevoirBadgesCahier(is_array($p['arguments'] ?? null) ? $p['arguments'] : []));
        return $ok(['content' => [['type' => 'text', 'text' => json_encode($r, JSON_UNESCAPED_UNICODE)]], 'structuredContent' => $r, 'isError' => empty($r['ok'])]); }
      if (($p['name'] ?? '') !== 'badges_cahier') return $ko(-32602, 'Outil inconnu.');
      $d = pourCahier();
      return $ok(['content' => [['type' => 'text', 'text' => json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)]], 'structuredContent' => $d, 'isError' => false]);
    default: return $ko(-32601, 'Méthode inconnue.');
  }
}

/* Mot de passe enseignant (audit 07/12/2026) : 10 essais faux depuis une même connexion internet bloquent cette connexion 15 min,
   pour qu'on ne puisse pas essayer des milliers de mots de passe. L'adresse n'est gardée que hachée (illisible), au plus 1 h.
   Renvoie true (juste), false (faux) ou null (bloqué). */
function mdpProfJuste(string $donne): ?bool {
  $mdp = (string) (config()['prof_mdp'] ?? ''); if ($mdp === '') return false;
  $ok = hash_equals(hash('sha256', $mdp), hash('sha256', $donne));
  $ip = substr(hash_hmac('sha256', 'ip/' . ($_SERVER['REMOTE_ADDR'] ?? ''), secret()), 0, 20);
  $f = chemin('essais-prof.json');
  if ($ok && !is_file($f)) return true;
  return avecVerrou('essais-prof', function () use ($ok, $ip) {
    $E = lireJ('essais-prof.json', []); $E = is_array($E) ? $E : []; $now = time(); $avant = $E;
    foreach ($E as $k => $x) if (!is_array($x) || (int) ($x['t'] ?? 0) < $now - 3600) unset($E[$k]);
    $x = $E[$ip] ?? ['n' => 0, 't' => $now, 'b' => 0]; $r = $ok;
    if ((int) ($x['b'] ?? 0) > $now) $r = null;
    elseif ($ok) unset($E[$ip]);
    else { $x['n'] = (int) $x['n'] + 1; $x['t'] = $now; if ($x['n'] >= 10) { $x['b'] = $now + 900; $x['n'] = 0; } $E[$ip] = $x; }
    if ($E !== $avant) { if ($E) ecrireJ('essais-prof.json', $E); else @unlink(chemin('essais-prof.json')); }
    return $r;
  });
}
/* ---------------------------- aiguillage ---------------------------- */
function traiter(): void {
  $o = $_SERVER['HTTP_ORIGIN'] ?? '';
  $chemin = (string) parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
  $action = isset($_GET['a']) ? (string) $_GET['a'] : preg_replace('#^.*/api/?#', '', $chemin);
  $action = trim((string) $action, '/');
  if ($o && in_array($o, ORIGINES, true)) { header("Access-Control-Allow-Origin: $o"); header('Vary: Origin'); header('Access-Control-Allow-Methods: POST, OPTIONS'); header('Access-Control-Allow-Headers: content-type, x-prof'); header('Access-Control-Max-Age: 86400'); }
  if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
  if (preg_match('#^mcp/([A-Za-z0-9_-]{1,64})$#', $action, $mm)) { try { mcp($mm[1]); } catch (Throwable $e) { error_log('labo mcp: ' . $e->getMessage()); erreur('Erreur du serveur.', 500); } }
  if ($action === 'documents-fichier' && ($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') { try { docServir(); } catch (Throwable $e) { error_log('labo documents: ' . $e->getMessage()); erreur('Erreur du serveur.', 500); } }
  if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') erreur('Méthode non permise.', 405);
  $brut = (string) file_get_contents('php://input');
  if (strlen($brut) > 30 * 1024 * 1024) erreur('Envoi trop volumineux.', 413);
  $body = json_decode($brut, true); if (!is_array($body)) $body = [];
  try {
    if (strpos($action, 'prof/') === 0) {
      $juste = mdpProfJuste((string) ($_SERVER['HTTP_X_PROF'] ?? ''));
      if ($juste === null) { usleep(400000); erreur('Trop d’essais de mot de passe : réessayez dans 15 min.', 429); }
      if (!$juste) { usleep(400000); erreur('Mot de passe enseignant incorrect.', 403); }
      prof(substr($action, 5), $body);
    }
    eleve($action, $body);
  } catch (Throwable $e) {
    error_log('labo: ' . $e->getMessage() . ' @' . $e->getFile() . ':' . $e->getLine());
    erreur('Erreur du serveur.', 500);
  }
}
/* flashcards-prof/index.php inclut ce fichier pour ses réglages : il définit LABO_SANS_AIGUILLAGE avant */
if (!defined('LABO_SANS_AIGUILLAGE')) traiter();
