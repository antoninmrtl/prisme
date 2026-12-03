// Record local. try/catch : en navigation privée ou dans l'iframe d'un portail, localStorage peut être refusé.
const KEY = 'prisme.best';
let memory = 0;
export function loadBest() { try { return Math.max(memory, Number(localStorage.getItem(KEY)) || 0); } catch { return memory; } }
/** Enregistre le score s'il bat le record ; renvoie true si c'est un nouveau record. */
export function saveBest(s) {
  if (!(s > loadBest())) return false;
  memory = s;
  try { localStorage.setItem(KEY, String(s)); } catch { /* ignoré */ }
  return true;
}
