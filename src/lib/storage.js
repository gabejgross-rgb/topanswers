import { STARTER_SET } from '../data/starterQuestions.js';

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

export function allSets(customSets) {
  return [STARTER_SET, ...customSets];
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
