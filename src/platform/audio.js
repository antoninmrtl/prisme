// Sons synthétisés (WebAudio), aucun fichier. Chaque rebond monte d'une note dans une gamme pentatonique.
const PENTA = [0, 2, 4, 7, 9];
let ctx = null, master = null, hum = null;
// Son coupé ou non, retenu d'une partie à l'autre (try/catch : localStorage peut être refusé).
let muted = false;
try { muted = localStorage.getItem('prisme.muet') === '1'; } catch { /* ignoré */ }
export const isMuted = () => muted;
export function setMuted(on) {
  muted = on;
  try { localStorage.setItem('prisme.muet', on ? '1' : '0'); } catch { /* ignoré */ }
  if (master) master.gain.value = on ? 0 : 0.45;
}

/** À appeler dans un geste du joueur (iOS n'autorise le son qu'après un toucher). */
export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.45; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}

const note = (step) => 392 * 2 ** ((PENTA[step % 5] + 12 * Math.floor(step / 5)) / 12);

function blip(freq, { type = 'sine', dur = 0.16, vol = 0.3, bend = 1.5, delay = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * bend, t + dur * 0.4);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

/** Cible détruite : plus il y a eu de rebonds, plus c'est aigu et brillant. */
export function killSound(bounce, rank = 0) {
  const f = note(bounce * 2 + rank);
  blip(f, { type: 'triangle', vol: 0.25, dur: 0.22, bend: 1.25 });
  blip(f * 2, { vol: 0.06 + 0.03 * bounce, dur: 0.3, bend: 1, delay: 0.03 });
}
export function escapeSound() { blip(140, { type: 'sawtooth', vol: 0.16, dur: 0.35, bend: 0.5 }); }
export function overSound() { [4, 2, 0].forEach((s, i) => blip(note(s), { type: 'triangle', vol: 0.18, dur: 0.4, bend: 0.9, delay: i * 0.14 })); }

/** Bourdonnement du rayon : sa hauteur suit le nombre de cibles qu'il charge. */
export function setHum(level) {
  if (!ctx) return;
  if (!hum) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = 110; g.gain.value = 0;
    o.connect(g).connect(master); o.start();
    hum = { o, g };
  }
  const t = ctx.currentTime;
  hum.g.gain.setTargetAtTime(level > 0 ? 0.05 : 0, t, 0.05);
  hum.o.frequency.setTargetAtTime(110 + 40 * level, t, 0.05);
}

/** Petit carillon d'annonce (mur doré, éventail, vie). */
export function chime(k = 0) { [0, 2, 4].forEach((s, i) => blip(note(s + 5 + k), { type: 'sine', vol: 0.12, dur: 0.35, bend: 1, delay: i * 0.07 })); }

/** Surchauffe : sifflement qui descend, comme du métal qui refroidit. */
export function overheatSound() {
  blip(1400, { type: 'sawtooth', vol: 0.05, dur: 0.5, bend: 0.3 });
  blip(700, { type: 'square', vol: 0.04, dur: 0.4, bend: 0.4, delay: 0.05 });
}
/** Gemme fumée : coup sourd et grave. */
export function smokeSound() { blip(95, { type: 'sine', vol: 0.4, dur: 0.45, bend: 0.5 }); blip(60, { type: 'triangle', vol: 0.25, dur: 0.6, bend: 0.8, delay: 0.04 }); }
/** Le rayon se rallume : petite montée claire. */
export function beamBackSound() { [0, 4].forEach((s, i) => blip(note(s + 7), { type: 'sine', vol: 0.1, dur: 0.18, bend: 1.05, delay: i * 0.06 })); }
