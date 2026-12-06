/* "How it works": scroll-driven, tappable explainer of the project. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  let mounted = false;

  // tokenized with the GPT-2 BPE (the models' tokenizer); rare = outside the 10,000 most common TinyStories tokens
  const SENTENCES = [
    { label: 'Lily', toks: [['Once', 7454], [' upon', 2402], [' a', 257], [' time', 640], [',', 11], [' there', 612], [' was', 373], [' a', 257], [' little', 1310], [' girl', 2576], [' named', 3706], [' Lily', 20037], ['.', 13]] },
    { label: 'Dragon', toks: [['The', 464], [' dragon', 10441], [' was', 373], [' ferocious', 40831, 1], [' and', 290], [' magnificent', 25023], ['.', 13]] },
    { label: 'Long words', toks: [['Token', 30642, 1], ['ization', 1634, 1], [' splits', 30778], [' unbelievably', 48943, 1], [' long', 890], [' words', 2456], ['.', 13]] },
  ];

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

  const HTML = `
  <section class="x-sec x-hero" id="x-hero">
    <div class="dotball a"></div><div class="dotball b"></div><div class="dotball c"></div>
    <p class="x-k">ECE 661 · Group 7 · the 60-second version</p>
    <h1 class="x-h mis"><span>How does</span><span class="pk">a tiny</span><span>model</span><span class="tl">write?</span></h1>
    <p class="x-p">Our models are about <b>20 million</b> numbers trained on children’s stories. Here is how they write, and what we found when we tried to make their job easier.</p>
    <div class="x-scroll"><i></i>scroll</div>
  </section>

  <section class="x-sec" id="x-tok">
    <p class="x-k">Step 1</p>
    <h2 class="x-h">Words become <span class="pk">tokens</span></h2>
    <p class="x-p">A model can’t read letters. Text is chopped into common pieces called <b>tokens</b>, and each piece is swapped for its ID number. The vocabulary has <b>50,257</b> of them.</p>
    <div class="x-card">
      <div class="x-seg" id="tkSeg">${SENTENCES.map((s, i) => `<button data-i="${i}" class="${i ? '' : 'on'}">${s.label}</button>`).join('')}</div>
      <div class="tk-sentence" id="tkOut"></div>
      <p class="x-note">Yellow = a <b>rare</b> token: outside the 10,000 most common in TinyStories. Remember these; they matter later.</p>
    </div>
  </section>

  <section class="x-sec" id="x-next">
    <p class="x-k">Step 2</p>
    <h2 class="x-h">Guess the <span class="bl">next</span> one. Repeat.</h2>
    <p class="x-p">Given everything so far, the model scores every possible next token. Then a token is <b>drawn at random</b> in proportion to the scores, added to the text, and the whole thing runs again.</p>
    <div class="x-card">
      <p class="nt-prompt" id="ntPrompt"></p>
      <div class="nt-bars" id="ntBars"></div>
      <div class="nt-ctrl">
        <label>Temperature <span id="ntT">1.0</span><input type="range" id="ntTemp" min="0.2" max="2" step="0.1" value="1"></label>
        <button class="x-btn pk" id="ntRoll" type="button">🎲 Roll a token</button>
      </div>
      <p class="x-note">Low temperature: the top choice almost always wins (safe, repetitive). High: long shots get a chance (creative, chaotic). Our stories used 1.0. Numbers here are illustrative.</p>
    </div>
  </section>

  <section class="x-sec" id="x-bet">
    <p class="x-k">Our question</p>
    <h2 class="x-h">What if we keep <span class="pk">only common</span> words?</h2>
    <p class="x-p">TinyStories works because the words are simple. So we pushed further: keep a story <b>only if every token is among the 5,598 most frequent</b>. Fewer words to learn: easier job?</p>
    <div class="vocab-wrap"><canvas id="vocab" width="251" height="201" aria-label="50,257 tokens; 5,598 kept"></canvas></div>
    <div class="vocab-legend"><span>each dot = 1 token, most common first</span><span id="vocabCount">50,257</span></div>
    <div class="x-card" style="margin-top:22px">
      <div class="big-num" id="keepNum">2.09M</div>
      <p class="x-p" style="margin-top:4px">stories → <b>1.06M survive the filter</b>. About half the library is gone.</p>
      <div class="books" id="books"></div>
    </div>
  </section>

  <section class="x-sec" id="x-fair">
    <p class="x-k">Fair fight</p>
    <h2 class="x-h">Three diets, <span class="tl">same</span> budget</h2>
    <p class="x-p">The filtered set is also <b>smaller</b>, so any loss could just be “less data”. We added a control: a <b>random</b> subset of the same size. Every model sees <b>1B training tokens</b> (5 seeds each, 65 runs in total).</p>
    <div class="sets">
      <div class="set full"><span class="tag">461M</span><h3>Full data</h3><p>every story</p><div class="meter"><i data-w="100"></i></div></div>
      <div class="set topk"><span class="tag">210M</span><h3>Top-K only</h3><p>only common-word stories</p><div class="meter"><i data-w="45.5"></i></div></div>
      <div class="set rand"><span class="tag">≈210M</span><h3>Matched random</h3><p>random stories, same size and length</p><div class="meter"><i data-w="45.5"></i></div></div>
    </div>
  </section>

  <section class="x-sec" id="x-res">
    <p class="x-k">Result 1 · grading on 21,990 unseen stories</p>
    <h2 class="x-h">Filtering <span class="pk">costs</span> coverage</h2>
    <div class="big-num" id="resNum">+0.000</div>
    <p class="x-p" style="margin-top:4px"><b>nats per token worse</b> than the same-size random set (5 seeds, ±0.004). A nat measures surprise: how unexpected the real next token was to the model. <b>Lower is better.</b></p>
    <div class="x-card">
      <div class="res-chart" id="resChart"></div>
      <p class="x-note">Shaded band = ±0.03, our “no practical difference” zone. On easy common-word text the filtered model is just as good. On text that contains a rare word it falls apart.</p>
    </div>
  </section>

  <section class="x-sec" id="x-bill">
    <p class="x-k">Where the loss comes from</p>
    <h2 class="x-h"><span class="pk">1.1%</span> of the words, <span class="bl">64%</span> of the bill</h2>
    <p class="x-p">Inside stories with a rare word, the rare tokens themselves are a sliver of what the model must predict, yet they carry most of the extra surprise.</p>
    <div class="receipt" id="receipt">
      <h4>THE BILL</h4>
      <div style="text-align:center;font-size:11px">rare-containing stories · per token</div>
      <div class="tokrow" id="tokrow"></div>
      <div class="ln"><span>common tokens (98.9%)</span><span>36%</span></div>
      <div class="ln hl"><span>rare tokens (1.1%)</span><span>64%</span></div>
      <div class="ln tot"><span>extra loss</span><span>+0.248</span></div>
      <div style="text-align:center;font-size:10.5px;margin-top:10px">an accounting, not a causal claim</div>
    </div>
    <svg class="donut" viewBox="0 0 200 200" id="donut" aria-label="64 percent of the penalty from 1.1 percent of tokens">
      <circle cx="100" cy="100" r="70" fill="none" stroke="#127a73" stroke-width="38"/>
      <circle id="donutArc" cx="100" cy="100" r="70" fill="none" stroke="#e8479b" stroke-width="38" stroke-dasharray="439.8" stroke-dashoffset="439.8" transform="rotate(-90 100 100)"/>
      <text x="100" y="112" text-anchor="middle" font-size="40" fill="#1d2a5b" id="donutTxt">0%</text>
    </svg>
  </section>

  <section class="x-sec" id="x-ret">
    <p class="x-k">Retention curve</p>
    <h2 class="x-h">Keep more, <span class="tl">lose less</span></h2>
    <p class="x-p">A gentler filter keeps more stories. Slide it: the penalty shrinks, but it only becomes negligible at 90% kept, and <b>no cutoff ever made the model better</b>.</p>
    <div class="x-card ret">
      <div class="x-seg" id="retSeg"><button data-i="0" class="on">50% kept</button><button data-i="1">75% kept</button><button data-i="2">90% kept</button></div>
      <svg viewBox="0 0 320 170" id="retSvg"></svg>
    </div>
  </section>

  <section class="x-sec" id="x-dw">
    <p class="x-k">Result 2 · what you hold fixed</p>
    <h2 class="x-h">Deep <span class="bl">or</span> wide?</h2>
    <p class="x-p">Same total budget: a tall thin model or a short wide one? Each is compared with our 8×256 reference. The answer flips depending on <b>which parameter count you hold equal</b>.</p>
    <div class="x-seg" id="dwSeg"><button data-m="tot" class="on">Match total params</button><button data-m="non">Match non-embedding</button></div>
    <div class="dw">
      <div class="dw-col deep"><h3>Deep</h3><small id="dwDeepShape">14 × 224</small><div class="stack" id="stDeep"></div><div class="verdict" id="vDeep"></div></div>
      <div class="dw-col wide"><h3>Wide</h3><small id="dwWideShape">4 × 304</small><div class="stack" id="stWide"></div><div class="verdict" id="vWide"></div></div>
    </div>
    <p class="x-note">Loss difference vs. the reference, nats/token (lower is better). Neither matching isolates depth on its own.</p>
  </section>

  <section class="x-sec" id="x-judge">
    <p class="x-k">Result 3 · who grades a story?</p>
    <h2 class="x-h">Where you <span class="pk">stop</span> changes the grade</h2>
    <p class="x-p">Two LLM judges grade each story (grammar, creativity, consistency, plot). For the paper’s test prompts, it matters <b>how much</b> of the model’s answer they get to read.</p>
    <div class="judges"><div class="judge"><span class="face">🧐</span>Judge A</div><div class="judge"><span class="face">🤓</span>Judge B</div><div class="judge"><span class="face">⚖️</span>Tie-break if they differ by &gt;2</div></div>
    <div class="moon">
      <div class="q"><span class="tag">cut short · success</span><br>“…sometimes it was <b>small and thin.</b>”</div>
      <div class="q bad"><span class="tag">full output · partial</span><br>“…small and thin. … <b>The moon was not round like the moon.</b>”</div>
    </div>
    <div class="funnel" id="funnel">
      <div><b data-n="22">0</b>paper’s printed text</div>
      <div><b data-n="14">0</b>ours, cut to that length</div>
      <div><b data-n="6">0</b>ours, full output</div>
    </div>
    <p class="x-note">Successes out of 24 paper prompts, released 33M model, first judging session. Same model, three different grades.</p>
  </section>

  <section class="x-sec x-end" id="x-so">
    <p class="x-k">So…</p>
    <h2 class="x-h">Four take<span class="pk">aways</span></h2>
    <div class="so">
      <div class="so-card"><small>Data</small><b>Keep coverage</b></div>
      <div class="so-card"><small>Architecture</small><b>What you hold fixed picks the winner</b></div>
      <div class="so-card"><small>Evaluation</small><b>Where you stop changes the grade</b></div>
      <div class="so-card"><small>Reproduction</small><b>No tested model is consistently coherent</b></div>
    </div>
    <button class="x-btn pk" id="xRoll" type="button" style="margin-top:34px">🎲 Read a story</button>
    <p class="team"><b>Jackel Li · Ruxin Xue · Yuhang Sun</b><br>ECE 661 Final Project · Duke Pratt School of Engineering<br>
      Based on Eldan &amp; Li (2023), TinyStories.<br><a href="https://github.com/mofan552/ece661-tinystories">github.com/mofan552/ece661-tinystories</a></p>
  </section>`;

  function softmax(c, T) {
    const m = Math.max(...c.map((x) => x[1] / T));
    const e = c.map((x) => Math.exp(x[1] / T - m));
    const s = e.reduce((a, b) => a + b, 0);
    return e.map((x) => x / s);
  }

  function mount() {
    if (mounted) { ScrollTrigger.refresh(); return; }
    mounted = true;
    $('#explainRoot').innerHTML = HTML;

    /* hero */
    gsap.from('#x-hero .x-h span', { yPercent: 100, opacity: 0, stagger: 0.09, duration: 0.8, ease: 'power4.out' });
    gsap.to('.dotball.a', { yPercent: 40, rotate: 30, ease: 'none', scrollTrigger: { trigger: '#x-hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.dotball.b', { yPercent: -50, xPercent: 20, ease: 'none', scrollTrigger: { trigger: '#x-hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.dotball.c', { yPercent: -90, ease: 'none', scrollTrigger: { trigger: '#x-hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* headings slide in */
    $$('#explainRoot .x-sec:not(.x-hero) .x-h').forEach((h) => gsap.from(h, { y: 50, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 88%' } }));

    /* step 1: tokens */
    const tkOut = $('#tkOut');
    function drawTokens(i) {
      tkOut.innerHTML = SENTENCES[i].toks.map(([t, id, r]) => `<span class="tk${r ? ' rare' : ''}">${t.replace(/ /g, '·')}<small>#${id}</small></span>`).join('');
      gsap.from($$('.tk', tkOut), { y: -30, rotate: () => gsap.utils.random(-25, 25), opacity: 0, scale: 0.4, stagger: 0.06, duration: 0.6, ease: 'back.out(2.2)' });
    }
    $$('#tkSeg button').forEach((b) => b.addEventListener('click', () => {
      $$('#tkSeg button').forEach((x) => x.classList.toggle('on', x === b));
      drawTokens(+b.dataset.i);
    }));
    ScrollTrigger.create({ trigger: '#x-tok .x-card', start: 'top 80%', once: true, onEnter: () => drawTokens(0) });

    /* step 2: next token */
    let step = 0, words = [];
    const base = 'Once upon a time, there was a little';
    function drawNext() {
      const T = +$('#ntTemp').value;
      $('#ntT').textContent = T.toFixed(1);
      const node = nodeAt(step, words);
      const p = softmax(node.cands, T);
      $('#ntPrompt').innerHTML = `${base}${words.map((w) => `<span class="added">${w === '.' ? '' : ' '}${w}</span>`).join('')} <span class="blank"></span>`;
      $('#ntBars').innerHTML = node.cands.map(([w], i) => `<div class="nt-row" data-i="${i}"><span>${w}</span><div><div class="b" style="width:${(p[i] * 100).toFixed(1)}%"></div></div><span class="pc">${(p[i] * 100).toFixed(1)}%</span></div>`).join('');
      return p;
    }
    $('#ntTemp').addEventListener('input', drawNext);
    $('#ntRoll').addEventListener('click', () => {
      if (step >= TREE.length) { step = 0; words = []; drawNext(); $('#ntRoll').textContent = '🎲 Roll a token'; return; }
      const p = drawNext();
      let r = Math.random(), k = 0;
      while (k < p.length - 1 && (r -= p[k]) > 0) k++;
      const rows = $$('.nt-row');
      const tl = gsap.timeline();
      for (let j = 0; j < 9; j++) tl.call(() => { rows.forEach((x) => x.classList.remove('pick')); rows[(k + 9 - j + rows.length * 3) % rows.length].classList.add('pick'); }, null, j * (0.05 + j * 0.012));
      tl.call(() => {
        rows.forEach((x) => x.classList.remove('pick')); rows[k].classList.add('pick');
        setTimeout(() => {
          words.push(nodeAt(step, words).cands[k][0]);
          step++;
          if (step < TREE.length) drawNext();
          else {
            $('#ntPrompt').innerHTML = `${base}${words.map((w) => `<span class="added">${w === '.' ? '' : ' '}${w}</span>`).join('')}…`;
            $('#ntBars').innerHTML = '<p class="x-note" style="font-size:13px">A real story repeats this up to <b>400</b> times, until the model rolls its own “the end” token.</p>';
            $('#ntRoll').textContent = '↺ Start over';
          }
        }, 450);
      });
    });
    drawNext();

    /* step 3: vocabulary canvas + books */
    const cv = $('#vocab'), ctx = cv.getContext('2d'), N = 50257, K = 5598;
    const img = ctx.createImageData(cv.width, cv.height);
    function paintVocab(p) {
      const d = img.data;
      for (let i = 0; i < cv.width * cv.height; i++) {
        const o = i * 4;
        if (i >= N) { d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = 255; continue; }
        const keep = i < K;
        const pink = [232, 71, 155], blue = [47, 90, 168], gray = [226, 222, 212];
        const c = keep ? pink : blue.map((v, j) => Math.round(v + (gray[j] - v) * p));
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      $('#vocabCount').textContent = Math.round(N - (N - K) * p).toLocaleString() + ' allowed';
    }
    paintVocab(0);
    ScrollTrigger.create({ trigger: '.vocab-wrap', start: 'top 75%', end: 'bottom 35%', scrub: true, onUpdate: (st) => paintVocab(st.progress) });
    $('#books').innerHTML = '<i></i>'.repeat(50);
    const books = $$('#books i'), order = books.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 25);
    ScrollTrigger.create({
      trigger: '#books', start: 'top 80%', once: true,
      onEnter: () => {
        order.forEach((i, j) => setTimeout(() => books[i].classList.add('gone'), 60 * j));
        const o = { v: 2.09 };
        gsap.to(o, { v: 1.06, duration: 1.6, ease: 'power2.inOut', onUpdate: () => { $('#keepNum').textContent = o.v.toFixed(2) + 'M'; } });
      },
    });

    /* step 4: meters */
    $$('.set .meter i').forEach((m, i) => gsap.to(m, { width: m.dataset.w + '%', duration: 1.3, delay: i * 0.15, ease: 'power3.out', scrollTrigger: { trigger: '.sets', start: 'top 80%' } }));
    gsap.from('.set', { x: (i) => (i % 2 ? 60 : -60), opacity: 0, stagger: 0.12, duration: 0.7, scrollTrigger: { trigger: '.sets', start: 'top 85%' } });

    /* result 1 chart */
    const RES = [['Common-only', -0.008, 'neg'], ['Rare-containing', 0.248, 'hot'], ['All targets', 0.127, ''], ['Random vs full', 0.009, 'neg']];
    const lo = -0.04, hi = 0.37, X = (v) => ((v - lo) / (hi - lo)) * 100;
    $('#resChart').innerHTML = RES.map(([n, v, c]) => `<div class="res-row"><span>${n}</span><div class="res-track">
      <div class="res-band" style="left:${X(-0.03)}%;width:${X(0.03) - X(-0.03)}%"></div><div class="res-zero" style="left:${X(0)}%"></div>
      <div class="res-bar ${c}" data-v="${v}" style="left:${X(Math.min(0, v))}%;width:0"></div>
      <span class="res-val" style="left:calc(${X(Math.max(0, v))}% + 6px)">${v > 0 ? '+' : ''}${v.toFixed(3)}</span></div></div>`).join('');
    ScrollTrigger.create({
      trigger: '#resChart', start: 'top 80%', once: true,
      onEnter: () => $$('.res-bar').forEach((b, i) => gsap.to(b, { width: `${Math.abs(X(+b.dataset.v) - X(0))}%`, duration: 1.1, delay: i * 0.18, ease: 'power3.out' })),
    });
    const rn = { v: 0 };
    gsap.to(rn, { v: 0.127, ease: 'none', scrollTrigger: { trigger: '#resNum', start: 'top 90%', end: 'top 45%', scrub: 0.5 }, onUpdate: () => { $('#resNum').textContent = '+' + rn.v.toFixed(3); } });

    /* bill: receipt prints, donut fills */
    $('#tokrow').innerHTML = Array.from({ length: 90 }, (_, i) => `<i class="${i === 61 ? 'r' : ''}"></i>`).join('');
    gsap.fromTo('#receipt', { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', ease: 'none', scrollTrigger: { trigger: '#receipt', start: 'top 85%', end: 'bottom 70%', scrub: true } });
    const dn = { v: 0 };
    gsap.to(dn, {
      v: 64, ease: 'none', scrollTrigger: { trigger: '#donut', start: 'top 85%', end: 'bottom 70%', scrub: true },
      onUpdate: () => { $('#donutArc').setAttribute('stroke-dashoffset', 439.8 * (1 - dn.v / 100)); $('#donutTxt').textContent = Math.round(dn.v) + '%'; },
    });

    /* retention */
    const RET = [[50, 0.127], [75, 0.037], [90, 0.008]];
    const rx = (k) => 30 + ((k - 45) / 50) * 270, ry = (v) => 140 - ((v + 0.04) / 0.18) * 125;
    function drawRet(i) {
      const pts = RET.map(([k, v]) => `${rx(k)},${ry(v)}`).join(' ');
      $('#retSvg').innerHTML = `
        <rect x="20" y="${ry(0.03)}" width="290" height="${ry(-0.03) - ry(0.03)}" fill="rgba(18,122,115,.16)"/>
        <line x1="20" x2="310" y1="${ry(0)}" y2="${ry(0)}" stroke="#1d2a5b" stroke-dasharray="3 3"/>
        <text x="306" y="${ry(0.03) - 4}" text-anchor="end" class="lbl" fill="#127a73">±0.03 no real difference</text>
        <polyline points="${pts}" fill="none" stroke="#2f5aa8" stroke-width="3"/>
        ${RET.map(([k, v], j) => `<circle cx="${rx(k)}" cy="${ry(v)}" r="${j === i ? 11 : 6}" fill="${j === i ? '#e8479b' : '#2f5aa8'}" stroke="#fbf6ea" stroke-width="3"/>
          <text x="${rx(k)}" y="${ry(v) - 16}" text-anchor="middle" class="lbl" fill="${j === i ? '#e8479b' : '#1d2a5b'}">+${v.toFixed(3)}</text>
          <text x="${rx(k)}" y="164" text-anchor="middle" class="lbl" fill="#56608a">${k}% kept</text>`).join('')}`;
      gsap.from('#retSvg circle:nth-of-type(' + (i + 1) + ')', { scale: 0, transformOrigin: 'center', duration: 0.5, ease: 'back.out(3)' });
    }
    $$('#retSeg button').forEach((b) => b.addEventListener('click', () => { $$('#retSeg button').forEach((x) => x.classList.toggle('on', x === b)); drawRet(+b.dataset.i); }));
    drawRet(0);

    /* deep vs wide */
    const DW = {
      tot: { deep: ['14 × 224', 14, 224, -0.014, 'equivalent', 'eq'], wide: ['4 × 304', 4, 304, 0.041, 'worse', 'worse'] },
      non: { deep: ['14 × 192', 14, 192, 0.065, 'worse', 'worse'], wide: ['4 × 368', 4, 368, -0.033, 'unresolved', 'unres'] },
    };
    function drawDW(mode) {
      ['deep', 'wide'].forEach((side) => {
        const [shape, L, W, v, word, cls] = DW[mode][side];
        const st = $(side === 'deep' ? '#stDeep' : '#stWide');
        st.innerHTML = Array.from({ length: L }, () => `<i style="width:${(W / 368) * 100}%"></i>`).join('');
        gsap.from($$('i', st), { scaleX: 0, opacity: 0, stagger: 0.04, duration: 0.4, ease: 'back.out(2)' });
        $(side === 'deep' ? '#dwDeepShape' : '#dwWideShape').textContent = shape;
        const vEl = $(side === 'deep' ? '#vDeep' : '#vWide');
        vEl.className = 'verdict ' + cls;
        vEl.innerHTML = `<b>${v > 0 ? '+' : ''}${v.toFixed(3)}</b>${word}`;
        gsap.from(vEl, { scale: 0.6, opacity: 0, duration: 0.45, ease: 'back.out(2.5)' });
      });
    }
    $$('#dwSeg button').forEach((b) => b.addEventListener('click', () => { $$('#dwSeg button').forEach((x) => x.classList.toggle('on', x === b)); drawDW(b.dataset.m); }));
    ScrollTrigger.create({ trigger: '.dw', start: 'top 80%', once: true, onEnter: () => drawDW('tot') });

    /* judges */
    gsap.from('.judge', { y: 30, opacity: 0, rotate: (i) => (i - 1) * 8, stagger: 0.12, duration: 0.6, ease: 'back.out(2)', scrollTrigger: { trigger: '.judges', start: 'top 85%' } });
    gsap.from('.moon .q', { x: (i) => (i ? 60 : -60), opacity: 0, stagger: 0.2, duration: 0.7, scrollTrigger: { trigger: '.moon', start: 'top 85%' } });
    ScrollTrigger.create({
      trigger: '#funnel', start: 'top 85%', once: true,
      onEnter: () => $$('#funnel b').forEach((b, i) => { const o = { v: 0 }; gsap.to(o, { v: +b.dataset.n, duration: 1.2, delay: i * 0.25, ease: 'power2.out', onUpdate: () => { b.textContent = Math.round(o.v); } }); }),
    });

    /* takeaways */
    gsap.from('.so-card', { rotateX: -80, opacity: 0, stagger: 0.15, duration: 0.8, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.so', start: 'top 85%' } });
    $('#xRoll').addEventListener('click', (e) => { window.TD.setView('story'); $('#dieFab').click(); });

    requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  window.TDExplain = { mount };
})();
