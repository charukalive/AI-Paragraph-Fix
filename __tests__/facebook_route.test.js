const { hasProposedTopicsBlock, formatText, cleanFacebookPost } = require('../app.js');

test('detects proposed topics blocks', () => {
  expect(hasProposedTopicsBlock('යෝජිත මාතෘකා:\n1. Topic')).toBe(true);
  expect(hasProposedTopicsBlock('යෝජිත සංවේදී මාතෘකා කිහිපයක්:\n1. Topic')).toBe(true);
  expect(hasProposedTopicsBlock('Just a normal post')).toBe(false);
});

test('facebook cleanup still removes topics while normal text falls back to default formatting', () => {
  const proposed = 'යෝජිත මාතෘකා:\n1. A\nSelected title\nBody text';
  expect(cleanFacebookPost(proposed)).not.toContain('යෝජිත මාතෘකා');

  const normal = 'hello world.This is a test!Isn\'t it cool?';
  expect(formatText(normal)).toBe('hello world. This is a test! Isn\'t it cool?');
});
