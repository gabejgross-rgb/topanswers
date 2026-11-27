import { useCallback, useState } from 'react';
import { currentQuestion, MAX_STRIKES, multiplierFor, statusText } from '../game/reducer.js';
import { normalizeCode, useHostKeyClient, usePhoneRemote } from '../lib/remote.js';
import { swapQuestion } from '../game/hostActions.js';

const PHONE_STATUS = {
  connecting: 'Connecting…',
  connected: 'Connected',
  waiting: 'Looking for the board… (is it open, with Phone remote turned on?)',
  error: "Can't reach the pairing service. Check this phone's internet connection.",
};

/** ?remote=CODE  - phone remote over the internet (WebRTC). */
export function PhoneController({ code }) {
  const [game, setGame] = useState(null);
  const onState = useCallback((g) => setGame(g), []);
  const { status, send } = usePhoneRemote(code, onState);
  return (
    <ControllerView
      game={game}
      send={send}
      title={`Phone remote · ${code}`}
      connected={status === 'connected'}
      statusLine={status === 'connected' ? null : PHONE_STATUS[status]}
      waitingText="Connecting to the board…"
    />
  );
}

/** ?host - answer key window in the same browser as the board (BroadcastChannel). */
export function LocalController() {
  const [game, setGame] = useState(null);
  const onState = useCallback((g) => setGame(g), []);
  const send = useHostKeyClient(onState);
  return (
    <ControllerView
      game={game}
      send={send}
      title="Answer key"
      connected={!!game}
      waitingText="Waiting for the game board… Keep the main Top Answers tab open in this same browser."
    />
  );
}

/** ?remote (no code yet) - ask for the room code shown on the board. */
export function JoinRemote() {
  const [code, setCode] = useState('');
  const go = (e) => {
    e.preventDefault();
    const c = normalizeCode(code);
    if (c.length >= 4) window.location.search = `?remote=${c}`;
  };
  return (
    <main className="controller join">
      <h1>Phone remote</h1>
      <p className="hint">On the board, tap <b>Phone remote</b> during a game to see the room code.</p>
      <form onSubmit={go} className="join-form">
        <input value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} placeholder="Room code"
          autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false} inputMode="text" maxLength={8} />
        <button className="btn btn-primary btn-big" disabled={normalizeCode(code).length < 4}>Connect</button>
      </form>
      <a className="btn btn-ghost" href={window.location.pathname}>← Back to the game</a>
    </main>
  );
}

