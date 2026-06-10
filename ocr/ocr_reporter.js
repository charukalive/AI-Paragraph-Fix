function generateReport(reportItems) {
  if (!reportItems || reportItems.length === 0) return 'No corrections made.';
  const lines = reportItems.map((r, i) => `${i+1}. ${r.original} → ${r.corrected} (confidence: ${r.confidence.toFixed(2)}) [${r.reason}]`);
  return `Corrections Made:\n\n${lines.join('\n')}\n\nTotal Corrections: ${reportItems.length}`;
}

module.exports = { generateReport };
