import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { gameReducer, initialGame, withUndo } from './game/reducer.js';
import { allSets, loadCustomSets, saveCustomSets } from './lib/storage.js';
import { play } from './lib/sound.js';
import { markPlayed } from './lib/history.js';
import { useBoardRemote, useHostKeyBroadcast } from './lib/remote.js';
import RemotePanel from './components/RemotePanel.jsx';
import HolidayDecor from './components/HolidayDecor.jsx';
import { useHoliday } from './lib/holiday.js';
import Home from './screens/Home.jsx';
import Setup from './screens/Setup.jsx';
import Round from './screens/Round.jsx';
import Lightning from './screens/Lightning.jsx';
import GameOver from './screens/GameOver.jsx';
import Editor from './screens/Editor.jsx';

const reducer = withUndo(gameReducer);

export default function App() {
  const [history, dispatch] = useReducer(reducer, undefined, () => ({ present: initialGame(), past: [] }));
  const game = history.present;
  const [customSets, setCustomSets] = useState(loadCustomSets);
  const [showRemote, setShowRemote] = useState(false);

  const updateCustomSets = useCallback((sets) => {
    setCustomSets(sets);
    saveCustomSets(sets);
  }, []);

  // Play a sound whenever the reducer emits a new effect (but not when undoing).
  const lastFx = useRef(0);
  useEffect(() => {
    const id = game.fx?.id || 0;
    if (id > lastFx.current) play(game.fx.type);
    lastFx.current = id;
  }, [game.fx]);

  // Every question that goes into a game (including swapped-in ones) counts as played on this device.
  useEffect(() => {
    if (game.questions.length) markPlayed([...game.questions, ...game.lightningQuestions]);
  }, [game.questions, game.lightningQuestions]);

  useHostKeyBroadcast(game, dispatch);
  const remote = useBoardRemote(game, dispatch);
  const openRemote = useCallback(() => setShowRemote(true), []);
  const closeRemote = useCallback(() => setShowRemote(false), []);

  const go = (screen) => dispatch({ type: 'GO', screen });
  const holiday = useHoliday();
  const sets = allSets(customSets, holiday);

  let screen;
  switch (game.screen) {
    case 'setup':
      screen = <Setup sets={sets} initialConfig={game.config} dispatch={dispatch} onBack={() => go('home')} />;
      break;
    case 'round':
      screen = <Round game={game} dispatch={dispatch} canUndo={history.past.length > 0} onQuit={() => go('home')} onRemote={openRemote} remotes={remote.remotes} />;
      break;
    case 'lightning':
      screen = <Lightning game={game} dispatch={dispatch} canUndo={history.past.length > 0} onRemote={openRemote} remotes={remote.remotes} />;
      break;
    case 'over':
      screen = <GameOver game={game} onPlayAgain={() => go('setup')} onHome={() => go('home')} />;
      break;
    case 'editor':
      screen = <Editor customSets={customSets} onChange={updateCustomSets} onBack={() => go('home')} />;
      break;
    default:
      screen = <Home onPlay={() => go('setup')} onEdit={() => go('editor')} />;
  }

  return (
    <>
      <HolidayDecor screen={game.screen} />
      {screen}
      {showRemote && <RemotePanel remote={remote} onClose={closeRemote} />}
    </>
  );
}
