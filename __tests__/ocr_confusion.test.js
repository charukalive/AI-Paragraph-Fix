const { resolveConfusions } = require('../ocr/ocr_confusion_resolver');

test('Thls -> This and wlth -> with', () => {
  expect(resolveConfusions('Thls').candidate).toBe('This');
  expect(resolveConfusions('wlth').candidate.toLowerCase()).toBe('with');
});

test('rn -> m and 0->o inside words', () => {
  expect(resolveConfusions('fo0d').candidate.toLowerCase()).toBe('food');
  expect(resolveConfusions('ca rn e').candidate).toBe('ca rn e');
});
