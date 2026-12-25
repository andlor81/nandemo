// Run with: node test/test.js
require('../logic.js'); require('../levels.js');
const assert = require('assert');
const { Sim } = Nandemo, { levels, check } = NandemoLevels;
const c = (ids, wires) => ({ parts: ids.map(id => ({ id, type: 'nand' })), wires });
const none = () => { throw Error('no other chips here'); };

// The gate itself, and open inputs read 0.
const nand = c(['g'], [['in', 0, 'g', 0], ['in', 1, 'g', 1], ['g', 0, 'out', 0]]), s = new Sim(nand, 2, 1, none);
assert.deepEqual([[0, 0], [0, 1], [1, 0], [1, 1]].map(i => s.set(i)[0]), [1, 1, 1, 0]);
assert.deepEqual(new Sim(c(['g'], [['g', 0, 'out', 0]]), 0, 1, none).set([]), [1]);

// Chips inside chips are taken apart down to the last NAND.
const lib = t => ({ box: { ins: ['a', 'b'], outs: ['q'], circuit: nand }, crate: { ins: ['a', 'b'], outs: ['q'], circuit: { ...nand, parts: [{ id: 'g', type: 'box' }] } } })[t];
const deep = new Sim({ parts: [{ id: 'g', type: 'crate' }], wires: nand.wires }, 2, 1, lib);
assert.equal(deep.gates.length, 1); assert.deepEqual(deep.set([1, 1]), [0]);

// A gate that contradicts itself never rests. Two crossed gates settle and remember.
const ring = new Sim(c(['g'], [['g', 0, 'g', 0], ['g', 0, 'g', 1], ['g', 0, 'out', 0]]), 0, 1, none); ring.set([]); assert.equal(ring.stable, false);
const pair = new Sim(c(['p', 'q'], [['in', 0, 'p', 0], ['q', 0, 'p', 1], ['in', 1, 'q', 0], ['p', 0, 'q', 1], ['p', 0, 'out', 0]]), 2, 1, none);
assert.deepEqual([[1, 1], [0, 1], [1, 1], [1, 0], [1, 1]].map(i => pair.set(i)[0]).slice(1), [1, 1, 0, 0]); assert(pair.stable);

// A wire that only runs in a circle doesn't hang anything.
const pass = { ins: ['a'], outs: ['q'], circuit: { parts: [], wires: [['in', 0, 'out', 0]] } };
assert.deepEqual(new Sim({ parts: [{ id: 'x', type: 'pass' }], wires: [['x', 0, 'x', 0], ['x', 0, 'out', 0]] }, 0, 1, () => pass).set([]), [0]);

// An empty board solves nothing. (Solutions are left out on purpose.)
for (const l of levels) assert(!check(l, c([], []), none).ok, l.id);
// Every language has the same texts, and none is empty.
require('../text.js');
const { text } = NandemoText, shape = (x, path = '') => typeof x === 'object' ? Object.keys(x).flatMap(k => shape(x[k], path + '.' + k)) : [path + ':' + typeof x];
for (const l of ['de', 'ja']) assert.deepEqual(shape(text[l]).sort(), shape(text.en).sort(), l);
const full = x => typeof x === 'object' ? Object.values(x).every(full) : typeof x !== 'string' || x.length > 0;
for (const l in text) assert(full({ ...text[l], kidsUi: 0 }), l); for (const l of levels) assert(text.en.levels[l.id] && text.en.story[l.id], l.id);
console.log('All tests passed');
