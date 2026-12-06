/* Tiny Diaries: random story, timed token-by-token writing laid out with pretext, AI rating, dice. */
(() => {
  'use strict';
  gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SCRIPT_URL = document.currentScript.src;
  const pretext = import(new URL('vendor/pretext/rich-inline.js', SCRIPT_URL).href);

  const FONTS = {
    starry: 'Cormorant+Garamond:ital,wght@1,600&family=EB+Garamond:wght@400;600',
    arcimboldo: 'Playfair+Display+SC:wght@700&family=Cormorant+Garamond:wght@500;700',
    hokusai: 'Shippori+Mincho:wght@500;800',
    monet: 'Cormorant+Infant:ital,wght@0,500;1,500',
    rousseau: 'Abril+Fatface&family=Lora:wght@400;700',
    hammershoi: 'Jost:wght@300;700&family=Libre+Caslon+Text',
    manuscript: 'UnifrakturMaguntia&family=IM+Fell+English',
    storybook: 'Fraunces:opsz,wght@9..144,400;9..144,900',
    kandinsky: 'Space+Grotesk:wght@400;700',
    caillebotte: 'Bodoni+Moda:ital,wght@1,600&family=Libre+Bodoni',
    bauer: 'Uncial+Antiqua&family=Alegreya:wght@400;700',
    larsson: 'Josefin+Sans:wght@700&family=Lora:wght@400;700',
    mucha: 'Cinzel+Decorative:wght@700&family=Marcellus',
    vermeer: 'Playfair+Display:ital,wght@1,600&family=Libre+Caslon+Text',
    lautrec: 'Rye&family=Alegreya+Sans:wght@400;800',
    klimt: 'Italiana&family=Tenor+Sans',
    cassatt: 'Playfair+Display:ital,wght@1,500&family=Crimson+Pro:wght@400;700',
    pyle: 'Pirata+One&family=IM+Fell+DW+Pica',
    potter: 'Libre+Baskerville:ital,wght@0,400;0,700;1,400',
    haeckel: 'Cormorant+SC:wght@600&family=Cormorant+Garamond:wght@500;700',
    chatnoir: 'Yeseva+One&family=Alegreya:wght@400;700',
    redon: 'Crimson+Pro:ital,wght@0,400;0,700;1,300',
    seurat: 'DM+Serif+Display&family=DM+Sans:wght@400;700',
    vangogh: 'Caveat+Brush&family=Patrick+Hand',
    koson: 'Zen+Old+Mincho:wght@400;700&family=Zen+Kaku+Gothic+New:wght@400;700',
    merian: 'IM+Fell+Double+Pica+SC&family=IM+Fell+Double+Pica:ital@0;1',
    tenniel: 'Rozha+One&family=Old+Standard+TT:ital,wght@0,400;0,700;1,400',
    nielsen: 'Limelight&family=Poiret+One&family=Cormorant:wght@500;700',
    greenaway: 'Pinyon+Script&family=Sorts+Mill+Goudy:ital@0;1',
    dulac: 'Cinzel:wght@600&family=Spectral:ital,wght@0,400;0,600;1,400',
    durer: 'Grenze+Gotisch:wght@600&family=Alegreya:ital,wght@0,400;0,700;1,400',
    marc: 'Bowlby+One&family=Work+Sans:wght@400;700',
    delaunay: 'Righteous&family=Nunito:wght@400;800',
    coorte: 'Gilda+Display&family=Cardo:ital,wght@0,400;0,700;1,400',
    chardin: 'Bodoni+Moda:ital,wght@0,500;1,500&family=Crimson+Text:ital@0;1',
    burpee: 'Rye&family=Rokkitt:wght@400;700',
    morris: 'Della+Respira&family=Gentium+Book+Plus:ital@0;1',
    audubon: 'Old+Standard+TT:ital,wght@0,400;0,700;1,400&family=Cormorant+SC:wght@600',
    nemo: 'Bangers&family=Comic+Neue:wght@400;700',
    jws: 'Parisienne&family=Lora:ital,wght@0,400;1,400',
  };
  const FRAMED = new Set(['arcimboldo', 'hokusai', 'hammershoi', 'manuscript', 'storybook', 'kandinsky', 'larsson',
    'mucha', 'klimt', 'pyle', 'potter', 'haeckel', 'chatnoir', 'seurat', 'lautrec',
    'koson', 'merian', 'tenniel', 'greenaway', 'durer', 'coorte', 'burpee', 'audubon', 'jws', 'nielsen']);
  const DIMS = [
    ['grammar', 'Grammar', 'Are the sentences well formed?'],
    ['creativity', 'Creativity', 'Is it imaginative and not generic?'],
    ['consistency', 'Consistency', 'Does it stay true to the beginning?'],
    ['plot', 'Plot', 'Does it hang together as a story?'],
  ];
  const AGES = { A: '3 or under', B: '4–5', C: '6–7', D: '8–9', E: '10–12', F: '13–16' };

  let stories = [], meta = {}, cur = null, lenis = null, storyTriggers = [];

  /* ---------- smooth scroll ---------- */
  if (!reduce) {
    lenis = new Lenis({ lerp: 0.12, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollTo = (y, opts = {}) => lenis ? lenis.scrollTo(y, { immediate: !!opts.immediate, duration: opts.duration || 1.2, lock: opts.lock, onComplete: opts.onComplete })
    : window.scrollTo({ top: typeof y === 'number' ? y : 0, behavior: opts.immediate ? 'auto' : 'smooth' });

  /* ---------- random order: good and failure stories take turns, good first ---------- */
  function freshBag() {
    const shuffle = (a) => a.sort(() => Math.random() - 0.5);
    const good = shuffle(stories.filter((s) => s.tag === 'good').map((s) => s.id));
    const bad = shuffle(stories.filter((s) => s.tag !== 'good').map((s) => s.id));
    const bag = [];
    while (good.length || bad.length) { if (good.length) bag.push(good.shift()); if (bad.length) bag.push(bad.shift()); }
    return bag;
  }
  function nextId(exclude) {
    let bag = JSON.parse(sessionStorage.getItem('td-bag2') || '[]').filter((id) => stories.some((s) => s.id === id));
    if (!bag.length) bag = freshBag();
    let id = bag.shift();
    if (id === exclude && bag.length) { bag.push(id); id = bag.shift(); }
    sessionStorage.setItem('td-bag2', JSON.stringify(bag));
    return id;
  }
  const seenSet = () => new Set(JSON.parse(localStorage.getItem('td-seen') || '[]'));
  function markSeen(id) { const s = seenSet(); s.add(id); localStorage.setItem('td-seen', JSON.stringify([...s])); }

  /* ---------- fonts ---------- */
  const loadedFonts = new Set();
  function loadFont(theme) {
    if (loadedFonts.has(theme) || !FONTS[theme]) return Promise.resolve();
    loadedFonts.add(theme);
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?family=${FONTS[theme]}&display=swap`;
    document.head.appendChild(l);
    return new Promise((res) => { l.onload = res; l.onerror = res; setTimeout(res, 1500); });
  }

  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function splitWords(el, text) {
    el.innerHTML = text.split(' ').map((w) => `<span class="w">${esc(w)}</span>`).join(' ');
  }

  /* =====================================================================
     The diary. Text is laid out with pretext (github.com/chenglou/pretext):
     every line is measured in JS, so lines can be carved around a finger
     every frame without the browser reflowing the page.
     ===================================================================== */
  const flow = $('#flow'), page = $('#page'), caretEl = $('#caret'), blot = $('#blot');
  const D = {
    paras: [],          // {block, words:[{text, toks:[{i,a,b}]}], prep}
    total: 0, nPrompt: 0,
    tokEls: [],         // token index -> [span]
    pool: new Map(),    // key -> word fragment element
    lh: 30, font: '', width: 0, height: 0,
    shown: 0,
  };

  /* Turn tokens into paragraphs of words. Each word remembers which characters
     belong to which token, so one word can hold several sub-word tokens. */
  function toParas(tokens, offset, block) {
    const paras = [];
    let para = null, word = null;
    const newPara = () => { para = { block, words: [] }; paras.push(para); word = null; };
    newPara();
    tokens.forEach((tk, j) => {
      const i = offset + j;
      for (const ch of tk.t) {
        if (ch === '\n') { if (para.words.length) newPara(); continue; }
        if (/\s/.test(ch)) { word = null; continue; }
        if (!word) { word = { text: '', toks: [] }; para.words.push(word); }
        const last = word.toks[word.toks.length - 1];
        if (last && last.i === i) last.b += ch.length;
        else word.toks.push({ i, a: word.text.length, b: word.text.length + ch.length });
        word.text += ch;
      }
    });
    return paras.filter((p) => p.words.length);
  }

  function fontString(el) {
    const cs = getComputedStyle(el);
    const fam = cs.fontFamily, size = Math.round(parseFloat(cs.fontSize));
    return { font: `${cs.fontStyle === 'italic' ? 'italic ' : ''}${cs.fontWeight} ${size}px ${fam}`, size, cs };
  }

  async function buildDiary(s) {
    const PT = await pretext;
    D.pool.forEach((el) => el.remove());
    D.pool.clear();
    D.nPrompt = s.prompt.length;
    D.total = s.prompt.length + s.story.length;
    D.tokEls = Array.from({ length: D.total }, () => []);
    D.shown = 0;
    D.paras = [...toParas(s.prompt, 0, 'human'), ...toParas(s.story, s.prompt.length, 'model')];
    const probe = document.createElement('span');
    probe.className = 'dwd';
    flow.appendChild(probe);
    const human = fontString(probe);
    probe.classList.add('human');
    const humanF = fontString(probe);
    probe.remove();
    D.lh = parseFloat(human.cs.lineHeight) || human.size * 1.7;
    flow.style.setProperty('--caret-off', `${((D.lh - human.size * 1.15) / 2).toFixed(1)}px`);
    try { await document.fonts.load(human.font, 'Once upon a time'); await document.fonts.load(humanF.font, 'Once'); } catch (e) { /* fall back */ }
    for (const p of D.paras) {
      const f = p.block === 'human' ? humanF.font : human.font;
      p.prep = PT.prepareRichInline(p.words.map((w, k) => ({ text: (k ? ' ' : '') + w.text, font: f })));
    }
    D.PT = PT;
    layout(true);
  }

  /* Remove the part of [0, W] that a circle covers on this line band. */
  function slotsFor(W, top, bottom) {
    if (ob.r < 4) return [[0, W]];
    const cy = ob.y, r = ob.r + 6;
    if (top >= cy + r || bottom <= cy - r) return [[0, W]];
    const dy = cy >= top && cy <= bottom ? 0 : (cy < top ? top - cy : cy - bottom);
    const dx = Math.sqrt(Math.max(0, r * r - dy * dy));
    const L = ob.x - dx - 4, R = ob.x + dx + 4;
    const out = [];
    if (L > 44) out.push([0, Math.min(L, W)]);
    if (W - R > 44) out.push([Math.max(R, 0), W]);
    return out;
  }

  function wordEl(p, pi, k, cs, ce) {
    const key = `${pi}:${k}:${cs}`;
    let el = D.pool.get(key);
    if (el) return el;
    el = document.createElement('span');
    el.className = 'dwd' + (p.block === 'human' ? ' human' : '');
    const w = p.words[k];
    for (const t of w.toks) {
      const a = Math.max(t.a, cs), b = Math.min(t.b, ce);
      if (a >= b) continue;
      const sp = document.createElement('span');
      const tk = t.i < D.nPrompt ? cur.prompt[t.i] : cur.story[t.i - D.nPrompt];
      sp.className = 'dtk' + (tk && tk.r ? ' rare' : '') + (t.i < D.shown ? ' on' : '');
      sp.textContent = w.text.slice(a, b);
      D.tokEls[t.i].push(sp);
      el.appendChild(sp);
    }
    flow.appendChild(el);
    D.pool.set(key, el);
    return el;
  }

  const labels = { human: flow.querySelector('[data-block="human"]'), model: flow.querySelector('[data-block="model"]') };
  function layout(force) {
    if (!D.PT || !cur) return;
    const PT = D.PT, W = flow.clientWidth, lh = D.lh;
    D.width = W;
    let y = 0, block = null;
    const used = new Set();
    for (let pi = 0; pi < D.paras.length; pi++) {
      const p = D.paras[pi];
      if (p.block !== block) {
        block = p.block;
        if (block === 'model') y += 14;
        labels[block].style.transform = `translate(0px,${y}px)`;
        y += 26;
      }
      let cursor;
      for (let guard = 0; guard < 400; guard++) {
        const slots = slotsFor(W, y, y + lh);
        let placed = false, done = false;
        for (const [l, r] of slots) {
          const range = PT.layoutNextRichInlineLineRange(p.prep, r - l, cursor);
          if (!range) { done = true; break; }
          const line = PT.materializeRichInlineLineRange(p.prep, range);
          let x = l;
          for (const fr of line.fragments) {
            x += fr.gapBefore;
            const w = p.words[fr.itemIndex];
            const lead = fr.itemIndex ? 1 : 0;
            const trimmed = fr.text.replace(/^\s+/, '');
            const cs = Math.max(0, fr.sourceStart + (fr.text.length - trimmed.length) - lead);
            const ce = Math.min(w.text.length, cs + trimmed.replace(/\s+$/, '').length);
            const el = wordEl(p, pi, fr.itemIndex, cs, ce);
            used.add(el);
            if (el._x !== x || el._y !== y) { el.style.transform = `translate(${x.toFixed(1)}px,${y}px)`; el._x = x; el._y = y; }
            if (el.hidden) el.hidden = false;
            x += fr.occupiedWidth;
          }
          placed = true;
          cursor = range.end;
        }
        if (done && !placed) break;
        y += lh;
        if (done) break;
      }
      y += Math.round(lh * 0.35);
    }
    D.pool.forEach((el) => { if (!used.has(el)) el.hidden = true; });
    if (Math.abs(D.height - y) > 1 || force) { flow.style.height = `${y}px`; D.height = y; if (force) ScrollTrigger.refresh(); }
    placeCaret();
  }

  function lastShownEl() {
    for (let i = D.shown - 1; i >= 0; i--) {
      const els = D.tokEls[i];
      for (let j = els.length - 1; j >= 0; j--) if (!els[j].parentNode.hidden) return els[j];
    }
    return null;
  }
  function placeCaret() {
    const sp = lastShownEl();
    if (!sp || D.shown <= D.nPrompt) { caretEl.style.opacity = 0; return; }
    const w = sp.parentNode;
    caretEl.style.opacity = '';
    caretEl.style.transform = `translate(${(w._x + sp.offsetLeft + sp.offsetWidth + 1).toFixed(1)}px,${w._y}px)`;
  }

  /* ---------- the finger: an obstacle the lines flow around ---------- */
  /* the obstacle is the story's little object; on touch it floats just above the fingertip so it stays visible */
  const ob = { x: -999, y: -999, r: 0, cx: 0, cy: 0, tr: 0, dy: 0, tilt: 0, has: false };
  const R_TOUCH = () => Math.min(66, flow.clientWidth * 0.2);
  function aim(clientX, clientY, touch) {
    ob.cx = clientX; ob.cy = clientY; ob.tr = R_TOUCH(); ob.dy = touch ? -ob.tr * 1.1 : 0;
    if (!ob.has) { ob.has = true; const r = flow.getBoundingClientRect(); ob.x = clientX - r.left; ob.y = clientY - r.top + ob.dy; page.classList.add('is-holding'); }
    kick();
  }
  function release() { ob.tr = 0; kick(); }
  page.addEventListener('touchstart', (e) => { const t = e.touches[0]; aim(t.clientX, t.clientY, true); }, { passive: true });
  page.addEventListener('touchmove', (e) => { const t = e.touches[0]; aim(t.clientX, t.clientY, true); }, { passive: true });
  page.addEventListener('touchend', release, { passive: true });
  page.addEventListener('touchcancel', release, { passive: true });
  page.addEventListener('mousemove', (e) => { if (!matchMedia('(hover:hover)').matches) return; aim(e.clientX, e.clientY, false); });
  page.addEventListener('mouseleave', release);

  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }
  function tick() {
    raf = 0;
    const rect = flow.getBoundingClientRect();
    const tx = ob.cx - rect.left, ty = ob.cy - rect.top + ob.dy;
    const k = reduce ? 1 : 0.32;
    const vx = (tx - ob.x) * k;
    ob.x += vx; ob.y += (ty - ob.y) * k;
    ob.r += (ob.tr - ob.r) * (reduce ? 1 : 0.2);
    ob.tilt += (Math.max(-22, Math.min(22, vx * 2.2)) - ob.tilt) * 0.25;  /* leans into the drag like it is being carried */
    if (ob.tr === 0 && ob.r < 0.6) { ob.r = 0; ob.has = false; page.classList.remove('is-holding'); }
    blot.style.transform = `translate(${ob.x.toFixed(1)}px,${ob.y.toFixed(1)}px) rotate(${ob.tilt.toFixed(1)}deg) scale(${(ob.r / 50).toFixed(3)})`;
    layout(false);
    const moving = Math.abs(tx - ob.x) > 0.3 || Math.abs(ty - ob.y) > 0.3 || Math.abs(ob.tr - ob.r) > 0.3 || Math.abs(ob.tilt) > 0.4;
    if (moving || ob.tr > 0) raf = requestAnimationFrame(tick);
  }
  addEventListener('scroll', () => { if (ob.tr > 0) kick(); }, { passive: true });

  /* ---------- the writing loop ---------- */
  const G = { timer: 0, playing: false, speed: 1, started: false, lastUser: 0, following: false };
  const nModel = () => D.shown - D.nPrompt;

  function setShown(n, fresh) {
    n = Math.max(0, Math.min(D.total, n));
    if (n > D.shown) {
      for (let i = D.shown; i < n; i++) for (const sp of D.tokEls[i]) {
        sp.classList.add('on');
        if (fresh && i >= D.nPrompt) { sp.classList.add('fresh'); setTimeout(() => sp.classList.remove('fresh'), 1100); }
      }
    } else {
      for (let i = n; i < D.shown; i++) for (const sp of D.tokEls[i]) sp.classList.remove('on', 'fresh');
    }
    D.shown = n;
    hud(fresh);
    placeCaret();
    $('#eos').classList.toggle('on', n >= D.total);
  }

  let scramble = 0;
  function hud(animate) {
    const k = Math.max(0, nModel());
    const tk = cur.story[k - 1];
    $('#hudIdx').textContent = k;
    $('#hudCtx').textContent = k > 0 && k < cur.story.length ? `reads ${D.shown} tokens` : (k >= cur.story.length ? 'done' : '');
    $('#hudTok').textContent = tk ? JSON.stringify(tk.t).slice(1, -1) : '·';
    const id = tk ? (Array.isArray(tk.id) ? tk.id.join('+') : String(tk.id)) : '—';
    clearInterval(scramble);
    if (animate && tk && G.speed === 1 && !reduce) {
      let n = 0;
      scramble = setInterval(() => { $('#hudId').textContent = Math.floor(Math.random() * 50257); if (++n > 3) { clearInterval(scramble); $('#hudId').textContent = id; } }, 18);
    } else $('#hudId').textContent = id;
    $('#hud').classList.toggle('is-rare', !!(tk && tk.r));
    const pipe = document.querySelectorAll('.hud-pipe i');
    pipe.forEach((p, i) => p.classList.toggle('lit', k > 0 && i === k % pipe.length));
  }

  function delayAfter(i) {
    if (i < D.nPrompt - 1) return 22;
    if (i === D.nPrompt - 1) return 1100;     // the model reads the whole beginning first
    const t = (cur.story[i - D.nPrompt] || {}).t || '';
    let d = 105 + Math.random() * 50;
    if (/[.!?]["”’]?\s*$/.test(t)) d += 320;
    else if (/[,;:]\s*$/.test(t)) d += 140;
    if (t.includes('\n')) d += 260;
    return d / G.speed;
  }

  function step() {
    if (!G.playing) return;
    if (D.shown >= D.total) return finish();
    setShown(D.shown + 1, true);
    follow();
    G.timer = setTimeout(step, delayAfter(D.shown - 1));
  }
  function play() {
    if (D.shown >= D.total) setShown(0);
    G.playing = true; G.started = true;
    $('#genPlay').classList.add('is-playing');
    $('#genPlay .lbl').textContent = 'Pause';
    clearTimeout(G.timer);
    G.timer = setTimeout(step, 120);
  }
  function pause() {
    G.playing = false; clearTimeout(G.timer);
    $('#genPlay').classList.remove('is-playing');
    $('#genPlay .lbl').textContent = D.shown >= D.total ? 'Write it again' : (G.started ? 'Keep writing' : 'Start writing');
  }
  function finish() { pause(); setShown(D.total); $('#genPlay .lbl').textContent = 'Write it again'; }
  function resetGen() { pause(); G.started = false; G.speed = 1; $('#genFast').classList.remove('on'); $('#genFast').textContent = 'Faster ×3'; setShown(0); pause(); }

  $('#genPlay').addEventListener('click', () => (G.playing ? pause() : play()));
  $('#genFast').addEventListener('click', (e) => {
    G.speed = G.speed === 1 ? 3 : 1;
    e.currentTarget.classList.toggle('on', G.speed > 1);
    e.currentTarget.textContent = G.speed > 1 ? 'Normal speed' : 'Faster ×3';
    if (!G.playing) play();
  });
  $('#genSkip').addEventListener('click', () => { G.started = true; finish(); });

  /* keep the newest word in view, unless the reader is scrolling on their own */
  ['wheel', 'touchstart'].forEach((ev) => addEventListener(ev, () => { G.lastUser = performance.now(); }, { passive: true }));
  function follow() {
    if (G.following || performance.now() - G.lastUser < 2200 || ob.tr > 0) return;
    const c = caretEl.getBoundingClientRect();
    if (!c.height || caretEl.style.opacity === '0') return;
    if (c.top > innerHeight * 0.68) {
      G.following = true;
      scrollTo(scrollY + c.top - innerHeight * 0.42, { duration: 0.9, onComplete: () => { G.following = false; } });
      setTimeout(() => { G.following = false; }, 1200);
    }
  }

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting && !G.started && cur) play();
  }), { threshold: 0.35 });
  io.observe(page);

  addEventListener('resize', () => { if (flow.clientWidth !== D.width) layout(true); });

  /* ---------- render ---------- */
  async function show(id, { instant = false, intro = true } = {}) {
    const s = stories.find((x) => x.id === id) || stories[0];
    cur = s;
    markSeen(s.id);
    if (!window.TD || window.TD.view === 'story') history.replaceState(null, '', `#${s.id}`);
    await loadFont(s.theme);
    const view = $('#view-story');
    view.dataset.theme = s.theme;
    view.dataset.tag = s.tag;
    view.dataset.layout = FRAMED.has(s.theme) ? 'framed' : 'bleed';
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(view).getPropertyValue('--bg').trim() || '#f1e9d8';
    document.body.style.background = getComputedStyle(view).getPropertyValue('--bg');
    syncBar();

    $('#blotImg').src = $('#peek').src = `img/obj/${s.id}.webp`;
    const img = $('#heroImg');
    img.src = s.art.src; img.alt = `${s.art.title} by ${s.art.artist}`;
    img.width = s.art.w; img.height = s.art.h;
    $('#heroCount').textContent = `${stories.indexOf(s) + 1} of ${stories.length}`;
    $('#heroTag').innerHTML = s.tag === 'good' ? '<b>★ Top story</b>' : '<b>✕ Failure sample</b>';
    splitWords($('#heroTitle'), s.title);
    const m = s.model;
    $('#heroModel').textContent = m.kind === 'ours' ? `${m.name} · ${m.data.toLowerCase()}` : `${m.name} (the paper’s model)`;
    decorate(s.theme);

    $('#hudTotal').textContent = s.story.length;
    $('#srText').textContent = s.prompt.map((t) => t.t).join('') + s.story.map((t) => t.t).join('');
    resetGen();
    renderMade(s);
    renderAI(s);
    renderCredit(s);

    await Promise.all([img.decode ? img.decode().catch(() => {}) : Promise.resolve(), buildDiary(s)]);
    setShown(0);
    if (!instant) scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
    setupScroll();
    document.body.classList.remove('is-loading');
    if (intro) introAnim();
    setTimeout(prefetchNext, 1200);
    requestAnimationFrame(() => io.unobserve(page) || io.observe(page));
  }

  function decorate(theme) {
    const d = $('.hero-deco');
    d.innerHTML = '';
    const sprinkle = (cls, n, top = 60) => {
      for (let i = 0; i < n; i++) {
        const st = document.createElement('i');
        st.className = cls;
        st.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * top}%;animation-delay:${(Math.random() * 3).toFixed(2)}s;--s:${(0.5 + Math.random()).toFixed(2)}`;
        d.appendChild(st);
      }
    };
    if (theme === 'starry') sprinkle('star', 26);
    if (theme === 'delaunay') sprinkle('disc', 7, 70);
    if (theme === 'greenaway') sprinkle('petal', 14, 80);
  }

  function renderMade(s) {
    const m = s.model, nPrompt = s.prompt.length, nStory = s.story.length, nRare = s.story.filter((k) => k.r).length;
    const steps = [
      ['Cut into tokens', `The beginning becomes <code>${nPrompt}</code> tokens (GPT-2 pieces).`],
      ['Predict', 'Every one of 50,257 possible next tokens gets a probability.'],
      ['Roll', 'One is drawn by those odds (temperature 1), so every run differs.'],
      ['Repeat', `<code>${nStory}</code> times here, until the model picked “end”.`],
      ['Rare words', nRare ? `<code>${nRare}</code> tokens outside the top 10,000, highlighted.` : 'None: every token is in the top 10,000.'],
    ];
    $('#steps').innerHTML = steps.map((x, i) => `<div class="step"><span class="n">${i + 1}</span><div><h3>${x[0]}</h3><p>${x[1]}</p></div></div>`).join('');
    $('#modelCard').innerHTML = modelCard(s);
    $('#modelCard').className = 'model-card mc-' + (CARD[s.theme] || 'sheet');
  }

  /* model card: three looks picked per theme (specimen label, ticket stub, spec sheet) */
  const CARD = {};
  'merian audubon durer coorte haeckel manuscript bauer redon potter koson hokusai chardin vermeer greenaway tenniel burpee arcimboldo'.split(' ').forEach((t) => { CARD[t] = 'label'; });
  'lautrec chatnoir mucha marc delaunay nemo pyle kandinsky seurat klimt nielsen storybook larsson rousseau'.split(' ').forEach((t) => { CARD[t] = 'ticket'; });
  function modelCard(s) {
    const m = s.model, maxW = 1024;
    const slabs = Array.from({ length: m.layers }, (_, i) => `<i style="--w:${(m.width / maxW * 100).toFixed(1)}%;--i:${i}"></i>`).join('');
    const share = Math.round(m.data_tokens / 461 * 100);
    const name = m.kind === 'ours' ? m.nick.replace(/^\w/, (c) => c.toUpperCase()) : m.name.replace(/-[\d.]+M$/, '').replace(/-/g, ' ');
    const no = m.kind === 'ours' ? `No. ${m.seed}` : 'Eldan & Li';
    return `<div class="mc-top"><span class="mc-kind">${m.kind === 'ours' ? 'Our model' : 'Released model'}</span><span class="mc-no">${no}</span></div>
      <div class="mc-name">${name}</div>
      <div class="mc-main">
        <div class="mc-stack" aria-label="${m.layers} layers, ${m.width} wide">${slabs}<span class="mc-dim" style="--dimw:${Math.max(18, m.width / maxW * 100).toFixed(1)}%">${m.width} wide</span></div>
        <div class="mc-big"><b>${m.params}</b><small>parameters</small></div>
      </div>
      <div class="mc-grid"><div><small>layers</small><b>${m.layers}</b></div><div><small>width</small><b>${m.width}</b></div><div><small>prompt</small><b>${s.prompt_id.replace('ev_', '#')}</b></div><div><small>draw</small><b>${s.sample + 1}/3</b></div></div>
      <div class="mc-data"><div class="mc-data-h"><small>trained on</small><b>${m.data}</b></div>
        <div class="mc-bar"><i style="width:${share}%"></i></div><small>${m.data_tokens}M of 461M story tokens${m.kind === 'ours' ? ' · 1B seen in training' : ''}</small></div>`;
  }

  function renderAI(s) {
    const total = (meta.total || 7800).toLocaleString('en-US');
    $('#tagNote').innerHTML = s.tag === 'good'
      ? `<b>★ Top story:</b> beats ${s.beats}% of all ${total} judged stories.`
      : `<b>✕ Failure sample:</b> picked for having a score ≤ 3, like ${Math.round(meta.low_share || 73)}% of all ${total} judged stories.`;
    $('#aiBars').innerHTML = DIMS.map(([k, name, q]) => {
      const v = s.scores[k], a = s.avg[k];
      return `<div class="bar-row" data-k="${k}"><div class="lbl">${name}<small>${q}</small></div><div class="val"><span data-v="${v}">0</span><small>/10</small></div>
        <div class="track"><i class="fill" data-w="${v * 10}"></i>${a ? `<i class="avg" style="left:${a * 10}%"></i>` : ''}</div>
        ${a ? `<div class="avg-note">avg ${a.toFixed(1)}</div>` : ''}</div>`;
    }).join('');
    const mean = DIMS.reduce((t, [k]) => t + s.scores[k], 0) / 4;
    const avgMean = DIMS.reduce((t, [k]) => t + (s.avg[k] || 0), 0) / 4;
    const ages = s.age.map((a) => `${a} (${AGES[a] || '?'})`).join(' / ');
    const diff = mean - avgMean;
    $('#aiSummary').innerHTML = `<div class="chip"><b>${mean.toFixed(2)}</b><span>overall</span></div>
      <div class="chip"><b>${diff >= 0 ? '+' : ''}${diff.toFixed(2)}</b><span>vs. model average</span></div>
      <div class="chip wide"><b class="age">Age ${ages}</b><span>guessed writer age</span></div>`;
  }

  function renderCredit(s) {
    const a = s.art;
    $('#credit').innerHTML = `${a.artist}, <i>${a.title}</i> (${a.year})`;
  }

  /* ---------- scroll-driven bits ---------- */
  function setupScroll() {
    storyTriggers.forEach((t) => t.kill());
    storyTriggers = [];
    storyTriggers.push(ScrollTrigger.create({
      trigger: '#diary', start: 'top 60%', end: 'bottom 50%',
      onToggle: (st) => $('#hud').classList.toggle('on', st.isActive),
    }));
    if (!reduce) {
      storyTriggers.push(gsap.to('#heroImg', { scale: 1.18, yPercent: 8, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } }).scrollTrigger);
      storyTriggers.push(gsap.to('.hero-copy', { yPercent: -30, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '#hero', start: '35% top', end: 'bottom top', scrub: true } }).scrollTrigger);
    }
    document.querySelectorAll('.step').forEach((el, i) => {
      storyTriggers.push(gsap.from(el, { x: i % 2 ? 40 : -40, opacity: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }).scrollTrigger);
    });
    const lay = document.querySelectorAll('.mc-stack i');
    if (lay.length && !reduce) storyTriggers.push(gsap.from(lay, { scaleX: 0, opacity: 0, stagger: { each: 0.06, from: 'end' }, duration: 0.5, ease: 'back.out(2)', scrollTrigger: { trigger: '#modelCard', start: 'top 85%' } }).scrollTrigger);
    const bar = document.querySelector('.mc-bar i');
    if (bar && !reduce) storyTriggers.push(gsap.from(bar, { width: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: bar, start: 'top 90%' } }).scrollTrigger);
    storyTriggers.push(ScrollTrigger.create({
      trigger: '#aiBars', start: 'top 80%', once: true,
      onEnter: () => document.querySelectorAll('#aiBars .bar-row').forEach((row, i) => {
        const f = row.querySelector('.fill'), v = row.querySelector('.val span');
        gsap.to(f, { width: f.dataset.w + '%', duration: 1.2, delay: i * 0.15, ease: 'power3.out' });
        const o = { x: 0 };
        gsap.to(o, { x: +v.dataset.v, duration: 1.2, delay: i * 0.15, ease: 'power3.out', onUpdate: () => { v.textContent = o.x.toFixed(1).replace(/\.0$/, ''); } });
      }),
    }));
    storyTriggers.push(gsap.from('#aiSummary .chip', { y: 30, opacity: 0, stagger: 0.12, duration: 0.6, scrollTrigger: { trigger: '#aiSummary', start: 'top 88%' } }).scrollTrigger);
    storyTriggers.push(gsap.fromTo('#dieBig .cube', { rotationX: -26, rotationY: 38 }, { rotationX: 334, rotationY: 398, ease: 'none', scrollTrigger: { trigger: '#reroll', start: 'top bottom', end: 'bottom bottom', scrub: 1 } }).scrollTrigger);
    ScrollTrigger.refresh();
  }

  function introAnim() {
    if (reduce) return;
    gsap.fromTo('#heroTitle .w', { yPercent: 110, opacity: 0, rotate: 4 }, { yPercent: 0, opacity: 1, rotate: 0, stagger: 0.06, duration: 0.8, ease: 'power4.out', delay: 0.15 });
    gsap.fromTo('#heroImg', { scale: 1.12, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4, ease: 'power2.out' });
    gsap.fromTo(['#heroTag', '#heroKicker', '.hero-by'], { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, delay: 0.5, duration: 0.6 });
  }

  /* ---------- dice ---------- */
  /* load the next story's font and pictures ahead of time, so the swap under the table is quick */
  function peekNext() {
    let bag = JSON.parse(sessionStorage.getItem('td-bag2') || '[]').filter((id) => stories.some((s) => s.id === id));
    if (!bag.length) { bag = freshBag(); sessionStorage.setItem('td-bag2', JSON.stringify(bag)); }
    return bag[0] === (cur && cur.id) && bag.length > 1 ? bag[1] : bag[0];
  }
  const warmed = new Set();
  function prefetchNext() {
    const s = stories.find((x) => x.id === peekNext());
    if (!s || warmed.has(s.id)) return;
    warmed.add(s.id);
    loadFont(s.theme);
    [s.art.src, `img/obj/${s.id}.webp`].forEach((src) => { const im = new Image(); im.src = src; if (im.decode) im.decode().catch(() => {}); });
  }

  /* engraved roulette rosette drawn on the felt */
  (function rosette() {
    const svg = $('#rosette');
    if (!svg) return;
    const f = (n) => n.toFixed(2);
    let h = '<defs><radialGradient id="med" r="0.7"><stop offset="0" stop-color="#1f6d4a"/><stop offset="1" stop-color="#0f4430"/></radialGradient></defs>';
    h += '<g fill="none" stroke="#d3ad62">';
    h += '<circle r="196" stroke-width="1.6" opacity=".9"/><circle r="190" stroke-width=".6" opacity=".6"/>';
    h += '<circle r="176" stroke-width=".8" opacity=".75"/><circle r="134" stroke-width=".8" opacity=".75"/>';
    for (let i = 0; i < 37; i++) {   /* 37 pockets, like a single-zero wheel */
      const a = (i / 37) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), sn = Math.sin(a);
      h += `<line x1="${f(134 * c)}" y1="${f(134 * sn)}" x2="${f(176 * c)}" y2="${f(176 * sn)}" stroke-width=".7" opacity=".7"/>`;
      const b = a + Math.PI / 37;
      h += `<circle cx="${f(183 * Math.cos(b))}" cy="${f(183 * Math.sin(b))}" r="1.3" fill="#d3ad62" stroke="none" opacity=".8"/>`;
    }
    for (let i = 0; i < 4; i++) {   /* small diamonds at the cardinal points */
      const a = (i / 4) * Math.PI * 2 - Math.PI / 2, x = 155 * Math.cos(a), y = 155 * Math.sin(a);
      h += `<rect x="${f(x - 4)}" y="${f(y - 4)}" width="8" height="8" transform="rotate(45 ${f(x)} ${f(y)})" fill="#d3ad62" stroke="none"/>`;
    }
    h += '</g>';
    /* the centre medallion: plain felt so the dealt number reads cleanly */
    h += '<circle r="122" fill="url(#med)"/><circle r="122" fill="none" stroke="#d3ad62" stroke-width="1.6"/><circle r="115" fill="none" stroke="#d3ad62" stroke-width=".6" opacity=".7"/>';
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; h += `<circle cx="${f(108 * Math.cos(a))}" cy="${f(108 * Math.sin(a))}" r=".9" fill="#d3ad62" opacity=".55"/>`; }
    svg.innerHTML = h;
  })();

  /* rotation that brings each face to the front (see the .f1-.f6 transforms in app.css) */
  gsap.set('#table', { yPercent: 100 });
  const FACE_ROT = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
  let rolling = false;
  async function roll(fromEl) {
    if (rolling) return;
    rolling = true;
    if (window.TD.view !== 'story') setView('story', { silent: true });
    pause();
    if (lenis) lenis.stop();
    const fab = $('#dieFab'); fab.classList.add('busy');
    const r = fromEl.getBoundingClientRect();
    const ox = r.left + r.width / 2, oy = r.top + r.height / 2;
    const table = $('#table'), W = innerWidth, H = innerHeight;
    const nid = nextId(cur && cur.id), next = stories.find((x) => x.id === nid) || stories[0];
    prefetchNext();

    gsap.to(fromEl.querySelectorAll('.cube'), { rotationX: '+=360', rotationY: '+=270', duration: 0.4, ease: 'power2.out' });
    gsap.set('#tblResult', { opacity: 0, yPercent: -50 });
    gsap.set('.cd', { opacity: 0 });
    gsap.set(table, { visibility: 'visible', yPercent: 100 });
    await gsap.to(table, { yPercent: 0, duration: reduce ? 0.2 : 0.34, ease: 'power3.inOut' });

    /* swap the story while the felt covers the page */
    await show(next.id, { instant: true, intro: false });
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    $('#tblNo').innerHTML = `<small>No.</small>${stories.indexOf(next) + 1}`;
    $('#tblTag').textContent = next.tag === 'good' ? 'Top story' : 'Failure sample';

    if (!reduce) {
      const tl = gsap.timeline();
      const lands = [[W * 0.36, H * 0.77], [W * 0.64, H * 0.8]];
      ['#cd1', '#cd2'].forEach((sel, i) => {
        const el = $(sel), lift = el.querySelector('.cd-lift'), cube = el.querySelector('.cube'), sh = el.querySelector('.cd-shadow');
        const face = 1 + Math.floor(Math.random() * 6), [fx, fy] = FACE_ROT[face];
        const d = i * 0.08, [lx, ly] = lands[i];
        tl.set(el, { x: ox, y: oy, opacity: 1, scale: 0.55, rotation: 0 }, 0);
        tl.to(el, { x: lx, y: ly, scale: 1, rotation: (i ? 1 : -1) * (8 + Math.random() * 14), duration: 1.05, ease: 'power2.out' }, d);
        tl.fromTo(lift, { y: -40 }, { keyframes: [
          { y: -H * 0.22, duration: 0.3, ease: 'power2.out' }, { y: 0, duration: 0.28, ease: 'power2.in' },
          { y: -38, duration: 0.17, ease: 'power2.out' }, { y: 0, duration: 0.15, ease: 'power2.in' },
          { y: -9, duration: 0.08, ease: 'power1.out' }, { y: 0, duration: 0.07, ease: 'power1.in' }] }, d);
        tl.fromTo(sh, { opacity: 0.15, scale: 0.6 }, { keyframes: [{ opacity: 0.15, scale: 0.6, duration: 0.3 }, { opacity: 1, scale: 1, duration: 0.28 }, { opacity: 0.6, duration: 0.17 }, { opacity: 1, duration: 0.15 }] }, d);
        tl.fromTo(cube, { rotationX: fx + 720 + Math.random() * 180, rotationY: fy - 540 - Math.random() * 180 }, { rotationX: fx, rotationY: fy, duration: 1.1, ease: 'power3.out' }, d);
      });
      tl.fromTo('#tblResult', { opacity: 0, y: 14, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out' }, 0.95);
      tl.timeScale(1.8); // keep the throw snappy so people roll again and again
      await tl;
      await new Promise((res) => setTimeout(res, 160));
    } else {
      gsap.set('#tblResult', { opacity: 1 });
      await new Promise((res) => setTimeout(res, 300));
    }

    /* lift the felt off the new story */
    if (lenis) lenis.start();
    setTimeout(introAnim, reduce ? 0 : 120);
    await gsap.to(table, { yPercent: -100, duration: reduce ? 0.2 : 0.46, ease: 'power3.inOut' });
    gsap.set(table, { visibility: 'hidden', yPercent: 100 });
    fab.classList.remove('busy');
    rolling = false;
  }
  $('#dieFab').addEventListener('click', (e) => roll(e.currentTarget));
  $('#dieBig').addEventListener('click', (e) => roll(e.currentTarget));

  /* ---------- views (tabs) ---------- */
  // the bar sits outside both views, so copy the active view's theme variables onto it
  const BAR_VARS = ['--ink', '--bg', '--accent', '--display', '--display-weight', '--display-style', '--display-case', '--display-track', '--body'];
  function syncBar() {
    const src = window.TD && window.TD.view === 'explain' ? $('#view-explain') : $('#view-story');
    const cs = getComputedStyle(src), bar = $('#bar');
    BAR_VARS.forEach((k) => bar.style.setProperty(k, cs.getPropertyValue(k)));
  }
  const solidBar = () => $('#bar').classList.toggle('is-solid', scrollY > 12);
  addEventListener('scroll', solidBar, { passive: true });
  const scrollMemo = { story: 0, explain: 0 };
  function setView(v, { silent = false } = {}) {
    if (window.TD.view === v) return;
    scrollMemo[window.TD.view] = scrollY;
    window.TD.view = v;
    document.querySelectorAll('[data-view]').forEach((b) => {
      if (b.classList.contains('tab')) { b.classList.toggle('is-on', b.dataset.view === v); b.setAttribute('aria-selected', b.dataset.view === v); }
    });
    $('#view-story').hidden = v !== 'story';
    $('#view-explain').hidden = v !== 'explain';
    document.body.classList.toggle('in-explain', v === 'explain'); // the explainer ends with its own 'Read a story' button
    $('#hud').classList.remove('on');
    if (v !== 'story') pause();
    syncBar();
    document.body.style.background = v === 'story' ? getComputedStyle($('#view-story')).getPropertyValue('--bg') : 'var(--riso-paper)';
    history.replaceState(null, '', v === 'explain' ? '#how' : (cur ? `#${cur.id}` : '#'));
    if (v === 'explain') window.TDExplain && window.TDExplain.mount();
    if (!silent) {
      window.scrollTo(0, scrollMemo[v] || 0);
      if (lenis) lenis.scrollTo(scrollMemo[v] || 0, { immediate: true, force: true });
    }
    requestAnimationFrame(() => { solidBar(); ScrollTrigger.refresh(); if (v === 'story') layout(true); });
  }
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); setView(b.dataset.view); }));

  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (st) => gsap.set('#barProgress', { scaleX: st.progress }) });

  /* ---------- boot ---------- */
  window.TD = { view: 'story', setView, scrollTo, lenis };
  fetch('data/stories.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => {
    stories = d.stories; meta = d.meta || {};
    const want = location.hash.slice(1);
    if (want === 'how') { show(nextId()); setView('explain'); return; }
    show(stories.some((s) => s.id === want) ? want : nextId());
  });
  addEventListener('hashchange', () => {
    const want = location.hash.slice(1);
    if (cur && want !== cur.id && stories.some((s) => s.id === want)) { setView('story', { silent: true }); show(want); }
  });
})();
