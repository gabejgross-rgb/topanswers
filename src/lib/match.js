// Fuzzy matching of a typed answer against a question's answer list (used in the Lightning Round).

const STOP = new Set(['a', 'an', 'the', 'my', 'your', 'some', 'of', 'to', 'and', 'or']);

function stem(word) {
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 4 && word.endsWith('es')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

export function normalize(s) {
  return String(s)
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
    .map(stem)
    .join(' ');
}

function levenshtein(a, b) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

function similarity(input, candidate) {
  if (!input || !candidate) return 0;
  if (input === candidate) return 1;
  const tolerance = Math.max(1, Math.floor(candidate.length / 5));
  if (levenshtein(input, candidate) <= tolerance) return 0.9;
  const shorter = input.length < candidate.length ? input : candidate;
  const longer = shorter === input ? candidate : input;
  if (shorter.length >= 3 && (` ${longer} `).includes(` ${shorter} `)) return 0.8;
  const inTokens = input.split(' ').filter((t) => t.length >= 3);
  const cTokens = candidate.split(' ').filter((t) => t.length >= 3);
  if (inTokens.some((t) => cTokens.some((c) => c === t || levenshtein(t, c) <= 1 && c.length > 4))) return 0.7;
  return 0;
}

/** Returns the index of the best-matching answer, or -1. */
export function matchAnswer(text, answers) {
  const input = normalize(text);
  if (!input) return -1;
  let best = -1;
  let bestScore = 0;
  answers.forEach((a, i) => {
    const candidates = [a.text, ...a.text.split('/'), ...(a.alts || [])].map(normalize);
    const score = Math.max(...candidates.map((c) => similarity(input, c)));
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return bestScore >= 0.7 ? best : -1;
}
