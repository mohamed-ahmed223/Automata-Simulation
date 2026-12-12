/* AutomataLab — engine.js
   Pure DFA logic (no DOM): model helpers, validation, simulation, explanations. */
(function (root) {
  'use strict';
  const AL = (root.AL = root.AL || {});

  let seq = 0;
  AL.uid = () => 's' + Date.now().toString(36) + (++seq).toString(36) + Math.random().toString(36).slice(2, 6);

  /* ---------- model helpers ---------- */
  AL.blank = () => ({
    name: 'Untitled DFA', description: '', exampleId: null,
    states: [], alphabet: [], initial: null, accepting: [], transitions: []
  });

  AL.clone = a => JSON.parse(JSON.stringify(a));

  AL.nameOf = (a, id) => {
    const s = a.states.find(s => s.id === id);
    return s ? (s.name || '∅') : '?';
  };

  AL.nextStateName = a => {
    const used = new Set(a.states.map(s => s.name));
    let i = 0;
    while (used.has('q' + i)) i++;
    return 'q' + i;
  };

  /* Build an automaton from a compact example spec (names instead of ids). */
  AL.fromSpec = spec => {
    const a = AL.blank();
    a.name = spec.name || spec.title || 'Untitled DFA';
    a.description = spec.language || spec.description || '';
    a.exampleId = spec.id || null;
    a.alphabet = spec.alphabet.slice();
    const ids = {};
    spec.states.forEach(s => {
      const id = AL.uid();
      ids[s.name] = id;
      a.states.push({ id, name: s.name, x: s.x, y: s.y });
      if (s.initial) a.initial = id;
      if (s.accepting) a.accepting.push(id);
    });
    if (!a.initial && a.states.length) a.initial = a.states[0].id;
    spec.states.forEach(s => {
      a.alphabet.forEach(sym => {
        const to = spec.transitions[s.name] && spec.transitions[s.name][sym];
        if (to) a.transitions.push({ from: ids[s.name], symbol: sym, to: ids[to] });
      });
    });
    return a;
  };

  /* Validate and normalise an imported JSON object. Returns an automaton or null. */
  AL.sanitize = obj => {
    try {
      if (!obj || !Array.isArray(obj.states) || !Array.isArray(obj.alphabet) || !Array.isArray(obj.transitions)) return null;
      const a = AL.blank();
      a.name = String(obj.name || 'Imported DFA').slice(0, 60);
      a.description = String(obj.description || '').slice(0, 200);
      const ids = new Set();
      obj.states.forEach((s, i) => {
        if (!s || typeof s.id !== 'string') return;
        ids.add(s.id);
        a.states.push({ id: s.id, name: String(s.name == null ? 'q' + i : s.name).replace(/\s+/g, '').slice(0, 12), x: Number.isFinite(s.x) ? s.x : 0, y: Number.isFinite(s.y) ? s.y : 0 });
      });
      a.alphabet = [...new Set(obj.alphabet.map(String).filter(c => [...c].length === 1))];
      a.initial = ids.has(obj.initial) ? obj.initial : null;
      a.accepting = (Array.isArray(obj.accepting) ? obj.accepting : []).filter(id => ids.has(id));
      a.transitions = obj.transitions
        .filter(t => t && ids.has(t.from) && ids.has(t.to) && a.alphabet.includes(String(t.symbol)))
        .map(t => ({ from: t.from, symbol: String(t.symbol), to: t.to }));
      if (a.states.every(s => !s.x && !s.y)) AL.autoLayout(a);
      return a;
    } catch (e) { return null; }
  };

  /* δ(state, symbol): returns the next state id, or null when undefined / ambiguous. */
  AL.delta = (a, from, sym) => {
    const m = a.transitions.filter(t => t.from === from && t.symbol === sym);
    return m.length === 1 ? m[0].to : null;
  };

  AL.sortTransitions = a => {
    const si = id => a.states.findIndex(s => s.id === id);
    a.transitions.sort((p, q) => si(p.from) - si(q.from) || a.alphabet.indexOf(p.symbol) - a.alphabet.indexOf(q.symbol));
  };

  AL.missingPairs = a => {
    const out = [];
    a.states.forEach(s => a.alphabet.forEach(sym => {
      if (!a.transitions.some(t => t.from === s.id && t.symbol === sym)) out.push({ from: s.id, symbol: sym });
    }));
    return out;
  };
  AL.firstMissing = a => AL.missingPairs(a)[0] || null;

  /* ---------- layout ---------- */
  AL.autoLayout = a => {
    const n = a.states.length;
    if (!n) return;
    if (n <= 3) {
      a.states.forEach((s, i) => { s.x = 160 + i * 230; s.y = 240; });
    } else {
      const r = Math.max(130, n * 34), cx = 120 + r, cy = 80 + r + 40;
      a.states.forEach((s, i) => {
        const ang = Math.PI + (2 * Math.PI * i) / n;
        s.x = Math.round(cx + r * Math.cos(ang));
        s.y = Math.round(cy + r * Math.sin(ang));
      });
    }
  };

  AL.freeSpot = a => {
    for (let i = 0; i < 60; i++) {
      const x = 150 + (i % 4) * 180, y = 150 + Math.floor(i / 4) * 160;
      if (!a.states.some(s => Math.hypot(s.x - x, s.y - y) < 90)) return { x, y };
    }
    return { x: 150 + Math.random() * 500, y: 150 + Math.random() * 300 };
  };

  /* ---------- validation ---------- */
  AL.validate = a => {
    const issues = [];
    const add = (level, msg, blocks) => issues.push({ level, msg, blocks: !!blocks });
    const nm = id => AL.nameOf(a, id);
    const ids = new Set(a.states.map(s => s.id));

    if (!a.states.length) add('error', 'No states defined. A DFA needs at least one state (Q ≠ ∅).', true);

    const seen = new Set();
    a.states.forEach(s => {
      const n = (s.name || '').trim();
      if (!n) add('error', 'A state has an empty name. Give every state a unique name.', true);
      else if (seen.has(n)) add('error', `Duplicate state name "${n}". State names must be unique.`, true);
      seen.add(n);
    });

    if (!a.alphabet.length) add('error', 'The alphabet Σ is empty. Add at least one input symbol.', true);

    if (a.states.length && (!a.initial || !ids.has(a.initial))) {
      add('error', 'No initial state selected. Choose exactly one start state q₀.', true);
    }
    a.accepting.forEach(id => { if (!ids.has(id)) add('error', 'An accepting state does not exist in Q (F ⊄ Q).', true); });
    if (a.states.length && !a.accepting.some(id => ids.has(id))) {
      add('warning', 'No accepting states: F = ∅, so every string will be rejected.');
    }

    const defs = {};
    a.transitions.forEach(t => {
      if (!ids.has(t.from) || !ids.has(t.to)) { add('error', 'A transition refers to a state that no longer exists.', true); return; }
      if (!a.alphabet.includes(t.symbol)) {
        add('error', `δ(${nm(t.from)}, ${t.symbol}) uses the symbol "${t.symbol}", which is not in Σ.`, true);
        return;
      }
      const k = t.from + '\u0000' + t.symbol;
      (defs[k] = defs[k] || []).push(t);
    });
    Object.keys(defs).forEach(k => {
      const list = defs[k];
      if (list.length > 1) {
        add('error', `Nondeterminism: δ(${nm(list[0].from)}, ${list[0].symbol}) is defined ${list.length} times (→ ${list.map(t => nm(t.to)).join(', ')}). A DFA allows exactly one.`, true);
      }
    });

    a.states.forEach(s => {
      const missing = a.alphabet.filter(sym => !defs[s.id + '\u0000' + sym]);
      if (missing.length) {
        add('error', `State ${s.name || '∅'} has no transition on ${missing.join(', ')}. Every state needs exactly one transition for each symbol.`, false);
      }
    });

    if (a.initial && ids.has(a.initial)) {
      const reach = new Set([a.initial]);
      const queue = [a.initial];
      while (queue.length) {
        const cur = queue.shift();
        a.transitions.forEach(t => { if (t.from === cur && ids.has(t.to) && !reach.has(t.to)) { reach.add(t.to); queue.push(t.to); } });
      }
      const unreachable = a.states.filter(s => !reach.has(s.id));
      if (unreachable.length) add('warning', `Unreachable state${unreachable.length > 1 ? 's' : ''}: ${unreachable.map(s => s.name).join(', ')} — no input can ever lead there.`);
    }

    const errors = issues.filter(i => i.level === 'error');
    return {
      issues, errors,
      warnings: issues.filter(i => i.level === 'warning'),
      ok: errors.length === 0,
      canSimulate: !issues.some(i => i.blocks),
      onlyMissing: errors.length > 0 && errors.every(e => !e.blocks)
    };
  };

  /* Add a trap (dead) state and route every missing transition to it. */
  AL.complete = a => {
    const missing = AL.missingPairs(a);
    if (!missing.length) return 0;
    const names = new Set(a.states.map(s => s.name));
    let name = 'trap', i = 2;
    while (names.has(name)) name = 'trap' + i++;
    const maxX = Math.max(...a.states.map(s => s.x), 200), maxY = Math.max(...a.states.map(s => s.y), 200);
    const id = AL.uid();
    a.states.push({ id, name, x: maxX, y: maxY + 150 });
    missing.forEach(m => a.transitions.push({ from: m.from, symbol: m.symbol, to: id }));
    a.alphabet.forEach(sym => a.transitions.push({ from: id, symbol: sym, to: id }));
    AL.sortTransitions(a);
    return missing.length;
  };

  /* ---------- simulation ---------- */
  AL.runDFA = (a, input) => {
    const chars = [...input];
    let cur = a.initial;
    const trace = [];
    let failure = null;
    for (let i = 0; i < chars.length; i++) {
      const sym = chars[i];
      if (!a.alphabet.includes(sym)) {
        failure = { type: 'invalid', index: i, symbol: sym, state: cur };
        trace.push({ from: cur, symbol: sym, to: null, failure: 'invalid' });
        break;
      }
      const to = AL.delta(a, cur, sym);
      if (to == null) {
        failure = { type: 'missing', index: i, symbol: sym, state: cur };
        trace.push({ from: cur, symbol: sym, to: null, failure: 'missing' });
        break;
      }
      trace.push({ from: cur, symbol: sym, to });
      cur = to;
    }
    return {
      input: chars, trace, final: cur, failure,
      accepted: !failure && a.accepting.includes(cur)
    };
  };

  AL.explain = (a, res) => {
    const nm = id => AL.nameOf(a, id);
    const F = a.accepting.length ? '{' + a.accepting.map(nm).join(', ') + '}' : '∅';
    let path = nm(a.initial);
    res.trace.forEach(t => { if (t.to) path += ` —${t.symbol}→ ${nm(t.to)}`; });
    if (res.failure && res.failure.type === 'invalid') {
      return `Rejected. The symbol "${res.failure.symbol}" at position ${res.failure.index + 1} is not in the alphabet Σ = {${a.alphabet.join(', ')}}, so the DFA has no transition to follow. Path so far: ${path}.`;
    }
    if (res.failure && res.failure.type === 'missing') {
      return `Rejected. δ(${nm(res.failure.state)}, ${res.failure.symbol}) is not defined, so the machine gets stuck at position ${res.failure.index + 1} and can never reach an accepting state. Path so far: ${path}.`;
    }
    const q = nm(res.final);
    if (!res.input.length) {
      return res.accepted
        ? `The input is the empty string ε, so no symbol is read and the DFA stays in its initial state ${q}. Because ${q} ∈ F = ${F}, ε is accepted.`
        : `The input is the empty string ε, so no symbol is read and the DFA stays in its initial state ${q}. Because ${q} ∉ F = ${F}, ε is rejected.`;
    }
    return res.accepted
      ? `All ${res.input.length} symbols were consumed along the path ${path}. The final state ${q} belongs to F = ${F}, so the string is accepted.`
      : `All ${res.input.length} symbols were consumed along the path ${path}. The final state ${q} is not in F = ${F}, so the string is rejected.`;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = AL;
})(typeof window !== 'undefined' ? window : globalThis);
