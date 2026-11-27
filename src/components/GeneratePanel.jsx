import { useEffect, useRef, useState } from 'react';
import { generateSurvey } from '../lib/generate.js';

const COUNTS = [5, 8, 10, 12, 15];
const EXAMPLES = ['the 1990s', 'summer vacations', 'our office', 'food and cooking', 'school days'];

/** Modal in the question set editor: describe a topic and let AI write a new set. */
export default function GeneratePanel({ onCreated, onClose }) {
  const [topic, setTopic] = useState('');
  const [style, setStyle] = useState('');
  const [count, setCount] = useState(10);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const close = () => {
    abortRef.current?.abort();
    onClose();
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!topic.trim() || busy) return;
    setBusy(true);
    setError('');
    setProgress(0);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const set = await generateSurvey(
        { topic: topic.trim(), style: style.trim(), count },
        { onProgress: setProgress, signal: controller.signal },
      );
      onCreated(set);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={busy ? undefined : close}>
      <form className="modal card generate-panel" role="dialog" aria-label="Generate questions with AI"
        onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <button type="button" className="btn btn-ghost modal-close" onClick={close} aria-label="Close">✕</button>
        <h2>Generate with AI</h2>
        <p className="hint">Describe a topic and AI writes a new question set with ranked answers and points. You can edit everything afterwards.</p>

        <label className="field">
          <span>Topic</span>
          <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={200} disabled={busy}
            placeholder={`e.g. ${EXAMPLES[Math.floor(Date.now() / 60000) % EXAMPLES.length]}`} autoFocus />
        </label>
        <label className="field">
          <span>Style (optional)</span>
          <input value={style} onChange={(e) => setStyle(e.target.value)} maxLength={200} disabled={busy}
            placeholder="e.g. kid-friendly, silly, for coworkers" />
        </label>
        <label className="field">
          <span>Number of questions</span>
          <select value={count} onChange={(e) => setCount(Number(e.target.value))} disabled={busy}>
            {COUNTS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>

        {busy && (
          <div className="gen-progress" aria-live="polite">
            <div className="gen-bar"><span style={{ width: `${Math.max(4, Math.min(100, (progress / count) * 100))}%` }} /></div>
            <p>{progress === 0 ? 'Thinking up questions…' : `Writing question ${Math.min(progress, count)} of ${count}…`}</p>
          </div>
        )}
        {error && <p className="warn">{error}</p>}

        <div className="modal-actions">
          <button type="button" className="btn" onClick={close}>{busy ? 'Cancel' : 'Close'}</button>
          <button type="submit" className="btn btn-primary" disabled={busy || !topic.trim()}>{busy ? 'Generating…' : 'Generate'}</button>
        </div>
        <p className="hint small">Point values are invented to feel realistic; they don't come from a real survey.</p>
      </form>
    </div>
  );
}
