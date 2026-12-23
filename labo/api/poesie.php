<?php
/* =====================================================================
   Poésie au collège (/lire/poesie/, 22/12/2026) : textes des poèmes encore protégés par le droit d'auteur.
   Augustin, 22/12/2026 : « ok pour tous les textes dans l'espace réservé » → ils ne sont donnés qu'aux élèves
   connectés au Laboratoire (jeton de session) et au professeur (mot de passe, route prof/poesie-textes).
   Les textes sont dans poesie-textes.json (même dossier ; .htaccess interdit de le lire directement).
   Format : { "<numéro de chapitre>": { "x": "texte", "ex": true|false } }
   ===================================================================== */
declare(strict_types=1);

function poesieTextes(): array {
  static $T = null;
  if ($T === null) { $T = json_decode((string) @file_get_contents(__DIR__ . '/poesie-textes.json'), true); if (!is_array($T)) $T = []; }
  return $T;
}
/* ---------------------------------------------------------------------
   Recueil, lectures et récitations gardés sur le compte de l'élève, et badges « Poésie » (Augustin, 23/12/2026).
   Dans la fiche de l'élève, hors de son état synchronisé (comme les gammes validées) :
   $rec['poesie'] = { r: { id: "aaaa-mm-jj" } recueil, j: ["aaaa-mm-jj"] jours de lecture,
     pc: { id: { d: demandé le, v: validé le | r: 1 si à retravailler } } récitations, b: { badge: "jj/mm/aaaa" } }
   Un badge obtenu reste acquis, même si l'élève retire ensuite des poèmes ; seul « Par cœur » suit les validations du professeur.
   poesie-ref.json : { id: { t: titre, a: auteur, s: siècle, f: forme, r: 1 si cité dans un manuel au plus } }
   --------------------------------------------------------------------- */
