// Test harness for the current formatter logic from index.html
// Run with: node test_formatter.js

function formatTextOriginal(text) {
  // Matches the logic inside index.html (current behavior)
  let cleanedText = text
    .replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, '$2')
    .replace(/(\*|_)(?=\S)([\s\S]*?\S)\1/g, '$2');

  let fixedText = cleanedText
    .replace(/([.?!])(?=[^\s.\n\t])/g, '$1 ')
    .replace(/\.\s*\.\s*\./g, '...')
    .replace(/\.{4,}/g, '...');

  let lines = fixedText.replace(/\r\n/g, '\n').split('\n');

  const isLabel = (line) => /^[\s*_-]*[\w\u0D80-\u0DFF\s.-]{2,30}:/.test(line);
  const isPhoneLine = (line) => /(?:\+?\d{1,3}[\s-]?)?\d{2,3}[\s-]?\d{3}[\s-]?\d{4}/.test(line) && line.length < 80;
  const isEmojiHeader = (line) => /^[\s*_-]*(\p{Emoji_Presentation}|[🏦📞📍🏠💼🚀✨🎯💡🔥👍🎁📱🌟💰📊])/u.test(line);
  const isFooter = (line) => /^[\s*]*[-—_]{2,}/.test(line);

  lines = lines.map(l => l.trim());
  let result = [];
  let buffer = [];

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    if (line === '') {
      if (buffer.length > 0) {
        result.push(buffer.join('\n'));
        buffer = [];
      }
      continue;
    }

    if (isEmojiHeader(line) || isFooter(line)) {
      if (buffer.length > 0) {
        result.push(buffer.join('\n'));
        buffer = [];
      }
      buffer.push(line);
      continue;
    }

    if (buffer.length > 0 && isEmojiHeader(buffer[0])) {
      if (line.length < 80 && !isEmojiHeader(line) && !isFooter(line)) {
        buffer.push(line);
        continue;
      } else {
        result.push(buffer.join('\n'));
        buffer = [];
      }
    }

    if (isLabel(line) || isPhoneLine(line)) {
      if (buffer.length > 0 && !isLabel(buffer[buffer.length-1]) && !isPhoneLine(buffer[buffer.length-1])) {
        result.push(buffer.join('\n'));
        buffer = [];
      }
      buffer.push(line);
      continue;
    }

    if (buffer.length > 0) {
      result.push(buffer.join('\n'));
      buffer = [];
    }
    result.push(line);
  }

  if (buffer.length > 0) {
    result.push(buffer.join('\n'));
  }

  let formattedText = result
    .map(block => block.trim())
    .filter(block => block !== '')
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n');

  return formattedText;
}

const tests = [
  {
    name: 'No spaces after punctuation',
    input: "Hello world.This is a test!Isn't it cool?",
  },
  {
    name: 'With NBSP characters',
    input: "Hello\u00A0world.This\u00A0is a test!Isn't it cool?",
  },
  {
    name: 'Unicode ellipsis and ideographic',
    input: "Wait…What happened?Go check。Really!Yes?",
  },
  {
    name: 'Abbreviations',
    input: "Dr. Smith arrived.He said hello.Prof. Jones replied.",
  },
  {
    name: 'URL nearby punctuation',
    input: "Visit https://example.com.This is the site.",
  },
  {
    name: 'Multiline with labels and phone',
    input: "Name: Alice\nPhone: +1 555-123-4567\nAddress: Somewhere\n\nThanks.",
  },
  {
    name: 'Markdown bold markers',
    input: '**Hello** this is *bold* text.__Nice__',
  }
];

for (const t of tests) {
  console.log('--- Test:', t.name, '---');
  console.log('Input:\n', t.input);
  console.log('\nOutput:\n', formatTextOriginal(t.input));
  console.log('\n');
}
