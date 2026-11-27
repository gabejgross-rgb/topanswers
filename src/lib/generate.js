// Browser side of AI question generation. Calls the Netlify Edge Function
// (netlify/edge-functions/generate-survey.js), which holds the API key.
import { parseImportedSet } from './storage.js';

const ENDPOINT = '/api/generate-survey';

/**
 * Generates a question set. `onProgress(n)` is called with the number of questions written so far.
 * Resolves to a clean set ready to save; rejects with an Error whose message can be shown as-is.
 */
export async function generateSurvey({ topic, count, style }, { onProgress, signal } = {}) {
  let res;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ topic, count, style }),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error("Couldn't reach the server. Check your internet connection.");
  }

  if (res.status === 404 || res.status === 405) {
    throw new Error('AI generation runs on the Netlify site. It isn’t available on this local dev server (use `npx netlify dev` to test locally).');
  }
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error || `Server error (${res.status}).`);
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = '';
  let draft = '';
  let result = null;

  const handle = (line) => {
    if (!line.trim()) return;
    const msg = JSON.parse(line);
    if (msg.t === 'delta') {
      draft += msg.d;
      onProgress?.((draft.match(/"prompt"\s*:/g) || []).length);
    } else if (msg.t === 'reset') {
      draft = '';
      onProgress?.(0);
    } else if (msg.t === 'error') {
      throw new Error(msg.message);
    } else if (msg.t === 'done') {
      result = msg.set;
    }
  };

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    pending += value;
    const lines = pending.split('\n');
    pending = lines.pop();
    lines.forEach(handle);
  }
  handle(pending);

  if (!result) throw new Error('The connection ended before the questions were finished. Try again.');
  // Reuse the import validator: trims text, sorts answers by points, caps at 8 answers.
  return parseImportedSet(result);
}
