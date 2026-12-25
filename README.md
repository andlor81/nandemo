# <img src="favicon.svg" width="32" alt=""> Nandemo

**[Play it in your browser](https://andlor81.github.io/nandemo/)**

A logic workshop that starts with a single NAND gate. The name (何でも) is Japanese for "anything", which is what you can build from it.

You wire up twelve chips, from NOT to a flip-flop. Every chip you solve becomes a part for the next one, and it works exactly like the circuit you built.

NOT · AND · OR · NOR · XOR · SELECT · HALF ADD · FULL ADD · ADD 4 · LATCH · FLIP-FLOP · BLINKER

Every level is a little story about **Nando**, a NAND gate whose red nose glows when it's switched on. If you prefer plain truth tables, switch off "With Nando" at the top. Both modes are available in English, German and Japanese:

| | With Nando | Plain |
|---|---|---|
| English | [open](https://andlor81.github.io/nandemo/#kids-en) | [open](https://andlor81.github.io/nandemo/#en) |
| Deutsch | [öffnen](https://andlor81.github.io/nandemo/#kids-de) | [öffnen](https://andlor81.github.io/nandemo/#de) |
| 日本語 | [ひらく](https://andlor81.github.io/nandemo/#kids-ja) | [開く](https://andlor81.github.io/nandemo/#ja) |

Each level shows the smallest number of NANDs I know of. If you beat one, please open an issue!

## Run it locally

There is no build step and nothing to install. Open `index.html` in a browser.

## Files

| File | What it does |
|---|---|
| `logic.js` | The simulator. No DOM, so it also runs in Node |
| `levels.js` | The levels and their checks |
| `text.js` | All texts in three languages |
| `index.html` | The interface |
| `test/test.js` | Tests. Run them with `node test/test.js` |

## How the simulator works

A circuit is a list of parts and a list of wires. Before it runs, every chip is replaced by what's inside it, until only NAND gates are left.

Then all gates switch at the same time, again and again, until nothing changes any more. So every gate has a delay of one step, and glitches happen just as they do in hardware. For example, a latch built from the usual four-gate selector loses its value, because for one step neither input is selected.

Two crossed gates can also keep swapping forever if they are exactly equally fast. Real gates never are, so after a while the simulator updates them one after the other. If the circuit still doesn't settle, it says so.

## More from the same workshop

- [Tanuki-8](https://andlor81.github.io/tanuki-8/): a tiny 8-bit computer with an assembler and a debugger that runs backwards
- [Suzumushi](https://andlor81.github.io/suzumushi/): a modular synthesizer where you can see every wave
- [Arinko](https://andlor81.github.io/arinko/): an ant colony where three simple rules turn into roads

## Credits

Written by Claude (Anthropic).
