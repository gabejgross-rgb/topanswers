import { useEffect, useRef } from 'react';
import { play } from '../lib/sound.js';

export default function GameOver({ game, onPlayAgain, onHome }) {
  const { config, scores, lightningResult, lightningTeam } = game;
  const winner = scores[0] === scores[1] ? null : scores[0] > scores[1] ? 0 : 1;

  const played = useRef(false);
  useEffect(() => {
    if (played.current) return; // React dev mode runs effects twice
    played.current = true;
    play('fanfare');
  }, []);

  return (
    <main className="screen over center-screen">
      <h1 className="logo small"><span>FINAL</span><span>SCORES</span></h1>
      <div className="final-scores">
        {config.teams.map((t, i) => (
          <div key={i} className={`final-team team-${i} ${winner === i ? 'winner' : ''}`}>
            <div className="team-name">{t}</div>
            <div className="team-points">{scores[i]}</div>
            {winner === i && <div className="crown">Winner!</div>}
          </div>
        ))}
      </div>
      {winner === null && <p className="big-text">It's a tie!</p>}
      {lightningResult && (
        <p className="lightning-summary">
          Lightning Round: {config.teams[lightningTeam]} scored {lightningResult.total} of {config.lightningTarget} —{' '}
          {lightningResult.won ? 'bonus won!' : 'missed the target.'}
        </p>
      )}
      <div className="home-actions">
        <button className="btn btn-primary btn-big" onClick={onPlayAgain}>Play again</button>
        <button className="btn btn-big" onClick={onHome}>Home</button>
      </div>
    </main>
  );
}
