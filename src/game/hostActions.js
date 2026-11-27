// Host actions that need a confirmation step, shared by the board, host screen and phone remote.

/** Swap the current question for an unused one, confirming first if points are already on the board. */
export function swapQuestion(game, send) {
  if (!game.spare?.length) return;
  if (game.screen === 'round' && game.round?.bank > 0 && !window.confirm('Swap this question? The round restarts and the points on the board are lost.')) return;
  send({ type: 'SWAP_QUESTION' });
}
