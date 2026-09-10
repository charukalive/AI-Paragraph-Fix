// Lightweight SymSpell-like implementation (deletes dictionary)
const fs = require('fs');
const path = require('path');
const wordFreq = require('./word_freq.json');

function generateDeletes(word, maxDist) {
  const deletes = new Set();
  function helper(s, dist, start) {
    if (dist === 0) return;
    for (let i = start; i < s.length; i++) {
      const d = s.slice(0, i) + s.slice(i+1);
      if (!deletes.has(d)) {
        deletes.add(d);
        helper(d, dist-1, i);
      }
    }
  }
  helper(word, maxDist, 0);
  return Array.from(deletes);
}

// Build deletes map from wordFreq
const MAX_EDIT_DIST = 2;
const deletesMap = Object.create(null); // delete form -> Set of words
for (const w in wordFreq) {
  const deletes = generateDeletes(w, MAX_EDIT_DIST);
  deletes.forEach(d => {
    if (!deletesMap[d]) deletesMap[d] = new Set();
    deletesMap[d].add(w);
  });
}

function getCandidates(word) {
  const cand = new Map();
  // exact
  if (wordFreq[word]) cand.set(word, {dist:0, freq: wordFreq[word]});
  // iterate deletes of the input
  const deletes = generateDeletes(word, MAX_EDIT_DIST);
  deletes.forEach(d => {
    const targets = deletesMap[d];
    if (!targets) return;
    targets.forEach(t => {
      // compute edit distance roughly by length diff (cheap)
      const dist = Math.abs(t.length - word.length);
      const prev = cand.get(t);
      const score = wordFreq[t] || 0;
      if (!prev || (dist < prev.dist) || (dist === prev.dist && score > prev.freq)) {
        cand.set(t, {dist, freq: score});
      }
    });
  });
  // return sorted candidates array
  return Array.from(cand.entries()).map(([w,info]) => ({w, dist: info.dist, freq: info.freq})).sort((a,b)=> (a.dist-b.dist)||(b.freq-a.freq));
}

module.exports = { getCandidates };
