// OCR confusion resolver: applies common character/word-level confusion fixes
const defaultConfusions = [
  [/\bThls\b/gi, 'This'],
  [/\bthls\b/gi, 'this'],
  [/\bwlth\b/gi, 'with'],
  [/\bscann?ed\b/gi, 'scanned'],
];

const charConfusions = [
  [/\brn(?=[a-z])/g, 'm'],
  [/\bcl(?=[a-z])/g, 'd'],
  [/\b0(?=[a-z])/g, 'o'],
  [/([a-z])0([a-z])/gi, '$1o$2'],
  [/1(?=[a-z])/g, 'l'],
  [/\|/g, 'l'],
  [/5/g, 's'],
  [/8/g, 'b']
];

function resolveConfusions(word) {
  if (!word) return {candidate: word, applied: [], score: 0};
  let w = word;
  const applied = [];
  defaultConfusions.forEach(([rx, repl]) => {
    if (rx.test(w)) {
      w = w.replace(rx, repl);
      applied.push({from: rx.toString(), to: repl});
    }
  });
  charConfusions.forEach(([rx, repl]) => {
    if (rx.test(w)) {
      w = w.replace(rx, repl);
      applied.push({from: rx.toString(), to: repl});
    }
  });
  const score = applied.length > 0 ? Math.max(0.5, 1 - applied.length * 0.15) : 0;
  return { candidate: w, applied, score };
}

module.exports = { resolveConfusions };
