import { useState } from 'react';
import { cleanQuestion, shuffle } from '../lib/storage.js';

const LIGHTNING_COUNT = 5;

function defaultMultipliers(n) {
  const m = Array(n).fill(1);
  if (n >= 3) m[n - 1] = 2;
  if (n >= 4) { m[n - 2] = 2; m[n - 1] = 3; }
  return m;
}

export default function Setup({ sets, initialConfig, dispatch, onBack }) {
  const [config, setConfig] = useState(() => ({
    ...initialConfig,
    setId: sets.some((s) => s.id === initialConfig.setId) ? initialConfig.setId : sets[0].id,
  }));
  const set = sets.find((s) => s.id === config.setId) || sets[0];
  const update = (patch) => setConfig((c) => ({ ...c, ...patch }));

  const needed = config.rounds + (config.lightning ? LIGHTNING_COUNT : 0);
  const playable = set.questions.map(cleanQuestion).filter((q) => q.prompt && q.answers.length > 0);
  const enough = playable.length >= needed;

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
    const picked = shuffle(playable);
    const teams = config.teams.map((t, i) => t.trim() || `Team ${i + 1}`);
    dispatch({
      type: 'START_GAME',
      config: { ...config, teams },
      questions: picked.slice(0, config.rounds),
      lightningQuestions: config.lightning ? picked.slice(config.rounds, config.rounds + LIGHTNING_COUNT) : [],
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
            <select value={config.setId} onChange={(e) => update({ setId: e.target.value })}>
              {sets.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.questions.length})</option>
              ))}
            </select>
          </label>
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
            <>
              <label className="field">
                <span>Points target to win</span>
                <input type="number" min={50} step={10} value={config.lightningTarget}
                  onChange={(e) => update({ lightningTarget: Number(e.target.value) || 200 })} />
              </label>
              <div className="field">
                <span>Seconds on the clock</span>
                <div className="multipliers">
                  {config.lightningTimes.map((t, i) => (
                    <label key={i} className="mult">
                      <small>Player {i + 1}</small>
                      <input type="number" min={5} max={120} value={t}
                        onChange={(e) => {
                          const lightningTimes = [...config.lightningTimes];
                          lightningTimes[i] = Number(e.target.value) || 20;
                          update({ lightningTimes });
                        }} />
                    </label>
                  ))}
                </div>
              </div>
            </>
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
        <button className="btn btn-primary btn-big" disabled={!enough} onClick={start}>Start game</button>
      </footer>
    </main>
  );
}
