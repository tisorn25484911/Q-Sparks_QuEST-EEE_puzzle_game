// QuEST event bridge, version 1. Reports a game's progress to the event hub that embeds it.
// The message format is described in event-hub/CONTRACT.md. When a game is opened on its own, the bridge does nothing.
//
//   QuestBridge.connect({game: 'marble-gate', read: () => ({stage, started, done, ...})});
'use strict';
const QuestBridge = (() => {
  const VERSION = 1, POLL_MS = 500, HEARTBEAT_MS = 5000;
  // The clock changes all the time, so a change in these fields alone waits for the next heartbeat.
  const CLOCK = ['remaining', 'used'];
  function connect({game, read}) {
    if (window.parent === window) return false;
    let lastKey = '', lastSent = 0;
    const send = () => {
      const state = read(), key = JSON.stringify(state, (k, v) => (CLOCK.includes(k) ? undefined : v)), now = Date.now();
      if (key === lastKey && now - lastSent < HEARTBEAT_MS) return;
      lastKey = key; lastSent = now;
      window.parent.postMessage({quest: VERSION, type: 'progress', game, at: now, state}, '*');
    };
    send();
    setInterval(send, POLL_MS);
    return true;
  }
  return {VERSION, connect};
})();
