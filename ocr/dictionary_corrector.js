const fs = require('fs');
const path = require('path');
const wordFreq = require('./word_freq.json');

function levenshtein(a, b, maxDist=2) {
  if (a === b) return 0;
  const al = a.length, bl = b.length;
  if (Math.abs(al - bl) > maxDist) return maxDist+1;
  const dp = Array(al + 1).fill(null).map(() => Array(bl + 1).fill(0));
  for (let i = 0; i <= al; i++) dp[i][0] = i;
  for (let j = 0; j <= bl; j++) dp[0][j] = j;
  for (let i = 1; i <= al; i++) {
    for (let j = 1; j <= bl; j++) {
      const cost = a[i-1] === b[j-1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i-1][j] + 1, dp[i][j-1] + 1, dp[i-1][j-1] + cost);
    }
  }
  return dp[al][bl];
}

function bestDictionaryMatch(word, maxCandidates=5) {
  if (!word) return {candidate: word, distance: 0, freq: 0};
  const lw = word.toLowerCase();
  const candidates = [];
  for (const w in wordFreq) {
    const dist = levenshtein(lw, w, 2);
    if (dist <= 2) candidates.push({w, dist, freq: wordFreq[w]});
  }
  if (candidates.length === 0) return {candidate: word, distance: Infinity, freq: 0};
  candidates.sort((a,b) => (a.dist - b.dist) || (b.freq - a.freq));
  const best = candidates[0];
  return {candidate: best.w, distance: best.dist, freq: best.freq};
}

module.exports = { bestDictionaryMatch };
