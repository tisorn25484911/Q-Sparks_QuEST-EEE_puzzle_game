// The Marble Gate's adapter for the event bridge (shared/bridge/quest-bridge.js). It only reads the game's state.
// Stage ids match game.json. The messages carry no answers and nothing the crew has typed.
'use strict';
QuestBridge.connect({
  game: 'marble-gate',
  read: () => {
    const S = GAME.S, found = !!(S.slip && S.slip.ok);
    // A lucky record-by-record pass can find the record before the seal is broken, so stages are tested from the last back.
    const stage = S.done ? 'complete' : S.gate && found ? 'inner-door' : S.seal.broken ? 'lost-archive' : S.arch.woke ? 'keepers-lock'
      : S.gate ? 'hall-of-signs' : S.qpe ? 'marble-doorway' : 'laboratory';
    const used = S.finished ? S.finished.used : GAME.SHIFT - S.remaining;
    return {stage, step: ENGINE.hintStep(S).key, started: S.started, done: S.done, paused: S.paused,
      remaining: Math.round(GAME.SHIFT - used), used: Math.round(used), penalty: Math.round(S.penalty), hints: S.hintCount};
  }
});
