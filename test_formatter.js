// Test harness using the exported formatter from app.js
const { formatText } = require('./app.js');

const tests = [
  { name: 'No spaces after punctuation', input: "Hello world.This is a test!Isn't it cool?" },
  { name: 'With NBSP characters', input: "Hello\u00A0world.This\u00A0is a test!Isn't it cool?" },
  { name: 'Unicode ellipsis and ideographic', input: "Wait…What happened?Go check。Really!Yes?" },
  { name: 'Abbreviations', input: "Dr. Smith arrived.He said hello.Prof. Jones replied." },
  { name: 'URL nearby punctuation', input: "Visit https://example.com.This is the site." },
  { name: 'Multiline with labels and phone', input: "Name: Alice\nPhone: +1 555-123-4567\nAddress: Somewhere\n\nThanks." },
  { name: 'Markdown bold markers', input: '**Hello** this is *bold* text.__Nice__' }
];

for (const t of tests) {
  console.log('--- Test:', t.name, '---');
  console.log('Input:\n', t.input);
  console.log('\nOutput:\n', formatText(t.input));
  console.log('\n');
}
