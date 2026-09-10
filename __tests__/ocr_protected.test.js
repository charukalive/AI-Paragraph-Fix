const { isProtected } = require('../ocr/ocr_repair_engine');

test('URLs and emails are protected', () => {
  expect(isProtected('https://example.com')).toBe(true);
  expect(isProtected('name@example.com')).toBe(true);
  expect(isProtected('+1 555-123-4567')).toBe(true);
  expect(isProtected('#hashtag')).toBe(true);
  expect(isProtected('@username')).toBe(true);
});
