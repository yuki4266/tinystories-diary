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
  const ob = { x: -999, y: -999, r: 0, cx: 0, cy: 0, tr: 0, has: false };
  const R_TOUCH = () => Math.min(66, flow.clientWidth * 0.2);
  function aim(clientX, clientY) { ob.cx = clientX; ob.cy = clientY; ob.tr = R_TOUCH(); if (!ob.has) { ob.has = true; const r = flow.getBoundingClientRect(); ob.x = clientX - r.left; ob.y = clientY - r.top; } kick(); }
  function release() { ob.tr = 0; kick(); }
  page.addEventListener('touchstart', (e) => { const t = e.touches[0]; aim(t.clientX, t.clientY); hint(); }, { passive: true });
  page.addEventListener('touchmove', (e) => { const t = e.touches[0]; aim(t.clientX, t.clientY); }, { passive: true });
  page.addEventListener('touchend', release, { passive: true });
  page.addEventListener('touchcancel', release, { passive: true });
  page.addEventListener('mousemove', (e) => { if (!matchMedia('(hover:hover)').matches) return; aim(e.clientX, e.clientY); });
  page.addEventListener('mouseleave', release);
  function hint() { $('#touchHint').classList.add('used'); }

  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }
  function tick() {
    raf = 0;
    const rect = flow.getBoundingClientRect();
    const tx = ob.cx - rect.left, ty = ob.cy - rect.top;
    const k = reduce ? 1 : 0.32;
    ob.x += (tx - ob.x) * k; ob.y += (ty - ob.y) * k;
    ob.r += (ob.tr - ob.r) * (reduce ? 1 : 0.2);
    if (ob.tr === 0 && ob.r < 0.6) { ob.r = 0; ob.has = false; }
    blot.style.transform = `translate(${ob.x.toFixed(1)}px,${ob.y.toFixed(1)}px) scale(${(ob.r / 50).toFixed(3)})`;
    layout(false);
    const moving = Math.abs(tx - ob.x) > 0.3 || Math.abs(ty - ob.y) > 0.3 || Math.abs(ob.tr - ob.r) > 0.3;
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
  async function show(id, { instant = false } = {}) {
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

    const img = $('#heroImg');
    img.src = s.art.src; img.alt = `${s.art.title} by ${s.art.artist}`;
    img.width = s.art.w; img.height = s.art.h;
    $('#heroCount').textContent = `${stories.indexOf(s) + 1} of ${stories.length}`;
    $('#heroTag').innerHTML = s.tag === 'good' ? '<b>★ Top story</b><span>higher than ' + s.beats + '% of judged stories</span>'
      : '<b>✕ Failure sample</b><span>at least one judge score ≤ 3</span>';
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
    $('#seen').textContent = `You have read ${seenSet().size} of ${stories.length} stories`;

    await Promise.all([img.decode ? img.decode().catch(() => {}) : Promise.resolve(), buildDiary(s)]);
    setShown(0);
    if (!instant) scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
    setupScroll();
    document.body.classList.remove('is-loading');
    introAnim();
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
      ['Cut into tokens', `The beginning is split into <code>${nPrompt}</code> tokens, the same pieces GPT-2 uses (often a whole word, sometimes part of one). Each token is just a number to the model.`],
      ['Predict the next one', 'The model reads every token so far and gives each of the 50,257 possible next tokens a probability. It learned those odds only from children’s stories.'],
      ['Roll for it', 'One token is drawn at random in proportion to those probabilities (temperature 1, no top-k cut-off). That is why the same beginning gives a different story every time.'],
      ['Append and repeat', `The new token joins the text and the loop runs again: <code>${nStory}</code> times here, until the model itself picked “end of story” (up to 400 allowed).`],
      ['Rare words', nRare ? `<code>${nRare}</code> of its tokens are outside the 10,000 most common ones in TinyStories (highlighted in the diary).` : 'Every token it wrote is among the 10,000 most common in TinyStories, so nothing is highlighted.'],
    ];
    $('#steps').innerHTML = steps.map((x, i) => `<div class="step"><span class="n">${i + 1}</span><div><h3>${x[0]}</h3><p>${x[1]}</p></div></div>`).join('');
    const layers = m.kind === 'ours' ? +m.arch.split(' ')[0] : null;
    const rows = m.kind === 'ours'
      ? [['Shape', `${m.arch} (${m.params})`], ['Trained on', `${m.data}: ${m.data_note}`], ['Budget', '1B training tokens, GPT-Neo trained from scratch'], ['Run', `seed ${m.seed} · story draw ${s.sample + 1} of 3`]]
      : [['Model', m.name], ['Made by', 'Eldan & Li (2023), the TinyStories authors'], ['Why here', 'We compared our models against the released ones'], ['Run', `story draw ${s.sample + 1} of 3`]];
    $('#modelCard').innerHTML = `<div class="mc-head"><span>${m.kind === 'ours' ? 'Our model' : 'Released model'}</span><span>prompt ${s.prompt_id}</span></div>`
      + (layers ? `<div class="layers" aria-label="${layers} layers">${'<i></i>'.repeat(layers)}</div>` : '')
      + `<dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  }

  function renderAI(s) {
    const total = (meta.total || 7800).toLocaleString('en-US');
    $('#tagNote').innerHTML = s.tag === 'good'
      ? `<b>★ Top story.</b> Picked from the top of all ${total} stories we judged: its four-score average beats ${s.beats}% of them (we took stories averaging 6.5 or more with no score below 5).`
      : `<b>✕ Failure sample.</b> Picked from stories with at least one score of 3 or below, so it sits low on purpose. That describes ${meta.low_share || 73}% of all ${total} judged stories: this judge scale is strict.`;
    $('#aiBars').innerHTML = DIMS.map(([k, name, q]) => {
      const v = s.scores[k], a = s.avg[k];
      return `<div class="bar-row" data-k="${k}"><div class="lbl">${name}<small>${q}</small></div><div class="val"><span data-v="${v}">0</span><small>/10</small></div>
        <div class="track"><i class="fill" data-w="${v * 10}"></i>${a ? `<i class="avg" style="left:${a * 10}%"></i>` : ''}</div>
        ${a ? `<div class="avg-note">model average ${a.toFixed(1)} · this story ${v > a ? '+' : ''}${(v - a).toFixed(1)}</div>` : ''}</div>`;
    }).join('');
    const mean = DIMS.reduce((t, [k]) => t + s.scores[k], 0) / 4;
    const avgMean = DIMS.reduce((t, [k]) => t + (s.avg[k] || 0), 0) / 4;
    const ages = s.age.map((a) => `${a} (${AGES[a] || '?'})`).join(' / ');
    const diff = mean - avgMean;
    $('#aiSummary').innerHTML = `<div class="chip"><b>${mean.toFixed(2)}</b><span>overall (mean of four)</span></div>
      <div class="chip"><b>${diff >= 0 ? '+' : ''}${diff.toFixed(2)}</b><span>vs. this model’s average story</span></div>
      <div class="chip wide"><b class="age">Age ${ages}</b><span>the writer’s age the judges guessed from the text${s.age.length > 1 ? ' (the two judges disagreed)' : ''}</span></div>`;
  }

  function renderCredit(s) {
    const a = s.art;
    $('#credit').innerHTML = `<b>Artwork:</b> ${a.artist}, <i>${a.title}</i> (${a.year}). Public domain; image via ${a.source}.<br>
      <b>Text:</b> generated by ${s.model.name}${s.model.kind === 'ours' ? ` (${s.model.arch}, ${s.model.data.toLowerCase()})` : ''} from TinyStories evaluation prompt ${s.prompt_id}; unedited, typos included. Scores from our dual-LLM-judge evaluation.<br>
      <b>Layout:</b> the diary is set with <a href="https://github.com/chenglou/pretext">pretext</a> (MIT), animated with GSAP and Lenis.`;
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
    const lay = document.querySelectorAll('.layers i');
    if (lay.length) storyTriggers.push(gsap.from(lay, { scaleY: 0, stagger: 0.05, duration: 0.5, ease: 'back.out(3)', scrollTrigger: { trigger: '#modelCard', start: 'top 85%' } }).scrollTrigger);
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
    storyTriggers.push(gsap.fromTo('#dieBig .cube', { rotateX: -24, rotateY: 36 }, { rotateX: 336, rotateY: 396, ease: 'none', scrollTrigger: { trigger: '#reroll', start: 'top bottom', end: 'bottom bottom', scrub: 1 } }).scrollTrigger);
    ScrollTrigger.refresh();
  }

  function introAnim() {
    if (reduce) return;
    gsap.fromTo('#heroTitle .w', { yPercent: 110, opacity: 0, rotate: 4 }, { yPercent: 0, opacity: 1, rotate: 0, stagger: 0.06, duration: 0.8, ease: 'power4.out', delay: 0.15 });
    gsap.fromTo('#heroImg', { scale: 1.12, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4, ease: 'power2.out' });
    gsap.fromTo(['#heroTag', '#heroKicker', '.hero-by', '.hero-cue'], { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, delay: 0.5, duration: 0.6 });
  }

  /* ---------- dice ---------- */
  const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  async function roll(fromEl) {
    if (window.TD.view !== 'story') setView('story', { silent: true });
    pause();
    const r = fromEl.getBoundingClientRect();
    const wipe = $('#wipe');
    const cube = fromEl.querySelector('.cube');
    gsap.to(cube, { rotateX: '+=720', rotateY: '+=540', duration: 0.9, ease: 'power3.out' });
    $('#wipeDie').textContent = FACES[Math.floor(Math.random() * 6)];
    await gsap.to(wipe, { clipPath: `circle(150% at ${r.left + r.width / 2}px ${r.top + r.height / 2}px)`, duration: 0.6, ease: 'power3.in' });
    gsap.fromTo('#wipeDie', { scale: 0.3, rotate: -180, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.4, ease: 'back.out(2)' });
    await show(nextId(cur && cur.id), { instant: true });
    await gsap.to(wipe, { clipPath: 'circle(0% at 50% 50%)', duration: 0.6, ease: 'power3.inOut', delay: 0.15 });
    gsap.set('#wipeDie', { opacity: 0 });
  }
  $('#dieFab').addEventListener('click', (e) => roll(e.currentTarget));
  $('#dieBig').addEventListener('click', (e) => roll(e.currentTarget));

  /* ---------- views (tabs) ---------- */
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
    $('#hud').classList.remove('on');
    if (v !== 'story') pause();
    document.body.style.background = v === 'story' ? getComputedStyle($('#view-story')).getPropertyValue('--bg') : 'var(--riso-paper)';
    history.replaceState(null, '', v === 'explain' ? '#how' : (cur ? `#${cur.id}` : '#'));
    if (v === 'explain') window.TDExplain && window.TDExplain.mount();
    if (!silent) {
      window.scrollTo(0, scrollMemo[v] || 0);
      if (lenis) lenis.scrollTo(scrollMemo[v] || 0, { immediate: true, force: true });
    }
    requestAnimationFrame(() => { ScrollTrigger.refresh(); if (v === 'story') layout(true); });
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
