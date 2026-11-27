// Game state machine. Round phases:
//   faceoff -> decide (play or pass) -> play -> (steal) -> done
export const MAX_STRIKES = 3;
const other = (t) => 1 - t;

export const DEFAULT_CONFIG = {
  teams: ['Team Red', 'Team Blue'],
  setId: 'starter',
  rounds: 4,
  multipliers: [1, 1, 2, 3],
  lightning: true,
  lightningTarget: 200,
  lightningTimes: [20, 25],
};

export function initialGame() {
  return {
    screen: 'home',
    config: DEFAULT_CONFIG,
    scores: [0, 0],
    questions: [],
    lightningQuestions: [],
    roundIdx: 0,
    round: null,
    lightningTeam: null,
    lightningResult: null,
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

const withFx = (state, type) => ({ ...state, fx: { type, id: (state.fx?.id || 0) + 1 } });

export const currentQuestion = (game) => game.questions[game.roundIdx];
export const multiplierFor = (game, idx = game.roundIdx) => game.config.multipliers[idx] ?? 1;

function award(state, round, team, fxType = 'win') {
  const amount = round.bank * multiplierFor(state);
  const scores = [...state.scores];
  scores[team] += amount;
  return withFx({ ...state, scores, round: { ...round, phase: 'done', awardedTo: team, award: amount } }, fxType);
}

function reveal(state, index) {
  const round = state.round;
  const q = currentQuestion(state);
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

export function gameReducer(state, action) {
  switch (action.type) {
    case 'GO':
      return { ...state, screen: action.screen };

    case 'START_GAME': {
      const { config, questions, lightningQuestions } = action;
      return {
        ...initialGame(),
        screen: 'round',
        config,
        questions,
        lightningQuestions,
        round: newRound(questions[0]),
      };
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
      if (round.phase !== 'decide') return state;
      const control = action.play ? round.control : other(round.control);
      const r = { ...round, control, phase: 'play', lastMiss: null };
      if (r.revealed.every(Boolean)) return award(state, r, control);
      return { ...state, round: r };
    }

    case 'REVEAL_ALL': {
      const round = state.round;
      if (round.phase !== 'done') return state;
      return withFx({ ...state, round: { ...round, revealed: round.revealed.map(() => true) } }, 'reveal');
    }

    case 'ADJUST_SCORE': {
      const scores = [...state.scores];
      scores[action.team] = Math.max(0, scores[action.team] + action.delta);
      return { ...state, scores };
    }

    case 'NEXT_ROUND': {
      if (state.round?.phase !== 'done') return state;
      const next = state.roundIdx + 1;
      if (next < state.questions.length) {
        return { ...state, roundIdx: next, round: newRound(state.questions[next]) };
      }
      if (state.config.lightning && state.lightningQuestions.length) {
        const [a, b] = state.scores;
        return { ...state, screen: 'lightning', lightningTeam: a === b ? null : a > b ? 0 : 1 };
      }
      return { ...state, screen: 'over' };
    }

    case 'PICK_LIGHTNING_TEAM':
      return { ...state, lightningTeam: action.team };

    case 'LIGHTNING_DONE': {
      const scores = [...state.scores];
      scores[state.lightningTeam] += action.total;
      return { ...state, scores, screen: 'over', lightningResult: { total: action.total, won: action.won } };
    }

    default:
      return state;
  }
}

/** Wraps a reducer with an undo history (Ctrl+Z / Undo button). */
export function withUndo(reducer) {
  return (state, action) => {
    if (action.type === 'UNDO') {
      if (!state.past.length) return state;
      return { present: state.past[state.past.length - 1], past: state.past.slice(0, -1) };
    }
    const next = reducer(state.present, action);
    if (next === state.present) return state;
    const keepHistory = next.screen === 'round' && state.present.screen === 'round';
    return { present: next, past: keepHistory ? [...state.past.slice(-49), state.present] : [] };
  };
}

/** One-line description of what is happening, shown on screen and in the host key. */
export function statusText(game) {
  const r = game.round;
  if (!r) return '';
  const [A, B] = game.config.teams;
  const name = (t) => (t === 0 ? A : B);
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
