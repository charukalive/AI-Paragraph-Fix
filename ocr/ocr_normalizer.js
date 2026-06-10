// OCR Normalizer: clean up common artifacts from OCR/screenshot text
function normalizeText(text) {
  if (!text) return '';
  let t = text;
  // Normalize unicode spacing and quotes
  t = t.replace(/[\u00A0\u200B\u200C\u200D\uFEFF]/g, ' ');
  t = t.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  // Remove weird control chars
  t = t.replace(/[^\S\n\r\t]+/g, ' ');
  // Normalize em/en-dash to comma+space and fix broken hyphenation at line breaks
  t = t.replace(/[\u2013\u2014]/g, ', ');
  t = t.replace(/-\n\s*/g, '');
  t = t.replace(/\n{2,}/g, '\n\n');
  return t.trim();
}

module.exports = { normalizeText };
