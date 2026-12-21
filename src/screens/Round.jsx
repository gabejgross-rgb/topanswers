import { useEffect, useRef, useState } from 'react';
import Board from '../components/Board.jsx';
import Scoreboard from '../components/Scoreboard.jsx';
import StrikeOverlay from '../components/StrikeOverlay.jsx';
import { ControllerView } from './Controller.jsx';
import { swapQuestion } from '../game/hostActions.js';
import { currentQuestion, MAX_STRIKES, multiplierFor, statusText } from '../game/reducer.js';
import SoundSettings, { useSoundSettings } from '../components/SoundSettings.jsx';
import { HolidayButton } from '../components/HolidaySettings.jsx';

const MULT_LABEL = { 1: '', 2: 'Double points', 3: 'Triple points' };
const HOST_VIEW_KEY = 'top-answers.host-screen';

// Full screen is supported on PC, Mac and Android, but not on iPhone.
const canFullscreen = typeof document !== 'undefined' && !!document.fullscreenEnabled;
const toggleFullscreen = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => {});
};

export default function Round({ game, dispatch, canUndo, onQuit, onRemote, remotes }) {
  const { round, config, scores, roundIdx } = game;
  const q = currentQuestion(game);
  const [tools, setTools] = useState(false);
  const sound = useSoundSettings();
  const [showSound, setShowSound] = useState(false);
  // Host screen: swaps the audience board for a private view with every answer and all controls,
  // so the host can run the game from this device alone. Remembered for this tab across reloads.
  const [hostView, setHostView] = useState(() => sessionStorage.getItem(HOST_VIEW_KEY) === '1');
  const toggleHostView = () => setHostView((v) => {
    sessionStorage.setItem(HOST_VIEW_KEY, v ? '0' : '1');
    return !v;
  });
  const mult = multiplierFor(game);
  const isLast = roundIdx === game.questions.length - 1;

  const toggleHostViewRef = useRef(toggleHostView);
  toggleHostViewRef.current = toggleHostView;

  useEffect(() => {
    const onKey = (e) => {
      if (e.target?.closest?.('input, textarea, select')) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); dispatch({ type: 'UNDO' }); return; }
      if (k === 'q') dispatch({ type: 'BUZZ', team: 0 });
      else if (k === 'p') dispatch({ type: 'BUZZ', team: 1 });
      else if (k === 'x') dispatch({ type: 'MISS' });
      else if (k === 's' && !e.ctrlKey && !e.metaKey) dispatch({ type: 'SHOW_QUESTION' });
      else if (/^[1-8]$/.test(k)) dispatch({ type: 'REVEAL', index: Number(k) - 1 });
      else if (k === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey) toggleHostViewRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);

  const activeTeam = round.phase === 'faceoff' ? round.turn
    : round.phase === 'steal' ? 1 - round.control
      : round.phase === 'done' ? round.awardedTo : round.control;

  const strikeCount = round.lastMiss === 'play' ? round.strikes : 1;
  const [A, B] = config.teams;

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

  return (
    <main className={`screen round phase-${round.phase}`}>
      <Scoreboard
        teams={config.teams}
        scores={scores}
        active={activeTeam}
        onAdjust={tools ? (team, delta) => dispatch({ type: 'ADJUST_SCORE', team, delta }) : null}
        center={(
          <>
            <div className="round-label">Round {roundIdx + 1} of {game.questions.length}</div>
            {mult > 1 && <div className="mult-badge">{MULT_LABEL[mult] || `×${mult}`}</div>}
            <div className="bank"><small>Bank</small>{round.bank}</div>
          </>
        )}
      />

      {round.questionShown ? (
        <h2 className="question question-in">{q.prompt}</h2>
      ) : (
        <h2 className="question question-hidden">
          {roundIdx === 0 ? 'Get ready for the first face-off…' : `Round ${roundIdx + 1}: get ready for the face-off…`}
        </h2>
      )}

      <Board answers={q.answers} revealed={round.revealed} onReveal={(index) => dispatch({ type: 'REVEAL', index })} />

      <div className="status-row">
        <div className="strikes" aria-label={`${round.strikes} strikes`}>
          {Array.from({ length: MAX_STRIKES }, (_, i) => (
            <span key={i} className={`strike-pip ${i < round.strikes ? 'on' : ''}`}>✕</span>
          ))}
        </div>
        <p className="status">{statusText(game)}</p>
      </div>

      <div className="host-bar">
        <div className="host-actions">
          {round.phase === 'faceoff' && !round.questionShown && (
            <button className="btn btn-primary" onClick={() => dispatch({ type: 'SHOW_QUESTION' })}
              title="Reveal the question on the board (S). Read it from the host screen, phone remote or answer key first.">
              Show question <kbd>S</kbd>
            </button>
          )}
          {round.phase === 'faceoff' && round.buzzed === null && (
            <>
              <button className="btn team-btn team-0" onClick={() => dispatch({ type: 'BUZZ', team: 0 })}>{A} buzzed <kbd>Q</kbd></button>
              <button className="btn team-btn team-1" onClick={() => dispatch({ type: 'BUZZ', team: 1 })}>{B} buzzed <kbd>P</kbd></button>
            </>
          )}
          {round.phase === 'faceoff' && round.buzzed !== null && (
            <button className="btn btn-danger" onClick={() => dispatch({ type: 'MISS' })}>Not on the board <kbd>X</kbd></button>
          )}
          {round.phase === 'decide' && (
            <>
              <button className="btn btn-primary" onClick={() => dispatch({ type: 'PLAY_OR_PASS', play: true })}>{config.teams[round.control]} plays</button>
              <button className="btn" onClick={() => dispatch({ type: 'PLAY_OR_PASS', play: false })}>Pass to {config.teams[1 - round.control]}</button>
            </>
          )}
          {round.phase === 'play' && (
            <button className="btn btn-danger" onClick={() => dispatch({ type: 'MISS' })}>Strike <kbd>X</kbd></button>
          )}
          {round.phase === 'steal' && (
            <button className="btn btn-danger" onClick={() => dispatch({ type: 'MISS' })}>Steal failed <kbd>X</kbd></button>
          )}
          {round.phase === 'done' && (
            <>
              {round.revealed.some((r) => !r) && (
                <button className="btn" onClick={() => dispatch({ type: 'REVEAL_ALL' })}>Reveal the rest</button>
              )}
              <button className="btn btn-primary" onClick={() => dispatch({ type: 'NEXT_ROUND' })}>
                {!isLast ? 'Next round →' : config.lightning ? 'Lightning Round →' : 'Final scores →'}
              </button>
            </>
          )}
          {['faceoff', 'play', 'steal'].includes(round.phase) && round.turn !== null && (
            <span className="host-hint">
              <span className="keys-only">Click a tile or press 1–8 for a correct answer</span>
              <span className="touch-only">Tap a tile for a correct answer</span>
            </span>
          )}
        </div>
        <div className="host-utils">
          <button className="btn btn-ghost" onClick={toggleHostView} title="Switch to the host screen with all the answers (H)">
            Host screen <kbd>H</kbd>
          </button>
          {round.phase !== 'done' && (
            <button className="btn btn-ghost" disabled={!game.spare.length}
              title={game.spare.length ? `Replace this question with an unused one (${game.spare.length} left)` : 'No spare questions left in this set'}
              onClick={() => swapQuestion(game, dispatch)}>
              Swap question
            </button>
          )}
          <button className="btn btn-ghost" disabled={!canUndo} onClick={() => dispatch({ type: 'UNDO' })} title="Ctrl+Z">Undo</button>
          <button className={`btn btn-ghost ${remotes ? 'on' : ''}`} onClick={onRemote}>
            {remotes ? `Phone remote (${remotes})` : 'Phone remote'}
          </button>
          {canFullscreen && (
            <button className="btn btn-ghost" onClick={toggleFullscreen}>Full screen</button>
          )}
          <button className={`btn btn-ghost ${sound.muted ? '' : 'on'}`} onClick={() => setShowSound(true)}>{sound.muted ? 'Sound: off' : 'Sound'}</button>
          <HolidayButton onlyWhenActive />
          <button className={`btn btn-ghost ${tools ? 'on' : ''}`} onClick={() => setTools(!tools)}>Fix scores</button>
          <button className="btn btn-ghost" onClick={() => { if (window.confirm('Quit this game?')) onQuit(); }}>Quit</button>
        </div>
      </div>

      <StrikeOverlay fx={game.fx} count={strikeCount} />
      {showSound && <SoundSettings onClose={() => setShowSound(false)} />}
    </main>
  );
}
