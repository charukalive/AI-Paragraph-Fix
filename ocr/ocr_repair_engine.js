const { normalizeText } = require('./ocr_normalizer');
const { resolveConfusions } = require('./ocr_confusion_resolver');
const { bestDictionaryMatch } = require('./dictionary_corrector');
const { scoreCorrection } = require('./confidence_scorer');
const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, 'ocr_config.json');
let config = {};
try { config = JSON.parse(fs.readFileSync(configPath, 'utf8')); } catch (e) { config = {}; }

const protectedRegex = {
  url: /(https?:\/\/[^\s]+)/i,
  email: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
  phone: /(?:\+?\d[\d\s-]{6,}\d)/,
  hashtag: /#[\w]+/,
  username: /@[\w]+/,
  currency: /\$\s?\d+|USD\s?\d+/
};

function isProtected(token) {
  if (!token) return false;
  for (const k in protectedRegex) if (protectedRegex[k].test(token)) return true;
  // config protected words
  if (config.protected && config.protected.includes(token)) return true;
  return false;
}

function repairText(text, options={threshold:0.6, maxCorrections: 1000}) {
  const normalized = normalizeText(text || '');
  const words = normalized.split(/(\s+)/); // keep delimiters
  const report = [];
  let corrections = 0;
  const out = words.map(token => {
    if (/^\s+$/.test(token)) return token;
    if (isProtected(token)) return token;
    // user overrides
    const lower = token.trim();
    if (config.userOverrides && config.userOverrides[lower]) {
      const corrected = config.userOverrides[lower];
      report.push({original: token, corrected, confidence: 0.99, reason: 'userOverride'});
      corrections++; return corrected;
    }
    // confusion resolver
    const conf = resolveConfusions(token);
    if (conf.candidate && conf.candidate.toLowerCase() !== token.toLowerCase()) {
      // check dictionary
      const dict = bestDictionaryMatch(conf.candidate);
      const final = dict.candidate || conf.candidate;
      const confidence = scoreCorrection(token, final, conf.score, dict.freq);
      if (confidence >= options.threshold) {
        report.push({original: token, corrected: final, confidence, reason: 'confusion+dict'});
        corrections++; return final;
      }
    }
    // dictionary-only attempt
    const dict2 = bestDictionaryMatch(token);
    if (dict2.candidate && dict2.candidate.toLowerCase() !== token.toLowerCase()) {
      const confidence = scoreCorrection(token, dict2.candidate, 0.5, dict2.freq);
      if (confidence >= options.threshold) {
        report.push({original: token, corrected: dict2.candidate, confidence, reason: 'dictOnly'});
        corrections++; return dict2.candidate;
      }
    }
    return token;
  });
  return { text: out.join(''), report, totalCorrections: corrections };
}

module.exports = { repairText, isProtected };
