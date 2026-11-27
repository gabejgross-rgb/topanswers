import { useEffect, useMemo, useRef, useState } from 'react';
import { matchAnswer } from '../lib/match.js';
import { play } from '../lib/sound.js';

const blankEntries = (n) => Array.from({ length: n }, () => ({ text: '', match: -1, shown: false }));

export default function Lightning({ game, dispatch, onRemote, remotes }) {
  const { config, lightningQuestions: questions, lightningTeam } = game;
  const target = config.lightningTarget;
  const [player, setPlayer] = useState(0);
  const [stage, setStage] = useState('ready'); // ready | entry | judge | reveal | result
  const [entries, setEntries] = useState(() => [blankEntries(questions.length), blankEntries(questions.length)]);
  const [current, setCurrent] = useState(0);
  const [draft, setDraft] = useState('');
  const [timeLeft, setTimeLeft] = useState(config.lightningTimes[0]);
  const [notice, setNotice] = useState('');
  const inputRef = useRef(null);

  const pointsOf = (p, i) => {
    const e = entries[p][i];
    return e.match >= 0 ? questions[i].answers[e.match].points : 0;
  };
  const shownTotal = useMemo(
    () => [0, 1].reduce((sum, p) => sum + entries[p].reduce((s, e, i) => s + (e.shown ? pointsOf(p, i) : 0), 0), 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entries],
  );
  const won = shownTotal >= target;

  const updateEntry = (p, i, patch) =>
    setEntries((all) => all.map((list, pi) => (pi !== p ? list : list.map((e, ei) => (ei === i ? { ...e, ...patch } : e)))));

  // Countdown clock during entry.
  useEffect(() => {
    if (stage !== 'entry') return undefined;
    if (timeLeft <= 0) {
      play('timeup');
      setStage('judge');
      return undefined;
    }
    const t = setTimeout(() => {
      if (timeLeft <= 6) play('tick');
      setTimeLeft((s) => s - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [stage, timeLeft]);

  useEffect(() => {
    if (stage === 'entry') inputRef.current?.focus();
  }, [stage, current]);

  // Celebrate the moment the target is reached.
  const celebrated = useRef(false);
  useEffect(() => {
    if (won && !celebrated.current) {
      celebrated.current = true;
      play('fanfare');
    }
  }, [won]);

  if (lightningTeam === null) {
    return (
      <main className="screen lightning center-screen">
        <h1 className="lightning-title">Lightning Round</h1>
        <p className="big-text">It's a tie! Which team plays the Lightning Round?</p>
        <div className="home-actions">
          {config.teams.map((t, i) => (
            <button key={i} className={`btn btn-big team-btn team-${i}`} onClick={() => dispatch({ type: 'PICK_LIGHTNING_TEAM', team: i })}>{t}</button>
          ))}
        </div>
      </main>
    );
  }

  const startEntry = () => {
    setCurrent(0);
    setDraft('');
    setNotice('');
    setTimeLeft(config.lightningTimes[player]);
    setStage('entry');
  };

  const nextEmpty = (from, list) => {
    for (let step = 1; step <= questions.length; step++) {
      const i = (from + step) % questions.length;
      if (!list[i].text) return i;
    }
    return -1;
  };

  const submit = (pass = false) => {
    const text = pass ? '' : draft.trim();
    const list = entries[player].map((e, i) => (i === current ? { ...e, text } : e));
    if (text) {
      const match = matchAnswer(text, questions[current].answers);
      if (player === 1 && entries[0][current].text && match >= 0 && match === entries[0][current].match) {
        play('zero');
        setNotice('Duplicate! Try again.');
        setDraft('');
        return;
      }
      list[current] = { ...list[current], match };
      updateEntry(player, current, { text, match });
    }
    setNotice('');
    setDraft('');
    const next = nextEmpty(current, list);
    const allAnswered = list.every((e) => e.text);
    if (allAnswered) setStage('judge');
    else if (next !== -1) setCurrent(next);
  };

  const finishPlayer = () => {
    if (player === 0) {
      setPlayer(1);
      setStage('ready');
    } else {
      setStage('result');
    }
  };

  const playerName = `${config.teams[lightningTeam]} — Player ${player + 1}`;

  return (
    <main className={`screen lightning stage-${stage}`}>
      <header className="lightning-header">
        <h1 className="lightning-title">Lightning Round</h1>
        <div className="lightning-total">
          <small>Total</small>
          <span className={won ? 'hit' : ''}>{shownTotal}</span>
          <small>Target {target}</small>
        </div>
      </header>

      {stage === 'ready' && (
        <div className="center-block">
          <p className="big-text">{playerName}</p>
          <p>{config.lightningTimes[player]} seconds · {questions.length} questions{player === 1 ? ' · repeat answers get a buzz and must try again' : ''}</p>
          {player === 1 && <p className="hint">Player 1's answers are hidden while Player 2 plays.</p>}
          <button className="btn btn-primary btn-big" onClick={startEntry}>Start the clock</button>
        </div>
      )}

      {stage === 'entry' && (
        <div className="center-block entry">
          <div className={`clock ${timeLeft <= 5 ? 'low' : ''}`}>{timeLeft}</div>
          <p className="entry-count">Question {current + 1} of {questions.length}</p>
          <h2 className="question">{questions[current].prompt}</h2>
          <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="entry-form">
            <input ref={inputRef} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Host types the answer"
              autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="next" />
            <button type="submit" className="btn btn-primary">Lock in</button>
            <button type="button" className="btn" onClick={() => submit(true)}>Pass</button>
          </form>
          {notice && <p className="notice">{notice}</p>}
          <div className="entry-dots">
            {entries[player].map((e, i) => <span key={i} className={`dot ${e.text ? 'done' : ''} ${i === current ? 'current' : ''}`} />)}
          </div>
          <button className="btn btn-ghost" onClick={() => setStage('judge')}>Stop clock</button>
        </div>
      )}

      {stage === 'judge' && (
        <div className="judge card">
          <h2>Check Player {player + 1}'s answers</h2>
          <p className="hint">Matches were guessed automatically — fix any the host disagrees with. (Hide this from the audience if you like; it shows the answers.)</p>
          <table>
            <tbody>
              {questions.map((q, i) => {
                const e = entries[player][i];
                const dup = player === 1 && e.match >= 0 && e.match === entries[0][i].match;
                return (
                  <tr key={i}>
                    <td className="judge-q">{q.prompt}</td>
                    <td className="judge-a">
                      <input value={e.text} onChange={(ev) => updateEntry(player, i, { text: ev.target.value })} placeholder="(no answer)" />
                    </td>
                    <td>
                      <select value={e.match} onChange={(ev) => updateEntry(player, i, { match: Number(ev.target.value) })}>
                        <option value={-1}>Not on the board (0)</option>
                        {q.answers.map((a, ai) => <option key={ai} value={ai}>{a.text} ({a.points})</option>)}
                      </select>
                      {dup && <span className="warn small"> duplicate of Player 1</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <button className="btn btn-primary" onClick={() => setStage('reveal')}>Reveal on the board →</button>
        </div>
      )}

      {(stage === 'reveal' || stage === 'result') && (
        <>
          <div className="lightning-board">
            {questions.map((q, i) => (
              <div key={i} className="lb-row">
                {[0, 1].map((p) => {
                  const e = entries[p][i];
                  const clickable = stage === 'reveal' && p === player && !e.shown;
                  const hidden = p === 1 && player === 0;
                  return (
                    <button
                      key={p}
                      className={`lb-cell ${e.shown ? 'shown' : ''} ${clickable ? 'clickable' : ''}`}
                      disabled={!clickable}
                      onClick={() => {
                        updateEntry(p, i, { shown: true });
                        play(pointsOf(p, i) > 0 ? 'reveal' : 'zero');
                      }}
                    >
                      {e.shown ? (
                        <>
                          <span className="lb-text">{e.text || '—'}</span>
                          <span className="lb-points">{pointsOf(p, i)}</span>
                        </>
                      ) : (
                        <span className="lb-text muted">{hidden ? '' : clickable ? 'Click to reveal' : ''}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="lightning-footer">
            {stage === 'reveal' && entries[player].every((e) => e.shown) && (
              <button className="btn btn-primary btn-big" onClick={finishPlayer}>
                {player === 0 ? 'Bring out Player 2 →' : 'See the result →'}
              </button>
            )}
            {stage === 'reveal' && !entries[player].every((e) => e.shown) && (
              <p className="hint">Click each of Player {player + 1}'s answers to reveal it.</p>
            )}
            {stage === 'result' && (
              <div className="center-block">
                <p className={`big-text ${won ? 'hit' : ''}`}>
                  {won ? `${config.teams[lightningTeam]} hit the target!` : `So close — ${target - shownTotal} points short.`}
                </p>
                <button className="btn btn-primary btn-big" onClick={() => dispatch({ type: 'LIGHTNING_DONE', total: shownTotal, won })}>Final scores →</button>
              </div>
            )}
          </div>
        </>
      )}

      <button className="btn btn-ghost corner-btn" onClick={onRemote}>{remotes ? `Phone remote (${remotes})` : 'Phone remote'}</button>
    </main>
  );
}
