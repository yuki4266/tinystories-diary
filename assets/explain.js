/* "How it works": five short chapters around one question.
   Can a tiny model do better if it only has to learn common words? */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  let mounted = false;

  // GPT-2 BPE pieces (the models' tokenizer) and their IDs
  const BASE = [['Once', 7454], [' upon', 2402], [' a', 257], [' time', 640], [',', 11], [' there', 612], [' was', 373], [' a', 257], [' little', 1310]];

  // illustrative next-token scores (not measured from our models)
  const TREE = [
    { cands: [['girl', 3.0], ['boy', 2.7], ['dog', 1.7], ['bird', 1.2], ['cat', 1.1], ['bunny', 0.8], ['dragon', -0.4]] },
    { cands: [['named', 3.1], ['who', 2.2], ['with', 1.0], ['called', 0.4], ['from', -0.6]] },
    { named: [['Lily', 2.6], ['Tim', 2.3], ['Max', 1.8], ['Sue', 1.4], ['Ben', 1.3], ['Spot', 0.6], ['Bartholomew', -2.2]],
      who: [['loved', 2.8], ['liked', 2.2], ['lived', 1.9], ['wanted', 1.6], ['had', 1.2], ['was', 1.0], ['juggled', -2.0]],
      with: [['a', 2.6], ['big', 1.9], ['curly', 1.2], ['her', 1.1], ['his', 1.0], ['red', 0.7], ['seventeen', -2.4]],
      from: [['a', 2.4], ['the', 2.2], ['far', 1.1], ['town', 0.6], ['Mars', -1.5]] },
  ];
  const nodeAt = (step, words) => (step < 2 ? TREE[step] : { cands: TREE[2][words[1] === 'called' ? 'named' : words[1]] });
  const SLICES = ['#e8479b', '#f2d027', '#fbf6ea', '#7fd1c3', '#f0662b', '#9fb8ef', '#f4a6c8'];

  const RES = [
    ['Test stories with only common words', -0.008, 'neg'],
    ['Test stories with a rare word', 0.248, 'hot'],
    ['All test stories', 0.127, ''],
    ['Control: random half vs. full data', 0.009, 'neg'],
  ];
  const RET = [[50, 0.127], [75, 0.037], [90, 0.008]];

  const HTML = `
  <section class="ch ch-hero" id="x-hero"><div class="x-sec">
    <div class="dotball a"></div><div class="dotball b"></div><div class="dotball c"></div>
    <p class="x-k">ECE 661 · Group 7</p>
    <h1 class="x-h mis"><span>How does</span><span class="pk">a tiny</span><span>model</span><span class="tl">write?</span></h1>
    <p class="x-p">About <b>20 million</b> numbers, trained on children’s stories. One question, five short chapters.</p>
    <ol class="x-toc">
      <li><a href="#x-c1"><i>01</i>How it writes</a></li>
      <li><a href="#x-c2"><i>02</i>The experiment</a></li>
      <li><a href="#x-c3"><i>03</i>The result</a></li>
      <li><a href="#x-c4"><i>04</i>A real story</a></li>
      <li><a href="#x-c5"><i>05</i>So…</a></li>
    </ol>
  </div></section>

  <section class="ch ch-ink" id="x-c1"><div class="x-sec">
    <header class="ch-head"><span class="ch-no">01</span><p class="x-k">How it writes</p>
      <h2 class="x-h">One token, <span class="yl">one spin</span></h2></header>
    <p class="x-p">Text is cut into pieces called <b>tokens</b>, 50,257 in all. The model reads the tokens so far, scores every possible next one, then spins a wheel weighted by those scores.</p>
    <div class="wr">
      <p class="wr-text" id="wrText"></p>
      <div class="wheel-box"><i class="wheel-pin"></i>
        <svg id="wheel" viewBox="-112 -112 224 224" aria-label="Weighted wheel of next-token choices"><g id="wheelG"></g>
          <circle r="104" fill="none" stroke="#fbf6ea" stroke-width="3"/><circle r="15" fill="#1d2a5b" stroke="#fbf6ea" stroke-width="3"/></svg></div>
      <div class="wr-legend" id="wrLegend"></div>
      <div class="wr-ctrl">
        <button class="x-btn yl" id="wrSpin" type="button">Spin</button>
        <label class="wr-temp"><span>safe</span><input type="range" id="wrTemp" min="0.3" max="2" step="0.1" value="1" aria-label="Temperature"><span>wild</span></label>
      </div>
      <p class="x-note" id="wrNote"></p>
    </div>
  </div></section>

  <section class="ch ch-paper" id="x-c2"><div class="x-sec">
    <header class="ch-head"><span class="ch-no">02</span><p class="x-k">The experiment</p>
      <h2 class="x-h">What if it only learned <span class="pk">common words?</span></h2></header>
    <p class="x-p">TinyStories works because its words are simple. We pushed further: keep a story <b>only if every token is among the 5,598 most common</b>. Fewer words to learn, so an easier job?</p>
    <div class="x-card exp">
      <div class="exp-top">
        <div><span>vocabulary</span><b id="expVocab">50,257</b><small>tokens</small></div>
        <div><span>library</span><b id="expStories">2.09M</b><small>stories</small></div>
      </div>
      <canvas id="vocab" aria-label="50,257 tokens; the 5,598 most common are kept"></canvas>
      <button class="x-switch" id="expBtn" type="button" aria-pressed="false"><i></i><span>Apply the filter</span></button>
      <p class="x-note">Each dot is 100 tokens, most common first. Pink: the 5,598 we kept.</p>
    </div>
    <h3 class="x-h3">A fair fight</h3>
    <p class="x-p">The filter also throws away half the library, so a worse model could just mean less data. We added a control: a <b>random half</b> of the same size. Every model trains on the same 1B tokens, 5 seeds each.</p>
    <div class="diets">
      <div class="diet full"><span>Full data</span><div class="meter"><i data-w="100"></i></div><b>461M</b></div>
      <div class="diet topk"><span>Common words only</span><div class="meter"><i data-w="45.5"></i></div><b>210M</b></div>
      <div class="diet rand"><span>Random half</span><div class="meter"><i data-w="45.5"></i></div><b>≈210M</b></div>
    </div>
    <p class="x-note">Tokens of training text in each set. 65 training runs in total.</p>
  </div></section>

  <section class="ch ch-yel" id="x-c3"><div class="x-sec">
    <header class="ch-head"><span class="ch-no">03</span><p class="x-k">The result</p>
      <h2 class="x-h">Did it get <span class="bl">better?</span></h2></header>
    <p class="x-p">Guess first. With fewer words to learn, did the model predict new stories better or worse than the random half?</p>
    <div class="guess" id="guess">
      <button type="button" data-g="better">Better</button><button type="button" data-g="same">About the same</button><button type="button" data-g="worse">Worse</button>
    </div>
    <div class="reveal" id="reveal" hidden>
      <p class="rv-you" id="rvYou"></p>
      <div class="big-num" id="resNum">+0.127</div>
      <p class="x-p"><b>Worse</b>: 0.127 nats per token more surprised by the real next token than the random-half model (5 seeds, ±0.004). Lower is better.</p>
      <div class="x-card"><div class="res" id="resChart"></div>
        <p class="x-note">Shaded band: ±0.03, our “no real difference” zone. On easy text the filtered model keeps up. On text with a rare word it falls apart.</p></div>

      <h3 class="x-h3">1.1% of the tokens, <span class="pk">64%</span> of the damage</h3>
      <p class="x-p">Inside stories that contain a rare word, the rare tokens are a sliver of the text, yet they carry most of the extra surprise.</p>
      <div class="x-card bill">
        <div class="tokrow" id="tokrow"></div>
        <div class="split"><i class="c" style="width:36%"><span>36%</span></i><i class="r" style="width:64%"><span>64%</span></i></div>
        <div class="split-k"><span><i class="c"></i>common tokens (98.9%)</span><span><i class="r"></i>rare tokens (1.1%)</span></div>
        <p class="x-note">Share of the extra loss (+0.248). An accounting, not a causal claim.</p>
      </div>

      <h3 class="x-h3">Keep more, lose less</h3>
      <p class="x-p">A gentler filter keeps more stories. The penalty shrinks, but it only becomes negligible at 90% kept, and <b>no cutoff made the model better</b>.</p>
      <div class="x-card ret">
        <div class="x-seg" id="retSeg"><button data-i="0" class="on" type="button">50% kept</button><button data-i="1" type="button">75% kept</button><button data-i="2" type="button">90% kept</button></div>
        <svg viewBox="0 0 320 214" id="retSvg"></svg>
      </div>
    </div>
  </div></section>

  <section class="ch ch-paper" id="x-c4"><div class="x-sec">
    <header class="ch-head"><span class="ch-no">04</span><p class="x-k">A real story</p>
      <h2 class="x-h">Meet Diva. Or <span class="pk">“the Beary”</span></h2></header>
    <p class="x-p">A person named the bear <b>Diva</b>. Its first token, “ Div”, is rare: it never appears in the filtered training stories. This is what our common-words model wrote next.</p>
    <figure class="xdiary" id="xDiary">
      <span class="dy-who">✍︎ A person began</span>
      <p class="dy-p">Once upon a time there was a little bear named <mark>Div</mark>a. She was hungry, and wanted to bake a cake, but she didn’t have any sugar at home, so she decided to go ask around. … She asked the squirrel, “Would you happen</p>
      <span class="dy-who m">✒︎ The model continued</span>
      <p class="dy-p m">to get my whip?” The squirrel replied, “Yes, but I don’t know what I need!” The squirrel smiled and said, “I know just the flavor you want!” <span class="ring">The Beary</span> quickly grabbed the whip and pinched it. … After a while, the squirrel got tired and thanked the adorable little bear. <span class="ring">The Bearla</span> smiled and said, “You’re welcome. It was fun!”</p>
      <figcaption>Reference model · common words only · judges gave consistency 3/10</figcaption>
    </figure>
    <p class="x-p">It never learned to copy a name it had not seen, so it made up new ones.</p>
    <button class="x-btn" id="xDiva" type="button">Read the whole story →</button>
  </div></section>

  <section class="ch ch-teal x-end" id="x-c5"><div class="x-sec">
    <header class="ch-head"><span class="ch-no">05</span><p class="x-k">So…</p>
      <h2 class="x-h">Keep the <span class="yl">rare words</span></h2></header>
    <p class="x-p">Simpler data did not make an easier job. Rare words are a tiny slice of text, but they carry most of what a model gets wrong. <b>Keep coverage.</b></p>
    <p class="x-k deck-k">We also found · swipe</p>
    <div class="deck">
      <article class="dk"><small>Architecture</small><h3>Deep or wide? It depends on what you hold fixed.</h3>
        <table><tr><th></th><th>deep</th><th>wide</th></tr>
          <tr><td>same total size</td><td class="eq">−0.014<em>same</em></td><td class="bad">+0.041<em>worse</em></td></tr>
          <tr><td>same size, not counting the word table</td><td class="bad">+0.065<em>worse</em></td><td class="good">−0.033<em>best</em></td></tr></table>
        <p>Loss vs. our 8 × 256 reference, nats per token. <a class="dk-more" href="arch.html">See all five shapes →</a></p></article>
      <article class="dk"><small>Evaluation</small><h3>Where you stop reading changes the grade.</h3>
        <div class="fn"><div><b>22</b>paper’s printed text</div><div><b>14</b>ours, cut to that length</div><div><b>6</b>ours, full output</div></div>
        <p>Successes out of 24 paper prompts, same released 33M model, graded by two LLM judges.</p></article>
      <article class="dk"><small>Reproduction</small><h3>No model we tested was consistently coherent.</h3>
        <div class="fn one"><div><b>4<span>/24</span></b>failure samples written by the released TinyStories models</div></div>
        <p>The failure set keeps stories with at least one judge score of 3 or below.</p></article>
    </div>
    <button class="x-btn yl" id="xRoll" type="button">Roll a story →</button>
    <p class="team"><b>Jackel Li · Ruxin Xue · Yuhang Sun</b><br>ECE 661 Final Project · Duke Pratt School of Engineering<br>
      Based on Eldan &amp; Li (2023), TinyStories.<br><a href="https://github.com/mofan552/ece661-tinystories">github.com/mofan552/ece661-tinystories</a></p>
  </div></section>`;

  function softmax(c, T) {
    const m = Math.max(...c.map((x) => x[1] / T));
    const e = c.map((x) => Math.exp(x[1] / T - m));
    const s = e.reduce((a, b) => a + b, 0);
    return e.map((x) => x / s);
  }
  const fmt = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(3);
  const TEMP_NOTE = 'The slider is the temperature: it reshapes the wheel. Our stories used the middle setting. Scores here are illustrative.';

  function mount() {
    if (mounted) { ScrollTrigger.refresh(); return; }
    mounted = true;
    $('#explainRoot').innerHTML = HTML;
    const go = (y) => (window.TD && window.TD.scrollTo ? window.TD.scrollTo(y, { duration: 1 }) : window.scrollTo(0, y));

    /* hero */
    gsap.from('#x-hero .x-h span', { yPercent: 100, opacity: 0, stagger: 0.09, duration: 0.8, ease: 'power4.out' });
    gsap.from('.x-toc li', { y: 14, opacity: 0, stagger: 0.06, duration: 0.5, delay: 0.5, ease: 'power2.out' });
    gsap.to('.dotball.a', { yPercent: 40, rotate: 30, ease: 'none', scrollTrigger: { trigger: '#x-hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.dotball.b', { yPercent: -50, xPercent: 20, ease: 'none', scrollTrigger: { trigger: '#x-hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.dotball.c', { yPercent: -90, ease: 'none', scrollTrigger: { trigger: '#x-hero', start: 'top top', end: 'bottom top', scrub: true } });
    $$('.x-toc a').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      go($(a.getAttribute('href')).getBoundingClientRect().top + scrollY - 40);
    }));

    /* chapter heads and main visuals rise in */
    $$('.ch-head').forEach((h) => gsap.from(h.children, { y: 40, opacity: 0, stagger: 0.08, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 85%' } }));
    $$('.wr, .exp, .xdiary, .deck').forEach((c) => gsap.from(c, { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 88%' } }));

    /* 01: weighted wheel */
    let step = 0, words = [], probs = [], rot = 0, spinning = false;
    const R = 104;
    const pt = (a, r) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
    function drawText(done) {
      const base = BASE.map(([t, id]) => `<span class="wtok">${t.trim()}<small>${id}</small></span>`).join('');
      const added = words.map((w, i) => `<span class="wtok new${i === words.length - 1 ? ' last' : ''}">${w}<small>new</small></span>`).join('');
      $('#wrText').innerHTML = base + added + (done ? '<span class="wtok end">…</span>' : '<span class="wtok blank">&nbsp;<small>?</small></span>');
    }
    function drawWheel() {
      const c = nodeAt(step, words).cands;
      probs = softmax(c, +$('#wrTemp').value);
      let a = 0, g = '';
      probs.forEach((p, i) => {
        const a1 = a + p * Math.PI * 2, mid = (a + a1) / 2, deg = (mid * 180) / Math.PI;
        g += `<path d="M0 0 L${pt(a, R)} A${R} ${R} 0 ${p > 0.5 ? 1 : 0} 1 ${pt(a1, R)} Z" fill="${SLICES[i % SLICES.length]}" stroke="#1d2a5b" stroke-width="1.5"/>`;
        if (p >= 0.06) {
          const flip = deg > 180;
          g += `<text transform="rotate(${(flip ? deg + 90 : deg - 90).toFixed(1)}) translate(${flip ? -R * 0.6 : R * 0.6} 0)" text-anchor="middle" dominant-baseline="central">${c[i][0]}</text>`;
        }
        a = a1;
      });
      $('#wheelG').innerHTML = g;
      $('#wrLegend').innerHTML = c.map(([w], i) => `<span data-i="${i}"><i style="background:${SLICES[i % SLICES.length]}"></i>${w} <b>${Math.round(probs[i] * 100)}%</b></span>`).join('');
    }
    function resetWheel() { step = 0; words = []; drawText(false); drawWheel(); $('#wrSpin').textContent = 'Spin'; $('#wrNote').textContent = TEMP_NOTE; }
    $('#wrTemp').addEventListener('input', () => { if (!spinning) drawWheel(); });
    $('#wrSpin').addEventListener('click', () => {
      if (spinning) return;
      if (step >= TREE.length) { resetWheel(); return; }
      let r = Math.random(), k = 0;
      while (k < probs.length - 1 && (r -= probs[k]) > 0) k++;
      const start = probs.slice(0, k).reduce((s, p) => s + p, 0) * 360;
      const theta = start + probs[k] * 360 * (0.2 + Math.random() * 0.6);
      const target = rot + 360 * 4 + ((((-theta - rot) % 360) + 360) % 360);
      spinning = true; $('#wrSpin').disabled = true; $('#wrTemp').disabled = true;
      gsap.to('#wheelG', {
        rotation: target, svgOrigin: '0 0', duration: 2.3, ease: 'power4.out',
        onComplete: () => {
          rot = target;
          $$('#wrLegend span').forEach((s) => s.classList.toggle('pick', +s.dataset.i === k));
          words.push(nodeAt(step, words).cands[k][0]);
          step++;
          const done = step >= TREE.length;
          drawText(done);
          gsap.from('#wrText .wtok.last', { y: -18, scale: 0.5, opacity: 0, duration: 0.5, ease: 'back.out(2.5)' });
          setTimeout(() => {
            spinning = false; $('#wrSpin').disabled = false; $('#wrTemp').disabled = false;
            if (done) {
              $('#wrSpin').textContent = 'Start over';
              $('#wrNote').textContent = 'A real story repeats this up to 400 times, until the model spins its own “the end” token.';
            } else drawWheel();
          }, 700);
        },
      });
    });
    resetWheel();

    /* 02: the filter, one dot per 100 tokens; the rare end greys out first */
    const cv = $('#vocab'), ctx = cv.getContext('2d'), N = 50257, K = 5598, PER = 100;
    const DOTS = Math.ceil(N / PER), COLS = 24, ROWS = Math.ceil(DOTS / COLS);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cw = cv.clientWidth || 300, gap = cw / COLS, ch = gap * ROWS;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.height = ch + 'px';
    ctx.scale(dpr, dpr);
    const filt = { p: 0 };
    function paint() {
      const allowed = Math.round(N - (N - K) * filt.p);
      ctx.clearRect(0, 0, cw, ch);
      for (let i = 0; i < DOTS; i++) {
        const t = i * PER;
        ctx.fillStyle = t < K ? '#e8479b' : t < allowed ? '#2f5aa8' : '#dcd6c8';
        ctx.beginPath(); ctx.arc((i % COLS + 0.5) * gap, (Math.floor(i / COLS) + 0.5) * gap, gap * 0.33, 0, Math.PI * 2); ctx.fill();
      }
      $('#expVocab').textContent = allowed.toLocaleString();
      $('#expStories').textContent = (2.09 - (2.09 - 1.06) * filt.p).toFixed(2) + 'M';
    }
    paint();
    $('#expBtn').addEventListener('click', (e) => {
      const btn = e.currentTarget, on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', on);
      $('span', btn).textContent = on ? 'Filter on' : 'Apply the filter';
      gsap.to(filt, { p: on ? 1 : 0, duration: 1.6, ease: 'power2.inOut', onUpdate: paint });
    });
    $$('.diet .meter i').forEach((m, i) => gsap.to(m, { width: m.dataset.w + '%', duration: 1.2, delay: i * 0.15, ease: 'power3.out', scrollTrigger: { trigger: '.diets', start: 'top 85%' } }));

    /* 03: guess, then reveal */
    const lo = -0.04, hi = 0.37, X = (v) => ((v - lo) / (hi - lo)) * 100;
    $('#resChart').innerHTML = RES.map(([n, v, c]) => `<div class="res-row"><span class="res-n">${n}</span><div class="res-track">
      <i class="res-band" style="left:${X(-0.03)}%;width:${X(0.03) - X(-0.03)}%"></i><i class="res-zero" style="left:${X(0)}%"></i>
      <i class="res-bar ${c}" data-v="${v}" style="left:${X(Math.min(0, v))}%;width:0"></i>
      <b class="res-val" style="left:calc(${X(Math.max(0.03, v))}% + 6px)">${fmt(v)}</b></div></div>`).join('');
    $('#tokrow').innerHTML = Array.from({ length: 90 }, (_, i) => `<i class="${i === 61 ? 'r' : ''}"></i>`).join('');
    const SAY = { better: 'You guessed better. It got worse.', same: 'You guessed about the same. Overall it got worse.', worse: 'You guessed worse. Right.' };
    $$('#guess button').forEach((b) => b.addEventListener('click', () => {
      $$('#guess button').forEach((x) => x.classList.toggle('on', x === b));
      const rv = $('#reveal'), first = rv.hidden;
      $('#rvYou').textContent = SAY[b.dataset.g];
      if (!first) return;
      rv.hidden = false;
      ScrollTrigger.refresh();
      const n = { v: 0 };
      gsap.to(n, { v: 0.127, duration: 1.2, ease: 'power2.out', onUpdate: () => { $('#resNum').textContent = '+' + n.v.toFixed(3); } });
      gsap.from(rv.children, { y: 24, opacity: 0, stagger: 0.06, duration: 0.6, ease: 'power3.out' });
      $$('.res-bar').forEach((bar, i) => gsap.to(bar, { width: `${Math.abs(X(+bar.dataset.v) - X(0))}%`, duration: 1.1, delay: 0.4 + i * 0.15, ease: 'power3.out' }));
      gsap.from('.split i', { width: 0, duration: 1, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.split', start: 'top 88%' } });
      go(rv.getBoundingClientRect().top + scrollY - 120);
    }));
    const rx = (k) => 34 + ((k - 45) / 50) * 262, ry = (v) => 168 - ((v + 0.04) / 0.18) * 140;
    function drawRet(i) {
      const pts = RET.map(([k, v]) => `${rx(k)},${ry(v)}`).join(' ');
      $('#retSvg').innerHTML = `
        <rect x="20" y="${ry(0.03)}" width="290" height="${ry(-0.03) - ry(0.03)}" fill="rgba(18,122,115,.16)"/>
        <line x1="20" x2="310" y1="${ry(0)}" y2="${ry(0)}" stroke="#1d2a5b" stroke-dasharray="3 3"/>
        <text x="24" y="${ry(-0.03) - 5}" class="lbl sm" fill="#127a73">±0.03 · no real difference</text>
        <polyline points="${pts}" fill="none" stroke="#2f5aa8" stroke-width="3"/>
        ${RET.map(([k, v], j) => `<circle cx="${rx(k)}" cy="${ry(v)}" r="${j === i ? 11 : 6}" fill="${j === i ? '#e8479b' : '#2f5aa8'}" stroke="#fbf6ea" stroke-width="3"/>
          <text x="${rx(k)}" y="${ry(v) - 16}" text-anchor="middle" class="lbl" fill="${j === i ? '#e8479b' : '#1d2a5b'}">+${v.toFixed(3)}</text>
          <text x="${rx(k)}" y="206" text-anchor="middle" class="lbl" fill="#56608a">${k}% kept</text>`).join('')}`;
      gsap.from('#retSvg circle:nth-of-type(' + (i + 1) + ')', { scale: 0, transformOrigin: 'center', duration: 0.5, ease: 'back.out(3)' });
    }
    $$('#retSeg button').forEach((b) => b.addEventListener('click', () => { $$('#retSeg button').forEach((x) => x.classList.toggle('on', x === b)); drawRet(+b.dataset.i); }));
    drawRet(0);

    /* 04: the made-up names get circled */
    ScrollTrigger.create({ trigger: '#xDiary', start: 'top 70%', once: true, onEnter: () => $('#xDiary').classList.add('on') });
    $('#xDiva').addEventListener('click', () => { location.hash = '#bear-whip'; });

    /* 05 */
    $('#xRoll').addEventListener('click', () => { window.TD.setView('story'); $('#dieFab').click(); });

    requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  window.TDExplain = { mount };
})();
