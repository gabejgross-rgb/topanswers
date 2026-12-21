import { useState } from 'react';
import { cleanQuestion, MIX_HOLIDAY_ID, shuffle } from '../lib/storage.js';
import { clearPlayed, loadPlayed, questionKey } from '../lib/history.js';

const LIGHTNING_COUNT = 5;

function defaultMultipliers(n) {
  const m = Array(n).fill(1);
  if (n >= 3) m[n - 1] = 2;
  if (n >= 4) { m[n - 2] = 2; m[n - 1] = 3; }
  return m;
}

export default function Setup({ sets, initialConfig, dispatch, onBack }) {
  const [config, setConfig] = useState(() => {
    // During the Holiday Edition the Holiday mix is the default, until the host picks a set themselves.
    const holidayDefault = !initialConfig.setChosen && sets.some((s) => s.id === MIX_HOLIDAY_ID);
    const setId = holidayDefault ? MIX_HOLIDAY_ID : initialConfig.setId;
    return { ...initialConfig, setId: sets.some((s) => s.id === setId) ? setId : sets[0].id };
  });
  const set = sets.find((s) => s.id === config.setId) || sets[0];
  const update = (patch) => setConfig((c) => ({ ...c, ...patch }));

  const needed = config.rounds + (config.lightning ? LIGHTNING_COUNT : 0);
  const playable = set.questions.map(cleanQuestion).filter((q) => q.prompt && q.answers.length > 0);
  const enough = playable.length >= needed;
  const [played, setPlayed] = useState(loadPlayed);
  const unplayedCount = playable.filter((q) => !played.has(questionKey(q))).length;
  const resetPlayed = () => {
    if (!window.confirm(`Mark all ${playable.length} questions in “${set.name}” as unplayed?`)) return;
    clearPlayed(playable);
    setPlayed(loadPlayed());
  };

  const setRounds = (rounds) => update({ rounds, multipliers: defaultMultipliers(rounds) });
  const setMultiplier = (i, value) => {
    const multipliers = [...config.multipliers];
    multipliers[i] = value;
    update({ multipliers });
  };
  const setTeam = (i, name) => {
    const teams = [...config.teams];
    teams[i] = name;
    update({ teams });
  };

  const start = () => {
    // Unplayed questions first. If there aren't enough, use them all, top up with played ones,
    // and start a fresh cycle for this set (the questions picked now get marked played again).
    const fresh = playable.filter((q) => !played.has(questionKey(q)));
    const seen = playable.filter((q) => played.has(questionKey(q)));
    if (fresh.length < needed) clearPlayed(playable);
    const picked = [...shuffle(fresh), ...shuffle(seen)];
    const teams = config.teams.map((t, i) => t.trim() || `Team ${i + 1}`);
    dispatch({
      type: 'START_GAME',
      config: { ...config, teams },
      questions: picked.slice(0, config.rounds),
      lightningQuestions: config.lightning ? picked.slice(config.rounds, needed) : [],
      spare: picked.slice(needed), // used by "Swap question"
    });
  };

  return (
    <main className="screen setup">
      <header className="screen-header">
        <button className="btn btn-ghost" onClick={onBack}>← Back</button>
        <h1>Game setup</h1>
      </header>

      <div className="setup-grid">
        <section className="card">
          <h2>Teams</h2>
          {config.teams.map((t, i) => (
            <label key={i} className={`field team-field team-${i}`}>
              <span>{i === 0 ? 'Left team' : 'Right team'}<span className="keys-only">{i === 0 ? ' (buzzes with Q)' : ' (buzzes with P)'}</span></span>
              <input value={t} maxLength={24} onChange={(e) => setTeam(i, e.target.value)} />
            </label>
          ))}
        </section>

        <section className="card">
          <h2>Questions</h2>
          <label className="field">
            <span>Question set</span>
            <select value={config.setId} onChange={(e) => update({ setId: e.target.value, setChosen: true })}>
              {sets.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.questions.length})</option>
              ))}
            </select>
          </label>
          <div className="played-row">
            <span className="hint">
              {unplayedCount === playable.length
                ? `All ${playable.length} questions are new on this device.`
                : `${unplayedCount} of ${playable.length} not played yet on this device.`}
              {unplayedCount < needed && unplayedCount < playable.length && ' This game finishes the set, then it starts over.'}
            </span>
            {unplayedCount < playable.length && (
              <button type="button" className="btn btn-ghost" onClick={resetPlayed}>Reset</button>
            )}
          </div>
          <label className="field">
            <span>Main rounds</span>
            <select value={config.rounds} onChange={(e) => setRounds(Number(e.target.value))}>
              {[2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <div className="field">
            <span>Points multiplier per round</span>
            <div className="multipliers">
              {config.multipliers.map((m, i) => (
                <label key={i} className="mult">
                  <small>R{i + 1}</small>
                  <select value={m} onChange={(e) => setMultiplier(i, Number(e.target.value))}>
                    {[1, 2, 3].map((v) => <option key={v} value={v}>×{v}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </div>
        </section>

        <section className="card">
          <h2>Lightning Round</h2>
          <label className="check">
            <input type="checkbox" checked={config.lightning} onChange={(e) => update({ lightning: e.target.checked })} />
            Play a Lightning Round at the end
          </label>
          {config.lightning && (
            <p className="hint">
              {LIGHTNING_COUNT} face-to-face questions. A player from each team buzzes in; the first to buzz answers first,
              then the other player gives a different answer. Both score the points for their own answer.
            </p>
          )}
        </section>
      </div>

      <footer className="setup-footer">
        {!enough && (
          <p className="warn">
            “{set.name}” has {playable.length} playable questions, but this game needs {needed}
            {config.lightning ? ` (${config.rounds} rounds + ${LIGHTNING_COUNT} Lightning)` : ''}.
          </p>
        )}
        {enough && (
          <p className="hint">
            {playable.length - needed} spare question{playable.length - needed === 1 ? '' : 's'} available for swapping out repeats.
          </p>
        )}
        <button className="btn btn-primary btn-big" disabled={!enough} onClick={start}>Start game</button>
      </footer>
    </main>
  );
}
