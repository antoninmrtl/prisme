// Records locaux. try/catch : en navigation privée ou dans l'iframe d'un portail, localStorage peut être refusé.
// Clés : 'prisme.best' (partie normale) et 'prisme.jour.AAAAMMJJ' (Partie du jour).
const memory = {};
export function loadBest(key = 'prisme.best') {
  try { return Math.max(memory[key] || 0, Number(localStorage.getItem(key)) || 0); } catch { return memory[key] || 0; }
}
/** Enregistre le score s'il bat le record ; renvoie true si c'est un nouveau record. */
export function saveBest(s, key = 'prisme.best') {
  if (!(s > loadBest(key))) return false;
  memory[key] = s;
  try { localStorage.setItem(key, String(s)); } catch { /* ignoré */ }
  return true;
}
