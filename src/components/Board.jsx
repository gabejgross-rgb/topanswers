const SLOTS = 8;

/** `owners[i]` (optional) is the team that gave answer i; its tile is tinted in that team's color. */
export default function Board({ answers, revealed, onReveal, disabled, owners }) {
  return (
    <div className="board">
      {Array.from({ length: SLOTS }, (_, i) => {
        const answer = answers[i];
        if (!answer) return <div key={i} className="tile tile-empty" />;
        const shown = revealed[i];
        return (
          <button
            key={i}
            className={`tile ${shown ? 'tile-shown' : ''} ${owners?.[i] != null ? `owner-${owners[i]}` : ''}`}
            onClick={() => onReveal?.(i)}
            disabled={disabled || shown}
            aria-label={shown ? `${answer.text}, ${answer.points} points` : `Reveal answer ${i + 1}`}
          >
            <div className="tile-inner">
              <div className="tile-face tile-front">
                <span className="tile-num">{i + 1}</span>
              </div>
              <div className="tile-face tile-back">
                <span className="tile-text">{answer.text}</span>
                <span className="tile-points">{answer.points}</span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
