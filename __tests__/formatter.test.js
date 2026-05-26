const { formatText } = require('../app.js');

describe('formatText', () => {
  test('inserts spaces after punctuation', () => {
    const input = "Hello world.This is a test!Isn't it cool?";
    expect(formatText(input)).toBe("Hello world. This is a test! Isn't it cool?");
  });

  test('normalizes NBSP and ellipsis', () => {
    const input = "Hello\u00A0world…Wait!";
    expect(formatText(input)).toBe("Hello world... Wait!");
  });

  test('strips markdown emphasis', () => {
    expect(formatText('**Hello** this is *bold*')).toBe('Hello this is bold');
  });

  test('preserves urls with trailing punctuation', () => {
    const input = "Visit https://example.com.";
    expect(formatText(input)).toBe("Visit https://example.com.");
  });

  test('preserves emails with trailing comma', () => {
    const input = "Contact me at name@example.com,";
    expect(formatText(input)).toBe("Contact me at name@example.com,");
  });

  test('does not break urls mid-domain', () => {
    const input = "Go to https://sub.example.co.uk!Check it out.";
    expect(formatText(input)).toBe("Go to https://sub.example.co.uk! Check it out.");
  });

  test('handles labels and phones', () => {
    const input = "Name: Alice\nPhone: +1 555-123-4567\nThanks.";
    expect(formatText(input)).toContain('Name: Alice');
    expect(formatText(input)).toContain('Phone: +1 555-123-4567');
  });
});
