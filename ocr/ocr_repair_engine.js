const { normalizeText } = require('./ocr_normalizer');
const { resolveConfusions } = require('./ocr_confusion_resolver');
const { bestDictionaryMatch } = require('./dictionary_corrector');
const { scoreCorrection } = require('./confidence_scorer');
const fs = require('fs');
const path = require('path');
const wordFreq = require('./word_freq.json');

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
    // Separate punctuation from core word
    const m = token.match(/^([^\p{L}\p{N}]*)?([\p{L}\p{N}'`-]+)([^\p{L}\p{N}]*)?$/u);
    if (!m) return token;
    const prefix = m[1] || '';
    const core = m[2] || token;
    const suffix = m[3] || '';
    if (isProtected(core)) return token;
    // user overrides (exact, case-insensitive)
    const lower = core.toLowerCase();
    if (config.userOverrides && config.userOverrides[lower]) {
      const corrected = config.userOverrides[lower];
      report.push({original: core, corrected, confidence: 0.99, reason: 'userOverride'});
      corrections++; return prefix + corrected + suffix;
    }
    // confusion resolver first (priority)
    const conf = resolveConfusions(core);
    if (conf.applied && conf.applied.length > 0) {
      const candidate = conf.candidate;
      // if candidate is a known dictionary word, accept it
      if (wordFreq[candidate.toLowerCase()]) {
        const confidence = scoreCorrection(core, candidate, conf.score, wordFreq[candidate.toLowerCase()]);
        if (confidence >= options.threshold) {
          report.push({original: core, corrected: candidate, confidence, reason: 'confusion+dictExact'});
          corrections++; return prefix + candidate + suffix;
        }
      }
      // otherwise accept the confusion candidate if confidence high enough
      const confConfidence = scoreCorrection(core, candidate, conf.score, 0);
      if (confConfidence >= options.threshold) {
        report.push({original: core, corrected: candidate, confidence: confConfidence, reason: 'confusionOnly'});
        corrections++; return prefix + candidate + suffix;
      }
      // else fall through to dictionary lookup
    }
    // dictionary-only attempt (conservative: require small edit distance)
    const dict2 = bestDictionaryMatch(core);
    if (dict2.candidate && dict2.candidate.toLowerCase() !== core.toLowerCase()) {
      // require distance <=1 for safe auto-correct
      if (dict2.distance <= 1) {
        const confidence = scoreCorrection(core, dict2.candidate, 0.5, dict2.freq);
        if (confidence >= options.threshold) {
          report.push({original: core, corrected: dict2.candidate, confidence, reason: 'dictOnly'});
          corrections++; return prefix + dict2.candidate + suffix;
        }
      }
    }
    return token;
  });
  return { text: out.join(''), report, totalCorrections: corrections };
}

module.exports = { repairText, isProtected };
