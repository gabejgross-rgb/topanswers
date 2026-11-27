export default function Scoreboard({ teams, scores, active, center, onAdjust }) {
  const team = (i) => (
    <div className={`team-score team-${i} ${active === i ? 'is-active' : ''}`}>
      <div className="team-name">{teams[i]}</div>
      <div className="team-points">{scores[i]}</div>
      {onAdjust && (
        <div className="adjust">
          <button onClick={() => onAdjust(i, -5)} title="Remove 5 points">−5</button>
          <button onClick={() => onAdjust(i, 5)} title="Add 5 points">+5</button>
        </div>
      )}
    </div>
  );
  return (
    <div className="scoreboard">
      {team(0)}
      <div className="score-center">{center}</div>
      {team(1)}
    </div>
  );
}
