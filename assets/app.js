/* Tiny Diaries: random story, scroll-driven token reveal, AI + human rating, dice. */
(() => {
  'use strict';
  gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  };
  const FRAMED = new Set(['arcimboldo', 'hokusai', 'hammershoi', 'manuscript', 'storybook', 'kandinsky', 'larsson',
    'mucha', 'klimt', 'pyle', 'potter', 'haeckel', 'chatnoir', 'seurat', 'lautrec']);
  const DIMS = [
    ['grammar', 'Grammar', 'Are the sentences well formed?'],
    ['creativity', 'Creativity', 'Is it imaginative and not generic?'],
    ['consistency', 'Consistency', 'Does it stay true to the beginning?'],
    ['plot', 'Plot', 'Does it hang together as a story?'],
  ];
  const AGES = { A: '3 or under', B: '4–5', C: '6–7', D: '8–9', E: '10–12', F: '13–16' };

  let stories = [], cur = null, lenis = null, storyTriggers = [], tokEls = [], tokTops = [], shown = 0, autoTween = null;

  /* ---------- smooth scroll ---------- */
  if (!reduce) {
    lenis = new Lenis({ lerp: 0.12, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollTo = (y, opts = {}) => lenis ? lenis.scrollTo(y, { immediate: !!opts.immediate, duration: opts.duration || 1.2, lock: opts.lock, onComplete: opts.onComplete })
    : window.scrollTo({ top: typeof y === 'number' ? y : 0, behavior: opts.immediate ? 'auto' : 'smooth' });

  /* ---------- random order: a shuffled bag per phone ---------- */
  function nextId(exclude) {
    let bag = JSON.parse(sessionStorage.getItem('td-bag') || '[]').filter((id) => stories.some((s) => s.id === id));
    if (!bag.length) bag = stories.map((s) => s.id).sort(() => Math.random() - 0.5);
    let id = bag.shift();
    if (id === exclude && bag.length) { bag.push(id); id = bag.shift(); }
    sessionStorage.setItem('td-bag', JSON.stringify(bag));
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
    return new Promise((res) => { l.onload = res; l.onerror = res; setTimeout(res, 1200); });
  }

  /* ---------- render ---------- */
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function inkHTML(tokens, cls) {
    return tokens.map((k, i) => `<span class="tok${k.r ? ' rare' : ''}" data-i="${i}">${esc(k.t)}</span>`).join('') + (cls === 'story' ? '<span class="caret"></span>' : '');
  }
  function splitWords(el, text) {
    el.innerHTML = text.split(' ').map((w) => `<span class="w">${esc(w)}</span>`).join(' ');
  }
  const fmt = (v) => (Number.isInteger(v) ? v.toFixed(0) : v.toFixed(1));

  async function show(id, { instant = false } = {}) {
    const s = stories.find((x) => x.id === id) || stories[0];
    cur = s;
    markSeen(s.id);
    if (!window.TD || window.TD.view === 'story') history.replaceState(null, '', `#${s.id}`);
    await loadFont(s.theme);
    const view = $('#view-story');
    view.dataset.theme = s.theme;
    view.dataset.layout = FRAMED.has(s.theme) ? 'framed' : 'bleed';
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(view).getPropertyValue('--bg').trim() || '#f1e9d8';
    document.body.style.background = getComputedStyle(view).getPropertyValue('--bg');

    // hero
    const img = $('#heroImg');
    img.src = s.art.src; img.alt = `${s.art.title} by ${s.art.artist}`;
    img.width = s.art.w; img.height = s.art.h;
    $('#heroCount').textContent = `${stories.indexOf(s) + 1} of ${stories.length}`;
    splitWords($('#heroTitle'), s.title);
    const m = s.model;
    $('#heroModel').textContent = m.kind === 'ours' ? `${m.name} · ${m.data.toLowerCase()}` : `${m.name} (the paper’s model)`;
    decorate(s.theme);

    // diary
    $('#promptInk').innerHTML = inkHTML(s.prompt, 'prompt');
    $('#storyInk').innerHTML = inkHTML(s.story, 'story');
    $('#hudTotal').textContent = s.story.length;
    $('#eos').classList.remove('on');

    renderMade(s);
    renderAI(s);
    renderHuman(s);
    renderCredit(s);
    $('#seen').textContent = `You have read ${seenSet().size} of ${stories.length} stories`;

    await (img.decode ? img.decode().catch(() => {}) : Promise.resolve());
    if (!instant) scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
    setupScroll();
    document.body.classList.remove('is-loading');
    introAnim();
  }

  function decorate(theme) {
    const d = $('.hero-deco');
    d.innerHTML = '';
    if (theme === 'starry') {
      for (let i = 0; i < 26; i++) {
        const st = document.createElement('i');
        st.className = 'star';
        st.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 60}%;animation-delay:${(Math.random() * 3).toFixed(2)}s;transform:scale(${(0.5 + Math.random()).toFixed(2)})`;
        d.appendChild(st);
      }
    }
  }

  function renderMade(s) {
    const m = s.model, nPrompt = s.prompt.length, nStory = s.story.length, nRare = s.story.filter((k) => k.r).length;
    const steps = [
      ['Cut into tokens', `The beginning is split into <code>${nPrompt}</code> tokens, the same pieces GPT-2 uses (about ¾ of a word each). Each token is just a number to the model.`],
      ['Predict the next one', `The model scores all 50,257 possible next tokens. It never sees the answer; it only learned patterns from children’s stories.`],
      ['Roll for it', 'One token is drawn at random in proportion to those scores (temperature 1, no top-k). That is why the same beginning gives a different story every time.'],
      ['Append and repeat', `The new token joins the text and the loop runs again: <code>${nStory}</code> times here, until the model itself chose to end the story (up to 400 allowed).`],
      ['Rare words', nRare ? `<code>${nRare}</code> of its tokens are outside the 10,000 most common ones in TinyStories (highlighted in the diary).` : 'Every token it wrote is among the 10,000 most common in TinyStories: highlighted rare words would appear in the diary.'],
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
    $('#aiBars').innerHTML = DIMS.map(([k, name, q]) => {
      const v = s.scores[k], a = s.avg[k];
      return `<div class="bar-row" data-k="${k}"><div class="lbl">${name}<small>${q}</small></div><div class="val"><span data-v="${v}">0</span><small>/10</small></div>
        <div class="track"><i class="fill" data-w="${v * 10}"></i>${a ? `<i class="avg" style="left:${a * 10}%" data-l="avg ${a.toFixed(1)}"></i>` : ''}<i class="you"></i></div></div>`;
    }).join('');
    const mean = DIMS.reduce((t, [k]) => t + s.scores[k], 0) / 4;
    const avgMean = DIMS.reduce((t, [k]) => t + (s.avg[k] || 0), 0) / 4;
    const ages = s.age.map((a) => `${a} (${AGES[a] || '?'})`).join(' / ');
    const diff = mean - avgMean;
    $('#aiSummary').innerHTML = `<div class="chip"><b>${mean.toFixed(2)}</b><span>overall (mean of four)</span></div>
      <div class="chip"><b>${diff >= 0 ? '+' : ''}${diff.toFixed(2)}</b><span>vs. this model’s average story</span></div>
      <div class="chip" style="grid-column:1/-1"><b style="font-size:22px">Age ${ages}</b><span>the age group the judges guessed the writer to be${s.age.length > 1 ? ' (the two judges disagreed)' : ''}</span></div>`;
  }

  function renderHuman(s) {
    const saved = JSON.parse(localStorage.getItem('td-rate-' + s.id) || 'null');
    $('#humanSliders').innerHTML = DIMS.map(([k, name]) => {
      const v = saved ? saved[k] : 5;
      return `<div class="sl"><label for="h-${k}">${name}</label><output id="o-${k}">${v}</output>
        <input type="range" min="1" max="10" step="1" value="${v}" id="h-${k}" data-k="${k}" style="--p:${(v - 1) / 9 * 100}%"></div>`;
    }).join('');
    $('#humanSliders').querySelectorAll('input').forEach((inp) => inp.addEventListener('input', () => {
      $('#o-' + inp.dataset.k).textContent = inp.value;
      inp.style.setProperty('--p', `${(inp.value - 1) / 9 * 100}%`);
    }));
    $('#compare').hidden = true;
    if (saved) showCompare(s, saved, false);
  }

  function showCompare(s, r, animate = true) {
    const rows = DIMS.map(([k, name]) => `<span>${name}</span><span>AI ${fmt(s.scores[k])}</span><b>you ${r[k]}</b>`).join('');
    const d = DIMS.reduce((t, [k]) => t + (r[k] - s.scores[k]), 0) / 4;
    const verdict = Math.abs(d) < 0.5 ? 'You and the AI judges basically agree.'
      : d > 0 ? `You were kinder than the AI by ${d.toFixed(1)} points on average.` : `You were tougher than the AI by ${(-d).toFixed(1)} points on average.`;
    const c = $('#compare');
    c.innerHTML = `<h3>Saved on this phone</h3><p>${verdict}</p><div class="cmp-grid">${rows}</div>`;
    c.hidden = false;
    document.querySelectorAll('#aiBars .bar-row').forEach((row) => {
      const you = row.querySelector('.you');
      you.style.display = 'block';
      you.style.left = `${r[row.dataset.k] * 10}%`;
    });
    if (animate) gsap.from(c, { y: 20, opacity: 0, duration: 0.5, ease: 'back.out(2)' });
  }

  function renderCredit(s) {
    const a = s.art;
    $('#credit').innerHTML = `<b>Artwork:</b> ${a.artist}, <i>${a.title}</i> (${a.year}). Public domain; image via ${a.source}.<br>
      <b>Text:</b> generated by ${s.model.name}${s.model.kind === 'ours' ? ` (${s.model.arch}, ${s.model.data.toLowerCase()})` : ''} from TinyStories evaluation prompt ${s.prompt_id}; unedited, typos included. Scores from our dual-LLM-judge evaluation.`;
  }

  /* ---------- scroll ---------- */
  function measure() {
    tokEls = [...document.querySelectorAll('#promptInk .tok, #storyInk .tok')];
    tokTops = tokEls.map((el) => el.getBoundingClientRect().top + scrollY + el.offsetHeight * 0.5);
  }

  function reveal() {
    if (!tokEls.length) return;
    const line = scrollY + innerHeight * 0.74;
    let lo = 0, hi = tokTops.length; // first index with top > line
    while (lo < hi) { const mid = (lo + hi) >> 1; if (tokTops[mid] <= line) lo = mid + 1; else hi = mid; }
    setShown(lo);
  }

  const nPrompt = () => cur.prompt.length;
  function setShown(n) {
    if (n === shown) return;
    const caret = $('#storyInk .caret');
    if (n > shown) {
      for (let i = shown; i < n; i++) {
        const el = tokEls[i];
        el.classList.add('on');
        if (i >= nPrompt() && n - shown < 6) { el.classList.add('fresh'); setTimeout(() => el.classList.remove('fresh'), 700); }
      }
    } else {
      for (let i = n; i < shown; i++) tokEls[i].classList.remove('on', 'fresh');
    }
    shown = n;
    const k = Math.max(0, n - nPrompt());
    const last = cur.story[k - 1];
    $('#hudIdx').textContent = k;
    $('#hudTok').textContent = last ? JSON.stringify(last.t).slice(1, -1) : '·';
    $('#hudId').textContent = last ? (Array.isArray(last.id) ? last.id.join('+') : last.id) : '—';
    $('#hud').classList.toggle('is-rare', !!(last && last.r));
    const pipe = document.querySelectorAll('.hud-pipe i');
    pipe.forEach((p, i) => p.classList.toggle('lit', k > 0 && i === k % pipe.length));
    if (caret) {
      const anchor = k > 0 ? tokEls[n - 1] : null;
      if (anchor && anchor.parentNode.id === 'storyInk') anchor.after(caret); else $('#storyInk').prepend(caret);
    }
    $('#eos').classList.toggle('on', k >= cur.story.length);
  }

  function setupScroll() {
    storyTriggers.forEach((t) => t.kill());
    storyTriggers = [];
    shown = 0;
    requestAnimationFrame(() => {
      measure(); reveal();
      ScrollTrigger.refresh();
    });

    storyTriggers.push(ScrollTrigger.create({
      trigger: '#diary', start: 'top 70%', end: 'bottom 60%',
      onToggle: (st) => $('#hud').classList.toggle('on', st.isActive),
    }));
    storyTriggers.push(ScrollTrigger.create({ start: 0, end: 'max', onUpdate: () => reveal() }));
    if (!reduce) {
      storyTriggers.push(gsap.to('#heroImg', { scale: 1.18, yPercent: 8, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } }).scrollTrigger);
      storyTriggers.push(gsap.to('.hero-copy', { yPercent: -30, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '#hero', start: '35% top', end: 'bottom top', scrub: true } }).scrollTrigger);
    }
    // steps + model card
    document.querySelectorAll('.step').forEach((el, i) => {
      storyTriggers.push(gsap.from(el, { x: i % 2 ? 40 : -40, opacity: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }).scrollTrigger);
    });
    const lay = document.querySelectorAll('.layers i');
    if (lay.length) storyTriggers.push(gsap.from(lay, { scaleY: 0, stagger: 0.05, duration: 0.5, ease: 'back.out(3)', scrollTrigger: { trigger: '#modelCard', start: 'top 85%' } }).scrollTrigger);
    // AI bars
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
  }

  function introAnim() {
    if (reduce) return;
    gsap.fromTo('#heroTitle .w', { yPercent: 110, opacity: 0, rotate: 4 }, { yPercent: 0, opacity: 1, rotate: 0, stagger: 0.06, duration: 0.8, ease: 'power4.out', delay: 0.15 });
    gsap.fromTo('#heroImg', { scale: 1.12, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4, ease: 'power2.out' });
    gsap.fromTo(['#heroKicker', '.hero-by', '.hero-cue'], { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, delay: 0.5, duration: 0.6 });
  }

  /* ---------- autoplay: let the diary write itself ---------- */
  function stopAuto() {
    if (autoTween) { autoTween.kill(); autoTween = null; }
    $('#autoplay').classList.remove('is-playing');
    $('#autoplay .lbl').textContent = 'Write it for me';
    if (lenis) lenis.start();
  }
  $('#autoplay').addEventListener('click', () => {
    if (autoTween) return stopAuto();
    measure();
    const firstStory = tokTops[nPrompt()] || tokTops[0];
    const endY = Math.max(0, tokTops[tokTops.length - 1] - innerHeight * 0.74 + 40);
    const startY = Math.max(scrollY, firstStory - innerHeight * 0.74 - 10);
    window.scrollTo(0, Math.min(startY, endY));
    if (lenis) { lenis.stop(); lenis.scrollTo(Math.min(startY, endY), { immediate: true, force: true }); }
    const o = { y: Math.min(startY, endY) };
    $('#autoplay').classList.add('is-playing');
    $('#autoplay .lbl').textContent = 'Pause';
    autoTween = gsap.to(o, {
      y: endY, duration: Math.max(4, cur.story.length / 22), ease: 'none',
      onUpdate: () => { window.scrollTo(0, o.y); if (lenis) lenis.scrollTo(o.y, { immediate: true, force: true }); reveal(); },
      onComplete: stopAuto,
    });
  });
  ['wheel', 'touchstart'].forEach((ev) => addEventListener(ev, () => { if (autoTween) stopAuto(); }, { passive: true }));

  /* ---------- save rating ---------- */
  $('#saveRating').addEventListener('click', () => {
    const r = {};
    document.querySelectorAll('#humanSliders input').forEach((i) => { r[i.dataset.k] = +i.value; });
    localStorage.setItem('td-rate-' + cur.id, JSON.stringify(r));
    showCompare(cur, r);
    $('#saveRating').textContent = 'Saved ✓ (tap to update)';
  });

  /* ---------- dice ---------- */
  const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  async function roll(fromEl) {
    if (window.TD.view !== 'story') setView('story', { silent: true });
    stopAuto();
    const r = fromEl.getBoundingClientRect();
    const wipe = $('#wipe');
    wipe.style.setProperty('--wx', `${r.left + r.width / 2}px`);
    wipe.style.setProperty('--wy', `${r.top + r.height / 2}px`);
    const cube = fromEl.querySelector('.cube');
    gsap.to(cube, { rotateX: '+=720', rotateY: '+=540', duration: 0.9, ease: 'power3.out' });
    $('#wipeDie').textContent = FACES[Math.floor(Math.random() * 6)];
    $('#saveRating').textContent = 'Save my score';
    await gsap.to(wipe, { clipPath: `circle(150% at ${r.left + r.width / 2}px ${r.top + r.height / 2}px)`, duration: 0.6, ease: 'power3.in' });
    gsap.fromTo('#wipeDie', { scale: 0.3, rotate: -180, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.4, ease: 'back.out(2)' });
    await show(nextId(cur && cur.id), { instant: true });
    await gsap.to(wipe, { clipPath: `circle(0% at 50% 50%)`, duration: 0.6, ease: 'power3.inOut', delay: 0.15 });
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
    document.body.style.background = v === 'story' ? getComputedStyle($('#view-story')).getPropertyValue('--bg') : 'var(--riso-paper)';
    history.replaceState(null, '', v === 'explain' ? '#how' : (cur ? `#${cur.id}` : '#'));
    if (v === 'explain') window.TDExplain && window.TDExplain.mount();
    if (!silent) {
      window.scrollTo(0, scrollMemo[v] || 0);
      if (lenis) lenis.scrollTo(scrollMemo[v] || 0, { immediate: true, force: true });
    }
    requestAnimationFrame(() => { ScrollTrigger.refresh(); if (v === 'story') { measure(); reveal(); } });
  }
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); setView(b.dataset.view); }));

  /* ---------- top progress ---------- */
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (st) => gsap.set('#barProgress', { scaleX: st.progress }) });
  addEventListener('resize', () => { if (window.TD.view === 'story') { measure(); reveal(); } });

  /* ---------- boot ---------- */
  window.TD = { view: 'story', setView, scrollTo, lenis };
  fetch('data/stories.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => {
    stories = d;
    const want = location.hash.slice(1);
    if (want === 'how') { show(nextId()); setView('explain'); return; }
    show(stories.some((s) => s.id === want) ? want : nextId());
  });
  addEventListener('hashchange', () => {
    const want = location.hash.slice(1);
    if (cur && want !== cur.id && stories.some((s) => s.id === want)) { setView('story', { silent: true }); show(want); }
  });
})();
