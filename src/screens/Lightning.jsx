import { useEffect, useRef, useState } from 'react';
import Board from '../components/Board.jsx';
import Scoreboard from '../components/Scoreboard.jsx';
import SoundSettings, { useSoundSettings } from '../components/SoundSettings.jsx';
import { HolidayButton } from '../components/HolidaySettings.jsx';
import { ControllerView } from './Controller.jsx';
import { currentQuestion, statusText } from '../game/reducer.js';
import { swapQuestion } from '../game/hostActions.js';

// Lightning Round: 5 face-to-face questions. A player from each team buzzes in; the first to buzz
// answers first, then the other player gives a different answer. Both score their own answer.
// All of the logic lives in the reducer, so the host screen and phone remote can run it too.

const HOST_VIEW_KEY = 'top-answers.host-screen';

export default function Lightning({ game, dispatch, canUndo, onRemote, remotes }) {
  const { config, scores, lightning: l, lightningQuestions } = game;
  const q = currentQuestion(game);
  const [hostView, setHostView] = useState(() => sessionStorage.getItem(HOST_VIEW_KEY) === '1');
  const [showSound, setShowSound] = useState(false);
  const sound = useSoundSettings();
  const [A, B] = config.teams;
  const isLast = l.qIdx === lightningQuestions.length - 1;

  const toggleHostView = () => setHostView((v) => {
    sessionStorage.setItem(HOST_VIEW_KEY, v ? '0' : '1');
    return !v;
  });
  const toggleRef = useRef(toggleHostView);
  toggleRef.current = toggleHostView;

  useEffect(() => {
    const onKey = (e) => {
      if (e.target?.closest?.('input, textarea, select')) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); dispatch({ type: 'UNDO' }); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (k === 'q') dispatch({ type: 'BUZZ', team: 0 });
      else if (k === 'p') dispatch({ type: 'BUZZ', team: 1 });
      else if (k === 'x') dispatch({ type: 'MISS' });
      else if (k === 's') dispatch({ type: 'SHOW_QUESTION' });
      else if (k === 'h') toggleRef.current();
      else if (/^[1-8]$/.test(k)) dispatch({ type: 'REVEAL', index: Number(k) - 1 });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);

  if (hostView) {
    return (
      <ControllerView
        game={game}
        send={dispatch}
        title="Host screen"
        connected
        headerAction={(
          <button className="btn btn-primary" onClick={toggleHostView} title="Back to the audience board (H)">
            Show audience board <kbd>H</kbd>
          </button>
        )}
      />
    );
  }

  const owners = q.answers.map((_, i) => l.guesses.find((g) => g.index === i)?.team ?? null);

  return (
    <main className={`screen round lightning-round phase-${l.phase}`}>
      <Scoreboard
        teams={config.teams}
        scores={scores}
        active={l.turn}
        center={(
          <>
            <div className="lightning-badge">Lightning Round</div>
            <div className="round-label">Question {l.qIdx + 1} of {lightningQuestions.length}</div>
          </>
        )}
      />

      {l.questionShown ? (
        <h2 className="question question-in">{q.prompt}</h2>
      ) : (
        <h2 className="question question-hidden">Lightning question {l.qIdx + 1}: get ready to buzz…</h2>
      )}

      <Board answers={q.answers} revealed={l.revealed} owners={owners} onReveal={(index) => dispatch({ type: 'REVEAL', index })} />

      <div className="guess-chips">
        {l.guesses.map((g, i) => (
          <span key={i} className={`guess-chip team-${g.team} ${g.index < 0 ? 'miss' : ''}`}>
            {config.teams[g.team]}: {g.index < 0 ? 'not on the board ✕' : `${q.answers[g.index].text} +${g.points}`}
          </span>
        ))}
      </div>
      <p className="status">{statusText(game)}</p>

      <div className="host-bar">
        <div className="host-actions">
          {l.phase === 'buzz' && !l.questionShown && (
            <button className="btn btn-primary" onClick={() => dispatch({ type: 'SHOW_QUESTION' })}>Show question <kbd>S</kbd></button>
          )}
          {l.phase === 'buzz' && (
            <>
              <button className="btn team-btn team-0" onClick={() => dispatch({ type: 'BUZZ', team: 0 })}>{A} buzzed <kbd>Q</kbd></button>
              <button className="btn team-btn team-1" onClick={() => dispatch({ type: 'BUZZ', team: 1 })}>{B} buzzed <kbd>P</kbd></button>
            </>
          )}
          {l.phase === 'answer' && (
            <>
              <button className="btn btn-danger" onClick={() => dispatch({ type: 'MISS' })}>Not on the board <kbd>X</kbd></button>
              <span className="host-hint">
                <span className="keys-only">Click a tile or press 1–8 for {config.teams[l.turn]}'s answer</span>
                <span className="touch-only">Tap a tile for {config.teams[l.turn]}'s answer</span>
              </span>
            </>
          )}
          {l.phase === 'done' && (
            <>
              {l.revealed.some((r) => !r) && (
                <button className="btn" onClick={() => dispatch({ type: 'REVEAL_ALL' })}>Reveal the rest</button>
              )}
              <button className="btn btn-primary" onClick={() => dispatch({ type: 'NEXT_ROUND' })}>
                {isLast ? 'Final scores →' : 'Next question →'}
              </button>
            </>
          )}
        </div>
        <div className="host-utils">
          <button className="btn btn-ghost" onClick={toggleHostView} title="Switch to the host screen with all the answers (H)">Host screen <kbd>H</kbd></button>
          {l.guesses.length === 0 && (
            <button className="btn btn-ghost" disabled={!game.spare.length}
              title={game.spare.length ? `Replace this question with an unused one (${game.spare.length} left)` : 'No spare questions left'}
              onClick={() => swapQuestion(game, dispatch)}>Swap question</button>
          )}
          <button className="btn btn-ghost" disabled={!canUndo} onClick={() => dispatch({ type: 'UNDO' })} title="Ctrl+Z">Undo</button>
          <button className={`btn btn-ghost ${remotes ? 'on' : ''}`} onClick={onRemote}>{remotes ? `Phone remote (${remotes})` : 'Phone remote'}</button>
          <button className={`btn btn-ghost ${sound.muted ? '' : 'on'}`} onClick={() => setShowSound(true)}>{sound.muted ? 'Sound: off' : 'Sound'}</button>
          <HolidayButton onlyWhenActive />
        </div>
      </div>
      {showSound && <SoundSettings onClose={() => setShowSound(false)} />}
    </main>
  );
}
