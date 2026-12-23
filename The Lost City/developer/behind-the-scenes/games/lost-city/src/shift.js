// The last shift: what the crew finds once the keeper's seal gives way.
// Grover's machine wakes, but it has to be told exactly what was carved in the hall, and two of the four inscriptions stood on
// stones that are gone. Its power runs on to three field projectors, and the salvage workers of 2097 appear. The crew (1) finds
// the two scans that cannot both be true, (2) turns the plaster copies the way it believes the stones stood, says whose scanner
// was reversed, and submits all of that as one reconstruction, (3) learns how long a classical scan would take, (4) sets up
// Grover's machine, runs it and reads its samples, and (5) reads the maker's record. One question runs through the room: how much
// evidence is enough to trust a conclusion? Three honest scans can seem to contradict each other, and a tall bar of samples can
// be thin evidence. The hall's 3D scene shows each step (art3d/src/shift.js); this file draws the page around it, keeps the crew's
// work in S.shift and S.arch, and plays the short passages between rooms.
'use strict';
const LAST_SHIFT = g => {
  const {$, $$, esc, reduced, save, render, go, change, glide, status, icon, ans, costLine, noteOverrun, penalise, mmss, groupBits, TORN, MIRRORED, rand, params, MEDIA} = g;
  const C = CONTENT, E = ENGINE, D = DRAW, AR = DATA.archive, T = C.shift, A = C.chamber.archive;
  // the two workers whose scans clash, the way the copies belong, and the one whose scanner was reversed: all worked out from
  // the survey itself (E.SURVEY), so nothing here can disagree with it
  const CREW = E.SURVEY.crew, TWO = E.suspects();
  const RIGHT = [0, 1, 2, 3].map(n => ({c: !!(n & 1), d: !!(n & 2)})).find(flip => E.surveyProblem({flip}) === 'nobody');
  const BACK = CREW.find(w => !E.surveyProblem({flip: RIGHT, fault: w}));
  const st = () => g.S.shift, got = () => !!(g.S.slip && g.S.slip.ok), num = n => n.toLocaleString('en-GB'), low = s => E.glyphName(s).toLowerCase();
  const listed = xs => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0]);
  // animations that play once, on the render after the action that earned them
  const once = {restored: false, record: false, step: false};
  // proof: the show in which the three scans are thrown back onto the stones, while it is on ({id, right})
  let playing = '', bye = '', leaving = false, proof = null, shows = 0, team = null;

  // ---------- timers: all of them stop when the crew leaves the room ----------
  const jobs = new Map();
  const later = (fn, ms, tag = 'x') => { const id = setTimeout(() => { jobs.delete(id); fn(); }, ms); jobs.set(id, tag); return id; };
  const cancel = tag => { for (const [id, x] of [...jobs]) if (!tag || x === tag) { clearTimeout(id); jobs.delete(id); } };
  const live = () => typeof MG3D !== 'undefined' && MG3D.active === 'hall' && !params.has('still3d') && !reduced();
  const desk = () => { if (typeof DIRECTOR !== 'undefined') DIRECTOR.refresh(); };

  // ---------- where the crew is ----------
  function reach(v) {
    const s = st();
    return v === 'restore' || (v === 'compare' && !s.restored) || (v === 'scan' && s.restored) || (v === 'tune' && s.restored && !!g.S.arch.sized) || (v === 'record' && got());
  }
  const now = () => { const s = st(); return got() ? 'record' : s.restored ? (g.S.arch.sized ? 'tune' : 'scan') : s.pick.length < 2 ? 'compare' : 'restore'; };
  const view = () => { const s = st(); return s.view && reach(s.view) ? s.view : now(); };
  const opening = () => !st().seen && !reduced();
  const state = () => {
    const s = st(), v = view();
    return {view: opening() ? 'opening' : leaving ? 'leave' : v, flip: {c: !!s.flip.c, d: !!s.flip.d}, playing, proof, fixed: !!s.restored && !proof, marks: s.restored || proof ? E.projected(s) : null, farewell: v === 'record' && bye === 'now', gone: v === 'record' && !!s.farewell && bye !== 'now'};
  };

  // ---------- pieces of the page ----------
  // The signs that neither wall could teach, which the maker's record adds.
  const taught = new Set([...AR.rows[0], ...AR.rows[1]]);
  // Each step has the picture, one goal and the few things needed to reach it. The first step tells the story above the picture.
  const head = story => `<header class="shift-head"><h1 class="room-title">${T.title}</h1>${story ? T.story.map(p => `<p class="room-intro">${p}</p>`).join('') : ''}</header>`;
  const ask = (h, t) => `<div class="shift-ask"><h2 id="shift-ask" tabindex="-1">${h}</h2><p>${t}</p></div>`;
  const stage = (v, inner = '') => `<div class="hall-stage shift-stage" role="group" aria-label="${T.alt[v]}" data-view="${v}" data-phase="${opening() ? 'opening' : 'rest'}">${inner}<p class="stage-line" id="stage-line" role="status"></p><button class="btn small scan-skip" data-act="shiftSkip" data-key="shiftSkip">${T.skip}</button></div>`;
  const goKey = (to, label, key) => `<button class="btn primary" data-act="shiftGo" data-v="${to}" data-key="${key}">${label}</button>`;
  const words = t => t.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');

  // A scan as its worker left it. Arun and Mira each marked the sign at the left edge of the fourth stone, and the rest of the
  // stone is blank on their scans. Sol joined one sign on each stone, at the same end, and never said which end.
  function mark(who, turned) {
    const m = E.SURVEY.marks[who], nm = T.crew[who].name, edge = turned ? T.rightEdge : T.leftEdge;
    if (!m[0].edge) return `<figure class="mark joined" data-who="${who}" role="img" aria-label="${nm}. ${m.map(x => `${T.stones[x.stone]}, ${low(x.sign)}`).join('. ')}. ${T.sameEnd}.">${m.map(x => `<span class="mk-one"><span class="mk-cell set">${D.sign(x.sign)}</span><span class="mk-stone">${T.stones[x.stone]}</span></span>`).join(`<span class="mk-join">${T.sameEnd}</span>`)}</figure>`;
    const n = AR.rows['ABCD'.indexOf(m[0].stone)].length;
    return `<figure class="mark${turned ? ' turned' : ''}" data-who="${who}" role="img" aria-label="${nm}. ${T.stones[m[0].stone]}, ${edge.toLowerCase()}, ${low(m[0].sign)}, ${T.unseen}."><span class="mk-stone">${T.stones[m[0].stone]}</span><span class="mk-strip">${Array.from({length: n}, (_, i) => `<span class="mk-cell${i ? '' : ' set'}">${i ? '' : D.sign(m[0].sign)}</span>`).join('')}</span><figcaption class="mk-edge">${edge}</figcaption></figure>`;
  }

  // ---------- 1. the recordings ----------
  // The crew listens, sets the scans side by side and chooses the two it believes disagree. Nothing is judged here. The choice is
  // the first part of the reconstruction, and it can be changed on this page and on the next.
  const pickLabel = on => (on ? `${icon.check}${T.picked}` : T.pick), nm = w => T.crew[w].name;
  function compare() {
    const s = st(), K = T.compare;
    const card = w => {
      const c = T.crew[w], on = s.pick.includes(w);
      return `<article class="wcard${on ? ' on' : ''}" data-who="${w}">
        <header><button class="play" data-act="scanPlay" data-w="${w}" data-key="play-${w}" aria-label="${T.play(c.name)}">${icon.play}</button><div class="wc-id"><h3>${c.name}</h3><p>${c.role}</p></div></header>
        <blockquote class="wc-words">${words(c.words)}</blockquote>${mark(w)}
        <button class="btn small wc-pick" data-act="scanPick" data-w="${w}" data-key="pick-${w}" aria-pressed="${on}" aria-label="${T.pick} ${c.name}">${pickLabel(on)}</button></article>`;
    };
    return `${stage('compare')}${ask(K.head, K.text)}<div class="wcards">${CREW.map(card).join('')}</div><div class="shift-act">${goKey('restore', K.next, 'toStones')}<p class="sa-count" id="pick-count" role="status">${K.count(s.pick.length)}</p>${ans(TWO.map(nm).join(' and '))}</div>`;
  }
  function play(w) {
    stopPlay(); playing = w;
    const c = $(`.wcard[data-who="${w}"]`), n = T.crew[w].words.split(' ').length; if (!c) return;
    c.classList.add('playing'); g.art(); later(stopPlay, reduced() ? 3200 : n * 270 + 1100, 'play');
  }
  function stopPlay() {
    cancel('play'); if (!playing) return; playing = '';
    $$('.wcard.playing').forEach(c => c.classList.remove('playing')); if (g.S.scene === 'shift') g.art();
  }

  // ---------- 2. the reconstruction ----------
  // The picture is where the copies are turned. Under it lies all the evidence on the left, and on the right what the crew believes,
  // in four parts: the two scans that disagree, how the third and the fourth stone ran, and whose scanner was reversed. The two
  // stones stand side by side, each in as many places as it has signs, the way the scans show them. The machine takes the four
  // parts together or not at all, and it never says which of them is wrong.
  const rowSigns = (K, f) => E.castRow(K, f).map(x => `<span class="mk-cell">${D.sign(x[0], '', x[1] === '~')}</span>`).join('');
  const rowNames = (K, f) => { const t = listed(E.castRow(K, f).map(x => low(x[0]))); return t.charAt(0).toUpperCase() + t.slice(1); };
  const wallRow = i => `<span class="td-signs" role="img" aria-label="${listed([...AR.rows[i]].map(low))}">${[...AR.rows[i]].map(x => D.sign(x)).join('')}</span>`;
  // three names to choose from: two of them for the scans that disagree, one for the scanner
  const chips = (act, on, label) => `<div class="chips" role="group" aria-label="${label}" data-for="${act}">${CREW.map(w => `<button class="chip" data-who="${w}" data-act="${act}" data-w="${w}" data-key="${act}-${w}" aria-pressed="${on(w)}"><span class="chip-tick">${icon.check}</span>${nm(w)}</button>`).join('')}</div>`;
  function account(done) {
    const s = st(), R = T.restore;
    const part = (id, name, body, side = '') => `<li class="told${done ? ' held' : ''}${done && once.restored ? ' fresh' : ''}" data-part="${id}"><span class="td-order">${name}</span>${done ? body : body + side}</li>`;
    const stone = K => { const k = K.toLowerCase(), f = !!s.flip[k];
      return part(k, T.stones[K], `<span class="td-signs" role="img" aria-label="${rowNames(K, f)}">${rowSigns(K, f)}</span>`, `<button class="btn small td-turn" data-act="flipCast" data-k="${k}" data-key="flip-${k}" aria-pressed="${f}" aria-label="${R.turnName(T.stones[K])}">${icon.turn}${R.turn}</button>${ans(RIGHT[k] ? R.flipped : R.asFound)}`); };
    const pair = done ? `<span class="td-said">${listed(TWO.map(nm))}</span>` : chips('scanPick', w => s.pick.includes(w), R.pair), who = done ? `<span class="td-said">${nm(s.fault)}</span>` : chips('scanFault', w => s.fault === w, R.scanner);
    return `<section class="told-panel enamel"><header><h3>${done ? R.told : R.tell}</h3>${done ? `<span class="td-state">${icon.check}${R.held}</span>` : ''}</header><ol class="told-rows">${part('pair', R.pair, pair, ans(listed(TWO.map(nm))))}${stone('C')}${stone('D')}${part('who', R.scanner, who, ans(nm(BACK)))}</ol>${done ? '' : `<div class="shift-act"><button class="btn primary" data-act="submit" data-key="submit">${R.run}</button><p class="fine sub-price">${priceOf(s)}</p></div><p class="status" id="shift-status" role="status"></p>`}</section>`;
  }
  const priceOf = s => T.restore.price(!E.refusalCost(s.refused.length), E.ARC.refusal.cost);
  function restore() {
    const s = st(), R = T.restore, N = C.chamber.notebook;
    if (s.restored && !proof) {
      const righted = `<div class="righted${once.restored ? ' fresh' : ''}">${CREW.map(w => `<div class="cl-row" data-who="${w}"><span class="cl-who">${nm(w)}</span>${mark(w, w === BACK)}</div>`).join('')}</div>`;
      return `${ask(R.found, R.foundText(nm(BACK)))}${stage('restore')}<div class="stones">${righted}${account(true)}</div><div class="shift-act">${goKey('scan', R.next, 'toSearch')}</div>`;
    }
    const tab = k => `<button class="scan-tab cast-tab" data-anchor="copy${k.toUpperCase()}" data-side="n" data-act="flipCast" data-k="${k}" tabindex="-1" aria-hidden="true"><span class="scan-card"><span class="scan-name">${icon.turn}${T.stones[k.toUpperCase()]}</span><span class="scan-kind" data-state="${k}">${s.flip[k] ? R.flipped : R.asFound}</span></span></button>`;
    const clues = `<div class="clues"><div class="sheet-wrap conservator-wrap"><aside class="conservator sheet" style="clip-path:${TORN.left}"><h3>${N.title}</h3><p class="poem">${N.poem.map(l => `<span>${l}</span>`).join('')}</p></aside></div>
        <section class="clue-card"><h3>${R.walls}</h3><ol class="wall-rows">${[0, 1].map(i => `<li><span class="td-order">${R.order[i]}</span>${wallRow(i)}</li>`).join('')}</ol></section>
        <section class="clue-card"><header><h3>${R.scans}</h3><button class="link" data-act="shiftGo" data-v="compare" data-key="toScans">${R.back}</button></header><div class="three-scans">${CREW.map(w => `<div class="cl-scan" data-who="${w}"><span class="cl-who">${nm(w)}</span>${mark(w)}</div>`).join('')}</div></section></div>`;
    return `${ask(R.head, R.text)}${stage('restore', `<div class="scan-layer">${tab('c')}${tab('d')}</div>`)}<div class="stones">${clues}${account(false)}</div>`;
  }
  // keeps cards and names in step with the crew's choice without rebuilding the page, so that a playing scan is not cut short
  function syncChoice() {
    const s = st();
    $$('.wcard').forEach(c => { const on = s.pick.includes(c.dataset.who), b = c.querySelector('.wc-pick'); c.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.innerHTML = pickLabel(on); });
    $$('.chip').forEach(b => { const on = b.dataset.act === 'scanPick' ? s.pick.includes(b.dataset.w) : s.fault === b.dataset.w; b.setAttribute('aria-pressed', String(on)); });
    const n = $('#pick-count'); if (n) n.textContent = T.compare.count(s.pick.length);
    status('shift-status', ''); desk();
  }
  function syncRestore(k) {
    const s = st(), R = T.restore, K = k.toUpperCase(), f = !!s.flip[k], row = $(`.told[data-part="${k}"]`);
    $$(`[data-state="${k}"]`).forEach(x => { x.textContent = f ? R.flipped : R.asFound; });
    if (row) {
      const b = row.querySelector('.td-signs'); b.setAttribute('aria-label', rowNames(K, f)); row.querySelector('.td-turn').setAttribute('aria-pressed', String(f));
      b.classList.remove('turning'); void b.offsetWidth; b.classList.add('turning');
      later(() => { b.innerHTML = rowSigns(K, !!st().flip[k]); }, reduced() ? 0 : 240, 'row' + k);
    }
    status('shift-status', ''); desk();
  }

  // The machine's judgement. The whole account is judged and kept the moment it is submitted, so a page closed during the show
  // loses nothing. The first refusal is free. What a later one costs is owed until the show is over, because a clock that jumped
  // at once would give the answer away, and a crew that leaves or closes the page meanwhile pays it then. The same account is
  // never charged for twice.
  function submit() {
    const s = st(), R = T.restore, no = E.surveyProblem(s), key = E.accountKey(s); if (s.restored || proof) return;
    const stop = (t, part) => { status('shift-status', t); point($(`.told[data-part="${part}"] .chips`)); };
    if (no === 'unpicked') return stop(R.two, 'pair');
    if (!s.fault) return stop(R.who, 'who');
    if (s.refused.includes(key)) return status('shift-status', R.same);
    if (!no) { const t = E.archiveTruth(); s.restored = true; g.S.arch.in.c = [...t.c]; g.S.arch.in.d = [...t.d]; }
    else { s.owed = E.refusalCost(s.refused.length); s.refused = [...s.refused, key]; }
    proof = {id: ++shows, right: !no}; save(true); desk(); stopPlay();
    if (reduced()) verdict(); else prove();
  }
  // Without live 3D the marks land on the two rows of the panel instead of on the stones, one scan after the other.
  function prove() {
    const R = T.restore, scene = $('.scene.shift'), host = $('.shift-stage'), {right} = proof; status('shift-status', ''); scene.classList.add('proving');
    if (live()) {
      const r = host.getBoundingClientRect(); if (r.top < 60 || r.bottom > window.innerHeight) host.scrollIntoView({block: 'center', behavior: 'smooth'});
      line(R.show.begin); g.art(); later(verdict, 13000, 'proof'); return;   // the scene says when it has ended, and this is in case it never does
    }
    status('shift-status', R.show.begin, true);
    const order = ['sol', 'arun', 'mira'];
    for (const m of E.projected(st())) {
      const row = $(`.told[data-part="${m.stone.toLowerCase()}"] .td-signs`), cell = i => Math.round(row.children[i].getBoundingClientRect().left - row.getBoundingClientRect().left), gh = document.createElement('span');
      gh.className = 'ghost'; gh.dataset.who = m.who; gh.innerHTML = D.sign(m.sign); gh.style.cssText = `--from:${cell(m.from)}px;--to:${cell(m.at)}px;--in:${0.25 + 0.6 * order.indexOf(m.who)}s`; row.append(gh);
    }
    later(() => { scene.classList.add(right ? 'settled' : 'fallen'); status('shift-status', right ? R.show.yes : R.show.nope, right); }, 3000, 'proof'); later(verdict, 4300, 'proof');
  }
  function verdict() {
    if (!proof) return; const {right} = proof, scene = $('.scene.shift'); cancel('proof'); proof = null; line(''); settle();
    if (g.S.scene !== 'shift') return;
    if (right) { once.restored = once.step = true; return change(() => { render(); window.scrollTo({top: 0, behavior: 'auto'}); }); }
    scene.classList.remove('proving', 'settled', 'fallen'); $$('.ghost').forEach(x => x.remove()); g.art();
    const p = $('.sub-price'), t = $('#shift-status'); if (p) p.textContent = priceOf(st()); status('shift-status', T.restore.no);
    if (t) { t.classList.remove('told-off'); void t.offsetWidth; t.classList.add('told-off'); const r = t.getBoundingClientRect(); if (r.bottom > window.innerHeight - 20 || r.top < 80) t.scrollIntoView({block: 'center', behavior: reduced() ? 'auto' : 'smooth'}); }
  }
  function settle() { const s = st(), fee = s.owed || 0; if (!fee) return; s.owed = 0; noteOverrun(C.time.what.refused, fee); penalise(fee); save(true); }

  // ---------- 3. the shelves ----------
  // The forecast stands beside the mission clock, so the time left and the chance follow the clock as it runs.
  const span = sec => { const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return `${h} hours ${m} minutes`; };
  const forecastRows = () => { const f = E.forecast(g.S.remaining); return [num(f.N), num(f.rate), span(f.expected), (f.remaining < 0 ? '−' : '') + mmss(Math.abs(f.remaining)), `${(100 * f.chance).toFixed(2)}%`]; };
  function scan() {
    const L = T.scan, sized = !!g.S.arch.sized, vals = forecastRows();
    const after = sized
      ? `<section class="slip printout"><table class="forecast"><tbody>${A.forecast.map((l, j) => `<tr><th>${l}</th><td${j > 2 ? ` data-live="${j}"` : ''}>${vals[j]}</td></tr>`).join('')}</tbody></table></section>
          <div class="shift-act">${goKey(got() ? 'record' : 'tune', got() ? T.record.head : L.next, 'toTune')}<button class="btn" data-act="passAgain" data-key="passAgain">${L.review}</button></div>`
      : `<div class="shift-act"><button class="btn primary" data-act="pass" data-key="pass">${L.run}</button>${costLine('pass', E.ARC.pass)}<p class="status" id="arch-status" role="status"></p></div>`;
    return `${sized ? ask(L.found(Math.floor(E.forecast(0).expected / 3600)), L.foundText) : ask(L.head, L.text)}${stage('scan')}${after}`;
  }

  // ---------- 4. Grover's machine ----------
  // Three settings, two ways to spend time on them, and the clock beside both. The register's reach is checked for nothing.
  // The probability estimator takes a minute for every new pair of register and turns and shows where the needle would stop in a
  // machine that never slips. The real one costs what E.runCost says and names one shelf for each sample, which the crew reads from
  // the bars (JOB.grover in game.js). It starts at a single sample. Its stabiliser was damaged in the war, and the page says what
  // that does and that nobody can tell which samples have slipped. What follows from it, and how many samples are enough, the crew
  // works out for itself. Every price stands on the page before it is paid, and nothing here says whether a setting is a good one.
  const between = (x, lo, hi) => Math.max(lo, Math.min(hi, Math.round(x))), {register: RG, turns: TN} = E.ARC;
  const nearest = n => E.SAMPLES.reduce((a, b) => (Math.abs(Math.log2(b / n)) < Math.abs(Math.log2(a / n)) ? b : a));
  const FIELDS = {
    reg: {set: x => between(x, RG.min, RG.max), step: (x, d) => x + d, ends: [RG.min, RG.max]},
    turns: {set: x => between(Math.round(x / TN.step) * TN.step, TN.min, TN.max), step: (x, d) => x + d * TN.step, ends: [TN.min, TN.max]},
    samples: {set: x => nearest(Math.max(1, x)), step: (x, d) => (d > 0 ? x * 2 : x / 2), ends: [E.SAMPLES[0], E.SAMPLES[E.SAMPLES.length - 1]]}
  };
  const model = reg => E.groverModel(E.archiveQuery(g.S.arch.in), reg);
  const degrees = (reg, k) => { const m = model(reg); return m.M ? E.lean(m, k) * 180 / Math.PI : 0; };
  const deg = a => a.toFixed(2) + '°';
  const clock = s => { const t = Math.abs(Math.round(s)), two = n => String(n).padStart(2, '0'); return `${s < 0 ? '−' : ''}${two(Math.floor(t / 60))}:${two(t % 60)}`; };
  const reaches = () => model(g.S.arch.reg).reach, tested = () => (reaches() ? E.testAt(g.S) : null);
  const waiting = () => (E.runOpen(st().run) && !got() ? st().run : null);
  // Everything the crew has paid for at this machine, oldest first, at the price it paid.
  function trials() {
    const L = T.tune, list = st().trials; if (!list.length) return '';
    const came = t => (t.kind === 'test' ? L.test(deg(t.angle)) : t.found ? L.ranFound(t.found) : t.none === t.n ? L.ranNowhere : L.ranMiss(t.miss || []));
    return `<h3>${L.log}</h3><table class="trials"><thead><tr><th><span class="visually-hidden">${L.log}</span></th>${L.cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${list.map(t => `<tr class="${t.kind}"><th>${t.kind === 'test' ? L.tested : L.ran}</th><td>${t.reg}</td><td>${num(t.turns)}</td><td>${t.kind === 'test' ? L.none : num(t.n)}</td><td>${t.fee == null ? '' : clock(t.fee)}</td><td>${came(t)}</td></tr>`).join('')}</tbody></table>`;
  }
  // One price: its rows, the part of the time left that it takes, and what stands under them.
  const priceTable = rows => `<table class="price"><tbody>${rows.map(([k, label, main]) => `<tr${main ? ' class="main"' : ''}><th scope="row"${k === 'samples' ? ' id="t-many"' : ''}>${label}</th><td data-price="${k}"></td></tr>`).join('')}</tbody></table><div class="price-bar" aria-hidden="true"><span></span></div><p class="price-share"></p>`;
  function tune() {
    const L = T.tune, a = g.S.arch, MN = C.chamber.manual, run = waiting(), W = L.machine, last = st().trials[st().trials.length - 1];
    for (const f in FIELDS) a[f] = FIELDS[f].set(+a[f] || 0);
    const field = (f, label, less, more, signs, answer, under) => `<div class="t-field" data-f="${f}"><h3><label for="t-${f}">${label}</label></h3>${ans(answer)}<div class="t-set"><button class="step" data-act="tuneStep" data-f="${f}" data-step="-1" data-key="${f}minus" aria-label="${less}">${signs[0]}</button><input class="t-in" id="t-${f}" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" data-f="${f}" data-key="${f}in" value="${num(a[f])}"><button class="step" data-act="tuneStep" data-f="${f}" data-step="1" data-key="${f}plus" aria-label="${more}">${signs[1]}</button></div>${under}</div>`;
    const note = run ? W.waiting(E.ARC.checks - run.wrong.length) : last && last.kind === 'run' && last.none === last.n ? W.nowhere : '';
    return `<div class="tune-grid"><div class="tune-main">${ask(L.head, L.text)}
      <section class="tune-desk enamel">
        <div class="t-fields">
          ${field('reg', L.register, L.fewer, L.more, ['−', '+'], String(E.ARC.bits), `<dl class="places"><div><dt>${L.places}</dt><dd id="t-places"></dd></div><div><dt>${L.records}</dt><dd>${num(E.HALL)}</dd></div></dl>`)}
          ${field('turns', L.turns, L.turnsLess, L.turnsMore, ['−', '+'], num(FIELDS.turns.set(E.bestTurns(model(E.ARC.bits)))), `<input id="t-slide" type="range" min="${TN.min}" max="${TN.max}" step="${TN.step}" value="${a.turns}" data-key="slide" aria-label="${L.turns}">`)}
          ${field('samples', L.samples, L.half, L.double, ['½', '×2'], `About 8, then aisle ${E.AISLE}`, '')}
          <p class="t-stab"><span class="stab-lamp" aria-hidden="true"></span>${L.stabiliser}</p>
        </div>
        <div class="t-acts">
          <section class="run-block" id="est-block"><h3 class="visually-hidden">${L.estimate.name}</h3><p>${L.estimate.about}</p><p class="run-note" id="est-note"></p>${priceTable([['cost', L.estimate.cost, 1], ['after', L.estimate.after]])}<button class="btn" id="est-go" data-act="tuneTest" data-key="tuneTest"></button></section>
          <section class="run-block" id="run-block"><h3 class="visually-hidden">${W.name}</h3><p class="run-note" id="run-short">${L.short}</p>${priceTable([['left', W.left], ['prepare', W.prepare], ['register', W.register], ['samples', ''], ['total', W.total, 1], ['after', W.after, 1]])}${note ? `<p class="run-note">${note}</p>` : ''}<div class="shift-act">${run ? `<button class="btn primary" data-act="tuneBack" data-key="tuneBack">${W.back}</button>` : ''}<button class="btn${run ? '' : ' primary'}" id="run-go" data-act="tuneRun" data-key="tuneRun">${W.run}</button></div></section>
        </div>
      </section>
      <section class="t-log" id="t-log">${trials()}</section></div>
      <div class="tune-side"><div class="tune-view">${stage('tune')}<div class="dial-side"><dl class="dial-read"><dt>${L.needle}</dt><dd id="t-angle"></dd></dl><p class="dial-note">${L.note}</p></div><p class="visually-hidden" id="tune-status" role="status"></p></div>
        <div class="sheet-wrap"><aside class="manual sheet" style="clip-path:${TORN.binding}"><h3>${MN.title}</h3><div class="poem">${MN.poem.map(l => `<p>${l}</p>`).join('')}</div><p class="manual-note">${MN.note.join(' ')}</p><span class="folio" aria-hidden="true">${MN.folio}</span></aside></div></div></div>`;
  }
  // Numbers, buttons and the dial follow the settings without rebuilding the page, so a slider keeps its grip. The dial and the
  // glow on the shelf belong to an estimate that was paid for: with settings nobody has one for, the needle lies at rest.
  function syncTune() {
    if (!$('.tune-desk')) return;
    const a = g.S.arch;
    for (const f in FIELDS) {
      const inp = $('#t-' + f); if (inp && document.activeElement !== inp) inp.value = num(a[f]);
      $$(`.step[data-f="${f}"]`).forEach(b => { b.disabled = a[f] === FIELDS[f].ends[+b.dataset.step > 0 ? 1 : 0]; });
    }
    $('#t-places').textContent = num(2 ** a.reg);
    const r = $('#t-slide'); if (+r.value !== a.turns) r.value = a.turns; r.style.setProperty('--at', ((a.turns - TN.min) / (TN.max - TN.min) * 100).toFixed(2) + '%');
    syncPrices(); if (!swinging) show(tested());
  }
  // The two prices and what each leaves, after every change of a setting and with every tick of the clock. Only what differs
  // is written, so nothing loses its focus and nothing jumps.
  const put = (el, t, html) => { if (el && el._t !== t) { el._t = t; if (html) el.innerHTML = t; else el.textContent = t; } };
  function bill(box, sec, rows, full) {
    const w = g.stake(sec), bar = $('.price-bar', box); rows.left = w.left; rows.after = w.after;
    for (const k in rows) put($(`[data-price="${k}"]`, box), clock(rows[k]));
    bar.dataset.share = box.dataset.share = w.key; bar.firstChild.style.width = `${(w.share * 100).toFixed(1)}%`;
    put($('.price-share', box), w.key !== 'over' ? T.tune.share[w.key] || '' : full ? `<span class="overrun"><strong class="overrun-title">${C.time.overTitle}</strong><span class="overrun-text">${C.time.over(sec, w.left)}</span></span>` : C.time.overTitle, true);
  }
  function syncPrices() {
    const est = $('#est-block'), run = $('#run-block'); if (!est) return;
    const L = T.tune, M = L.estimate, a = g.S.arch, cost = E.runCost(a.reg, a.turns, a.samples), paid = tested();
    est.classList.toggle('no-price', !cost || !!paid); put($('#est-note'), !cost ? M.free : paid ? M.paid : ''); put($('#est-go'), paid ? M.review : M.run);
    if (cost && !paid) bill(est, E.estimateCost(), {cost: E.estimateCost()});
    run.classList.toggle('no-price', !cost); $('#run-short').hidden = !!cost; $('#run-go').disabled = !cost;
    if (cost) { put($('#t-many'), L.machine.samples(a.samples)); bill(run, cost.total, cost, true); }
  }
  // t: an estimate that was paid for, or null. The dial's marble ends a little past half a circle, and the number goes on.
  function show(t, now) {
    const x = $('#t-angle'); if (!x) return;
    const L = T.tune, a = t ? (now == null ? t.angle : now) : 0, angle = Math.min(a, 183), nd = $('#needle');
    x.innerHTML = t ? `${deg(a)}${a > 180 ? `<span>${L.past}</span>` : ''}` : reaches() ? L.untested : L.rest; x.classList.toggle('none', !t);
    if (nd) nd.setAttribute('transform', `rotate(${(-angle).toFixed(2)})`);
    if (typeof MG3D !== 'undefined' && MG3D.active === 'hall') MG3D.feed({needle: angle, chance: t ? Math.sin(a * Math.PI / 180) ** 2 : 0});
  }
  function setField(f, x) {
    const a = g.S.arch; if (!Number.isFinite(x)) return syncTune();
    const v = FIELDS[f].set(x); if (v !== a[f]) { a[f] = v; if (f !== 'samples') rest(); save(true); desk(); syncTune(); }
  }
  const note = t => { const s = st(), id = s.trials.reduce((n, x) => Math.max(n, x.id || 0), 0) + 1; s.trials = [...s.trials, Object.assign({id}, t)]; return id; };
  // The needle swings up from rest to where a paid test stopped it. Turning a setting meanwhile ends the swing.
  let sweep = 0, swinging = false;
  const rest = () => { sweep++; swinging = false; };
  function swing(ms, draw, then) {
    rest(); swinging = true; const id = sweep, t0 = performance.now(), v = $('.tune-view .hall-stage'), b = v && v.getBoundingClientRect();
    if (b && (b.bottom < 180 || b.top > window.innerHeight - 120)) v.scrollIntoView({block: 'nearest', behavior: reduced() ? 'auto' : 'smooth'});
    const step = t => { if (id !== sweep || !$('.tune-desk')) return; const p = reduced() ? 1 : clamp01((t - t0) / ms); draw(p); if (p < 1) requestAnimationFrame(step); else { swinging = false; then(); } };
    requestAnimationFrame(step);
  }
  const clamp01 = x => Math.max(0, Math.min(1, x)), ease = p => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2);
  function replay(t) { swing(1550, p => show(t, t.angle * ease(p)), () => { show(t); status('tune-status', T.tune.stopped(deg(t.angle))); }); }
  // A register that cannot reach every shelf leaves the needle flat. Seeing that costs nothing and is not kept.
  function flat() {
    const nd = a => { const el = $('#needle'); if (el) el.setAttribute('transform', `rotate(${(-a).toFixed(2)})`); if (typeof MG3D !== 'undefined' && MG3D.active === 'hall') MG3D.feed({needle: a, chance: 0}); };
    swing(900, p => nd(p < 1 ? 1.5 * Math.abs(Math.sin(p * 15)) * (1 - p) ** 2 : 0), () => { show(null); status('tune-status', T.tune.estimate.flat); });
  }
  // An estimate: worked out, kept and paid for before the needle moves, so nothing is lost if the page is closed meanwhile. The same
  // register and turns are never charged for twice, whatever the samples.
  function test() {
    const a = g.S.arch, s = st(), set = {reg: a.reg, turns: a.turns}, was = tested(), sec = E.estimateCost(), what = C.time.what.estimate; if (got()) return;
    if (!reaches()) return flat();
    if (was) return replay(was);
    g.confirmStake(what, sec, () => {
      if (st() !== s || got() || E.testAt(g.S, set.reg, set.turns)) return;   // another mission, or a press that came too late
      const t = {kind: 'test', q: E.queryKey(a.in), ...set, angle: degrees(set.reg, set.turns), fee: sec};
      noteOverrun(what, sec); note(t); penalise(sec); save(true); $('#t-log').innerHTML = trials(); desk(); replay(t); syncTune();
    });
  }
  // A run on the machine itself, with the settings as they stood when the button was pressed. Every sample is drawn, kept and
  // paid for at once, and waits in S.shift.run to be read. A new run takes the place of one that was still waiting, and the
  // crew is told so first.
  function runMachine() {
    const a = g.S.arch, s = st(), set = {reg: a.reg, turns: a.turns, n: a.samples}, q = E.archiveQuery(a.in), key = E.queryKey(a.in), cost = E.runCost(set.reg, set.turns, set.n), old = waiting(); if (got() || !cost) return;
    const fee = cost.total, what = C.time.what.machine(set.n);
    g.confirmStake(what, fee, () => {
      if (st() !== s || got() || waiting() !== old) return;
      const out = E.sampleRun(q, set.reg, set.turns, set.n, rand);
      noteOverrun(what, fee); g.S.searches++; s.run = {id: note({kind: 'run', q: key, ...set, fee, none: out.none, miss: []}), ...set, fee, wrong: [], ...out};
      penalise(fee); save(true); desk(); g.JOB.grover();
    }, old ? T.tune.machine.replace(E.ARC.checks - old.wrong.length) : '');
  }
  // Four more samples for a run nobody has opened a shelf of. They are drawn, kept and paid for at once, like the run itself, and
  // join the samples it has. The run remembers how high its bars stood, for the bronze lines.
  function addSamples(then) {
    const s = st(), run = waiting(), what = C.time.what.more; if (!run || !E.canAdd(run)) return;
    const fee = E.moreCost(run.turns), n = run.n;
    g.confirmStake(what, fee, () => {
      if (st() !== s || waiting() !== run || run.n !== n || !E.canAdd(run)) return;
      const row = s.trials.find(t => t.id === run.id), before = run.counts;
      Object.assign(run, E.sampleRun(E.archiveQuery(g.S.arch.in), run.reg, run.turns, E.MORE, rand, run), {before, n: n + E.MORE, fee: run.fee + fee});
      if (row) Object.assign(row, {n: run.n, fee: run.fee, none: run.none});
      noteOverrun(what, fee); penalise(fee); save(true); desk(); then();
    });
  }
  // the run window has found the record (game.js): the next page is the maker's
  function found() { st().view = 'record'; once.record = once.step = true; }

  // ---------- 5. the record ----------
  // The maker's page: each sign above its letter, his mark, and the two signs the walls could not teach in a frame.
  const SEAL_MARK = `<svg class="maker-mark" viewBox="-60 -60 120 120" role="img" aria-label="${T.record.mark}"><circle r="52" fill="none" stroke-width="3"/><circle r="45" fill="none" stroke-width="1.2"/><circle r="15" fill="none" stroke-width="3"/>${Array.from({length: 16}, (_, k) => { const a = k * Math.PI / 8, r = k % 2 ? 31 : 40; return `<path d="M${(20 * Math.cos(a)).toFixed(1)} ${(20 * Math.sin(a)).toFixed(1)}L${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}" stroke-width="${k % 2 ? 2 : 3}"/>`; }).join('')}</svg>`;
  function record() {
    const L = T.record, r = g.S.slip, rows = E.rowsFor(E.ARC.conditions.mirror), B = L.bye;
    const line = (row, i) => `<li><span class="row-id">${'ABCD'[i]}</span><span class="rc-pairs">${[...row].map((x, j) => `<span class="rc-pair${taught.has(x) ? '' : ' want'}">${D.sign(x)}<span class="greek">${[...r.words[i]][j]}</span></span>`).join('')}</span>${MIRRORED(i) ? `<span class="fine">${L.back}</span>` : ''}</li>`;
    const page = `<article class="maker-page paper${once.record ? ' fresh' : ''}"><header><h3>${L.original}</h3><p class="addr"><span class="fine">${A.record.address}</span><span class="addr-bits">${groupBits(r.address, E.ARC.bits)}</span></p></header><ol class="rc-rows">${rows.map(line).join('')}</ol><div class="rc-mark">${SEAL_MARK}<span class="fine">${L.mark}</span></div></article>`;
    const last = `<blockquote class="bye" id="bye" data-who="sol"><button class="play" data-act="byeReplay" data-key="byeReplay" aria-label="${T.play(B.name)}">${icon.play}</button><div class="wc-id"><h3>${B.name}</h3><p>${B.role}</p></div><p class="wc-words">${words(B.words)}</p></blockquote>`;
    return `${ask(L.head, L.text)}<div class="found-grid">${page}<div class="found-view">${stage('record')}${last}</div></div><div class="shift-act"><button class="btn primary" data-act="shiftDoor" data-key="shiftDoor">${L.next}</button></div>`;
  }
  // Sol's last words: the hologram looks for the lift and thins away, the dust stays, and the signal answers from the door.
  function farewell() {
    cancel('bye'); bye = ''; g.art(); bye = 'now'; g.art();
    const q = $('#bye'), n = T.record.bye.words.split(' ').length; if (q) { q.classList.remove('playing'); void q.offsetWidth; q.classList.add('playing'); }
    later(() => { if (q) q.classList.remove('playing'); }, n * 330 + 900, 'bye');
    later(() => { bye = ''; st().farewell = true; save(true); g.art(); if (typeof MG3D !== 'undefined' && MG3D.active === 'hall') MG3D.cue('pulse'); }, reduced() ? 0 : 7800, 'bye');
  }

  // ---------- the page ----------
  const VIEWS = {compare, restore, scan, tune, record};
  function scene() {
    const v = view(), t = E.archiveTruth(), s = st(); s.view = v;
    // the machine has accepted both walls by now, also when the inspector comes straight here
    Object.assign(g.S.arch.in, {a: t.a, b: t.b});
    return `<section class="scene shift${proof ? ' proving' : ''}" data-view="${v}"${opening() ? ' data-beat="0"' : ''}>${head(v === 'compare')}${VIEWS[v]()}</section>`;
  }
  // after the page is in place: start what plays by itself, and let the numbers catch up with the state
  function mount() {
    const v = view(); if (team !== st()) { team = st(); stopPlay(); proof = null; cancel('proof'); }   // a new mission
    playing = ''; leaving = false; lift(); rest(); if (!proof) settle();
    if (!st().seen && reduced()) { st().seen = true; save(true); }
    if (opening()) startOpening();
    if (v === 'tune') syncTune();
    if (v === 'record' && !st().farewell && bye !== 'now') later(farewell, once.record && !reduced() ? 1900 : 600, 'bye');
    if (once.step) { const h = $('#shift-ask'); if (h) h.focus({preventScroll: true}); }
    if (Object.values(once).some(Boolean)) setTimeout(() => { for (const k in once) once[k] = false; }, 0);
  }
  // the crew has gone to another room: nothing here may go on playing
  function leave() { cancel(); running = false; playing = ''; bye = ''; leaving = false; proof = null; settle(); lift(); rest(); }
  function tick() { syncPrices(); const c = $$('[data-live]'); if (c.length) { const v = forecastRows(); c.forEach(x => { x.textContent = v[+x.dataset.live]; }); } }

  // ---------- the opening ----------
  // Five moves, each with one line of the story under it. The 3D scene keeps the time and says when each move begins; without
  // it the page keeps the same time over a still of the hall. The picture has the page to itself until the story is told.
  const BEATS = [0, 2.6, 5.2, 8.2, 10.4], END = 13;
  let running = false, at = 0;
  const line = t => { const l = $('#stage-line'); if (!l) return; l.classList.remove('in'); void l.offsetWidth; l.textContent = t; if (t) l.classList.add('in'); };
  function beat(i) { if (!running) return; at = i; const s = $('.scene.shift'), h = $('.shift-stage.has-still'); if (s) s.dataset.beat = i; if (h) still(h, view()); line(T.opening[i]); }
  function startOpening() {
    cancel('open'); running = true; at = 0; beat(0);
    if (!live()) { BEATS.forEach((t, i) => { if (i) later(() => beat(i), t * 1000, 'open'); }); later(endOpening, END * 1000, 'open'); } else later(endOpening, END * 1000 + 9000, 'open');
  }
  function endOpening() {
    cancel('open'); if (!running) return; running = false; st().seen = true; save(true); line('');
    // the picture moves down to make room for the story, in one piece where the browser can do that
    change(() => { const s = $('.scene.shift'), h = $('.shift-stage'); if (s) { delete s.dataset.beat; s.classList.add('revealed'); } if (h) { h.dataset.phase = 'rest'; if (h.classList.contains('has-still')) still(h, view()); } desk(); });
  }
  window.addEventListener('mg3d-beat', e => { if (g.S.scene === 'shift') beat(e.detail); });
  window.addEventListener('mg3d-phase', e => { const d = e.detail || {}; if (d.kind === 'hall' && d.was === 'opening') endOpening(); if (d.kind === 'hall' && d.was === 'proof') verdict(); });
  // the picture says when the marks settle or go out, and the line under it says the same
  window.addEventListener('mg3d-proof', () => { if (proof) line(T.restore.show[proof.right ? 'yes' : 'nope']); });

  // ---------- without live 3D ----------
  // Stills of the same views, taken from this page by art3d/test/shiftfilm.py. The opening fades from one to the next. The
  // copies' picture has a second with both turned over, shown half by half, and a third for the reconstruction the machine has
  // accepted, with the marks in the plaster and the terminal's list complete; Sol stands in one that thins away; and the
  // dial's picture has no hand, so the page draws one that moves. Its marble and marks are the picture's own.
  const OPEN_SHOT = ['needs', 'needs', 'copies', 'cables', 'woken'];
  function still(host, v) {
    let box = host.querySelector('.art-stills');
    if (!box) { box = document.createElement('div'); box.className = 'art-stills'; box.setAttribute('aria-hidden', 'true'); host.prepend(box); host.classList.add('has-still'); }
    const s = st(), key = v !== 'door' && opening() ? OPEN_SHOT[at] : v === 'record' ? 'gone' : v === 'restore' && s.restored && !$('.shift.proving') ? 'accepted' : v;
    const add = (shot, cls) => { const im = document.createElement('img'), src = MEDIA.blob('shiftShot-' + shot); im.alt = ''; im.className = `art-still ${cls}`; if (src) im.src = src; box.append(im); return im; };
    if (box.dataset.shot !== key) {
      const old = [...box.children]; box.dataset.shot = key; add(key, old.length ? 'fade' : ''); if (old.length) later(() => old.forEach(x => x.remove()), 800, 'still');
      if (key === 'restore') { add('turned', 'half c'); add('turned', 'half d'); }
      if (key === 'tune') box.insertAdjacentHTML('beforeend', drawnHand());
    }
    for (const k of ['c', 'd']) { const h = box.querySelector(`.half.${k}`); if (h) h.classList.toggle('on', !!s.flip[k]); }
    if (key === 'gone') {
      let sol = box.querySelector('.sol'); if (!sol && (!s.farewell || bye === 'now')) sol = add('record', 'sol');
      if (sol && bye === 'now') { sol.classList.remove('away'); void sol.offsetWidth; sol.classList.add('away'); } else if (sol && s.farewell) sol.remove();
    }
  }
  function drawnHand() {
    const pins = typeof ART_MEDIA !== 'undefined' && ART_MEDIA.shiftPins; if (!pins) return '';
    const [W, H] = pins.frame, p = pins.dial, r = p.r * W, blade = `M${-0.16 * r} 0L0 ${-0.045 * r}L${0.86 * r} 0L0 ${0.045 * r}Z`;
    return `<svg class="drawn-hand" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="dh-metal" x1="0" y1="-1" x2="0" y2="1"><stop offset="0" stop-color="#F0CB8C"/><stop offset=".5" stop-color="#B9803F"/><stop offset=".51" stop-color="#7A4C20"/><stop offset="1" stop-color="#9C6A34"/></linearGradient></defs><g transform="translate(${p.x * W} ${p.y * H})"><g id="needle"><path class="dh-shade" d="${blade}"/><path d="${blade}"/></g><circle r="${0.07 * r}"/></g></svg>`;
  }

  // ---------- passages between rooms ----------
  // The picture moves for a few seconds with a line of the story under it. Skip or Esc goes straight on, and so does
  // reduced motion. A passage only delays the next room; the crew's progress is saved before it starts.
  let trip = null;
  function passage(host, lines, ms, then) {
    if (trip) trip.done();
    if (reduced() || !host) { then(); return; }
    const box = document.createElement('div'), ids = []; box.className = 'passage'; box.innerHTML = `<p class="stage-line" role="status"></p><button class="btn small" data-act="passageSkip" data-key="passageSkip">${C.passage.skip}</button>`;
    host.append(box); host.classList.add('in-passage');
    const say = t => { const l = box.firstChild; l.classList.remove('in'); void l.offsetWidth; l.textContent = t; l.classList.add('in'); };
    lines.forEach((t, i) => { if (i) ids.push(setTimeout(() => say(t), ms * i / lines.length)); else say(t); });
    const done = () => { if (!trip || trip.box !== box) return; ids.forEach(clearTimeout); trip = null; box.remove(); host.classList.remove('in-passage'); then(); };
    trip = {box, done, drop() { ids.forEach(clearTimeout); trip = null; box.remove(); host.classList.remove('in-passage'); }}; ids.push(setTimeout(done, ms));
    const b = box.querySelector('button'); b.focus({preventScroll: true});
  }
  const skipPassage = () => { if (trip) { trip.done(); return true; } return false; };
  const dropPassage = () => { if (trip) trip.drop(); };

  // ---------- actions ----------
  const point = el => { if (el) { el.classList.remove('asked'); void el.offsetWidth; el.classList.add('asked'); } };
  const ACT = {
    shiftGo(d) { if (!reach(d.v) || proof) return; stopPlay(); st().view = d.v; once.step = true; save(true); glide('shift'); },
    shiftSkip() { if (typeof MG3D !== 'undefined' && MG3D.active === 'hall') MG3D.cue('skip'); if (proof) verdict(); else endOpening(); },
    passageSkip() { skipPassage(); },
    scanPlay(d) { if (T.crew[d.w]) { if (playing === d.w) stopPlay(); else play(d.w); } },
    scanPick(d) {
      const s = st(), i = s.pick.indexOf(d.w); if (s.restored || proof || !T.crew[d.w]) return;
      // a third choice takes the place of the older of the two
      if (i >= 0) s.pick.splice(i, 1); else { if (s.pick.length > 1) s.pick.shift(); s.pick.push(d.w); }
      save(true); syncChoice();
    },
    scanFault(d) { const s = st(); if (s.restored || proof || !T.crew[d.w]) return; s.fault = s.fault === d.w ? '' : d.w; save(true); syncChoice(); },
    flipCast(d) { const s = st(); if (s.restored || proof || !['c', 'd'].includes(d.k)) return; s.flip[d.k] = !s.flip[d.k]; save(true); syncRestore(d.k); g.art(); },
    submit() { submit(); },
    passAgain() { g.JOB.pass(true); },
    tuneStep(d) { const f = FIELDS[d.f]; if (f && !held) setField(d.f, f.step(g.S.arch[d.f], +d.step)); held = false; },
    tuneTest() { test(); }, tuneRun() { runMachine(); }, tuneBack() { if (waiting()) g.JOB.grover(true); },
    byeReplay() { farewell(); },
    // the picture opens to the whole page, and the camera walks up to the inner door and stops where the next page has it
    shiftDoor() {
      if (!got() || leaving) return; cancel('bye'); bye = '';
      const s = $('.scene.shift'), host = $('.shift-stage'); if (reduced() || !host) return go('door');
      leaving = true;
      change(() => {
        if (!leaving) return;
        if (s) s.classList.add('leaving'); window.scrollTo({top: 0, behavior: 'auto'}); g.art();
        passage(host, C.passage.leave, 3600, () => { leaving = false; glide('door'); });
      });
    }
  };
  // a click on a hologram chooses that scan, and a click on a copy turns it over
  function piece(k) { if (view() === 'compare' && T.crew[k]) ACT.scanPick({w: k}); else if (view() === 'restore' && (k === 'copyC' || k === 'copyD')) ACT.flipCast({k: k.slice(-1).toLowerCase()}); }
  // The settings by hand. The slider moves the turns at once. A number typed into a box counts as soon as it is one the machine
  // can take, and is put right when the crew leaves the box. The arrow keys go one step at a time, and so do the buttons, which
  // go on stepping while they are held down so that nobody has to press one thirty-five times.
  const box = e => (e.target.classList && e.target.classList.contains('t-in') ? e.target : null), typed = t => parseInt(t.value.replace(/[^\d]/g, ''), 10);
  document.addEventListener('input', e => { if (e.target.id === 't-slide') return setField('turns', +e.target.value); const t = box(e), x = t && typed(t); if (t && x === FIELDS[t.dataset.f].set(x)) setField(t.dataset.f, x); });
  document.addEventListener('change', e => { const t = box(e); if (t) { setField(t.dataset.f, typed(t)); t.value = num(g.S.arch[t.dataset.f]); } });
  document.addEventListener('keydown', e => {
    const t = box(e), d = {ArrowUp: 1, ArrowDown: -1}[e.key]; if (!t || !d) return;
    e.preventDefault(); const f = t.dataset.f; setField(f, FIELDS[f].step(g.S.arch[f], d)); t.value = num(g.S.arch[f]);
  });
  let hold = 0, held = false;   // held: this press has already stepped, so the click that ends it does not count
  function lift() { clearTimeout(hold); hold = 0; }
  function press(b) {
    const f = b.dataset.f, F = FIELDS[f], d = +b.dataset.step; let n = 0; lift(); held = false;
    const on = () => {
      if (!b.isConnected || g.S.arch[f] === F.ends[d > 0 ? 1 : 0]) return lift();
      held = true; setField(f, F.step(g.S.arch[f], d)); hold = setTimeout(on, f === 'samples' ? 340 : f === 'turns' && ++n > 8 ? 45 : 115);
    };
    hold = setTimeout(on, 420);
  }
  document.addEventListener('pointerdown', e => { const b = e.button === 0 && e.target.closest('.t-set .step'); if (b && !b.disabled) press(b); });
  for (const k of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(k, () => { lift(); setTimeout(() => { held = false; }, 60); });
  document.addEventListener('contextmenu', e => { if (hold && e.target.closest('.t-set')) e.preventDefault(); });
  // a page closed while the run window stood on the record opens on that record
  if (got() && st().view === 'tune') st().view = 'record';
  return {ACT, mark, scene, mount, leave, tick, state, view, still, piece, found, addSamples, passage, skipPassage, dropPassage, opening: () => running || !!proof, FIELDS, TWO, RIGHT, BACK};
};
