// Opens a game inside the hub: first its pictures and its program, then the crew's own place in the story, and only then the page.
'use strict';
(async () => {
  const L = window.LOAD, box = document.getElementById('loading'), say = t => { box.querySelector('p').textContent = t; }, bar = box.querySelector('i');
  const show = k => { bar.style.transform = `scaleX(${k})`; HUB.progress(k); };
  if (HUB.alone) { location.replace('/terminal'); return; }
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(src)); }; document.body.append(s); });
  async function art() {
    if (!L.art) return;
    const r = await fetch(L.art);
    if (!r.ok) throw new Error(L.art);
    const total = L.artSize, parts = [], body = r.body.getReader(); let got = 0;
    for (;;) { const {done, value} = await body.read(); if (done) break; parts.push(value); got += value.length; show(Math.min(0.9, 0.9 * got / total)); }
    Object.assign(window, JSON.parse(await new Blob(parts).text()));
  }
  async function open() {
    box.dataset.failed = '';
    say(L.words.wait);
    try {
      await art();
      for (const s of L.before) if (!L.did?.includes(s)) { await script(s); (L.did ||= []).push(s); }
      show(0.92);
      HUB.hello();
      await HUB.first;
      for (const s of L.after) await script(s);
      box.remove();
      // some games still build their room now, and until that is done a click would be lost
      if (L.waits && !GAME.ready) await new Promise(r => document.addEventListener('game-ready', r, {once: true}));
      HUB.progress(1);
      HUB.watch();
    } catch (e) {
      console.warn('The game could not be loaded', e);
      box.dataset.failed = '1';
      say(L.words.failed);
      const b = box.querySelector('button');
      b.hidden = false;
      b.onclick = () => { b.hidden = true; open(); };
    }
  }
  open();
})();
