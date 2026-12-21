import { STARTER_SET } from '../data/starterQuestions.js';
import { MORE_SETS } from '../data/moreSets.js';
import { HOLIDAY_MIX_PACKS, HOLIDAY_SETS } from '../data/holidaySets.js';

const KEY = 'top-answers.sets.v1';

export function loadCustomSets() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomSets(sets) {
  localStorage.setItem(KEY, JSON.stringify(sets));
}

const REGULAR_SETS = [STARTER_SET, ...MORE_SETS];
export const BUILT_IN_SETS = [...REGULAR_SETS, ...HOLIDAY_SETS];
export const MIX_ALL_ID = 'mix-all';
export const MIX_HOLIDAY_ID = 'mix-holiday';

const promptKey = (q) => q.prompt.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ');

/** Every question from these sets, without repeated prompts. */
function mix(sets) {
  const seen = new Set();
  const out = [];
  for (const s of sets) {
    for (const q of s.questions) {
      const key = promptKey(q);
      if (key && !seen.has(key)) { seen.add(key); out.push(q); }
    }
  }
  return out;
}

/**
 * Every set, plus an "Everything" set that mixes them all. While the Holiday Edition is on, a
 * "Holiday mix" (packs chosen by the Celebrating setting) comes first and the holiday packs join
 * "Everything"; the rest of the year they stay at the end of the list and out of "Everything".
 */
export function allSets(customSets, holiday = { active: false }) {
  const regular = [...REGULAR_SETS, ...customSets];
  if (!holiday.active) {
    return [{ id: MIX_ALL_ID, name: 'Everything (all sets mixed)', builtIn: true, virtual: true, questions: mix(regular) }, ...regular, ...HOLIDAY_SETS];
  }
  const ids = HOLIDAY_MIX_PACKS[holiday.focus] || HOLIDAY_MIX_PACKS.all;
  const packs = HOLIDAY_SETS.filter((s) => ids.includes(s.id));
  return [
    { id: MIX_HOLIDAY_ID, name: `Holiday mix (${packs.map((s) => s.name).join(', ')})`, builtIn: true, virtual: true, questions: mix(packs) },
    { id: MIX_ALL_ID, name: 'Everything (all sets mixed)', builtIn: true, virtual: true, questions: mix([...HOLIDAY_SETS, ...regular]) },
    ...HOLIDAY_SETS,
    ...regular,
  ];
}

export const uid = () => Math.random().toString(36).slice(2, 10);

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Sort answers by points (highest first) and drop blank rows. */
export function cleanQuestion(q) {
  return {
    ...q,
    prompt: q.prompt.trim(),
    answers: q.answers
      .filter((a) => a.text.trim())
      .map((a) => ({ text: a.text.trim(), points: Number(a.points) || 0, alts: (a.alts || []).filter(Boolean) }))
      .sort((x, y) => y.points - x.points)
      .slice(0, 8),
  };
}

/** Validate an imported JSON set; returns a clean set or throws. */
export function parseImportedSet(json) {
  const data = typeof json === 'string' ? JSON.parse(json) : json;
  if (!data || !Array.isArray(data.questions)) throw new Error('File must have a "questions" array.');
  const questions = data.questions.map((q) => {
    if (!q.prompt || !Array.isArray(q.answers)) throw new Error('Each question needs "prompt" and "answers".');
    return cleanQuestion({ id: uid(), prompt: String(q.prompt), answers: q.answers.map((a) => ({ text: String(a.text ?? ''), points: a.points, alts: a.alts })) });
  });
  return { id: uid(), name: String(data.name || 'Imported set'), questions };
}
