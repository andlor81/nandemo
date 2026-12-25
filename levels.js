// The chips to build, in order. Each solved chip becomes a part for the ones after it.
(function (root) {
const { Sim } = root.Nandemo;
const num = b => b.reduce((n, x) => n * 2 + x, 0), bits = (n, w) => Array.from({ length: w }, (_, i) => n >> (w - 1 - i) & 1);
// want(inputs) describes chips without memory. steps/model describe chips that remember.
// par is the smallest number of NANDs I know of.
const levels = [
  { id: 'not', name: 'NOT', ins: ['in'], outs: ['out'], par: 1, want: ([a]) => [1 - a] },
  { id: 'and', name: 'AND', ins: ['a', 'b'], outs: ['out'], par: 2, want: ([a, b]) => [a & b] },
  { id: 'or', name: 'OR', ins: ['a', 'b'], outs: ['out'], par: 3, want: ([a, b]) => [a | b] },
  { id: 'nor', name: 'NOR', ins: ['a', 'b'], outs: ['out'], par: 4, want: ([a, b]) => [1 - (a | b)] },
  { id: 'xor', name: 'XOR', ins: ['a', 'b'], outs: ['out'], par: 4, want: ([a, b]) => [a ^ b] },
  { id: 'mux', name: 'SELECT', ins: ['a', 'b', 'pick'], outs: ['out'], par: 4, want: ([a, b, p]) => [p ? b : a] },
  { id: 'half', name: 'HALF ADD', ins: ['a', 'b'], outs: ['2', '1'], par: 5, want: ([a, b]) => [a & b, a ^ b] },
  { id: 'full', name: 'FULL ADD', ins: ['a', 'b', 'c'], outs: ['2', '1'], par: 9, want: ([a, b, c]) => bits(a + b + c, 2) },
  { id: 'add4', name: 'ADD 4', ins: ['a8', 'a4', 'a2', 'a1', 'b8', 'b4', 'b2', 'b1'], outs: ['16', '8', '4', '2', '1'], par: 32, want: i => bits(num(i.slice(0, 4)) + num(i.slice(4)), 5) },
  { id: 'latch', name: 'LATCH', ins: ['data', 'store'], outs: ['out'], par: 4, memory: true,
    steps: [[0, 1], [0, 0], [1, 0], [1, 1], [1, 0], [0, 0], [1, 0], [0, 0], [0, 1], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1], [0, 0]], model: (q, [d, s]) => s ? d : q },
  { id: 'flip', name: 'FLIP-FLOP', ins: ['data', 'clock'], outs: ['out'], par: 8, memory: true, anyStart: true,
    steps: [[0, 0], [0, 1], [1, 1], [1, 0], [0, 0], [1, 0], [1, 1], [0, 1], [1, 1], [0, 1], [0, 0], [0, 1], [1, 1], [1, 0], [1, 1], [1, 0], [0, 0], [0, 1]], model: (q, [d, c], was) => c && !was[1] ? d : q },
  { id: 'blink', name: 'BLINKER', ins: ['clock'], outs: ['out'], par: 8, memory: true, anyStart: true,
    steps: [[0], [1], [0], [1], [0], [1], [0], [1], [0], [1]], model: (q, [c], was) => c && !was[0] ? 1 - q : q },
];
const sandbox = { id: 'free', name: 'Free board', ins: ['1', '2', '3', '4', '5', '6', '7', '8'], outs: ['1', '2', '3', '4', '5', '6', '7', '8'] };

// Returns { ok: true, nands }, or what went wrong: { ok: false, at, want, got, stable } and, for chips that remember, step and before.
function check(level, circuit, lib) {
  const sim = new Sim(circuit, level.ins.length, level.outs.length, lib), wrong = (want, got) => !sim.stable || want.some((w, k) => w !== got[k]), bad = (at, want, got) => ({ ok: false, at, want, got, stable: sim.stable });
  if (!level.memory) {
    const n = 1 << level.ins.length, order = [...Array(n).keys()]; // forwards and backwards, so nothing gets away with remembering
    for (const c of [...order, ...order.reverse()]) { const i = bits(c, level.ins.length), want = level.want(i), got = sim.set(i); if (wrong(want, got)) return bad(i, want, got); }
  } else {
    let q = 0, was = level.ins.map(() => 0);
    for (let s = 0; s < level.steps.length; s++) {
      const i = level.steps[s], got = sim.set(i);
      // Chips that wait for a clock may start with either value.
      if (level.anyStart && s === 0) { if (!sim.stable) return bad(i, [0], got); q = got[0]; was = i; continue; }
      q = level.model(q, i, was);
      if (wrong([q], got)) return { ...bad(i, [q], got), step: s + 1, before: s ? was : null };
      was = i;
    }
  }
  return { ok: true, nands: sim.gates.length };
}
root.NandemoLevels = { levels, sandbox, check, bits, num };
})(globalThis);
