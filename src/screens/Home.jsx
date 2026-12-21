import { useState } from 'react';
import SoundSettings from '../components/SoundSettings.jsx';
import { HolidayButton } from '../components/HolidaySettings.jsx';
import { Snowflake } from '../components/HolidayDecor.jsx';
import { EDITION_NAME, useHoliday } from '../lib/holiday.js';

export default function Home({ onPlay, onEdit }) {
  const [showSound, setShowSound] = useState(false);
  const holiday = useHoliday();
  return (
    <main className="screen home">
      <h1 className="logo">
        <span>TOP</span>
        <span>ANSWERS</span>
      </h1>
      {holiday.active && (
        <div className="edition-badge"><Snowflake size={18} />{EDITION_NAME[holiday.focus]}<Snowflake size={18} /></div>
      )}
      <p className="tagline">The survey game for two teams and one brave host.</p>
      <div className="home-actions">
        <button className="btn btn-primary btn-big" onClick={onPlay}>New game</button>
        <button className="btn btn-big" onClick={onEdit}>Question sets</button>
      </div>
      <div className="home-actions secondary">
        <a className="btn btn-ghost" href="?remote">Use as phone remote</a>
        <button className="btn btn-ghost" onClick={() => setShowSound(true)}>Sound settings</button>
        <HolidayButton label={holiday.active ? 'Holiday settings' : 'Holiday Edition'} />
      </div>
      {showSound && <SoundSettings onClose={() => setShowSound(false)} />}

      <section className="how-to">
        <h2>How to play</h2>
        <ol>
          <li><b>Face-off:</b> one player from each team races to buzz in. The higher-ranked answer wins control.</li>
          <li><b>Play or pass:</b> the winning team chooses to play the board or hand it over.</li>
          <li><b>Three strikes:</b> the team in control keeps guessing. Three wrong answers and the other team gets one guess to steal the whole bank.</li>
          <li><b>Multipliers:</b> later rounds can be worth double or triple.</li>
          <li><b>Lightning Round:</b> five face-to-face questions. One player from each team buzzes in; the first to buzz answers first, then the other player gives a different answer. Both score the points for their own answer.</li>
        </ol>
        <h2 className="keys-only">Host keys</h2>
        <div className="keys keys-only">
          <span><kbd>S</kbd> show the face-off question</span>
          <span><kbd>H</kbd> host screen / audience board</span>
          <span><kbd>Q</kbd> left team buzzes</span>
          <span><kbd>P</kbd> right team buzzes</span>
          <span><kbd>1</kbd>–<kbd>8</kbd> reveal answer</span>
          <span><kbd>X</kbd> wrong answer / strike</span>
          <span><kbd>Ctrl</kbd>+<kbd>Z</kbd> undo</span>
        </div>
        <p className="hint touch-only">On a phone or tablet, tap a team's button when they buzz in, tap a tile to reveal a correct answer, and use the red button for a wrong one.</p>
        <p className="hint">Tip: during a game, tap <b>Phone remote</b> and scan the code with your phone. You can then run the whole game, and see the hidden answers, from your hand while the board is on the TV.</p>
      </section>
    </main>
  );
}
