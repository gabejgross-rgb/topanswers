// Game state machine.
//
// Main rounds (screen 'round'):  faceoff -> decide (play or pass) -> play -> (steal) -> done
// Lightning Round (screen 'lightning'): 5 face-to-face questions. For each one:
//   buzz (question shown, waiting for a buzz) -> answer (first buzzer, then the other team) -> done
//   Each player scores the points of their own answer; the second answer must be different.
export const MAX_STRIKES = 3;
export const LIGHTNING_COUNT = 5;
const other = (t) => 1 - t;

export const DEFAULT_CONFIG = {
  teams: ['Team Red', 'Team Blue'],
  setId: 'mix-all',
  rounds: 4,
  multipliers: [1, 1, 2, 3],
  lightning: true,
};

export function initialGame() {
  return {
    screen: 'home',
    config: DEFAULT_CONFIG,
    scores: [0, 0],
    questions: [],
    lightningQuestions: [],
    spare: [], // unused questions from the chosen set(s), for swapping out a question
    roundIdx: 0,
    round: null,
    lightning: null, // see newLightningQuestion()
    lightningResult: null, // { totals: [team0Points, team1Points] }
    fx: null,
  };
}

function newRound(question) {
  return {
    phase: 'faceoff',
    questionShown: false, // the audience board hides the question until the host shows it
    revealed: question.answers.map(() => false),
    bank: 0,
    strikes: 0,
    control: null,
    buzzed: null,
    turn: null, // team currently answering in the face-off
    firstHit: null, // { team, rank } first face-off answer that hit the board
    awardedTo: null,
    award: 0,
    lastMiss: null, // 'faceoff' | 'play' | 'steal'
  };
}

function newLightningQuestion(question, qIdx, totals = [0, 0]) {
  return {
    qIdx,
    totals, // Lightning Round points so far, per team
    phase: 'buzz', // buzz | answer | done
    questionShown: false,
    turn: null, // team answering now
    firstTeam: null, // team that buzzed first
    guesses: [], // { team, index (-1 = not on the board), points }
    revealed: question.answers.map(() => false),
  };
}

const withFx = (state, type) => ({ ...state, fx: { type, id: (state.fx?.id || 0) + 1 } });

export const currentQuestion = (game) =>
  game.screen === 'lightning' && game.lightning ? game.lightningQuestions[game.lightning.qIdx] : game.questions[game.roundIdx];
export const multiplierFor = (game, idx = game.roundIdx) => game.config.multipliers[idx] ?? 1;

/* ---------------- main rounds ---------------- */

function award(state, round, team, fxType = 'win') {
  const amount = round.bank * multiplierFor(state);
  const scores = [...state.scores];
  scores[team] += amount;
  return withFx({ ...state, scores, round: { ...round, phase: 'done', awardedTo: team, award: amount } }, fxType);
}

function reveal(state, index) {
  const round = state.round;
  const q = state.questions[state.roundIdx];
  if (!q || index < 0 || index >= q.answers.length || round.revealed[index]) return state;
  const revealed = round.revealed.map((r, i) => r || i === index);
  const points = q.answers[index].points;

  if (round.phase === 'done') {
    // Showing leftover answers after the round: no points.
    return withFx({ ...state, round: { ...round, revealed, questionShown: true } }, 'reveal');
  }
  if (round.phase === 'decide') return state;

  if (round.phase === 'faceoff') {
    if (round.turn === null) return state; // nobody has buzzed in yet
    const r = { ...round, revealed, bank: round.bank + points, lastMiss: null, questionShown: true };
    if (index === 0) return withFx({ ...state, round: { ...r, phase: 'decide', control: round.turn } }, 'reveal');
    if (!round.firstHit) {
      // First answer hit but wasn't #1: the other team gets a chance to beat it.
      return withFx({ ...state, round: { ...r, firstHit: { team: round.turn, rank: index }, turn: other(round.turn) } }, 'reveal');
    }
    const control = index < round.firstHit.rank ? round.turn : round.firstHit.team;
    return withFx({ ...state, round: { ...r, phase: 'decide', control } }, 'reveal');
  }

  const r = { ...round, revealed, bank: round.bank + points, lastMiss: null, questionShown: true };
  if (round.phase === 'play') {
    if (revealed.every(Boolean)) return award(state, r, round.control);
    return withFx({ ...state, round: r }, 'reveal');
  }
  if (round.phase === 'steal') return award(state, r, other(round.control), 'steal');
  return state;
}

