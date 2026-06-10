const { repairText } = require('../ocr/ocr_repair_engine');

test('Repairs simple OCR sentence', () => {
  const input = 'Thls ls a scan wlth broken words and scanncd text.';
  const res = repairText(input, {threshold: 0.5});
  expect(res.text.toLowerCase()).toContain('this is a scan with broken words');
  // Ensure corrected 'scanncd' -> 'scanned'
  expect(res.text.toLowerCase()).toContain('scanned');
  expect(res.totalCorrections).toBeGreaterThanOrEqual(2);
});
