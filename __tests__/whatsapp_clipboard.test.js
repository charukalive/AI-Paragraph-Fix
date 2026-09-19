const { cleanWhatsAppClipboard, cleanGeminiNotebook, detectChatType, cleanDetectedText } = require('../app.js');

describe('WhatsApp Clipboard Cleaner', () => {
  it('should remove timestamp and phone number sender', () => {
    const input = '[8/10, 3:36 PM] +94 77 493 2955: NO:10/3 degaldoruwa gunnapana kandy\n[8/10, 3:38 PM] +94 77 493 2955: puluwannam chandanawa ikmanata ewannako🙏🙏🙏🙏🙏🙏🙏';
    const expected = 'NO:10/3 degaldoruwa gunnapana kandy\npuluwannam chandanawa ikmanata ewannako🙏🙏🙏🙏🙏🙏🙏';
    expect(cleanWhatsAppClipboard(input)).toBe(expected);
  });

  it('should remove timestamp and named sender', () => {
    const input = '[8/5, 4:03 PM] Sameera Pet Services: Sathi dekak wage tiyanna wei\n[8/7, 12:25 PM] Sameera Pet Services: 0712001555\n[8/7, 12:25 PM] Sameera Pet Services: Ado kauda hadala tiyenne';
    const expected = 'Sathi dekak wage tiyanna wei\n0712001555\nAdo kauda hadala tiyenne';
    expect(cleanWhatsAppClipboard(input)).toBe(expected);
  });

  it('should preserve unicode text (Sinhala)', () => {
    const input = '[8/10, 6:39 PM] Charuka: පූස් පැටව් තුන් දෙනෙක් ඉන්නවා. හොරණ. ගැහැනු සතුන් තුන් දෙනෙක්.';
    const expected = 'පූස් පැටව් තුන් දෙනෙක් ඉන්නවා. හොරණ. ගැහැනු සතුන් තුන් දෙනෙක්.';
    expect(cleanWhatsAppClipboard(input)).toBe(expected);
  });

  it('should handle mixed senders in single conversation', () => {
    const input = '[8/5, 4:03 PM] Sameera Pet Services: First message\n[8/10, 6:39 PM] Charuka: Second message';
    const expected = 'First message\nSecond message';
    expect(cleanWhatsAppClipboard(input)).toBe(expected);
  });

  it('should return empty string for empty input', () => {
    expect(cleanWhatsAppClipboard('')).toBe('');
  });

  it('should return empty string for null input', () => {
    expect(cleanWhatsAppClipboard(null)).toBe('');
  });

  it('should handle lines without WhatsApp format', () => {
    const input = 'Regular text line\n[8/10, 3:36 PM] +94 77 493 2955: Message with timestamp\nAnother regular line';
    const expected = 'Regular text line\nMessage with timestamp\nAnother regular line';
    expect(cleanWhatsAppClipboard(input)).toBe(expected);
  });

  it('should preserve emojis and special characters in messages', () => {
    const input = '[8/10, 3:36 PM] User: Hello 👋 with emoji! 🎉';
    const expected = 'Hello 👋 with emoji! 🎉';
    expect(cleanWhatsAppClipboard(input)).toBe(expected);
  });

  it('should handle multiple spaces in sender name', () => {
    const input = '[8/5, 4:03 PM] Business Name Inc: Message text';
    const expected = 'Message text';
    expect(cleanWhatsAppClipboard(input)).toBe(expected);
  });

  it('should handle AM time format', () => {
    const input = '[8/10, 9:15 AM] Sender Name: Morning message';
    const expected = 'Morning message';
    expect(cleanWhatsAppClipboard(input)).toBe(expected);
  });

  it('should filter out empty lines after cleaning', () => {
    const input = '[8/10, 3:36 PM] User: Message\n\n[8/10, 3:38 PM] User: Another message';
    const expected = 'Message\nAnother message';
    expect(cleanWhatsAppClipboard(input)).toBe(expected);
  });

  it('should detect WhatsApp content and auto clean it', () => {
    const input = '[8/10, 3:36 PM] +94 77 493 2955: First message\n[8/10, 3:38 PM] User: Second message';
    expect(detectChatType(input)).toBe('whatsapp');
    expect(cleanDetectedText(input)).toBe('First message\nSecond message');
  });

  it('should return plain text for non-WhatsApp input', () => {
    const input = 'This is just regular text.\nAnother sentence.';
    expect(detectChatType(input)).toBe('plain');
    expect(cleanDetectedText(input)).toBe('This is just regular text.\nAnother sentence.');
  });

  it('should remove Gemini Notebook markdown markers while preserving content', () => {
    const input = '### **ජලභීතිකා රෝගය තුරන් කිරීම**\n\n- **බලපත්‍ර ගාස්තුව**: අදාළ පළාත් පාලන ආයතනය වෙත ගෙවිය යුතුය.\n\n🐕 වැඩි විස්තර දැනගැනීමට කැමතිද?';
    const expected = 'ජලභීතිකා රෝගය තුරන් කිරීම\n\n- බලපත්‍ර ගාස්තුව: අදාළ පළාත් පාලන ආයතනය වෙත ගෙවිය යුතුය.\n\n🐕 වැඩි විස්තර දැනගැනීමට කැමතිද?';
    expect(cleanGeminiNotebook(input)).toBe(expected);
  });
});
