/* AutomataLab — app.js
   Views, routing, state and persistence (vanilla JS, no frameworks). */
(function () {
  'use strict';
  const AL = window.AL;

  /* ============================ utilities ============================ */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const show = ch => (ch === ' ' ? '␣' : ch);

  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    build: '<circle cx="5.5" cy="12" r="2.5"/><circle cx="18.5" cy="5.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/><path d="M8 11l8.2-4.2M8 13l8.2 4.2"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    step: '<path d="M5 5v14M9.5 5.5l9 6.5-9 6.5z"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h7V3M8 21v-7h8v7"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v5M12 17.5v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    wand: '<path d="M5 19 17 7M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 13l.7 1.3L21 15l-1.3.7L19 17l-.7-1.3L17 15l1.3-.7z"/>',
    layout: '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M11 7l-5 9M13 7l5 9M7.2 18h9.6"/>',
    flask: '<path d="M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/>'
  };
  const icon = (n, cls) => `<svg class="icon ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  /* ============================ storage / state ============================ */
  const KEY = { cur: 'automatalab.current.v1', saved: 'automatalab.saved.v1', stats: 'automatalab.stats.v1' };
  const read = (k, f) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } };

  const S = {
    auto: read(KEY.cur, null),
    saved: read(KEY.saved, []),
    stats: Object.assign({ strings: 0, accepted: 0, rejected: 0, quizBest: null, quizRuns: 0, lessons: [], examples: [] }, read(KEY.stats, {}))
  };
  if (!S.auto || !Array.isArray(S.auto.states) || !AL.sanitize(S.auto)) S.auto = AL.exampleAutomaton('even-ones');
  if (!Array.isArray(S.saved)) S.saved = [];

  let persistTimer;
  function persist() { clearTimeout(persistTimer); persistTimer = setTimeout(() => write(KEY.cur, S.auto), 120); }
  const saveStats = () => write(KEY.stats, S.stats);

  function loadAutomaton(a) {
    S.auto = AL.clone(a);
    write(KEY.cur, S.auto);
    updateSide();
  }

  function saveCurrent() {
    const A = S.auto;
    let item = S.saved.find(x => x.id === A.savedId);
    if (!item) { A.savedId = AL.uid(); item = { id: A.savedId }; S.saved.push(item); }
    item.name = A.name;
    item.savedAt = Date.now();
    item.auto = AL.clone(A);
    write(KEY.saved, S.saved);
    write(KEY.cur, A);
    toast(`Saved “${A.name}” to this browser.`, 'success');
  }

  function toast(msg, type) {
    const t = document.createElement('div');
    t.className = 'toast ' + (type || 'info');
    t.textContent = msg;
    $('#toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), 3200);
    setTimeout(() => t.remove(), 3700);
  }

  function updateSide() {
    const a = S.auto, v = AL.validate(a);
    const n = v.errors.length;
    $('#sideCurrent').innerHTML =
      `<div class="side-label">Current automaton</div>
       <div class="side-name">${esc(a.name)}</div>
       <div class="side-meta">${a.states.length} state${a.states.length === 1 ? '' : 's'} · Σ = {${esc(a.alphabet.join(', '))}}</div>
       <span class="chip ${v.ok ? 'ok' : 'bad'}">${v.ok ? 'Valid DFA' : n + ' issue' + (n === 1 ? '' : 's')}</span>`;
  }

  /* ============================ router ============================ */
  let cleanups = [];
  const onLeave = fn => cleanups.push(fn);
  const TITLES = { dashboard: 'Dashboard', builder: 'Automaton Builder', simulator: 'String Simulator', examples: 'Examples', learn: 'Learning Center' };
  const VIEWS = {};

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, '');
    const i = raw.indexOf('?');
    const name = (i < 0 ? raw : raw.slice(0, i)) || 'dashboard';
    return { name, params: new URLSearchParams(i < 0 ? '' : raw.slice(i + 1)) };
  }

  function router() {
    cleanups.forEach(f => { try { f(); } catch (e) { /* ignore */ } });
    cleanups = [];
    const { name, params } = parseHash();
    const key = VIEWS[name] ? name : 'dashboard';
    const view = $('#view');
    view.innerHTML = '';
    view.classList.remove('fade-in');
    void view.offsetWidth;
    view.classList.add('fade-in');
    $$('.nav a').forEach(a => a.classList.toggle('active', a.dataset.route === key));
    $('#topTitle').textContent = TITLES[key];
    document.body.classList.remove('nav-open');
    window.scrollTo(0, 0);
    VIEWS[key](view, params);
    updateSide();
  }

  /* ============================ DASHBOARD ============================ */
  VIEWS.dashboard = function (root) {
    const st = S.stats;
    const total = st.accepted + st.rejected;
    const tiles = [
      ['Automata saved', S.saved.length, 'in this browser'],
      ['Strings tested', st.strings, 'in the simulator'],
      ['Acceptance rate', total ? Math.round((st.accepted / total) * 100) + '%' : '—', total ? `${st.accepted} accepted · ${st.rejected} rejected` : 'run a simulation'],
      ['Lessons read', `${st.lessons.length}/${AL.lessons.length}`, 'Learning Center', st.lessons.length / AL.lessons.length],
      ['Best quiz score', st.quizBest == null ? '—' : st.quizBest + '%', st.quizRuns ? st.quizRuns + ' attempt' + (st.quizRuns > 1 ? 's' : '') : 'not taken yet'],
      ['Examples explored', `${st.examples.length}/${AL.examples.length}`, 'prebuilt DFAs', st.examples.length / AL.examples.length]
    ];
    const recent = S.saved.slice().sort((a, b) => b.savedAt - a.savedAt).slice(0, 6);

    root.innerHTML = `
    <section class="hero glass">
      <div class="hero-text">
        <span class="eyebrow">Theory of Computation · CCS3402</span>
        <h1>Welcome to <span class="grad">AutomataLab</span></h1>
        <p class="lead">Explore. Visualize. Understand Computation.</p>
        <p class="muted">A <strong>finite automaton</strong> is the simplest model of a computer: a handful of states, a start state, and rules that say how each input symbol moves the machine from one state to the next. After the last symbol, the state it stops in decides whether the string is <span class="ok">accepted</span> or <span class="bad">rejected</span>. Build one, watch it think, and see why it works.</p>
        <div class="btn-row">
          <a class="btn primary lg" href="#/builder?new=1">${icon('plus')} Create New Automaton</a>
          <a class="btn lg" href="#/examples">${icon('grid')} Explore Examples</a>
        </div>
      </div>
      <div class="hero-visual">
        <div class="hero-canvas" id="heroCanvas"></div>
        <div class="hero-caption">Live demo · even number of 1s · input <code id="heroWord"></code></div>
      </div>
    </section>

    <section class="stats-grid">
      ${tiles.map(t => `<div class="stat glass"><div class="stat-label">${t[0]}</div><div class="stat-value">${t[1]}</div><div class="stat-sub">${t[2]}</div>${t[3] != null ? `<div class="bar"><i style="width:${Math.round(t[3] * 100)}%"></i></div>` : ''}</div>`).join('')}
    </section>

    <h2 class="section-title">What you can do</h2>
    <section class="feature-grid">
      <a class="feature glass" href="#/builder?new=1"><span class="f-num">01</span><span class="f-ico">${icon('build')}</span><h3>Create Your DFA</h3><p>Add states, define the alphabet, pick start and accepting states, and fill in the transition table with live validation.</p><span class="f-go">Open builder ${icon('arrow')}</span></a>
      <a class="feature glass" href="#/builder"><span class="f-num">02</span><span class="f-ico">${icon('eye')}</span><h3>Visualize Automata</h3><p>Every change redraws an interactive SVG diagram. Drag states, zoom, pan, and see self-loops and double circles.</p><span class="f-go">See the diagram ${icon('arrow')}</span></a>
      <a class="feature glass" href="#/simulator"><span class="f-num">03</span><span class="f-ico">${icon('play')}</span><h3>Test Your Strings</h3><p>Run any input step by step, pause, change the speed, and read exactly why a string was accepted or rejected.</p><span class="f-go">Open simulator ${icon('arrow')}</span></a>
      <a class="feature glass" href="#/examples"><span class="f-num">04</span><span class="f-ico">${icon('book')}</span><h3>Learn Through Examples</h3><p>Study ready-made DFAs — parity, suffixes, prefixes, divisibility by 3 — then load them straight into the simulator.</p><span class="f-go">Browse examples ${icon('arrow')}</span></a>
    </section>

    <h2 class="section-title">Recently created automata</h2>
    <section class="recent-grid" id="recent">
      ${recent.length ? recent.map(r => `
        <div class="recent glass">
          <div class="recent-thumb" data-thumb="${r.id}"></div>
          <div class="recent-body">
            <h4>${esc(r.name)}</h4>
            <p>${r.auto.states.length} states · Σ = {${esc(r.auto.alphabet.join(', '))}} · ${new Date(r.savedAt).toLocaleDateString()}</p>
            <div class="btn-row"><button class="btn sm primary" data-open="${r.id}">Open</button><button class="btn sm ghost danger" data-del="${r.id}" title="Delete saved automaton">${icon('trash')}</button></div>
          </div>
        </div>`).join('') : `
        <div class="empty-card glass">
          <p><strong>Nothing saved yet.</strong> Build an automaton and press <em>Save</em> in the builder, and it will appear here.</p>
          <div class="btn-row"><a class="btn primary" href="#/builder?new=1">Build your first DFA</a><a class="btn" href="#/examples">Try an example</a></div>
        </div>`}
    </section>`;

    /* hero demo (even number of ones) */
    const ex = AL.exampleAutomaton('even-ones');
    const hc = new AL.AutomatonCanvas($('#heroCanvas', root), { getAuto: () => ex, interactive: false });
    let alive = true;
    onLeave(() => { alive = false; hc.destroy(); });
    const setWord = (w, n) => { const el = $('#heroWord'); if (el) el.innerHTML = [...w].map((c, i) => `<span class="${i < n ? 'done' : ''}">${c}</span>`).join(''); };
    (async () => {
      const words = ['1011', '0110', '11101'];
      let i = 0;
      await sleep(500);
      while (alive) {
        const w = words[i++ % words.length];
        let cur = ex.initial;
        setWord(w, 0);
        hc.setHL({ current: cur, status: null, edge: null });
        await sleep(900);
        for (let n = 0; n < w.length; n++) {
          if (!alive) return;
          const to = AL.delta(ex, cur, w[n]);
          hc.setReading(w[n]);
          await hc.animateTransition(cur, to, 700);
          if (!alive) return;
          cur = to;
          setWord(w, n + 1);
          hc.setHL({ current: cur, edge: null });
          await sleep(350);
        }
        hc.setReading(null);
        hc.setHL({ current: cur, status: ex.accepting.includes(cur) ? 'accept' : 'reject' });
        await sleep(1800);
      }
    })();

    /* thumbnails */
    recent.forEach(r => {
      const host = $(`[data-thumb="${r.id}"]`, root);
      if (!host) return;
      const c = new AL.AutomatonCanvas(host, { getAuto: () => r.auto, interactive: false });
      onLeave(() => c.destroy());
    });

    $('#recent', root).addEventListener('click', e => {
      const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]');
      if (o) {
        const item = S.saved.find(x => x.id === o.dataset.open);
        if (item) { loadAutomaton(item.auto); location.hash = '#/builder'; }
      } else if (d) {
        S.saved = S.saved.filter(x => x.id !== d.dataset.del);
        write(KEY.saved, S.saved);
        router();
      }
    });
  };

  /* ============================ BUILDER ============================ */
  VIEWS.builder = function (root, params) {
    if (params.get('new')) {
      const a = AL.blank();
      const id = AL.uid();
      a.alphabet = ['0', '1'];
      a.states.push({ id, name: 'q0', x: 200, y: 230 });
      a.initial = id;
      S.auto = a;
      write(KEY.cur, a);
      history.replaceState(null, '', '#/builder');
    }
    const addForm = { from: null, sym: null, to: null };

    root.innerHTML = `
    <div class="page-head">
      <div><h2>Automaton Builder</h2><p>Define Q, Σ, δ, q₀ and F — the diagram and validation update as you type.</p></div>
      <div class="btn-row">
        <button class="btn" id="bNew">${icon('plus')} New</button>
        <button class="btn" id="bSave">${icon('save')} Save</button>
        <button class="btn ghost" id="bExport">${icon('download')} Export</button>
        <button class="btn ghost" id="bImport">${icon('upload')} Import</button>
        <input type="file" id="bFile" accept="application/json,.json" hidden>
        <a class="btn primary" href="#/simulator">${icon('play')} Test strings</a>
      </div>
    </div>
    <div class="builder-grid">
      <div class="stack">
        <section class="card">
          <h3>Details</h3>
          <label class="field"><span>Name</span><input id="aName" maxlength="60" value="${esc(S.auto.name)}"></label>
          <label class="field"><span>Description <em>(optional)</em></span><input id="aDesc" maxlength="200" placeholder="e.g. Accepts strings with an even number of 1s" value="${esc(S.auto.description || '')}"></label>
        </section>
        <section class="card">
          <div class="card-head"><h3>States <span class="sub">Q</span></h3><button class="btn sm primary" id="addState">${icon('plus')} Add state</button></div>
          <div id="stateList"></div>
        </section>
        <section class="card">
          <h3>Alphabet <span class="sub">Σ</span></h3>
          <div class="chips" id="alphaChips"></div>
          <form id="alphaForm" class="inline-form"><input id="alphaInput" placeholder="Add symbols: 0 1  or  a, b, c" maxlength="20" autocomplete="off"><button class="btn sm">Add</button></form>
          <div class="preset-row"><span>Presets</span><button class="btn xs ghost" data-preset="01">{0, 1}</button><button class="btn xs ghost" data-preset="ab">{a, b}</button><button class="btn xs ghost" data-preset="abc">{a, b, c}</button></div>
        </section>
        <section class="card">
          <div class="card-head"><h3>Transitions <span class="sub">δ</span></h3></div>
          <div class="table-wrap"><table class="tbl edit" id="transTable"></table></div>
        </section>
      </div>
      <div class="stack sticky">
        <section class="card canvas-card">
          <div class="card-head"><h3>Live diagram</h3><button class="btn sm ghost" id="autoLayout">${icon('layout')} Auto-layout</button></div>
          <div class="canvas-box" id="bCanvas"></div>
          <p class="tip">Tip: double-click empty space to add a state at that spot.</p>
        </section>
        <section class="card" id="validCard"></section>
      </div>
    </div>`;

    const A = () => S.auto;
    const touch = () => { S.auto.exampleId = null; };
    const stateName = id => AL.nameOf(S.auto, id);

    const canvas = new AL.AutomatonCanvas($('#bCanvas', root), {
      getAuto: () => S.auto,
      onChange: () => persist(),
      onBackgroundDblClick: pt => addState(pt)
    });
    onLeave(() => canvas.destroy());

    /* ---- renderers ---- */
    function renderStates() {
      const a = A();
      $('#stateList').innerHTML = a.states.length
        ? `<div class="state-head"><span>Name</span><span>Start</span><span>Accept</span><span></span></div>` +
          a.states.map(s => `
          <div class="state-row" data-id="${s.id}">
            <input class="name-input" value="${esc(s.name)}" maxlength="12" aria-label="State name" spellcheck="false">
            <label class="radio" title="Initial state"><input type="radio" name="init" ${a.initial === s.id ? 'checked' : ''}><span></span></label>
            <label class="check" title="Accepting state"><input type="checkbox" ${a.accepting.includes(s.id) ? 'checked' : ''}><span></span></label>
            <button class="icon-btn danger" data-del title="Delete state">${icon('trash')}</button>
          </div>`).join('')
        : '<p class="empty">No states yet. Press “Add state” to create q0.</p>';
    }

    function markNames() {
      const a = A();
      const counts = {};
      a.states.forEach(s => { counts[s.name] = (counts[s.name] || 0) + 1; });
      $$('#stateList .state-row').forEach(row => {
        const s = a.states.find(x => x.id === row.dataset.id);
        $('.name-input', row).classList.toggle('invalid', !s || !s.name || counts[s.name] > 1);
      });
    }

    function renderAlpha() {
      const a = A();
      $('#alphaChips').innerHTML = a.alphabet.length
        ? a.alphabet.map(c => `<span class="chip sym">${esc(c)}<button data-rm="${esc(c)}" aria-label="Remove symbol ${esc(c)}">×</button></span>`).join('')
        : '<span class="empty">No symbols yet.</span>';
    }

    function renderTrans() {
      const a = A();
      if (!a.states.some(s => s.id === addForm.from)) addForm.from = a.states[0] ? a.states[0].id : null;
      if (!a.states.some(s => s.id === addForm.to)) addForm.to = a.states[0] ? a.states[0].id : null;
      if (!a.alphabet.includes(addForm.sym)) addForm.sym = a.alphabet[0] || null;

      const stOpts = sel => a.states.map(s => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name || '∅')}</option>`).join('');
      const syOpts = sel => a.alphabet.map(c => `<option value="${esc(c)}" ${c === sel ? 'selected' : ''}>${esc(c)}</option>`).join('');

      const count = {};
      a.transitions.forEach(t => { const k = t.from + '\u0000' + t.symbol; count[k] = (count[k] || 0) + 1; });

      const rows = a.transitions.map((t, i) => `
        <tr data-i="${i}" class="${count[t.from + '\u0000' + t.symbol] > 1 ? 'bad' : ''}">
          <td><select data-f="from" aria-label="Current state">${stOpts(t.from)}</select></td>
          <td><select data-f="symbol" aria-label="Input symbol">${syOpts(t.symbol)}</select></td>
          <td><select data-f="to" aria-label="Next state">${stOpts(t.to)}</select></td>
          <td><button class="icon-btn danger" data-del title="Delete transition">${icon('trash')}</button></td>
        </tr>`).join('');

      const can = a.states.length && a.alphabet.length;
      $('#transTable').innerHTML = `
        <thead><tr><th>Current State</th><th>Input</th><th>Next State</th><th></th></tr></thead>
        <tbody>${rows || `<tr><td colspan="4" class="empty-cell">No transitions yet. Add one below.</td></tr>`}</tbody>
        <tfoot><tr class="add-row">
          <td><select id="tfFrom" ${can ? '' : 'disabled'}>${stOpts(addForm.from)}</select></td>
          <td><select id="tfSym" ${can ? '' : 'disabled'}>${syOpts(addForm.sym)}</select></td>
          <td><select id="tfTo" ${can ? '' : 'disabled'}>${stOpts(addForm.to)}</select></td>
          <td><button class="btn sm primary" id="tfAdd" ${can ? '' : 'disabled'}>Add</button></td>
        </tr></tfoot>`;
    }

    function renderValid() {
      const a = A(), v = AL.validate(a);
      const nm = id => AL.nameOf(a, id);
      const label = v.ok ? 'Valid DFA' : `${v.errors.length} error${v.errors.length > 1 ? 's' : ''}`;
      const Q = a.states.map(s => s.name || '∅').join(', ');
      const F = a.accepting.map(nm).join(', ');
      $('#validCard').innerHTML = `
        <div class="card-head"><h3>Validation</h3><span class="chip ${v.ok ? 'ok' : 'bad'}">${label}</span></div>
        ${v.issues.length ? `<ul class="issues">${v.issues.map(i => `<li class="${i.level}"><span class="ico">${icon(i.level === 'error' ? 'alert' : 'info')}</span><span>${esc(i.msg)}</span></li>`).join('')}</ul>` : `<div class="valid-box">${icon('check')}<span>Well-formed: every state has exactly one transition for every symbol.</span></div>`}
        ${v.onlyMissing ? `<button class="btn sm" id="vComplete">${icon('wand')} Complete with a trap state</button>` : ''}
        <div class="formal"><div class="formal-title">Formal definition</div>
          <div>M = (Q, Σ, δ, q<sub>0</sub>, F)</div>
          <div>Q = {${esc(Q)}}</div>
          <div>Σ = {${esc(a.alphabet.join(', '))}}</div>
          <div>q<sub>0</sub> = ${a.initial ? esc(nm(a.initial)) : '—'}</div>
          <div>F = {${esc(F)}}</div>
          <div>δ: ${a.transitions.length} of ${a.states.length * a.alphabet.length} transitions defined</div>
        </div>`;
    }

    function refresh(o) {
      o = o || {};
      if (!o.skipStates) renderStates();
      renderAlpha();
      renderTrans();
      renderValid();
      markNames();
      canvas.render();
      if (o.fit) canvas.fitIfPristine();
      persist();
      updateSide();
    }

    /* ---- actions ---- */
    function addState(pt) {
      const a = A();
      const spot = pt ? { x: Math.round(pt.x), y: Math.round(pt.y) } : AL.freeSpot(a);
      const id = AL.uid();
      a.states.push({ id, name: AL.nextStateName(a), x: spot.x, y: spot.y });
      if (!a.initial) a.initial = id;
      touch();
      refresh({ fit: !pt });
    }

    function deleteState(id) {
      const a = A();
      const s = a.states.find(x => x.id === id);
      if (!s) return;
      a.states = a.states.filter(x => x.id !== id);
      a.transitions = a.transitions.filter(t => t.from !== id && t.to !== id);
      a.accepting = a.accepting.filter(x => x !== id);
      if (a.initial === id) a.initial = a.states.length ? a.states[0].id : null;
      touch();
      refresh({ fit: true });
      toast(`Deleted state ${s.name} and its transitions.`);
    }

    function setAlphabet(arr) {
      const a = A();
      a.alphabet = arr;
      a.transitions = a.transitions.filter(t => arr.includes(t.symbol));
      touch();
      refresh({ skipStates: true });
    }

    function addTransition() {
      const a = A(), { from, sym, to } = addForm;
      if (!from || !sym || !to) { toast('Add at least one state and one symbol first.', 'error'); return; }
      const ex = a.transitions.find(t => t.from === from && t.symbol === sym);
      if (ex) { toast(`δ(${stateName(from)}, ${sym}) is already defined (→ ${stateName(ex.to)}). Edit that row instead.`, 'error'); return; }
      a.transitions.push({ from, symbol: sym, to });
      AL.sortTransitions(a);
      const miss = AL.firstMissing(a);
      if (miss) { addForm.from = miss.from; addForm.sym = miss.symbol; }
      touch();
      refresh({ skipStates: true });
    }

    /* ---- events ---- */
    $('#aName', root).addEventListener('input', e => { S.auto.name = e.target.value; persist(); updateSide(); });
    $('#aDesc', root).addEventListener('input', e => { S.auto.description = e.target.value; persist(); });
    $('#addState', root).addEventListener('click', () => addState());

    const stateList = $('#stateList', root);
    stateList.addEventListener('input', e => {
      if (!e.target.classList.contains('name-input')) return;
      const s = A().states.find(x => x.id === e.target.closest('.state-row').dataset.id);
      if (!s) return;
      s.name = e.target.value.replace(/\s+/g, '');
      if (s.name !== e.target.value) e.target.value = s.name;
      touch();
      refresh({ skipStates: true });
    });
    stateList.addEventListener('change', e => {
      const row = e.target.closest('.state-row');
      if (!row) return;
      const a = A(), id = row.dataset.id;
      if (e.target.type === 'radio') a.initial = id;
      else if (e.target.type === 'checkbox') a.accepting = e.target.checked ? [...new Set([...a.accepting, id])] : a.accepting.filter(x => x !== id);
      touch();
      refresh({ skipStates: true });
    });
    stateList.addEventListener('click', e => {
      const b = e.target.closest('[data-del]');
      if (b) deleteState(b.closest('.state-row').dataset.id);
    });

    $('#alphaChips', root).addEventListener('click', e => {
      const b = e.target.closest('[data-rm]');
      if (b) setAlphabet(A().alphabet.filter(c => c !== b.dataset.rm));
    });
    $('#alphaForm', root).addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('#alphaInput');
      const chars = [...inp.value].filter(c => !/[\s,]/.test(c));
      if (!chars.length) { toast('Type one or more single-character symbols, e.g. 0 1 or a, b.', 'error'); return; }
      const next = A().alphabet.slice(), dups = [];
      chars.forEach(c => { if (next.includes(c)) dups.push(c); else if (next.length < 10) next.push(c); });
      if (next.length === A().alphabet.length) { toast(dups.length ? `Already in the alphabet: ${dups.join(', ')}.` : 'The alphabet is limited to 10 symbols.', 'error'); }
      else if (dups.length) toast(`Added. Skipped duplicates: ${dups.join(', ')}.`);
      inp.value = '';
      if (next.length !== A().alphabet.length) setAlphabet(next);
    });
    $('.preset-row', root).addEventListener('click', e => {
      const p = e.target.closest('[data-preset]');
      if (p) setAlphabet([...p.dataset.preset]);
    });

    const tt = $('#transTable', root);
    tt.addEventListener('change', e => {
      const tr = e.target.closest('tr');
      if (!tr) return;
      if (tr.dataset.i != null && e.target.dataset.f) {
        A().transitions[+tr.dataset.i][e.target.dataset.f] = e.target.value;
        touch();
        refresh({ skipStates: true });
      } else if (e.target.id === 'tfFrom') addForm.from = e.target.value;
      else if (e.target.id === 'tfSym') addForm.sym = e.target.value;
      else if (e.target.id === 'tfTo') addForm.to = e.target.value;
    });
    tt.addEventListener('click', e => {
      const del = e.target.closest('[data-del]');
      if (del) {
        A().transitions.splice(+del.closest('tr').dataset.i, 1);
        touch();
        refresh({ skipStates: true });
      } else if (e.target.closest('#tfAdd')) addTransition();
    });

    $('#validCard', root).addEventListener('click', e => {
      if (!e.target.closest('#vComplete')) return;
      const n = AL.complete(A());
      touch();
      refresh({ fit: true });
      toast(`Added a trap state and ${n} missing transition${n === 1 ? '' : 's'}.`, 'success');
    });

    $('#autoLayout', root).addEventListener('click', () => { AL.autoLayout(A()); canvas.userMoved = false; refresh({ fit: true, skipStates: true }); });

    $('#bNew', root).addEventListener('click', () => {
      if (A().states.length && !confirm('Start a new automaton? Unsaved changes to the current one will be lost.')) return;
      location.hash = '#/builder?new=1';
    });
    $('#bSave', root).addEventListener('click', () => { saveCurrent(); });
    $('#bExport', root).addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(A(), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = (A().name || 'automaton').replace(/[^\w-]+/g, '_') + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    $('#bImport', root).addEventListener('click', () => $('#bFile').click());
    $('#bFile', root).addEventListener('change', e => {
      const f = e.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        let obj = null;
        try { obj = AL.sanitize(JSON.parse(rd.result)); } catch (err) { obj = null; }
        if (!obj) { toast('That file is not a valid AutomataLab JSON export.', 'error'); return; }
        loadAutomaton(obj);
        toast(`Imported “${obj.name}”.`, 'success');
        router();
      };
      rd.readAsText(f);
      e.target.value = '';
    });

    refresh({ fit: true });
  };

  /* ============================ SIMULATOR ============================ */
  VIEWS.simulator = function (root, params) {
    const a = S.auto;
    const v = AL.validate(a);

    const exOpts = AL.examples.map(e => `<option value="ex:${e.id}">${esc(e.title)}</option>`).join('');
    const svOpts = S.saved.map(s => `<option value="sv:${s.id}">${esc(s.name)}</option>`).join('');
    root.innerHTML = `
    <div class="page-head">
      <div><h2>String Simulator</h2><p>Run a string through the automaton one symbol at a time and watch the state change.</p></div>
      <div class="btn-row">
        <label class="select-wrap"><span>Automaton</span>
          <select id="simPick"><option value="current" selected>Current: ${esc(a.name)}</option><optgroup label="Examples">${exOpts}</optgroup>${S.saved.length ? `<optgroup label="Saved">${svOpts}</optgroup>` : ''}</select>
        </label>
        <a class="btn" href="#/builder">Edit in builder</a>
      </div>
    </div>
    <div id="simBanner"></div>
    <div class="sim-grid">
      <section class="card canvas-card">
        <div class="card-head"><h3>${esc(a.name)}</h3>${a.description ? `<span class="chip lang" title="${esc(a.description)}">${esc(a.description)}</span>` : ''}</div>
        <div class="canvas-box tall" id="sCanvas"></div>
      </section>
      <div class="stack">
        <section class="card">
          <h3>Input string</h3>
          <div class="input-row">
            <input id="simInput" class="mono-input" placeholder="Type a string, e.g. 1011 (leave empty for ε)" autocomplete="off" spellcheck="false" maxlength="60">
            <button class="btn primary" id="btnMain">${icon('play')} <span>Start</span></button>
          </div>
          <div class="hint">Alphabet Σ = {${esc(a.alphabet.join(', '))}}</div>
          <div class="controls">
            <button class="btn" id="btnStep">${icon('step')} Step</button>
            <button class="btn" id="btnReset">${icon('reset')} Reset</button>
            <label class="speed"><span>Speed</span><input type="range" id="speed" min="1" max="10" value="5" aria-label="Animation speed"></label>
          </div>
          <div class="chips samples" id="samples"></div>
          <div class="tape" id="tape" aria-label="Input tape"></div>
        </section>
        <section class="card" id="resultCard"></section>
        <section class="card"><h3>Execution trace</h3><div class="table-wrap"><table class="tbl trace" id="trace"></table></div></section>
      </div>
    </div>`;

    $('#simPick', root).addEventListener('change', e => {
      const val = e.target.value;
      if (val.startsWith('ex:')) { loadAutomaton(AL.exampleAutomaton(val.slice(3))); router(); }
      else if (val.startsWith('sv:')) { const it = S.saved.find(x => x.id === val.slice(3)); if (it) { loadAutomaton(it.auto); router(); } }
    });

    if (!v.canSimulate) {
      $('#simBanner').innerHTML = `<div class="banner bad">${icon('alert')}<div><strong>This automaton can't be simulated yet.</strong><ul>${v.issues.filter(i => i.blocks).map(i => `<li>${esc(i.msg)}</li>`).join('')}</ul><a href="#/builder">Fix it in the builder →</a></div></div>`;
    } else if (!v.ok) {
      $('#simBanner').innerHTML = `<div class="banner warn">${icon('info')}<div><strong>The transition function is partial.</strong> Strings that reach a missing transition are rejected. <a href="#/builder">Complete it in the builder →</a></div></div>`;
    }

    const canvas = new AL.AutomatonCanvas($('#sCanvas', root), { getAuto: () => S.auto, onChange: () => persist() });
    onLeave(() => canvas.destroy());

    const inp = $('#simInput'), btnMain = $('#btnMain'), btnStep = $('#btnStep'), btnReset = $('#btnReset');
    const sim = { status: 'idle', res: null, idx: 0, token: 0, busy: false, loopId: 0 };
    const dur = () => 900 - Number($('#speed').value) * 80;
    const pause = () => dur() * 0.5 + 80;
    const nm = id => AL.nameOf(S.auto, id);

    if (!v.canSimulate) { [inp, btnMain, btnStep, btnReset].forEach(b => { b.disabled = true; }); }

    /* samples */
    (function () {
      const ex = a.exampleId && AL.examples.find(e => e.id === a.exampleId);
      const al = a.alphabet;
      let list;
      if (ex) list = ex.samples.slice(0, 7);
      else if (al.length) {
        const s0 = al[0], s1 = al[1] || al[0];
        list = ['', s0, s0 + s1, s1 + s0 + s1, s0 + s0 + s1 + s1 + s0];
      } else list = [''];
      $('#samples').innerHTML = '<span class="samples-label">Try:</span>' + [...new Set(list)].map(w => `<button class="chip sample" data-w="${esc(w)}">${w === '' ? 'ε' : esc(w)}</button>`).join('');
      $('#samples').addEventListener('click', e => {
        const b = e.target.closest('[data-w]');
        if (!b) return;
        inp.value = b.dataset.w;
        resetSim();
      });
    })();

    function prepare() {
      sim.res = AL.runDFA(S.auto, inp.value);
      sim.idx = 0;
    }

    /* ---- rendering ---- */
    function renderTape(active) {
      const chars = sim.res ? sim.res.input : [...inp.value];
      const tape = $('#tape');
      if (!chars.length) { tape.innerHTML = '<span class="eps">ε — the empty string (nothing to read)</span>'; return; }
      tape.innerHTML = chars.map((c, i) => {
        let cls = 'cell';
        if (sim.res && i === active) cls += ' reading';
        else if (sim.res && i < sim.idx) cls += ' done';
        if (!S.auto.alphabet.includes(c)) cls += ' invalid';
        return `<span class="${cls}">${esc(show(c))}</span>`;
      }).join('');
    }

    function renderTrace() {
      const rows = sim.res ? [`<tr class="${sim.idx === 0 ? 'now' : ''}"><td>0</td><td>${esc(nm(S.auto.initial))}</td><td>-</td><td>-</td></tr>`] : [];
      if (sim.res) {
        for (let i = 0; i < sim.idx; i++) {
          const t = sim.res.trace[i];
          rows.push(`<tr class="${i === sim.idx - 1 ? 'now' : ''} ${t.failure ? 'fail' : ''}"><td>${i + 1}</td><td>${esc(nm(t.from))}</td><td>${esc(show(t.symbol))}</td><td>${t.to ? esc(nm(t.to)) : '✕ halt'}</td></tr>`);
        }
      }
      $('#trace').innerHTML = `<thead><tr><th>Step</th><th>Current State</th><th>Input</th><th>Next State</th></tr></thead><tbody>${rows.join('') || '<tr><td colspan="4" class="empty-cell">Press Start or Step to begin.</td></tr>'}</tbody>`;
      const tb = $('#trace').parentElement;
      tb.scrollTop = tb.scrollHeight;
    }

    function renderResult() {
      const card = $('#resultCard');
      if (sim.status === 'done') {
        const r = sim.res;
        card.innerHTML = `<div class="result ${r.accepted ? 'accepted' : 'rejected'}"><div class="verdict">${icon(r.accepted ? 'check' : 'x')}<span>${r.accepted ? 'ACCEPTED' : 'REJECTED'}</span></div><p>${esc(AL.explain(S.auto, r))}</p></div>`;
      } else if (sim.status === 'idle') {
        card.innerHTML = `<div class="result idle"><div class="verdict small">Ready</div><p>Enter a string above and press <strong>Start</strong> to animate it, or <strong>Step</strong> to go one symbol at a time.</p></div>`;
      } else {
        const total = sim.res ? sim.res.trace.length : 0;
        card.innerHTML = `<div class="result running"><div class="verdict small">${sim.status === 'paused' ? 'Paused' : 'Running…'}</div><p>Step ${sim.idx} of ${total} · current state <strong>${esc(canvas.hl.current ? nm(canvas.hl.current) : '')}</strong></p></div>`;
      }
    }

    function renderButtons() {
      const lbl = { idle: ['play', 'Start'], done: ['play', 'Start'], playing: ['pause', 'Pause'], paused: ['play', 'Resume'] }[sim.status];
      btnMain.innerHTML = `${icon(lbl[0])} <span>${lbl[1]}</span>`;
    }

    function resetSim() {
      sim.token++;
      sim.status = 'idle';
      sim.busy = false;
      sim.res = null;
      sim.idx = 0;
      canvas.clearHL();
      if (v.canSimulate) canvas.setHL({ current: S.auto.initial });
      renderTape(-1);
      renderTrace();
      renderResult();
      renderButtons();
    }

    /* ---- execution ---- */
    async function doStep(token) {
      const t = sim.res.trace[sim.idx];
      sim.busy = true;
      const readingIdx = sim.idx;
      renderTape(readingIdx);
      canvas.setReading(t.symbol);
      if (t.to) await canvas.animateTransition(t.from, t.to, dur());
      else { canvas.flashState(t.from, 'shake'); await sleep(dur()); }
      if (token !== sim.token) return false;
      sim.idx++;
      canvas.setHL({ current: t.to || t.from, edge: null });
      renderTape(-1);
      renderTrace();
      renderResult();
      sim.busy = false;
      return true;
    }

    function finish() {
      sim.status = 'done';
      const r = sim.res;
      canvas.setReading(null);
      canvas.setHL({ current: r.final, status: r.accepted ? 'accept' : 'reject', edge: null });
      S.stats.strings++;
      if (r.accepted) S.stats.accepted++; else S.stats.rejected++;
      saveStats();
      renderTape(-1);
      renderResult();
      renderButtons();
    }

    async function loop(token) {
      const me = ++sim.loopId;
      const live = () => sim.status === 'playing' && token === sim.token && me === sim.loopId;
      while (live() && sim.idx < sim.res.trace.length) {
        if (!(await doStep(token))) return;
        if (live() && sim.idx < sim.res.trace.length) await sleep(pause());
      }
      if (live()) finish();
    }

    function begin() {
      sim.token++;
      canvas.clearHL();
      prepare();
      canvas.setHL({ current: S.auto.initial });
    }

    function onMain() {
      if (!v.canSimulate || sim.busy && sim.status !== 'playing') return;
      if (sim.status === 'playing') { sim.status = 'paused'; renderButtons(); renderResult(); return; }
      if (sim.status === 'idle' || sim.status === 'done') begin();
      sim.status = 'playing';
      renderButtons(); renderTrace(); renderTape(-1); renderResult();
      if (sim.res.trace.length === 0) { finish(); return; }
      loop(sim.token);
    }

    async function onStep() {
      if (!v.canSimulate || sim.busy) return;
      if (sim.status === 'playing') { sim.status = 'paused'; renderButtons(); return; }
      if (sim.status === 'idle' || sim.status === 'done') { begin(); sim.status = 'paused'; renderTrace(); renderTape(-1); renderButtons(); }
      if (sim.idx >= sim.res.trace.length) { finish(); return; }
      const token = sim.token;
      if (await doStep(token) && sim.idx >= sim.res.trace.length) finish();
      else renderResult();
    }

    btnMain.addEventListener('click', onMain);
    btnStep.addEventListener('click', onStep);
    btnReset.addEventListener('click', resetSim);
    inp.addEventListener('input', () => { if (sim.status !== 'idle') resetSim(); else renderTape(-1); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') onMain(); });
    onLeave(() => { sim.token++; });

    if (params.has('s')) inp.value = params.get('s');
    resetSim();
    renderTape(-1);
  };

  /* ============================ EXAMPLES ============================ */
  VIEWS.examples = function (root, params) {
    let cur = params.get('id') && AL.examples.some(e => e.id === params.get('id')) ? params.get('id') : AL.examples[0].id;
    let canvas = null;
    onLeave(() => canvas && canvas.destroy());

    function draw() {
      if (canvas) canvas.destroy();
      const ex = AL.examples.find(e => e.id === cur);
      const a = AL.exampleAutomaton(ex.id);
      if (!S.stats.examples.includes(ex.id)) { S.stats.examples.push(ex.id); saveStats(); }
      const nm = id => AL.nameOf(a, id);
      const F = a.accepting.map(nm).join(', ');

      root.innerHTML = `
      <div class="page-head"><div><h2>Prebuilt Examples</h2><p>Study a ready-made DFA, then load it into the simulator or the builder.</p></div></div>
      <div class="examples-layout">
        <div class="ex-list">
          ${AL.examples.map((e, i) => `<button class="ex-item ${e.id === cur ? 'active' : ''}" data-id="${e.id}"><span class="ex-num">${i + 1}</span><span><b>${esc(e.title)}</b><small>${esc(e.badge)}</small></span></button>`).join('')}
        </div>
        <div class="ex-detail stack">
          <section class="card">
            <div class="card-head"><h3>${esc(ex.title)}</h3><span class="chip lang">${esc(ex.badge)}</span></div>
            <p class="formula small">${esc(ex.language)}</p>
            <p>${esc(ex.description)}</p>
            <p class="muted"><strong>How it works.</strong> ${esc(ex.idea)}</p>
            <div class="btn-row">
              <button class="btn primary" id="exSim">${icon('play')} Load into Simulator</button>
              <button class="btn" id="exBuild">${icon('build')} Open in Builder</button>
            </div>
          </section>
          <section class="card canvas-card">
            <div class="card-head"><h3>State diagram</h3><span class="muted small">drag states · scroll to zoom</span></div>
            <div class="canvas-box" id="exCanvas"></div>
          </section>
          <div class="two-col">
            <section class="card">
              <h3>Definition</h3>
              <dl class="facts">
                <dt>States (Q)</dt><dd>{${esc(a.states.map(s => s.name).join(', '))}}</dd>
                <dt>Alphabet (Σ)</dt><dd>{${esc(a.alphabet.join(', '))}}</dd>
                <dt>Initial state (q₀)</dt><dd>${esc(nm(a.initial))}</dd>
                <dt>Accepting (F)</dt><dd>{${esc(F)}}</dd>
              </dl>
            </section>
            <section class="card">
              <h3>Transition table</h3>
              <table class="tbl matrix">
                <thead><tr><th>δ</th>${a.alphabet.map(s => `<th>${esc(s)}</th>`).join('')}</tr></thead>
                <tbody>${a.states.map(s => `<tr><th class="rowh">${a.initial === s.id ? '<span class="mk init">→</span>' : ''}${a.accepting.includes(s.id) ? '<span class="mk acc">*</span>' : ''} ${esc(s.name)}</th>${a.alphabet.map(sym => `<td>${esc(nm(AL.delta(a, s.id, sym)))}</td>`).join('')}</tr>`).join('')}</tbody>
              </table>
              <p class="legend"><span class="mk init">→</span> start &nbsp; <span class="mk acc">*</span> accepting</p>
            </section>
          </div>
          <section class="card">
            <h3>Sample test strings</h3>
            <p class="muted small">Computed by running the DFA. Click one to test it in the simulator.</p>
            <div class="chips">
              ${ex.samples.map(w => { const ok = AL.runDFA(a, w).accepted; return `<button class="sample-pill ${ok ? 'ok' : 'bad'}" data-w="${esc(w)}"><code>${w === '' ? 'ε' : esc(w)}</code><span>${ok ? 'accept' : 'reject'}</span></button>`; }).join('')}
            </div>
          </section>
        </div>
      </div>`;

      canvas = new AL.AutomatonCanvas($('#exCanvas', root), { getAuto: () => a });

      $('.ex-list', root).addEventListener('click', e => {
        const b = e.target.closest('[data-id]');
        if (b && b.dataset.id !== cur) { cur = b.dataset.id; draw(); }
      });
      $('#exSim', root).addEventListener('click', () => { loadAutomaton(a); toast(`Loaded “${ex.title}”.`, 'success'); location.hash = '#/simulator'; });
      $('#exBuild', root).addEventListener('click', () => { loadAutomaton(a); location.hash = '#/builder'; });
      $('.ex-detail', root).addEventListener('click', e => {
        const b = e.target.closest('.sample-pill');
        if (!b) return;
        loadAutomaton(a);
        location.hash = '#/simulator?s=' + encodeURIComponent(b.dataset.w);
      });
    }
    draw();
  };

  /* ============================ LEARNING CENTER ============================ */
  VIEWS.learn = function (root, params) {
    let tab = params.get('tab') === 'quiz' ? 'quiz' : 'lessons';
    let li = 0;
    let demo = null;
    onLeave(() => demo && demo.destroy());

    root.innerHTML = `
    <div class="page-head">
      <div><h2>Learning Center</h2><p>From “what is an automaton?” to regular languages — with interactive diagrams and a quiz.</p></div>
      <div class="tabs" role="tablist"><button role="tab" data-tab="lessons">Lessons</button><button role="tab" data-tab="quiz">Quiz</button></div>
    </div>
    <div id="learnBody"></div>`;

    const body = $('#learnBody', root);
    $('.tabs', root).addEventListener('click', e => {
      const b = e.target.closest('[data-tab]');
      if (b) { tab = b.dataset.tab; drawTab(); }
    });

    function drawTab() {
      $$('.tabs button', root).forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
      if (demo) { demo.destroy(); demo = null; }
      if (tab === 'quiz') drawQuiz(); else drawLesson();
    }

    /* ---- lessons ---- */
    function drawLesson() {
      const L = AL.lessons[li];
      if (!S.stats.lessons.includes(L.id)) { S.stats.lessons.push(L.id); saveStats(); }
      const pct = Math.round((S.stats.lessons.length / AL.lessons.length) * 100);
      body.innerHTML = `
      <div class="learn-layout">
        <nav class="lesson-nav card">
          <div class="progress-label">Progress <b>${S.stats.lessons.length}/${AL.lessons.length}</b></div>
          <div class="bar"><i style="width:${pct}%"></i></div>
          ${AL.lessons.map((l, i) => `<button class="lesson-link ${i === li ? 'active' : ''}" data-i="${i}"><span class="ln">${S.stats.lessons.includes(l.id) ? icon('check') : i + 1}</span>${esc(l.title)}</button>`).join('')}
        </nav>
        <article class="lesson card">
          <span class="eyebrow">Lesson ${li + 1} of ${AL.lessons.length}</span>
          <h3>${esc(L.title)}</h3>
          <div class="lesson-body">${L.html}</div>
          ${L.demo ? `<div class="demo-box"><div class="canvas-box short" id="lessonDemo"></div><div class="btn-row"><button class="btn primary" id="tryDemo">${icon('play')} Try “${esc(L.demo.s)}” in the simulator</button></div></div>` : ''}
          <div class="lesson-foot">
            <button class="btn" id="prevL" ${li === 0 ? 'disabled' : ''}>← Previous</button>
            ${li < AL.lessons.length - 1 ? `<button class="btn primary" id="nextL">Next lesson →</button>` : `<button class="btn primary" id="toQuiz">Take the quiz →</button>`}
          </div>
        </article>
      </div>`;
      if (L.demo) {
        const a = AL.exampleAutomaton(L.demo.ex);
        demo = new AL.AutomatonCanvas($('#lessonDemo', root), { getAuto: () => a });
        $('#tryDemo', root).addEventListener('click', () => { loadAutomaton(a); location.hash = '#/simulator?s=' + encodeURIComponent(L.demo.s); });
      }
      $('.lesson-nav', root).addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { li = +b.dataset.i; drawTab(); window.scrollTo(0, 0); } });
      const go = d => { li += d; drawTab(); window.scrollTo(0, 0); };
      if ($('#prevL', root)) $('#prevL', root).addEventListener('click', () => go(-1));
      if ($('#nextL', root)) $('#nextL', root).addEventListener('click', () => go(1));
      if ($('#toQuiz', root)) $('#toQuiz', root).addEventListener('click', () => { tab = 'quiz'; drawTab(); });
    }

    /* ---- quiz ---- */
    let qi = 0, score = 0;
    function drawQuiz() {
      const Q = AL.quiz;
      if (qi >= Q.length) {
        const pct = Math.round((score / Q.length) * 100);
        const msg = pct === 100 ? 'Perfect — you understand DFAs.' : pct >= 70 ? 'Great work! A quick re-read of the lessons will close the gaps.' : 'Good start. Review the lessons and try again.';
        body.innerHTML = `<section class="card quiz-card center"><div class="score-ring" style="--p:${pct}"><span>${pct}%</span></div><h3>${score} / ${Q.length} correct</h3><p class="muted">${msg}</p><div class="btn-row center"><button class="btn primary" id="qRetry">Try again</button><button class="btn" id="qLearn">Review lessons</button></div></section>`;
        $('#qRetry', root).addEventListener('click', () => { qi = 0; score = 0; drawQuiz(); });
        $('#qLearn', root).addEventListener('click', () => { tab = 'lessons'; drawTab(); });
        return;
      }
      const q = Q[qi];
      body.innerHTML = `
      <section class="card quiz-card">
        <div class="quiz-top"><span>Question ${qi + 1} of ${Q.length}</span><span>Score ${score}</span></div>
        <div class="bar"><i style="width:${(qi / Q.length) * 100}%"></i></div>
        <h3 class="q">${esc(q.q)}</h3>
        <div class="opts">${q.options.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'ABCD'[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>
        <div id="qfb"></div>
      </section>`;
      let locked = false;
      $('.opts', root).addEventListener('click', e => {
        const b = e.target.closest('.opt');
        if (!b || locked) return;
        locked = true;
        const pick = +b.dataset.i, ok = pick === q.answer;
        if (ok) score++;
        $$('.opt', root).forEach((o, i) => { o.disabled = true; if (i === q.answer) o.classList.add('correct'); else if (i === pick) o.classList.add('wrong'); });
        $('#qfb', root).innerHTML = `<div class="feedback ${ok ? 'ok' : 'bad'}"><strong>${ok ? 'Correct!' : 'Not quite.'}</strong> ${esc(q.why)}</div><button class="btn primary" id="qNext">${qi === Q.length - 1 ? 'See results' : 'Next question →'}</button>`;
        $('#qNext', root).addEventListener('click', () => {
          qi++;
          if (qi >= Q.length) {
            const pct = Math.round((score / Q.length) * 100);
            S.stats.quizRuns++;
            S.stats.quizBest = Math.max(S.stats.quizBest || 0, pct);
            saveStats();
          }
          drawQuiz();
        });
      });
    }

    drawTab();
  };

  /* ============================ boot ============================ */
  $$('[data-icon]').forEach(e => { e.innerHTML = icon(e.dataset.icon); });
  $('#menuBtn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
  $('#scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
  window.addEventListener('hashchange', router);
  router();
})();