function miss(state) {
  const round = state.round;
  if (round.phase === 'faceoff') {
    if (round.turn === null) return state;
    if (round.firstHit) {
      return withFx({ ...state, round: { ...round, phase: 'decide', control: round.firstHit.team, lastMiss: 'faceoff' } }, 'strike');
    }
    return withFx({ ...state, round: { ...round, turn: other(round.turn), lastMiss: 'faceoff' } }, 'strike');
  }
  if (round.phase === 'play') {
    const strikes = round.strikes + 1;
    const phase = strikes >= MAX_STRIKES ? 'steal' : 'play';
    return withFx({ ...state, round: { ...round, strikes, phase, lastMiss: 'play' } }, 'strike');
  }
  if (round.phase === 'steal') {
    return award(state, { ...round, lastMiss: 'steal' }, round.control, 'stealFail');
  }
  return state;
}

/* ---------------- Lightning Round ---------------- */

/** Records the current team's guess (index -1 = not on the board) and moves to the next player. */
function lightningGuess(state, index) {
  const l = state.lightning;
  const q = state.lightningQuestions[l.qIdx];
  if (l.phase !== 'answer') return state;
  if (index >= 0 && (index >= q.answers.length || l.revealed[index])) return state; // must be a new answer
  const team = l.turn;
  const points = index >= 0 ? q.answers[index].points : 0;
  const scores = state.scores.map((s, t) => (t === team ? s + points : s));
  const totals = l.totals.map((s, t) => (t === team ? s + points : s));
  const revealed = index >= 0 ? l.revealed.map((r, i) => r || i === index) : l.revealed;
  const guesses = [...l.guesses, { team, index, points }];
  const done = guesses.length >= 2;
  const lightning = { ...l, totals, revealed, guesses, phase: done ? 'done' : 'answer', turn: done ? null : other(team) };
  return withFx({ ...state, scores, lightning }, index >= 0 ? 'reveal' : 'zero');
}

function lightningReducer(state, action) {
  const l = state.lightning;
  switch (action.type) {
    case 'SHOW_QUESTION':
      if (l.questionShown) return state;
      return withFx({ ...state, lightning: { ...l, questionShown: true } }, 'question');

    case 'BUZZ':
      if (l.phase !== 'buzz') return state;
      return withFx({ ...state, lightning: { ...l, phase: 'answer', turn: action.team, firstTeam: action.team, questionShown: true } }, 'buzz');

    case 'REVEAL': {
      const q = state.lightningQuestions[l.qIdx];
      if (l.phase === 'done') {
        // Show leftover answers after both players have guessed: no points.
        if (action.index < 0 || action.index >= q.answers.length || l.revealed[action.index]) return state;
        return withFx({ ...state, lightning: { ...l, revealed: l.revealed.map((r, i) => r || i === action.index) } }, 'reveal');
      }
      return lightningGuess(state, action.index);
    }

    case 'MISS':
      return lightningGuess(state, -1);

    case 'REVEAL_ALL':
      if (l.phase !== 'done') return state;
      return withFx({ ...state, lightning: { ...l, revealed: l.revealed.map(() => true) } }, 'reveal');

    case 'SWAP_QUESTION': {
      // Replace the current Lightning question before anyone has answered it.
      if (l.guesses.length || !state.spare.length) return state;
      const [next, ...spare] = state.spare;
      const lightningQuestions = state.lightningQuestions.map((q, i) => (i === l.qIdx ? next : q));
      return { ...state, lightningQuestions, spare, lightning: newLightningQuestion(next, l.qIdx, l.totals) };
    }

    case 'NEXT_ROUND': {
      if (l.phase !== 'done') return state;
      const next = l.qIdx + 1;
      if (next < state.lightningQuestions.length) {
        return { ...state, lightning: newLightningQuestion(state.lightningQuestions[next], next, l.totals) };
      }
      return { ...state, screen: 'over', lightningResult: { totals: l.totals } };
    }

    default:
      return state;
  }
}

/* ---------------- reducer ---------------- */

