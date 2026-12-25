// The chips to build, in order. Each solved chip becomes a part for the ones after it.
(function (root) {
const { Sim } = root.Nandemo;
const num = b => b.reduce((n, x) => n * 2 + x, 0), bits = (n, w) => Array.from({ length: w }, (_, i) => n >> (w - 1 - i) & 1);
// want(inputs) describes chips without memory. steps/model describe chips that remember.
// par is the smallest number of NANDs I know of.
const levels = [
  { id: 'not', name: 'NOT', ins: ['in'], outs: ['out'], par: 1, want: ([a]) => [1 - a],
    brief: 'The output is the opposite of the input.', hint: 'One output can feed several inputs, even on the same gate.' },
  { id: 'and', name: 'AND', ins: ['a', 'b'], outs: ['out'], par: 2, want: ([a, b]) => [a & b],
    brief: 'On only if both inputs are on.', hint: 'What does the N in NAND stand for?' },
  { id: 'or', name: 'OR', ins: ['a', 'b'], outs: ['out'], par: 3, want: ([a, b]) => [a | b],
    brief: 'On if at least one input is on.', hint: 'Look at the NAND table from the other side: when is it on? Compare that with what you need.' },
  { id: 'nor', name: 'NOR', ins: ['a', 'b'], outs: ['out'], par: 4, want: ([a, b]) => [1 - (a | b)],
    brief: 'On only if both inputs are off.', hint: 'You already have everything for this one.' },
  { id: 'xor', name: 'XOR', ins: ['a', 'b'], outs: ['out'], par: 4, want: ([a, b]) => [a ^ b],
    brief: 'On if the inputs are different.', hint: 'It works in many ways. For four NANDs, use the first one\'s output twice.' },
  { id: 'mux', name: 'SELECT', ins: ['a', 'b', 'pick'], outs: ['out'], par: 4, want: ([a, b, p]) => [p ? b : a],
    brief: 'If "pick" is off, the output copies a. If it is on, the output copies b.', hint: 'Block the one you don\'t want, then put both together.' },
  { id: 'half', name: 'HALF ADD', ins: ['a', 'b'], outs: ['2', '1'], par: 5, want: ([a, b]) => [a & b, a ^ b],
    brief: 'Adds two bits. 1 + 1 is 2, so there are two outputs: one is worth 2, the other is worth 1.', hint: 'Each output is a chip you know.' },
  { id: 'full', name: 'FULL ADD', ins: ['a', 'b', 'c'], outs: ['2', '1'], par: 9, want: ([a, b, c]) => bits(a + b + c, 2),
    brief: 'Adds three bits. The largest result is 3, and that still fits in two outputs.', hint: 'Add two of them first, then the third. Can both steps produce a 2 at the same time?' },
  { id: 'add4', name: 'ADD 4', ins: ['a8', 'a4', 'a2', 'a1', 'b8', 'b4', 'b2', 'b1'], outs: ['16', '8', '4', '2', '1'], par: 32, want: i => bits(num(i.slice(0, 4)) + num(i.slice(4)), 5),
    say: (i, want, got) => `${num(i.slice(0, 4))} + ${num(i.slice(4))} is ${num(want)}, but I got ${num(got)}.`,
    brief: 'Adds two numbers from 0 to 15. Each pin has the value written on it.', hint: 'Do it like on paper: start on the right, and carry.' },
  { id: 'latch', name: 'LATCH', ins: ['data', 'store'], outs: ['out'], par: 4, memory: true,
    steps: [[0, 1], [0, 0], [1, 0], [1, 1], [1, 0], [0, 0], [1, 0], [0, 0], [0, 1], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1], [0, 0]], model: (q, [d, s]) => s ? d : q, show: q => [q],
    brief: 'The first chip with a memory. While "store" is on, the output copies "data". When "store" goes off, it keeps the last value.', hint: 'Two NANDs that feed each other can remember one bit. Two more decide when it may change.' },
  { id: 'flip', name: 'FLIP-FLOP', ins: ['data', 'clock'], outs: ['out'], par: 8, memory: true,
    steps: [[0, 0], [0, 1], [1, 1], [1, 0], [0, 0], [1, 0], [1, 1], [0, 1], [1, 1], [0, 1], [0, 0], [0, 1], [1, 1], [1, 0], [1, 1], [1, 0], [0, 0], [0, 1]], model: (q, [d, c], was) => c && !was[1] ? d : q, show: q => [q],
    brief: 'It takes over "data" only in the moment when "clock" goes from off to on. At any other time, "data" can do what it likes.', hint: 'Two latches, one after the other, that are never open at the same time.' },
  { id: 'blink', name: 'BLINKER', ins: ['clock'], outs: ['out'], par: 8, memory: true, anyStart: true,
    steps: [[0], [1], [0], [1], [0], [1], [0], [1], [0], [1]], model: (q, [c], was) => c && !was[0] ? 1 - q : q, show: q => [q],
    brief: 'The output changes every time "clock" goes on: on, off, on, off. Chain a few of them and you have a counter.', hint: 'What should a flip-flop store next if it always wants the opposite?' },
];
const sandbox = { id: 'free', name: 'Free board', ins: ['1', '2', '3', '4', '5', '6', '7', '8'], outs: ['1', '2', '3', '4', '5', '6', '7', '8'], brief: 'No goal here. Build whatever you like with the chips you have.' };

// Returns { ok, text, at }: at holds the inputs that went wrong.
function check(level, circuit, lib) {
  const sim = new Sim(circuit, level.ins.length, level.outs.length, lib), list = (names, v) => names.map((n, i) => `${n} = ${v[i]}`).join(', ');
  const bad = (i, want, got) => ({ ok: false, at: i, text: !sim.stable ? `With ${list(level.ins, i)}, the circuit never comes to rest.` : level.say ? level.say(i, want, got) : `With ${list(level.ins, i)}, I expected ${list(level.outs, want)}, but got ${list(level.outs, got)}.` });
  if (!level.memory) {
    const n = 1 << level.ins.length, order = [...Array(n).keys()]; // forwards and backwards, so nothing gets away with remembering
    for (const c of [...order, ...order.reverse()]) { const i = bits(c, level.ins.length), want = level.want(i), got = sim.set(i); if (!sim.stable || want.some((w, k) => w !== got[k])) return bad(i, want, got); }
  } else {
    let q = 0, was = level.ins.map(() => 0);
    for (let s = 0; s < level.steps.length; s++) {
      const i = level.steps[s], got = sim.set(i);
      if (level.anyStart && s === 0) { if (!sim.stable) return bad(i, [0], got); q = got[0]; } else q = level.model(q, i, was);
      // A flip-flop may start with either value, so the first clock decides.
      const known = level.id !== 'flip' || s > 0, want = level.show(q);
      if (known && (!sim.stable || want.some((w, k) => w !== got[k]))) { const r = bad(i, want, got); r.text = `Step ${s + 1} of ${level.steps.length}: ${r.text}`; if (s) r.text += ` Before that: ${list(level.ins, was)}.`; return r; }
      was = i;
    }
  }
  return { ok: true, nands: sim.gates.length, text: '' };
}
root.NandemoLevels = { levels, sandbox, check, bits, num };
})(globalThis);
