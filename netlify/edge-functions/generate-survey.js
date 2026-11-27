// POST /api/generate-survey  { topic, count, style }  ->  NDJSON stream
//
// Runs on Netlify (Edge Functions), so the ANTHROPIC_API_KEY environment variable set in the
// Netlify dashboard never reaches the browser. The response is streamed line by line:
//   {"t":"delta","d":"..."}   raw model text, only used to show progress in the editor
//   {"t":"reset"}             the model handed over to a fallback model; restart progress
//   {"t":"done","set":{...}}  the finished question set
//   {"t":"error","message":"..."}
// Streaming keeps the connection alive, so longer generations aren't cut off by a timeout.
import Anthropic from '@anthropic-ai/sdk';

export const config = { path: '/api/generate-survey' };

const MODEL = 'claude-opus-5-5';
const MAX_QUESTIONS = 15;
const MAX_TEXT = 200;

const SURVEY_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'questions'],
  properties: {
    name: { type: 'string', description: 'Short, fun name for the question set' },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['prompt', 'answers'],
        properties: {
          prompt: { type: 'string' },
          answers: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['text', 'points', 'alts'],
              properties: {
                text: { type: 'string' },
                points: { type: 'integer' },
                alts: { type: 'array', items: { type: 'string' } },
              },
            },
          },
        },
      },
    },
  },
};

const SYSTEM_PROMPT = `You write questions for "Top Answers", a party game where two teams guess the most popular answers to survey-style questions.

For each question:
- Phrase it like a survey prompt, e.g. "Name something people do on a rainy day." Questions must be original; don't copy questions from any TV game show.
- Give 5 to 8 answers that real people would plausibly say, ordered from most to least popular.
- Assign made-up but believable survey points: strictly descending, every answer at least 2, totaling between 80 and 100. The top answer usually gets 25-50.
- Keep answer text short (1-4 words), in Title Case as it would appear on a game board.
- In "alts", list 0-3 lowercase alternate wordings a player might say for that answer (synonyms, singular/plural variants), so typed answers can be matched. Don't repeat the answer text itself.
- Avoid overlapping answers within a question, and avoid repeating questions within the set.

Keep everything friendly for a mixed group of friends and family unless the requested style says otherwise. Give the set a short, fun name based on the topic.`;

const enc = new TextEncoder();

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

function getApiKey() {
  // Netlify Edge Functions run on Deno and expose env vars through Netlify.env.
  return globalThis.Netlify?.env?.get('ANTHROPIC_API_KEY') ?? globalThis.process?.env?.ANTHROPIC_API_KEY;
}

function friendlyError(err) {
  if (err instanceof Anthropic.AuthenticationError) return 'The Anthropic API key was rejected. Check ANTHROPIC_API_KEY in Netlify.';
  if (err instanceof Anthropic.PermissionDeniedError) return "The Anthropic API key doesn't have access to this model.";
  if (err instanceof Anthropic.RateLimitError) return 'Too many requests right now. Wait a moment and try again.';
  if (err instanceof Anthropic.BadRequestError) {
    if (/credit|billing|balance/i.test(err.message)) return 'Your Anthropic account is out of credits. Add some at console.anthropic.com.';
    return 'The request was rejected. Try a different topic.';
  }
  if (err instanceof Anthropic.APIConnectionError) return "Couldn't reach Anthropic. Try again.";
  if (err instanceof Anthropic.APIError) return `Anthropic returned an error (${err.status}). Try again.`;
  return 'Something went wrong generating questions. Try again.';
}

/** Text of the final answer: the text blocks after the last fallback hand-over, if any. */
function finalText(message) {
  let start = 0;
  message.content.forEach((block, i) => { if (block.type === 'fallback') start = i + 1; });
  return message.content.slice(start).filter((b) => b.type === 'text').map((b) => b.text).join('');
}

export default async function handler(request) {
  if (request.method !== 'POST') return json(405, { error: 'Use POST.' });

  // Only accept calls from this site's own pages, so other sites can't spend the key.
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return json(403, { error: 'Not allowed.' });

  let body;
  try { body = await request.json(); } catch { return json(400, { error: 'Invalid request.' }); }
  const topic = String(body?.topic ?? '').trim().slice(0, MAX_TEXT);
  const style = String(body?.style ?? '').trim().slice(0, MAX_TEXT);
  const count = Math.min(MAX_QUESTIONS, Math.max(1, Math.round(Number(body?.count) || 10)));
  if (!topic) return json(400, { error: 'Enter a topic.' });

  const apiKey = getApiKey();
  if (!apiKey) return json(500, { error: 'AI generation is not set up: add ANTHROPIC_API_KEY in Netlify, then redeploy.' });

  const client = new Anthropic({ apiKey });
  const userPrompt = `Write ${count} questions.\nTopic: ${topic}${style ? `\nStyle: ${style}` : ''}`;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj) => controller.enqueue(enc.encode(`${JSON.stringify(obj)}\n`));
      try {
        const s = client.beta.messages.stream({
          model: MODEL,
          max_tokens: 16000,
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: userPrompt }],
          output_config: { effort: 'low', format: { type: 'json_schema', schema: SURVEY_SCHEMA } },
          // If the model declines, the API retries on a fallback model within the same call.
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
        });
        s.on('text', (delta) => send({ t: 'delta', d: delta }));
        s.on('streamEvent', (event) => {
          if (event.type === 'content_block_start' && event.content_block?.type === 'fallback') send({ t: 'reset' });
        });
        const message = await s.finalMessage();

        if (message.stop_reason === 'refusal') {
          send({ t: 'error', message: "The AI declined this topic. Try rephrasing it." });
        } else if (message.stop_reason === 'max_tokens') {
          send({ t: 'error', message: 'The answer was cut off. Try fewer questions.' });
        } else {
          const set = JSON.parse(finalText(message));
          send({ t: 'done', set });
        }
      } catch (err) {
        console.error('generate-survey failed:', err);
        send({ t: 'error', message: friendlyError(err) });
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' },
  });
}
