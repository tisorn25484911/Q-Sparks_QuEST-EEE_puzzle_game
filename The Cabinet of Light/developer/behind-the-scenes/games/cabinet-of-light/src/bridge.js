// The Cabinet of Light I's adapter for the event bridge (shared/bridge/quest-bridge.js). It only reads the state of the game.
// Stage ids match game.json. The messages carry no answers and nothing the crew has typed.
'use strict';
QuestBridge.connect({
  game: 'cabinet-of-light',
  read: () => {
    const S = GAME.S,
      st = ENGINE.hintStep(S, GAME.screen),
      left = S.finished ? S.finished.left : S.remaining;
    return {
      stage: S.done ? 'complete' : st.bench,
      step: st.key || '',
      started: S.started,
      done: S.done,
      paused: S.paused,
      remaining: Math.round(left),
      used: Math.round(ENGINE.CLOCK - left),
      penalty: Math.round(S.penalty),
      hints: S.hintCount
    };
  }
});
