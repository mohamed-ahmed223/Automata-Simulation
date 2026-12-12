/* AutomataLab — data.js
   Prebuilt examples, learning-center lessons and quiz questions. */
(function (root) {
  'use strict';
  const AL = (root.AL = root.AL || {});

  /* ======================= EXAMPLES ======================= */
  AL.examples = [
    {
      id: 'even-ones',
      title: 'Even Number of Ones',
      badge: 'Parity',
      language: 'L = { w ∈ {0,1}* : w contains an even number of 1s }',
      description: 'Accepts every binary string in which the symbol 1 appears an even number of times (zero counts as even).',
      idea: 'The machine only needs to remember one bit: is the number of 1s seen so far even or odd? State q0 means "even so far", q1 means "odd so far". Reading a 0 never changes the parity; reading a 1 flips it.',
      alphabet: ['0', '1'],
      states: [
        { name: 'q0', x: 200, y: 220, initial: true, accepting: true },
        { name: 'q1', x: 470, y: 220 }
      ],
      transitions: { q0: { '0': 'q0', '1': 'q1' }, q1: { '0': 'q1', '1': 'q0' } },
      samples: ['', '0', '1', '11', '101', '1011', '0110', '11111'],
      member: w => (w.split('1').length - 1) % 2 === 0
    },
    {
      id: 'ends-01',
      title: 'Binary Strings Ending with 01',
      badge: 'Suffix',
      language: 'L = { w ∈ {0,1}* : the last two symbols of w are 01 }',
      description: 'Accepts binary strings whose final two symbols are exactly 0 followed by 1.',
      idea: 'The DFA remembers just enough of the recent past. q0: no useful suffix yet. q1: the last symbol was 0 (a possible start of "01"). q2: the last two symbols were 01 — accept. Any 0 sends us back to q1 because it might start a new "01".',
      alphabet: ['0', '1'],
      states: [
        { name: 'q0', x: 160, y: 230, initial: true },
        { name: 'q1', x: 420, y: 230 },
        { name: 'q2', x: 680, y: 230, accepting: true }
      ],
      transitions: {
        q0: { '0': 'q1', '1': 'q0' },
        q1: { '0': 'q1', '1': 'q2' },
        q2: { '0': 'q1', '1': 'q0' }
      },
      samples: ['01', '101', '1001', '0101', '0', '10', '110', ''],
      member: w => /01$/.test(w)
    },
    {
      id: 'starts-1',
      title: 'Binary Strings Starting with 1',
      badge: 'Prefix',
      language: 'L = { w ∈ {0,1}* : w begins with the symbol 1 }',
      description: 'Accepts binary strings whose very first symbol is 1. The empty string is rejected because it has no first symbol.',
      idea: 'Only the first symbol matters. If it is 1 we move to q1 and stay there forever (an accepting sink). If it is 0 we fall into the dead state q2 and can never accept — a classic trap state.',
      alphabet: ['0', '1'],
      states: [
        { name: 'q0', x: 160, y: 230, initial: true },
        { name: 'q1', x: 440, y: 120, accepting: true },
        { name: 'q2', x: 440, y: 350 }
      ],
      transitions: {
        q0: { '0': 'q2', '1': 'q1' },
        q1: { '0': 'q1', '1': 'q1' },
        q2: { '0': 'q2', '1': 'q2' }
      },
      samples: ['1', '10', '111', '1001', '0', '01', '0110', ''],
      member: w => w.length > 0 && w[0] === '1'
    },
    {
      id: 'div-3',
      title: 'Divisibility by 3',
      badge: 'Arithmetic',
      language: 'L = { w ∈ {0,1}* : w, read as a binary number, is divisible by 3 }',
      description: 'Accepts binary representations of multiples of 3 (e.g. 11 = 3, 110 = 6, 1001 = 9). The empty string and 0 both represent the value 0, which is divisible by 3.',
      idea: 'Read the number from the most significant bit. If the value so far is v, reading bit b gives 2v + b. We only track the remainder r = v mod 3, so the next remainder is (2r + b) mod 3. State q_r means "the remainder is r"; q0 (remainder 0) is accepting.',
      alphabet: ['0', '1'],
      states: [
        { name: 'q0', x: 160, y: 250, initial: true, accepting: true },
        { name: 'q1', x: 440, y: 110 },
        { name: 'q2', x: 440, y: 390 }
      ],
      transitions: {
        q0: { '0': 'q0', '1': 'q1' },
        q1: { '0': 'q2', '1': 'q0' },
        q2: { '0': 'q1', '1': 'q2' }
      },
      samples: ['', '0', '11', '110', '1001', '1111', '101', '100'],
      member: w => w === '' || parseInt(w, 2) % 3 === 0
    },
    {
      id: 'contains-11',
      title: 'Contains the Substring 11',
      badge: 'Substring',
      language: 'L = { w ∈ {0,1}* : w contains 11 as a substring }',
      description: 'Accepts binary strings in which two 1s appear next to each other somewhere.',
      idea: 'q0: haven\'t seen a useful 1. q1: the previous symbol was a 1. q2: we already saw 11 — stay here and accept forever. A 0 after a single 1 resets us to q0.',
      alphabet: ['0', '1'],
      states: [
        { name: 'q0', x: 160, y: 230, initial: true },
        { name: 'q1', x: 420, y: 230 },
        { name: 'q2', x: 680, y: 230, accepting: true }
      ],
      transitions: {
        q0: { '0': 'q0', '1': 'q1' },
        q1: { '0': 'q0', '1': 'q2' },
        q2: { '0': 'q2', '1': 'q2' }
      },
      samples: ['11', '011', '1011', '0110', '101', '0', '10101', ''],
      member: w => w.includes('11')
    }
  ];

  AL.exampleAutomaton = id => {
    const ex = AL.examples.find(e => e.id === id) || AL.examples[0];
    return AL.fromSpec(ex);
  };

  /* ======================= LESSONS ======================= */
  AL.lessons = [
    {
      id: 'automaton',
      title: 'What is an automaton?',
      html: `
<p>An <strong>automaton</strong> (plural: <em>automata</em>) is an abstract mathematical machine. It reads an input, moves between internal configurations according to fixed rules, and finally answers a yes/no question about that input.</p>
<p>Automata are <em>models</em>, not physical devices. Because they are so simple, we can reason about them precisely and prove exactly what they can — and cannot — compute. That is the core idea of the <strong>Theory of Computation</strong>.</p>
<div class="callout"><b>Everyday analogy</b>A subway turnstile has two states: <em>locked</em> and <em>unlocked</em>. Inserting a coin moves it to unlocked; pushing through moves it back to locked. That is already a tiny automaton.</div>
<h4>Where automata show up</h4>
<ul>
  <li>Compilers — the lexer that splits source code into tokens.</li>
  <li>Text search and regular expressions.</li>
  <li>Network protocols and UI workflows (state machines).</li>
  <li>Digital circuits and game AI.</li>
</ul>`
    },
    {
      id: 'fa',
      title: 'What is a Finite Automaton?',
      html: `
<p>A <strong>finite automaton</strong> (FA) is the simplest kind of computing machine. It has a <em>finite</em> number of states and no other memory. At any moment the only thing it "remembers" is which state it is currently in.</p>
<p>It processes an input string <strong>one symbol at a time, from left to right</strong>. After each symbol it moves to a new state, and when the input ends it either <span class="ok">accepts</span> or <span class="bad">rejects</span> the string depending on the state it stopped in.</p>
<div class="callout"><b>Two flavours</b>A <em>deterministic</em> finite automaton (DFA) has exactly one possible move at each step. A <em>nondeterministic</em> one (NFA) may have several. Surprisingly, both recognise exactly the same class of languages. AutomataLab focuses on DFAs.</div>
<p>Because the number of states is fixed, a finite automaton cannot count without bound. This limitation is what makes it analysable — and it is also why some simple-looking languages (such as 0<sup>n</sup>1<sup>n</sup>) are out of its reach.</p>`
    },
    {
      id: 'dfa',
      title: 'What is a DFA?',
      demo: { ex: 'even-ones', s: '1011' },
      html: `
<p>A <strong>Deterministic Finite Automaton</strong> is a finite automaton in which, for every state and every input symbol, there is <strong>exactly one</strong> next state. Given the same input, a DFA always follows exactly the same path — there is no guessing and no choice.</p>
<h4>How a DFA runs</h4>
<ol>
  <li>Start in the <em>initial state</em>.</li>
  <li>Read the next input symbol and follow the one transition labelled with it.</li>
  <li>Repeat until the input is used up.</li>
  <li>If the final state is an <em>accepting</em> state, the string is accepted; otherwise it is rejected.</li>
</ol>
<p>The diagram below is a DFA that accepts strings with an <strong>even number of 1s</strong>. Press the button to watch it process <code>1011</code>.</p>`
    },
    {
      id: 'components',
      title: 'Components of a DFA',
      html: `
<p>Every DFA is described by five ingredients. Think of them as the parts list of the machine.</p>
<div class="comp-grid">
  <div class="comp"><div class="sym">Q</div><h5>States</h5><p>A finite, non-empty set of states — the machine's entire memory.</p><code>Q = {q0, q1}</code></div>
  <div class="comp"><div class="sym">Σ</div><h5>Alphabet</h5><p>The finite set of input symbols the machine understands.</p><code>Σ = {0, 1}</code></div>
  <div class="comp"><div class="sym">δ</div><h5>Transition function</h5><p>Tells the machine where to go next for each (state, symbol) pair.</p><code>δ(q0, 1) = q1</code></div>
  <div class="comp"><div class="sym">q<sub>0</sub></div><h5>Initial state</h5><p>The single state where every computation begins. It must belong to Q.</p><code>q0 ∈ Q</code></div>
  <div class="comp"><div class="sym">F</div><h5>Accepting states</h5><p>The subset of states that mean "yes". Drawn with a double circle.</p><code>F = {q0} ⊆ Q</code></div>
</div>
<div class="callout"><b>In the diagrams</b>An arrow coming from nowhere marks q<sub>0</sub>; a double circle marks a member of F; every labelled arrow is one entry of δ.</div>`
    },
    {
      id: 'definition',
      title: 'Mathematical definition',
      html: `
<p>Formally, a DFA is a 5-tuple:</p>
<div class="formula">DFA = (Q, Σ, δ, q<sub>0</sub>, F)</div>
<table class="tbl def-table">
  <tr><th>Q</th><td>a finite set of states</td></tr>
  <tr><th>Σ</th><td>a finite set of input symbols (the alphabet)</td></tr>
  <tr><th>δ</th><td>the transition function, δ : Q × Σ → Q</td></tr>
  <tr><th>q<sub>0</sub></th><td>the initial state, q<sub>0</sub> ∈ Q</td></tr>
  <tr><th>F</th><td>the set of accepting states, F ⊆ Q</td></tr>
</table>
<h4>Running on a whole string</h4>
<p>To talk about whole strings we extend δ to <strong>δ*</strong>, defined by recursion:</p>
<div class="formula small">δ*(q, ε) = q<br>δ*(q, wa) = δ( δ*(q, w), a )</div>
<p>In words: reading the empty string ε leaves you where you are; reading <em>wa</em> means read <em>w</em> first, then take one more step on the symbol <em>a</em>.</p>
<p>The <strong>language of a DFA</strong> M is the set of all strings it accepts:</p>
<div class="formula small">L(M) = { w ∈ Σ* : δ*(q<sub>0</sub>, w) ∈ F }</div>`
    },
    {
      id: 'transitions',
      title: 'Transition functions',
      demo: { ex: 'ends-01', s: '1001' },
      html: `
<p>The transition function <strong>δ : Q × Σ → Q</strong> takes a pair (current state, input symbol) and returns exactly one state. Because it is a <em>total</em> function, every pair must have an answer.</p>
<p>It is usually written as a table. Here is δ for the DFA that accepts strings <strong>ending with 01</strong>:</p>
<table class="tbl matrix small-table">
  <thead><tr><th>δ</th><th>0</th><th>1</th></tr></thead>
  <tbody>
    <tr><th class="rowh"><span class="mk init">→</span> q0</th><td>q1</td><td>q0</td></tr>
    <tr><th class="rowh">q1</th><td>q1</td><td>q2</td></tr>
    <tr><th class="rowh"><span class="mk acc">*</span> q2</th><td>q1</td><td>q0</td></tr>
  </tbody>
</table>
<p>Read it like this: <code>δ(q1, 1) = q2</code> — "in state q1, on input 1, go to q2".</p>
<div class="callout"><b>Missing transitions?</b>If a state has no move for some symbol, the machine is only a <em>partial</em> DFA. The standard fix is a <strong>trap state</strong>: a non-accepting state that loops to itself on every symbol. AutomataLab can add one for you with a single click.</div>`
    },
    {
      id: 'accepting',
      title: 'Accepting and rejecting',
      demo: { ex: 'even-ones', s: '1001' },
      html: `
<p>A DFA does not decide by "looking" at the string — it only looks at the <strong>state it ends in</strong>.</p>
<ul>
  <li>Ends in a state of <em>F</em> (double circle) → the string is <span class="ok">accepted</span>.</li>
  <li>Ends in any other state → the string is <span class="bad">rejected</span>.</li>
</ul>
<h4>Two worked traces (even number of 1s)</h4>
<div class="trace-ex">
  <div><code>1001</code>: q0 <i>—1→</i> q1 <i>—0→</i> q1 <i>—0→</i> q1 <i>—1→</i> q0 &nbsp;⇒ ends in q0 ∈ F &nbsp;<span class="ok">accepted</span> (two 1s)</div>
  <div><code>1011</code>: q0 <i>—1→</i> q1 <i>—0→</i> q1 <i>—1→</i> q0 <i>—1→</i> q1 &nbsp;⇒ ends in q1 ∉ F &nbsp;<span class="bad">rejected</span> (three 1s)</div>
</div>
<p><strong>The empty string.</strong> With no symbols to read, the DFA stays in q<sub>0</sub>. So ε is accepted exactly when q<sub>0</sub> ∈ F — here it is, since zero is an even number.</p>`
    },
    {
      id: 'regular',
      title: 'Regular languages',
      demo: { ex: 'div-3', s: '110' },
      html: `
<p>A <strong>language</strong> is a set of strings. A language is <strong>regular</strong> if some DFA recognises it. (Equivalently: some NFA, or some regular expression, describes it.)</p>
<h4>Regular languages you have already met</h4>
<ul>
  <li>Strings with an even number of 1s.</li>
  <li>Strings ending with 01, starting with 1, or containing 11.</li>
  <li>Binary numbers divisible by 3 — shown below.</li>
</ul>
<h4>A language that is <em>not</em> regular</h4>
<p>{ 0<sup>n</sup>1<sup>n</sup> : n ≥ 0 } — the same number of 0s followed by 1s — needs to count arbitrarily high, but a DFA has only finitely many states. (You can prove this formally with the <em>pumping lemma</em>.)</p>
<h4>Closure properties</h4>
<p>Regular languages stay regular under <strong>union</strong>, <strong>intersection</strong>, <strong>complement</strong>, <strong>concatenation</strong> and <strong>Kleene star</strong>. For example, to get the complement of a language, simply swap accepting and non-accepting states of a complete DFA.</p>`
    }
  ];

  /* ======================= QUIZ ======================= */
  AL.quiz = [
    {
      q: 'In the definition DFA = (Q, Σ, δ, q0, F), which component is the transition function?',
      options: ['Q', 'Σ', 'δ', 'F'],
      answer: 2,
      why: 'δ (delta) is the transition function. Q is the set of states, Σ the alphabet, q0 the start state and F the set of accepting states.'
    },
    {
      q: 'What is the type of the transition function of a DFA?',
      options: ['δ : Q → Σ', 'δ : Q × Σ → Q', 'δ : Σ → 2^Q', 'δ : Q × Q → Σ'],
      answer: 1,
      why: 'δ takes a state and an input symbol and returns exactly one state: δ : Q × Σ → Q.'
    },
    {
      q: 'How many transitions must a (complete) DFA have for each state and each input symbol?',
      options: ['Zero or one', 'At least one', 'Exactly one', 'Any number'],
      answer: 2,
      why: 'Determinism means exactly one next state for every (state, symbol) pair — never zero, never two.'
    },
    {
      q: 'What does a double circle around a state mean in a DFA diagram?',
      options: ['It is the initial state', 'It is an accepting state', 'It is a dead state', 'It has a self-loop'],
      answer: 1,
      why: 'Double circles mark the accepting (final) states — the members of F. The initial state is marked by an arrow coming from nowhere.'
    },
    {
      q: 'When is the empty string ε accepted by a DFA?',
      options: ['Always', 'Never', 'Exactly when the initial state is an accepting state', 'Exactly when the DFA has a self-loop'],
      answer: 2,
      why: 'Reading ε moves nowhere, so the machine ends in q0. It is accepted exactly when q0 ∈ F.'
    },
    {
      q: 'The "even number of 1s" DFA starts in q0 (accepting). In which state does it end after reading 1101?',
      options: ['q0, and it accepts', 'q0, and it rejects', 'q1, and it rejects', 'q1, and it accepts'],
      answer: 2,
      why: '1101 contains three 1s (odd), so the parity flips three times: q0 → q1 → q0 → q0 → q1. q1 is not accepting, so the string is rejected.'
    },
    {
      q: 'Which of these languages over {0,1} is regular?',
      options: [
        '{ 0ⁿ1ⁿ : n ≥ 0 }',
        'Strings with an even number of 1s',
        '{ ww : w ∈ {0,1}* }',
        'Palindromes'
      ],
      answer: 1,
      why: 'Parity needs one bit of memory, so a 2-state DFA works. The other three need unbounded memory (counting or remembering a whole half of the string), which no finite automaton has.'
    },
    {
      q: 'What is a trap (dead) state?',
      options: [
        'An accepting state with no outgoing transitions',
        'A non-accepting state that loops to itself on every symbol',
        'The initial state',
        'A state that can never be removed'
      ],
      answer: 1,
      why: 'Once the DFA enters a trap state it can never leave and never accept. It is the usual way to make a partial DFA complete.'
    }
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = AL;
})(typeof window !== 'undefined' ? window : globalThis);
