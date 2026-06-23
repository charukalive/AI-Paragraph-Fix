const { hasProposedTopicsBlock, formatText, cleanFacebookPost } = require('../app.js');

test('detects proposed topics blocks', () => {
  expect(hasProposedTopicsBlock('යෝජිත මාතෘකා:\n1. Topic')).toBe(true);
  expect(hasProposedTopicsBlock('යෝජිත සංවේදී මාතෘකා කිහිපයක්:\n1. Topic')).toBe(true);
  expect(hasProposedTopicsBlock('මාතෘකා යෝජනා:\n1. Topic')).toBe(true);
  expect(hasProposedTopicsBlock('Just a normal post')).toBe(false);
});

test('facebook cleanup still removes topics while normal text falls back to default formatting', () => {
  const proposed = 'යෝජිත මාතෘකා:\n1. A\nSelected title\nBody text';
  expect(cleanFacebookPost(proposed)).not.toContain('යෝජිත මාතෘකා');

  const normal = 'hello world.This is a test!Isn\'t it cool?';
  expect(formatText(normal)).toBe('hello world. This is a test! Isn\'t it cool?');
});

test('cleans මාතෘකා යෝජනා format and preserves final post', () => {
  const input = `මාතෘකා යෝජනා:
 1. මහමඟ අසරණ වූ ජීවිත හතරකට හදිසි පිහිටක්...
 2. වේදනාවෙන් ඉකිබිඳින පුංචි පැටියෙක් සහ බියෙන් ගැහෙන අම්මලා...
 3. රෝදයකට යටවී කකුලක් බිඳුණු අහිංසකාවියට සහ තවත් ජීවිත තුනකට ජීවත් වීමේ වරමක්...
රෝදයකට යටවී කකුලක් බිඳුණු අහිංසකාවියට සහ තවත් ජීවිත තුනකට ජීවත් වීමේ වරමක්... 🥺💔
පානදුර බස් නැවතුම්පොළේ දුවපැන ඇවිදපු අහිංසක පුංචි පැටියෙක් අද බස් රෝදයකට යටවෙලා කකුලක් බිඳී මහමඟ දැඩි වේදනාවෙන් විඳවමින් ඉන්නවා.
--- ලැබුණු පණිවිඩයකි ---`;

  const output = cleanFacebookPost(input);

  expect(output).not.toContain('මාතෘකා යෝජනා');
  expect(output).not.toContain('1. මහමඟ අසරණ වූ ජීවිත හතරකට හදිසි පිහිටක්');
  expect(output).toContain('රෝදයකට යටවී කකුලක් බිඳුණු අහිංසකාවියට සහ තවත් ජීවිත තුනකට ජීවත් වීමේ වරමක්... 🥺💔');
  expect(output).toContain('පානදුර බස් නැවතුම්පොළේ දුවපැන ඇවිදපු අහිංසක පුංචි පැටියෙක් අද බස් රෝදයකට යටවෙලා කකුලක් බිඳී මහමඟ දැඩි වේදනාවෙන් විඳවමින් ඉන්නවා.');
});
