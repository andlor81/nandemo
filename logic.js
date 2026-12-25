// Nandemo: circuits made of NAND gates. No DOM in here, so it also runs in Node.
//
// A circuit is { parts: [{ id, type, x, y }], wires: [[from, output number, to, input number]] }.
// The pins at the edge of the board are parts too: wires start at 'in' and end at 'out'.
(function (root) {
class Sim {
  // lib(type) returns the chip { ins, outs, circuit } for everything that isn't a NAND.
  constructor(circuit, nIn, nOut, lib) {
    this.gates = []; this.alias = [0]; // wire 0 is always 0: that's what an open input reads
    this.pins = Array.from({ length: nIn }, () => this.wire());
    this.of = {};
    this.outs = this.add(circuit, this.pins, nOut, lib, this.of);
    const end = n => { for (let i = 0; this.alias[n] !== n; i++) { if (i > this.alias.length) return 0; n = this.alias[n]; } return n; };
    this.gates = this.gates.map(g => g.map(end)); this.outs = this.outs.map(end);
    for (const id in this.of) this.of[id] = this.of[id].map(end);
    this.v = new Uint8Array(this.alias.length); this.next = new Uint8Array(this.gates.length); this.stable = true;
  }
  wire() { this.alias.push(this.alias.length); return this.alias.length - 1; }

  // Replaces every chip by what's inside it, until only NANDs are left.
  add(circuit, inputs, nOut, lib, of) {
    const chip = {};
    for (const p of circuit.parts) { chip[p.id] = p.type === 'nand' ? { ins: ['', ''], outs: [''] } : lib(p.type); of[p.id] = chip[p.id].outs.map(() => this.wire()); }
    const src = (to, n) => { const w = circuit.wires.find(q => q[2] === to && q[3] === n); return !w ? 0 : (w[0] === 'in' ? inputs[w[1]] : of[w[0]]?.[w[1]]) ?? 0; };
    for (const p of circuit.parts) {
      const c = chip[p.id], ins = c.ins.map((_, n) => src(p.id, n));
      if (p.type === 'nand') this.gates.push([ins[0], ins[1], of[p.id][0]]);
      else this.add(c.circuit, ins, c.outs.length, lib, {}).forEach((w, n) => { this.alias[of[p.id][n]] = w; });
    }
    return Array.from({ length: nOut }, (_, n) => src('out', n));
  }

  // Sets the inputs and lets the signals run until nothing changes any more.
  set(bits) {
    const { v, gates, next } = this;
    bits.forEach((b, n) => { v[this.pins[n]] = b ? 1 : 0; });
    // First like real gates: all at the same time, each one a moment late.
    for (let t = 0; t < 40 + gates.length * 3; t++) {
      let moved = false;
      for (let g = 0; g < gates.length; g++) { next[g] = v[gates[g][0]] & v[gates[g][1]] ^ 1; if (next[g] !== v[gates[g][2]]) moved = true; }
      for (let g = 0; g < gates.length; g++) v[gates[g][2]] = next[g];
      if (!moved) { this.stable = true; return this.read(); }
    }
    // Two gates can keep swapping forever if they are exactly equally fast. Real ones never are, so now one after the other.
    for (let t = 0; t < 40 + gates.length; t++) {
      let moved = false;
      for (const [a, b, o] of gates) { const n = v[a] & v[b] ^ 1; if (n !== v[o]) { v[o] = n; moved = true; } }
      if (!moved) { this.stable = true; return this.read(); }
    }
    this.stable = false; return this.read();
  }
  read() { return this.outs.map(o => this.v[o]); }
}
root.Nandemo = { Sim };
})(globalThis);
