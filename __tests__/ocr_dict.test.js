const { bestDictionaryMatch } = require('../ocr/dictionary_corrector');

test('scanncd -> scanned via dictionary match', () => {
  const res = bestDictionaryMatch('scanncd');
  expect(res.candidate).toBe('scanned');
});

test('generation misspelling corrected', () => {
  const res = bestDictionaryMatch('generatlon');
  expect(res.candidate).toBe('generation');
});
