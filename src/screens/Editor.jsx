import { useRef, useState } from 'react';
import { STARTER_SET } from '../data/starterQuestions.js';
import { cleanQuestion, parseImportedSet, uid } from '../lib/storage.js';
import GeneratePanel from '../components/GeneratePanel.jsx';

const MAX_ANSWERS = 8;
const blankAnswer = () => ({ text: '', points: '', alts: [] });
const blankQuestion = () => ({ id: uid(), prompt: '', answers: [blankAnswer(), blankAnswer(), blankAnswer(), blankAnswer()] });

function download(set) {
  const data = { name: set.name, questions: set.questions.map(cleanQuestion).map(({ prompt, answers }) => ({ prompt, answers })) };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${set.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'question-set'}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Editor({ customSets, onChange, onBack }) {
  const [selectedId, setSelectedId] = useState(customSets[0]?.id || STARTER_SET.id);
  const [openQ, setOpenQ] = useState(null);
  const [error, setError] = useState('');
  const [showGenerate, setShowGenerate] = useState(false);
  const fileRef = useRef(null);

  const addGenerated = (generated) => {
    onChange([...customSets, generated]);
    setSelectedId(generated.id);
    setOpenQ(null);
    setShowGenerate(false);
  };

  const sets = [STARTER_SET, ...customSets];
  const set = sets.find((s) => s.id === selectedId) || STARTER_SET;
  const editable = !set.builtIn;

  const saveSet = (next) => onChange(customSets.map((s) => (s.id === next.id ? next : s)));
  const updateQuestion = (qid, fn) => saveSet({ ...set, questions: set.questions.map((q) => (q.id === qid ? fn(q) : q)) });
  const updateAnswer = (qid, ai, patch) =>
    updateQuestion(qid, (q) => ({ ...q, answers: q.answers.map((a, i) => (i === ai ? { ...a, ...patch } : a)) }));

  const addSet = (base) => {
    const next = base
      ? { id: uid(), name: `${base.name} (copy)`, questions: base.questions.map((q) => ({ ...q, id: uid() })) }
      : { id: uid(), name: 'My questions', questions: [blankQuestion()] };
    onChange([...customSets, next]);
    setSelectedId(next.id);
    setOpenQ(base ? null : next.questions[0].id);
  };

  const deleteSet = () => {
    if (!window.confirm(`Delete “${set.name}” and all its questions? This can't be undone.`)) return;
    onChange(customSets.filter((s) => s.id !== set.id));
    setSelectedId(STARTER_SET.id);
  };

  const addQuestion = () => {
    const q = blankQuestion();
    saveSet({ ...set, questions: [...set.questions, q] });
    setOpenQ(q.id);
  };

  const importFile = async (file) => {
    setError('');
    try {
      const imported = parseImportedSet(await file.text());
      onChange([...customSets, imported]);
      setSelectedId(imported.id);
    } catch (e) {
      setError(`Couldn't import that file: ${e.message}`);
    }
  };

  return (
    <main className="screen editor">
      <header className="screen-header">
        <button className="btn btn-ghost" onClick={onBack}>← Back</button>
        <h1>Question sets</h1>
      </header>

      <div className="editor-layout">
        <aside className="set-list card">
          {sets.map((s) => (
            <button key={s.id} className={`set-item ${s.id === set.id ? 'selected' : ''}`} onClick={() => { setSelectedId(s.id); setOpenQ(null); }}>
              <span>{s.name}</span>
              <small>{s.questions.length} questions{s.builtIn ? ' · built-in' : ''}</small>
            </button>
          ))}
          <div className="set-list-actions">
            <button className="btn btn-primary" onClick={() => addSet(null)}>+ New set</button>
            <button className="btn" onClick={() => setShowGenerate(true)}>✨ Generate with AI</button>
            <button className="btn" onClick={() => fileRef.current?.click()}>Import JSON</button>
            <input ref={fileRef} type="file" accept=".json,application/json" hidden
              onChange={(e) => { if (e.target.files[0]) importFile(e.target.files[0]); e.target.value = ''; }} />
          </div>
          {error && <p className="warn">{error}</p>}
        </aside>

        <section className="set-detail">
          <div className="set-toolbar">
            {editable ? (
              <input className="set-name" value={set.name} onChange={(e) => saveSet({ ...set, name: e.target.value })} aria-label="Set name" />
            ) : (
              <h2>{set.name}</h2>
            )}
            <div className="set-toolbar-actions">
              {!editable && <button className="btn btn-primary" onClick={() => addSet(set)}>Make an editable copy</button>}
              <button className="btn" onClick={() => download(set)}>Export JSON</button>
              {editable && <button className="btn btn-danger" onClick={deleteSet}>Delete set</button>}
            </div>
          </div>
          {!editable && <p className="hint">The built-in set can't be changed. Make a copy to edit it, or start a new set.</p>}

          <ol className="question-list">
            {set.questions.map((q, qi) => {
              const open = openQ === q.id;
              const total = q.answers.reduce((s, a) => s + (Number(a.points) || 0), 0);
              return (
                <li key={q.id} className={`q-item card ${open ? 'open' : ''}`}>
                  <button className="q-summary" onClick={() => setOpenQ(open ? null : q.id)}>
                    <span className="q-index">{qi + 1}</span>
                    <span className="q-prompt">{q.prompt || <em>Untitled question</em>}</span>
                    <small>{q.answers.filter((a) => a.text).length} answers · {total} pts</small>
                  </button>
                  {open && (
                    <div className="q-edit">
                      <label className="field">
                        <span>Question</span>
                        <input value={q.prompt} disabled={!editable} placeholder="Name something…"
                          onChange={(e) => updateQuestion(q.id, (x) => ({ ...x, prompt: e.target.value }))} />
                      </label>
                      <div className="answer-rows">
                        <div className="answer-row head"><span>Answer</span><span>Points</span><span>Also accept (Lightning Round)</span><span /></div>
                        {q.answers.map((a, ai) => (
                          <div key={ai} className="answer-row">
                            <input value={a.text} disabled={!editable} placeholder={`Answer ${ai + 1}`}
                              onChange={(e) => updateAnswer(q.id, ai, { text: e.target.value })} />
                            <input type="number" min={0} max={100} value={a.points} disabled={!editable}
                              onChange={(e) => updateAnswer(q.id, ai, { points: e.target.value })} />
                            <input value={(a.alts || []).join(', ')} disabled={!editable} placeholder="comma, separated"
                              onChange={(e) => updateAnswer(q.id, ai, { alts: e.target.value.split(',').map((s) => s.trim()) })} />
                            {editable ? (
                              <button className="btn btn-ghost icon" title="Remove answer"
                                onClick={() => updateQuestion(q.id, (x) => ({ ...x, answers: x.answers.filter((_, i) => i !== ai) }))}>✕</button>
                            ) : <span />}
                          </div>
                        ))}
                      </div>
                      {editable && (
                        <div className="q-actions">
                          <button className="btn" disabled={q.answers.length >= MAX_ANSWERS}
                            onClick={() => updateQuestion(q.id, (x) => ({ ...x, answers: [...x.answers, blankAnswer()] }))}>+ Answer</button>
                          <button className="btn" onClick={() => updateQuestion(q.id, (x) => ({ ...x, answers: [...x.answers].sort((m, n) => (Number(n.points) || 0) - (Number(m.points) || 0)) }))}>Sort by points</button>
                          <button className="btn btn-danger"
                            onClick={() => saveSet({ ...set, questions: set.questions.filter((x) => x.id !== q.id) })}>Delete question</button>
                        </div>
                      )}
                      <p className="hint">Up to 8 answers. They're sorted highest-points-first on the board automatically.</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          {editable && <button className="btn btn-primary" onClick={addQuestion}>+ Add question</button>}
        </section>
      </div>
      {showGenerate && <GeneratePanel onCreated={addGenerated} onClose={() => setShowGenerate(false)} />}
    </main>
  );
}
