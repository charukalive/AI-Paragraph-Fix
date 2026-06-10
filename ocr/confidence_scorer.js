function scoreCorrection(original, candidate, ruleScore=0.6, dictFreq=0) {
  if (!original || !candidate) return 0;
  if (original.toLowerCase() === candidate.toLowerCase()) return 1;
  // base score from rule
  let score = ruleScore;
  // smaller boost if dictionary frequency is high
  if (dictFreq && dictFreq > 5000) score = Math.min(0.95, score + 0.15);
  // penalize long edit distance
  const lenDiff = Math.abs(original.length - candidate.length);
  score = score - Math.min(0.3, lenDiff * 0.06);
  return Math.max(0, Math.min(0.999, score));
}

module.exports = { scoreCorrection };