/** Shared host UI: used by the phone remote, the answer key window, and the board's host screen. */
export function ControllerView({ game, send, title, connected, statusLine, waitingText, headerAction }) {
  const header = (
    <header className="ctl-header">
      <h1>{title}</h1>
      {headerAction || <span className={`ctl-dot ${connected ? 'on' : ''}`} title={connected ? 'Connected' : 'Not connected'} />}
    </header>
  );
  const banner = statusLine && <p className="ctl-banner">{statusLine}</p>;

  if (!game) {
    return <main className="controller">{header}{banner}<p className="hint">{waitingText}</p></main>;
  }

  const { config, scores } = game;
  const scoreLine = (
    <div className="ctl-scores">
      <span className="team-0">{config.teams[0]} <b>{scores[0]}</b></span>
      <span className="team-1">{config.teams[1]} <b>{scores[1]}</b></span>
    </div>
  );

  if (game.screen === 'lightning' && game.lightning) {
    const l = game.lightning;
    const lq = currentQuestion(game);
    const ownerOf = (i) => l.guesses.find((g) => g.index === i)?.team;
    const canPick = l.phase === 'answer' || l.phase === 'done';
    return (
      <main className={`controller phase-${l.phase}`}>
        {header}{banner}{scoreLine}
        <div className="ctl-meta">
          <span>Lightning · Question {l.qIdx + 1}/{game.lightningQuestions.length}</span>
          <span>{config.teams[0]} +{l.totals[0]} · {config.teams[1]} +{l.totals[1]}</span>
        </div>
        <p className="ctl-status">{statusText(game)}</p>
        <h2 className="ctl-question">{lq.prompt}</h2>
        {!l.questionShown && (
          <div className="ctl-hidden-q">
            <span>Hidden from the audience. Read it out, then:</span>
            <button className="btn btn-big btn-primary" onClick={() => send({ type: 'SHOW_QUESTION' })}>Show question on board</button>
          </div>
        )}

        <ol className="ctl-answers">
          {lq.answers.map((a, i) => (
            <li key={i}>
              <button disabled={l.revealed[i] || !canPick} className={l.revealed[i] ? 'revealed' : ''}
                onClick={() => send({ type: 'REVEAL', index: i })}>
                <span className="ctl-num">{i + 1}</span>
                <span className="ctl-text">
                  <span>{a.text}{ownerOf(i) != null && <span className={`ctl-owner team-${ownerOf(i)}`}>{config.teams[ownerOf(i)]}</span>}</span>
                  {a.alts?.filter(Boolean).length ? <small>{a.alts.filter(Boolean).join(', ')}</small> : null}
                </span>
                <b>{a.points}</b>
              </button>
            </li>
          ))}
        </ol>

        <div className="ctl-actions">
          {l.phase === 'buzz' && config.teams.map((t, i) => (
            <button key={i} className={`btn btn-big team-btn team-${i}`} onClick={() => send({ type: 'BUZZ', team: i })}>{t} buzzed</button>
          ))}
          {l.phase === 'answer' && (
            <button className="btn btn-big btn-danger" onClick={() => send({ type: 'MISS' })}>{config.teams[l.turn]}: not on the board ✕</button>
          )}
          {l.phase === 'done' && (
            <>
              {l.revealed.some((r) => !r) && <button className="btn btn-big" onClick={() => send({ type: 'REVEAL_ALL' })}>Reveal the rest</button>}
              <button className="btn btn-big btn-primary" onClick={() => send({ type: 'NEXT_ROUND' })}>
                {l.qIdx === game.lightningQuestions.length - 1 ? 'Final scores →' : 'Next question →'}
              </button>
            </>
          )}
          {l.guesses.length === 0 && (
            <button className="btn btn-ghost" disabled={!game.spare?.length} onClick={() => swapQuestion(game, send)}>
              {game.spare?.length ? `Swap question (${game.spare.length} spare)` : 'Swap question (none left)'}
            </button>
          )}
          <button className="btn btn-ghost" onClick={() => send({ type: 'UNDO' })}>Undo last action</button>
        </div>
        {l.phase === 'answer' && <p className="hint ctl-hint">Tap the answer {config.teams[l.turn]} gives.</p>}
      </main>
    );
  }

  if (game.screen !== 'round' || !game.round) {
    const msg = game.screen === 'over' ? 'Game over! Start a new game on the board.' : 'Waiting for the host to start a game on the board…';
    return <main className="controller">{header}{banner}{scoreLine}<p className="ctl-status">{msg}</p></main>;
  }

  const q = currentQuestion(game);
  const { round } = game;
  const mult = multiplierFor(game);
  const canReveal = ['play', 'steal', 'done'].includes(round.phase) || (round.phase === 'faceoff' && round.turn !== null);

  return (
    <main className={`controller phase-${round.phase}`}>
      {header}{banner}{scoreLine}
      <div className="ctl-meta">
        <span>Round {game.roundIdx + 1}/{game.questions.length}{mult > 1 ? ` · ×${mult}` : ''}</span>
        <span>Bank <b>{round.bank}</b></span>
        <span className="ctl-strikes">{Array.from({ length: MAX_STRIKES }, (_, i) => <i key={i} className={i < round.strikes ? 'on' : ''}>✕</i>)}</span>
      </div>
      <p className="ctl-status">{statusText(game)}</p>
      <h2 className="ctl-question">{q.prompt}</h2>
      {round.questionShown === false && (
        <div className="ctl-hidden-q">
          <span>Hidden from the audience. Read it out, then:</span>
          <button className="btn btn-big btn-primary" onClick={() => send({ type: 'SHOW_QUESTION' })}>Show question on board</button>
        </div>
      )}

      <ol className="ctl-answers">
        {q.answers.map((a, i) => (
          <li key={i}>
            <button disabled={round.revealed[i] || !canReveal} className={round.revealed[i] ? 'revealed' : ''}
              onClick={() => send({ type: 'REVEAL', index: i })}>
              <span className="ctl-num">{i + 1}</span>
              <span className="ctl-text">{a.text}{a.alts?.filter(Boolean).length ? <small>{a.alts.filter(Boolean).join(', ')}</small> : null}</span>
              <b>{a.points}</b>
            </button>
          </li>
        ))}
      </ol>

      <div className="ctl-actions">
        {round.phase === 'faceoff' && round.buzzed === null && config.teams.map((t, i) => (
          <button key={i} className={`btn btn-big team-btn team-${i}`} onClick={() => send({ type: 'BUZZ', team: i })}>{t} buzzed</button>
        ))}
        {round.phase === 'faceoff' && round.turn !== null && (
          <button className="btn btn-big btn-danger" onClick={() => send({ type: 'MISS' })}>Not on the board ✕</button>
        )}
        {round.phase === 'decide' && (
          <>
            <button className="btn btn-big btn-primary" onClick={() => send({ type: 'PLAY_OR_PASS', play: true })}>{config.teams[round.control]} plays</button>
            <button className="btn btn-big" onClick={() => send({ type: 'PLAY_OR_PASS', play: false })}>Pass to {config.teams[1 - round.control]}</button>
          </>
        )}
        {round.phase === 'play' && <button className="btn btn-big btn-danger" onClick={() => send({ type: 'MISS' })}>Strike ✕</button>}
        {round.phase === 'steal' && <button className="btn btn-big btn-danger" onClick={() => send({ type: 'MISS' })}>Steal failed ✕</button>}
        {round.phase === 'done' && (
          <>
            {round.revealed.some((r) => !r) && <button className="btn btn-big" onClick={() => send({ type: 'REVEAL_ALL' })}>Reveal the rest</button>}
            <button className="btn btn-big btn-primary" onClick={() => send({ type: 'NEXT_ROUND' })}>Next →</button>
          </>
        )}
        {round.phase !== 'done' && (
          <button className="btn btn-ghost" disabled={!game.spare?.length} onClick={() => swapQuestion(game, send)}>
            {game.spare?.length ? `Swap question (${game.spare.length} spare)` : 'Swap question (none left)'}
          </button>
        )}
        <button className="btn btn-ghost" onClick={() => send({ type: 'UNDO' })}>Undo last action</button>
      </div>
      {canReveal && round.phase !== 'done' && <p className="hint ctl-hint">Tap an answer when a player says it.</p>}
    </main>
  );
}
