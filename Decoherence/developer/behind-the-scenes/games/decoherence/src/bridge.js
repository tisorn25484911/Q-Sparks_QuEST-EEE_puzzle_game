// Decoherence's adapter for the event bridge (shared/bridge/quest-bridge.js). It only reads the game's state.
// Stage ids match game.json. The messages carry no answers and nothing the crew has typed.
'use strict';
QuestBridge.connect({
  game: 'decoherence',
  read: () => {
    const S = GAME.S, done = S.phase === 'success', used = S.usedAtSign ?? ENGINE.LIMIT - GAME.left();
    return {stage: done ? 'complete' : ['storage', 'phase-bridge', 'contrast', 'last-run'][ENGINE.STAGE[S.step]], step: S.phase === 'play' ? S.step : '', started: S.startedAt != null, done, paused: S.phase === 'play' && S.mode === 'scored' && !ENGINE.running(S),
      remaining: Math.round(ENGINE.LIMIT - used), used: Math.round(used), penalty: 0, hints: S.hintLog.length, mode: S.mode, late: S.mode === 'practice'};
  }
});
