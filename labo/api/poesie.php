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
function poesieEleve(string $action, array $body): void {
  if ($action !== 'poesie-textes') return;
  $j = lireJeton($body['jeton'] ?? '');
  if (!$j) erreur('Connecte-toi au Laboratoire pour lire ce poème.', 401);
  $rec = lireJ(recRel($j['cl'], $j['el']));
  if (!$rec || (int) ($rec['pv'] ?? 0) !== $j['pv']) erreur('Session expirée : reconnecte-toi.', 401);
  repondre(['textes' => poesieTextes() ?: new stdClass()]);
}
function poesieProf(string $action): void {
  if ($action === 'poesie-textes') repondre(['textes' => poesieTextes() ?: new stdClass()]);
}