export function gameReducer(state, action) {
  if (state.screen === 'lightning' && state.lightning) {
    if (['SHOW_QUESTION', 'BUZZ', 'REVEAL', 'MISS', 'REVEAL_ALL', 'SWAP_QUESTION', 'NEXT_ROUND'].includes(action.type)) {
      return lightningReducer(state, action);
    }
  }

  switch (action.type) {
    case 'GO':
      return { ...state, screen: action.screen };

    case 'START_GAME': {
      const { config, questions, lightningQuestions, spare = [] } = action;
      return {
        ...initialGame(),
        screen: 'round',
        config,
        questions,
        lightningQuestions,
        spare,
        round: newRound(questions[0]),
      };
    }

    case 'SWAP_QUESTION': {
      // Replace the current round's question with an unused one (e.g. a repeat). Restarts the round.
      if (state.screen !== 'round' || state.round.phase === 'done' || !state.spare.length) return state;
      const [next, ...spare] = state.spare;
      const questions = state.questions.map((q, i) => (i === state.roundIdx ? next : q));
      return { ...state, questions, spare, round: newRound(next) };
    }

    case 'SHOW_QUESTION': {
      if (state.screen !== 'round' || state.round.questionShown) return state;
      return withFx({ ...state, round: { ...state.round, questionShown: true } }, 'question');
    }

    case 'BUZZ': {
      const round = state.round;
      if (state.screen !== 'round' || round.phase !== 'faceoff' || round.buzzed !== null) return state;
      return withFx({ ...state, round: { ...round, buzzed: action.team, turn: action.team, questionShown: true } }, 'buzz');
    }

    case 'REVEAL':
      if (state.screen !== 'round') return state;
      return reveal(state, action.index);

    case 'MISS':
      if (state.screen !== 'round') return state;
      return miss(state);

    case 'PLAY_OR_PASS': {
      const round = state.round;
      if (state.screen !== 'round' || round.phase !== 'decide') return state;
      const control = action.play ? round.control : other(round.control);
      const r = { ...round, control, phase: 'play', lastMiss: null };
      if (r.revealed.every(Boolean)) return award(state, r, control);
      return { ...state, round: r };
    }

    case 'REVEAL_ALL': {
      const round = state.round;
      if (state.screen !== 'round' || round.phase !== 'done') return state;
      return withFx({ ...state, round: { ...round, revealed: round.revealed.map(() => true) } }, 'reveal');
    }

    case 'ADJUST_SCORE': {
      const scores = [...state.scores];
      scores[action.team] = Math.max(0, scores[action.team] + action.delta);
      return { ...state, scores };
    }

    case 'NEXT_ROUND': {
      if (state.screen !== 'round' || state.round?.phase !== 'done') return state;
      const next = state.roundIdx + 1;
      if (next < state.questions.length) {
        return { ...state, roundIdx: next, round: newRound(state.questions[next]) };
      }
      if (state.config.lightning && state.lightningQuestions.length) {
        return { ...state, screen: 'lightning', lightning: newLightningQuestion(state.lightningQuestions[0], 0) };
      }
      return { ...state, screen: 'over' };
    }

    default:
      return state;
  }
}

/** Wraps a reducer with an undo history (Ctrl+Z / Undo button). */
export function withUndo(reducer) {
  const inGame = (s) => s.screen === 'round' || s.screen === 'lightning';
  return (state, action) => {
    if (action.type === 'UNDO') {
      if (!state.past.length) return state;
      return { present: state.past[state.past.length - 1], past: state.past.slice(0, -1) };
    }
    const next = reducer(state.present, action);
    if (next === state.present) return state;
    const keepHistory = inGame(next) && inGame(state.present);
    return { present: next, past: keepHistory ? [...state.past.slice(-49), state.present] : [] };
  };
}

/** One-line description of what is happening, shown on screen and in the host views. */
export function statusText(game) {
  const [A, B] = game.config.teams;
  const name = (t) => (t === 0 ? A : B);

  if (game.screen === 'lightning' && game.lightning) {
    const l = game.lightning;
    if (l.phase === 'buzz') {
      return l.questionShown ? 'First to buzz answers first!' : 'Lightning Round! Read the question, then show it on the board.';
    }
    if (l.phase === 'answer') {
      return l.guesses.length === 0
        ? `${name(l.turn)} buzzed first. What's your answer?`
        : `${name(l.turn)}: your turn. Give a different answer!`;
    }
    const pts = (t) => l.guesses.filter((g) => g.team === t).reduce((s, g) => s + g.points, 0);
    return `${A} +${pts(0)} · ${B} +${pts(1)}`;
  }

  const r = game.round;
  if (!r) return '';
  switch (r.phase) {
    case 'faceoff':
      if (!r.questionShown) return 'Face-off! Read the question, then show it on the board.';
      if (r.turn === null) return 'Face-off! First to buzz in answers.';
      if (r.firstHit) return `${name(r.turn)}: beat that answer to win control!`;
      return `${name(r.turn)} buzzed in — what's your answer?`;
    case 'decide':
      return `${name(r.control)} wins the face-off: play or pass?`;
    case 'play':
      return `${name(r.control)} is in control — ${MAX_STRIKES - r.strikes} strike${MAX_STRIKES - r.strikes === 1 ? '' : 's'} left`;
    case 'steal':
      return `${name(other(r.control))}: one guess to steal the points!`;
    case 'done':
      return `${name(r.awardedTo)} ${r.awardedTo === r.control ? 'takes' : 'steals'} ${r.award} points!`;
    default:
      return '';
  }
}
