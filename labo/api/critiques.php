<?php
/* =====================================================================
   Critiques complètes de la revue Lecture Jeune (23/12/2026), pour la bulle du cartouche « Sélection de Lecture Jeune »
   (Lire au collège et Lectures de vacances ; bibliotheque/lecture-jeune.js).
   Textes sous droits : même règle que les poèmes (poesie.php), donnés seulement aux élèves connectés au Laboratoire
   et au professeur (route prof/critique-lj). Le public garde le résumé et une courte citation.
   Une seule critique par demande : { isbn } → { avis: [ { t: texte, s: signature } ] }, avis vide si la revue n'a pas d'article.
   Données : critiques-lj.json (même dossier ; .htaccess interdit de le lire directement).
   ===================================================================== */
declare(strict_types=1);

function critiqueRepondre(array $body): void {
  $isbn = $body['isbn'] ?? '';
  if (!is_string($isbn) || !preg_match('/^\d{13}$/', $isbn)) erreur('Livre inconnu.');
  $T = json_decode((string) @file_get_contents(__DIR__ . '/critiques-lj.json'), true);
  repondre(['avis' => is_array($T) ? ($T[$isbn] ?? []) : []]);
}
function critiqueEleve(string $action, array $body): void {
  if ($action !== 'critique-lj') return;
  $j = lireJeton($body['jeton'] ?? '');
  if (!$j) erreur('Connecte-toi pour lire la critique complète.', 401);
  $rec = lireJ(recRel($j['cl'], $j['el']));
  if (!$rec || (int) ($rec['pv'] ?? 0) !== $j['pv']) erreur('Session expirée : reconnecte-toi.', 401);
  critiqueRepondre($body);
}
function critiqueProf(string $action, array $body): void {
  if ($action === 'critique-lj') critiqueRepondre($body);
}
