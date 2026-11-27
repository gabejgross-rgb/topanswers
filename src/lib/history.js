// Remembers which questions have been played on this device, so games use unplayed questions first
// and only repeat once every question in the chosen set has come up.
const KEY = 'top-answers.played.v1';

/** Stable identity for a question across sets and edits: its prompt, normalized. */
export const questionKey = (q) => String(q.prompt || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function loadPlayed() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
}

function save(played) {
  try { localStorage.setItem(KEY, JSON.stringify([...played])); } catch { /* storage full/blocked */ }
}

/** Marks questions as played. */
export function markPlayed(questions) {
  const played = loadPlayed();
  const before = played.size;
  questions.forEach((q) => { const k = questionKey(q); if (k) played.add(k); });
  if (played.size !== before) save(played);
}

/** Forgets the given questions (or everything), so they count as unplayed again. */
export function clearPlayed(questions) {
  if (!questions) { save(new Set()); return; }
  const played = loadPlayed();
  questions.forEach((q) => played.delete(questionKey(q)));
  save(played);
}