function poesieRef(): array {
  static $R = null;
  if ($R === null) { $R = json_decode((string) @file_get_contents(__DIR__ . '/poesie-ref.json'), true); if (!is_array($R)) $R = []; }
  return $R;
}
function poesieDe($rec): array {
  $p = is_array($rec['poesie'] ?? null) ? $rec['poesie'] : [];
  foreach (['r', 'j', 'pc', 'b'] as $k) if (!is_array($p[$k] ?? null)) $p[$k] = [];
  return $p;
}
/* ce que la page montre : objets vides et non listes vides (les identifiants sont des nombres) */
function poesieVue(array $p): array {
  return ['r' => (object) $p['r'], 'j' => count($p['j']), 'pc' => (object) $p['pc'], 'b' => (object) $p['b']];
}
/* ajoute les badges gagnés ; renvoie les nouveaux */
function poesieBadges(array &$p): array {
  $R = poesieRef(); $s = []; $f = []; $rares = 0; $n = count($p['r']); $auj = date('d/m/Y'); $nv = [];
  foreach ($p['r'] as $id => $_) { $x = $R[$id] ?? null; if (!$x) continue;
    if (!empty($x['s'])) $s[$x['s']] = 1; $f[$x['f']] = 1; if (!empty($x['r'])) $rares++; }
  $ok = ['po-premier' => $n >= 1, 'po-10' => $n >= 10, 'po-25' => $n >= 25, 'po-siecles' => count($s) >= 5, 'po-formes' => count($f) >= 4, 'po-perles' => $rares >= 5, 'po-5jours' => count($p['j']) >= 5];
  foreach ($ok as $id => $o) if ($o && empty($p['b'][$id])) { $p['b'][$id] = $auj; $nv[] = $id; }
  $v = array_values(array_filter(array_map(fn($x) => (string) ($x['v'] ?? ''), $p['pc']))); sort($v);
  if ($v) { if (empty($p['b']['po-coeur'])) $nv[] = 'po-coeur'; $p['b']['po-coeur'] = implode('/', array_reverse(explode('-', $v[0]))); } else unset($p['b']['po-coeur']);
  return $nv;
}
function poesieEleve(string $action, array $body): void {
  if ($action !== 'poesie-textes' && $action !== 'poesie-compte') return;
  $j = lireJeton($body['jeton'] ?? '');
  if (!$j) erreur('Connecte-toi au Laboratoire pour lire ce poème.', 401);
  if ($action === 'poesie-textes') {
    $rec = lireJ(recRel($j['cl'], $j['el']));
    if (!$rec || (int) ($rec['pv'] ?? 0) !== $j['pv']) erreur('Session expirée : reconnecte-toi.', 401);
    repondre(['textes' => poesieTextes() ?: new stdClass()]);
  }
  /* poesie-compte : { jeton, ops: [ { o: "+" ajouter | "-" retirer | "lu" | "rec" demander à réciter | "rx" annuler la demande, i: id } ] } */
  avecVerrou("{$j['cl']}-{$j['el']}", function () use ($j, $body) {
    $rel = recRel($j['cl'], $j['el']); $rec = lireJ($rel);
    if (!$rec || (int) ($rec['pv'] ?? 0) !== $j['pv']) erreur('Session expirée : reconnecte-toi.', 401);
    $p = poesieDe($rec); $avant = json_encode($p); $R = poesieRef(); $auj = date('Y-m-d'); $evts = [];
    foreach (array_slice(is_array($body['ops'] ?? null) ? $body['ops'] : [], 0, 300) as $x) {
      if (!is_array($x)) continue;
      $o = chaine($x['o'] ?? ''); $i = chaine($x['i'] ?? ''); if (!isset($R[$i])) continue;
      if ($o === '+') { if (!isset($p['r'][$i])) $p['r'][$i] = $auj; }
      elseif ($o === '-') unset($p['r'][$i]);
      elseif ($o === 'lu') { if (!in_array($auj, $p['j'], true)) { $p['j'][] = $auj; $p['j'] = array_slice($p['j'], -200); } }
      elseif ($o === 'rec') {
        $attente = count(array_filter($p['pc'], fn($y) => empty($y['v']) && empty($y['r'])));
        if ((empty($p['pc'][$i]) || !empty($p['pc'][$i]['r'])) && $attente < 10) { $p['pc'][$i] = ['d' => $auj]; $evts[] = ['ts' => maintenant(), 't' => 'recitation', 'id' => $i, 'quoi' => 'demande', 'nom' => $R[$i]['t']]; }
      }
      elseif ($o === 'rx') { if (isset($p['pc'][$i]) && empty($p['pc'][$i]['v'])) unset($p['pc'][$i]); }
    }
    $nv = poesieBadges($p);
    if (json_encode($p) !== $avant) { $rec['poesie'] = $p; ecrireJ($rel, $rec); if ($evts) ajouterJournal($j['cl'], $j['el'], $evts); }
    repondre(['poesie' => poesieVue($p), 'nv' => $nv]);
  });
}
/* tableau de bord du professeur : récitations avec le titre et le poète, badges */
function poesieTableau($rec): array {
  $p = poesieDe($rec); $R = poesieRef(); $L = [];
  foreach ($p['pc'] as $i => $x) if (isset($R[$i])) $L[] = ['id' => (string) $i, 't' => $R[$i]['t'], 'a' => $R[$i]['a'], 'd' => $x['d'] ?? '', 'v' => $x['v'] ?? '', 'r' => empty($x['r']) ? 0 : 1];
  return ['b' => (object) $p['b'], 'n' => count($p['r']), 'pc' => $L];
}
function poesieProf(string $action, array $body = []): void {
  if ($action === 'poesie-textes') repondre(['textes' => poesieTextes() ?: new stdClass()]);
  if ($action === 'poesie-recitation') { /* { cl, el, id, op: valider | reprendre | retirer (annule la validation) } */
    $cl = $body['cl'] ?? ''; $el = $body['el'] ?? ''; $i = chaine($body['id'] ?? ''); $op = chaine($body['op'] ?? '');
    if (!okId($cl) || !okId($el)) erreur('Élève inconnu.');
    if (!isset(poesieRef()[$i]) || !in_array($op, ['valider', 'reprendre', 'retirer'], true)) erreur('Récitation inconnue.');
    avecVerrou("$cl-$el", function () use ($cl, $el, $i, $op) {
      $rel = recRel($cl, $el); $rec = lireJ($rel); if (!$rec) erreur('Élève sans progression.', 404);
      $p = poesieDe($rec); if (!isset($p['pc'][$i])) erreur('Cette demande a été annulée par l’élève.', 404);
      $d = $p['pc'][$i]['d'] ?? date('Y-m-d');
      $p['pc'][$i] = $op === 'valider' ? ['d' => $d, 'v' => date('Y-m-d')] : ($op === 'reprendre' ? ['d' => $d, 'r' => 1] : ['d' => $d]);
      poesieBadges($p); $rec['poesie'] = $p; ecrireJ($rel, $rec);
      ajouterJournal($cl, $el, [['ts' => maintenant(), 't' => 'recitation', 'id' => $i, 'quoi' => $op, 'nom' => poesieRef()[$i]['t']]]);
      repondre(['ok' => true, 'poesie' => poesieTableau($rec)]);
    });
  }
}
