// app.js - formatting logic (exportable) and optional DOM bindings
(function(){
  // Utility: debounce
  function debounce(fn, wait) {
    let t;
    return function(...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  // Simple URL/email protector: replace with placeholders, restore later
  function protectPlaceholders(text) {
    const placeholders = [];
    let i = 0;
    // URL regex: capture URL but exclude trailing punctuation like .,:;!?)]}'"
    text = text.replace(/(https?:\/\/[^\s<>()\[\]{}"'`]+?)([.,!?;:)\]\}'"]*)(?=\s|$)/g, (m, url, trail) => {
      placeholders.push(url);
      return `__URL_PLACEHOLDER_${i++}__` + (trail || '');
    });
    // email regex: similar treatment for trailing punctuation
    text = text.replace(/([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})([.,!?;:)\]\}'"]*)(?=\s|$)/g, (m, email, trail) => {
      placeholders.push(email);
      return `__URL_PLACEHOLDER_${i++}__` + (trail || '');
    });
    return { text, placeholders };
  }
  function restorePlaceholders(text, placeholders) {
    // Ensure placeholders don't contain punctuation directly followed by letters
    // (e.g. "...!Check") — insert a space after !, ?, ; or : when followed
    // by a letter to avoid swallowing words into the URL placeholder.
    const safe = (placeholders || []).map(p => p.replace(/([!?;:])(?=[A-Za-z])/g, '$1 '));
    return text.replace(/__URL_PLACEHOLDER_(\d+)__/g, (m, idx) => safe[Number(idx)] || m);
  }

  // Main formatting function exposed for tests
  function formatText(input) {
    if (!input) return '';

    // Normalize invisible whitespaces and ellipsis
    // IMPORTANT: do NOT replace the zero-width joiner (\u200D) — removing it
    // breaks conjuncts in Indic scripts (Sinhala, etc.). Only normalize
    // non-joiner invisible spaces such as NBSP, ZWSP and BOM.
    let t = input
      .replace(/[\u00A0\u200B\uFEFF]/g, ' ')
      .replace(/\u2026/g, '...')
      .replace(/\r\n/g, '\n');

    // Replace em-dash (—) commonly produced by AI tools with a comma + space,
    // then collapse any duplicate commas that might result.
    t = t.replace(/\s*[\u2013\u2014]\s*/g, ', ');
    t = t.replace(/,\s*,+/g, ', ');

    // Strip simple markdown emphasis markers
    t = t.replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, '$2')
         .replace(/(\*|_)(?=\S)([\s\S]*?\S)\1/g, '$2');

    // Protect URLs/emails
    const { text: protectedText, placeholders } = protectPlaceholders(t);
    t = protectedText;

    // Fix punctuation spacing (basic ASCII punctuation)
    t = t.replace(/([.?!])(?=[^\s.\n\t])/g, '$1 ')
         .replace(/\.\s*\.\s*\./g, '...')
         .replace(/\.{4,}/g, '...');

    // Split into lines and process blocks (original heuristics)
    let lines = t.split('\n');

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
        if (buffer.length > 0) { result.push(buffer.join('\n')); buffer = []; }
        continue;
      }
      if (isEmojiHeader(line) || isFooter(line)) {
        if (buffer.length > 0) { result.push(buffer.join('\n')); buffer = []; }
        buffer.push(line);
        continue;
      }
      if (buffer.length > 0 && isEmojiHeader(buffer[0])) {
        if (line.length < 80 && !isEmojiHeader(line) && !isFooter(line)) { buffer.push(line); continue; }
        else { result.push(buffer.join('\n')); buffer = []; }
      }
      if (isLabel(line) || isPhoneLine(line)) {
        if (buffer.length > 0 && !isLabel(buffer[buffer.length-1]) && !isPhoneLine(buffer[buffer.length-1])) { result.push(buffer.join('\n')); buffer = []; }
        buffer.push(line);
        continue;
      }
      if (buffer.length > 0) { result.push(buffer.join('\n')); buffer = []; }
      result.push(line);
    }
    if (buffer.length > 0) result.push(buffer.join('\n'));

    let formattedText = result
      .map(block => block.trim())
      .filter(block => block !== '')
      .join('\n\n')
      .replace(/\n{3,}/g, '\n\n');

    // Restore placeholders (URLs/emails)
    formattedText = restorePlaceholders(formattedText, placeholders);

    return formattedText;
  }

  // Detect an explicitly delimited final Facebook post after AI commentary.
  function hasExplicitFacebookPostBlock(input) {
    return /but\s+it\s+should\s+actually\s+come\s+as\s+follows/i.test(String(input || ''));
  }

  function extractExplicitFacebookPost(input) {
    const lines = String(input || '').replace(/\r\n?/g, '\n').replace(/\u00A0/g, ' ').split('\n');
    const markerIndex = lines.findIndex(line => /but\s+it\s+should\s+actually\s+come\s+as\s+follows/i.test(line));
    if (markerIndex === -1) return '';

    const isOuterDivider = line => /^[-—_]{5,}$/.test((line || '').trim());
    let start = markerIndex + 1;
    while (start < lines.length && (!lines[start].trim() || isOuterDivider(lines[start]))) start += 1;
    if (start >= lines.length) return '';

    // The received-message footer marks the end of the actual post; ignore any
    // commentary that may follow it in the pasted text.
    const footerIndex = lines.findIndex((line, index) => index >= start && /^---\s*ලැබුණු\s+පණිවිඩයකි\s*---$/u.test(line.trim()));
    const end = footerIndex === -1 ? lines.length : footerIndex + 1;
    const postLines = lines.slice(start, end).map(line => line.trim());
    while (postLines.length && isOuterDivider(postLines[postLines.length - 1])) postLines.pop();

    return postLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function cleanFacebookPost(input) {
    if (!input) return '';
    const explicitPost = extractExplicitFacebookPost(input);
    if (explicitPost) return explicitPost;

    const isProposedTopicsHeader = (line) => {
      const trimmed = (line || '').trim();
      if (/[a-zA-Z]{3,}/.test(trimmed)) return false;
      return /(?:යෝජිත\s+(?:සංවේදී\s+)?මාතෘකා|මාතෘකා\s+යෝජනා)/.test(trimmed);
    };
    const isStatusLabel = (line) => /තත්ත්වය\s*\/\s*විශේෂත්වය/.test(line || '');

    let text = input
      .replace(/\r\n/g, '\n')
      .replace(/\u00A0/g, ' ')
      .replace(/[\u2013\u2014]/g, ', ')
      .replace(/([^\n])((?:යෝජිත\s+(?:සංවේදී\s+)?මාතෘකා|මාතෘකා\s+යෝජනා))/g, '$1\n$2')
      .trim();

    const rawLines = text.split('\n').map(line => line.trim());

    // Check if a line is followed by bullet items (at least 2)
    const hasBulletsFollow = (lines, idx) => {
      let count = 0;
      for (let j = idx + 1; j < Math.min(idx + 8, lines.length); j += 1) {
        if (/^\s*(\d+\.|[*\-•]\s)/.test(lines[j])) count += 1;
      }
      return count >= 2;
    };

    let proposalHeaderIndex = -1;
    for (let i = 0; i < rawLines.length; i += 1) {
      if (isProposedTopicsHeader(rawLines[i]) && hasBulletsFollow(rawLines, i)) {
        proposalHeaderIndex = i;
        break;
      }
    }
    if (proposalHeaderIndex === -1) {
      proposalHeaderIndex = rawLines.findIndex(isProposedTopicsHeader);
    }

    const selectedTopicIndex = rawLines.findIndex(line => /තෝරාගත්\s+මාතෘකාව/.test(line));

    let startIndex = 0;
    if (selectedTopicIndex !== -1 && (proposalHeaderIndex === -1 || selectedTopicIndex > proposalHeaderIndex)) {
      startIndex = selectedTopicIndex + 1;
    } else if (proposalHeaderIndex !== -1) {
      let i = proposalHeaderIndex + 1;
      while (i < rawLines.length && (rawLines[i] === '' || /^\s*(\d+\.|[*\-•]\s)/.test(rawLines[i]) || /^[-—_]{2,}$/.test(rawLines[i]))) {
        i += 1;
      }
      startIndex = i;
    }

    const footerIndex = rawLines.findIndex((line, index) => index >= startIndex && /^---\s*ලැබුණු\s+පණිවිඩයකි\s*---$/u.test(line));
    const endIndex = footerIndex !== -1 ? footerIndex + 1 : rawLines.length;

    const normalizeLine = (line) => (line || '')
      .replace(/^\s*(\d+\.|[*\-•]\s)\s*/, '')
      .replace(/\s*\(තෝරාගත්\s+මාතෘකාව\)\s*/g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s+(["”])(?=\s|$)/g, '$1')
      .replace(/^(["“])\s+/g, '$1')
      .trim();

    let titleLine = '';
    let bodyLines = [];

    for (let i = startIndex; i < endIndex; i += 1) {
      const line = rawLines[i];
      if (line === '') {
        bodyLines.push('');
        continue;
      }
      if (isProposedTopicsHeader(line)) {
        break;
      }

      if (isStatusLabel(line)) {
        continue;
      }

      const cleanedLine = normalizeLine(line);
      if (!cleanedLine) continue;

      if (!titleLine) {
        titleLine = cleanedLine;
        continue;
      }

      if (cleanedLine === titleLine) continue;
      bodyLines.push(cleanedLine);
    }

    const cleanedText = [titleLine, bodyLines.join('\n')]
      .filter(Boolean)
      .join('\n\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    return formatText(cleanedText)
      .replace(/\s+(["”])(?=\s)/g, '$1')
      .trim();
  }

  function hasProposedTopicsBlock(input) {
    return /(?:යෝජිත\s+(?:සංවේදී\s+)?මාතෘකා|මාතෘකා\s+යෝජනා)/.test(input || '') || hasExplicitFacebookPostBlock(input);
  }

  // Sentence capitalization for English
  function sentenceCaseEnglish(text) {
    if (!text) return '';
    // Replace em/en-dash with comma for consistency
    text = text.replace(/[\u2013\u2014]/g, ', ');
    // Split into sentences using punctuation, keep delimiters
    const parts = text.match(/[^.!?\n]+[.!?]?/g) || [text];
    const out = parts.map(p => {
      let s = p.trim();
      if (!s) return '';
      s = s.toLowerCase();
      s = s.replace(/\bai\b/gi, 'AI');
      s = s.charAt(0).toUpperCase() + s.slice(1);
      if (!/[.!?]$/.test(s)) s = s + '.';
      return s;
    }).filter(Boolean).join(' ');
    return out;
  }

  // Clean for WhatsApp: remove markdown emphasis and weird spacing
  function cleanForWhatsApp(text) {
    if (!text) return '';
    // Normalize dashes
    text = text.replace(/[\u2013\u2014]/g, ', ');
    let t = text.replace(/[\u00A0\u200B\u200C\u200D\uFEFF]/g, ' ');
    // remove bold/underline markers
    t = t.replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, '$2')
         .replace(/(\*|_)(?=\S)([\s\S]*?\S)\1/g, '$2');
    // collapse multiple spaces and trim lines
    t = t.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).join('\n');
    // Remove repeated blank lines
    t = t.replace(/\n{3,}/g, '\n\n');
    return t.trim();
  }

  function cleanGeminiNotebook(text) {
    if (!text) return '';
    return String(text)
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(line => line.replace(/^\s*#{1,6}\s*/, '').replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '$1').trim())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // Clean WhatsApp clipboard: remove timestamp and sender info
  function cleanWhatsAppClipboard(text) {
    if (!text) return '';
    // Pattern: [DATE, TIME] SENDER: MESSAGE
    // Matches: [8/10, 3:36 PM] +94 77 493 2955: or [8/5, 4:03 PM] Sameera Pet Services:
    const lines = text.split('\n');
    const cleaned = lines.map(line => {
      // Remove WhatsApp timestamp and sender pattern: [D/M, H:MM AM/PM] NAME/PHONE:
      return line.replace(/^\s*\[\d{1,2}\/\d{1,2},\s*\d{1,2}:\d{2}\s*(?:AM|PM)\]\s*[^:]+:\s*/, '').trim();
    }).filter(line => line !== '');
    
    return cleaned.join('\n');
  }

  function detectChatType(text) {
    if (!text || !String(text).trim()) return 'plain';
    const sample = String(text).trim();
    const whatsappLike = /\[\d{1,2}\/\d{1,2},\s*\d{1,2}:\d{2}\s*(?:AM|PM)\]\s*[^:\n]+:\s*/.test(sample);
    const facebookLike = hasProposedTopicsBlock(sample) || /(?:තෝරාගත්\s+මාතෘකාව|තත්ත්වය\s*\/\s*විශේෂත්වය)/.test(sample);
    if (whatsappLike) return 'whatsapp';
    if (facebookLike) return 'facebook';
    return 'plain';
  }

  function cleanDetectedText(text) {
    if (!text) return '';
    const type = detectChatType(text);
    if (type === 'whatsapp') return cleanWhatsAppClipboard(text);
    if (type === 'facebook') return cleanFacebookPost(text);
    return String(text)
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // Smart emoji formatting (simple heuristics)
  function smartEmojiFormat(text) {
    if (!text) return '';
    // Normalize dashes
    text = text.replace(/[\u2013\u2014]/g, ', ');
    // Break into sentences
    const parts = text.match(/[^.!?\n]+[.!?]?/g) || [text];
    const outParts = parts.map(p => {
      let s = p.trim();
      if (!s) return '';
      const low = s.toLowerCase();
      // Capitalize first letter
      s = s.charAt(0).toUpperCase() + s.slice(1);
      // Sale / promo detection
      if (/\b(sale|discount|offer|promo|deal)\b/.test(low)) {
        if (!/[!¡]$/.test(s)) s = s.replace(/[.!?]*$/, '') + '!';
        return '🔥 ' + s;
      }
      // Urgency / missing / time
      if (/\b(don't miss|dont miss|remind|tomorrow|today|hurry|ends)\b/.test(low)) {
        if (!/[.!?]$/.test(s)) s = s + '.';
        // Ensure starts with capitalized contraction
        s = s.replace(/^(dont|don't)\b/i, (m) => m.charAt(0).toUpperCase() + m.slice(1));
        return '⏰ ' + s;
      }
      return s + (/[.!?]$/.test(s) ? '' : '.');
    }).filter(Boolean);
    // Join with blank line between to create social-friendly blocks if >1
    return outParts.join('\n\n');
  }

  // Hashtag generator: simple keyword extraction and camel-case formatting
  function generateHashtags(text, max=6) {
    if (!text) return '';
    const stop = new Set(['the','a','an','and','or','to','for','of','in','on','with','is','are','this','that','we','be','it','as','by','from','our','your','you','at','but','not','have','has','will']);
    const cleaned = text.replace(/[^ -]/g, ' ').replace(/[\p{P}$+<=>^`|~]/gu, ' ');
    const tokens = cleaned.toLowerCase().split(/\s+/).filter(Boolean).filter(w => !stop.has(w));
    if (tokens.length === 0) return '';
    // frequency map
    const freq = {};
    tokens.forEach(t => { freq[t] = (freq[t]||0)+1; });
    // unique tokens sorted by freq then length
    const uniques = Array.from(new Set(tokens)).sort((a,b) => (freq[b]-freq[a]) || (b.length - a.length));
    const picks = uniques.slice(0, Math.min(max, uniques.length));
    // also produce bigrams from original sequence
    const bigrams = [];
    const orig = cleaned.toLowerCase().split(/\s+/).filter(Boolean);
    for (let i=0;i<orig.length-1;i++) {
      const a=orig[i], b=orig[i+1];
      if (!stop.has(a) && !stop.has(b)) bigrams.push(a+' '+b);
    }
    const uniqBigrams = Array.from(new Set(bigrams)).slice(0,2);
    const final = picks.concat(uniqBigrams);
    function toTag(s){
      if (!s) return '';
      // preserve 'ai' as 'AI'
      if (/^ai$/i.test(s)) return '#AI';
      return '#'+s.split(/\s+/).map(p => p.charAt(0).toUpperCase()+p.slice(1)).join('');
    }
    const tags = final.map(toTag).filter(Boolean).slice(0, max);
    return tags.join(' ');
  }

  // OCR repair function
  function ocrRepair(text) {
    if (!text) return '';
    // Browser-safe OCR cleanup fallback (no require/bundler needed)
    let t = text;
    t = t.replace(/[\u2013\u2014]/g, ', ');
    t = t.replace(/\bThls\b/g, 'This')
         .replace(/\bthls\b/g, 'this')
         .replace(/\bwlth\b/gi, 'with')
         .replace(/\bls\b/g, 'is')
         .replace(/\bscanncd\b/gi, 'scanned')
         .replace(/\|/g, 'l')
         .replace(/([A-Za-z])0([A-Za-z])/g, '$1o$2')
         .replace(/([A-Za-z])1([A-Za-z])/g, '$1l$2');
    // Reuse existing formatter for punctuation/paragraph cleanup.
    return formatText(t);
  }

  // Export for Node tests
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { formatText, cleanFacebookPost, hasProposedTopicsBlock, protectPlaceholders, restorePlaceholders, sentenceCaseEnglish, cleanForWhatsApp, cleanGeminiNotebook, cleanWhatsAppClipboard, detectChatType, cleanDetectedText, smartEmojiFormat, ocrRepair, generateHashtags };
  }

  // If running in a browser, attach UI bindings
  if (typeof document !== 'undefined') {
    const inputText = document.getElementById('inputText');
    const outputText = document.getElementById('outputText');
    const formatBtn = document.getElementById('formatBtn');
    const copyBtn = document.getElementById('copyBtn');
    const facebookBtn = document.getElementById('facebookBtn');
    const clearBtn = document.getElementById('clearBtn');
    const messageBox = document.getElementById('messageBox');
    const pastePlainBtn = document.getElementById('pastePlainBtn');
    const pasteCleanBtn = document.getElementById('pasteCleanBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    const undoBtn = document.getElementById('undoBtn');

    let lastInputSnapshot = '';
    let lastOutputSnapshot = '';
    let messageTimer;
    function showMessage(message, color) {
      clearTimeout(messageTimer);
      messageBox.textContent = message;
      messageBox.style.color = color === 'red' ? '#DC2626' : color === 'yellow' ? '#B45309' : '#16A34A';
      messageBox.classList.remove('opacity-0');
      messageTimer = setTimeout(() => {
        messageBox.classList.add('opacity-0');
      }, 2200);
    }

    function rememberState() {
      lastInputSnapshot = inputText.value;
      lastOutputSnapshot = outputText.value;
    }

    function undoLastAction() {
      if (!lastInputSnapshot && !lastOutputSnapshot) {
        showMessage('Nothing to undo.', 'yellow');
        return;
      }
      inputText.value = lastInputSnapshot;
      outputText.value = lastOutputSnapshot;
      showMessage('Last action undone.', 'yellow');
    }

    // UI actions
    function doFormat() {
      const text = inputText.value;
      if (!text) { outputText.value = ''; showMessage('Please enter some text to format.', 'red'); return; }
      rememberState();
      outputText.value = formatText(text);
      showMessage('Formatting complete!', 'green');
    }

    // Debounced auto-format
    const debouncedFormat = debounce(() => doFormat(), 300);
    inputText.addEventListener('input', debouncedFormat);

    formatBtn.addEventListener('click', doFormat);

    function doFacebookFormat() {
      const text = inputText.value;
      if (!text) { outputText.value = ''; showMessage('Please enter some text to format.', 'red'); return; }
      rememberState();
      outputText.value = hasProposedTopicsBlock(text) ? cleanFacebookPost(text) : formatText(text);
      showMessage('Facebook post cleaned.', 'green');
    }

    facebookBtn.addEventListener('click', doFacebookFormat);

    // Clipboard copy using modern API with fallback
    async function copyOutput() {
      if (!outputText.value) { showMessage('Nothing to copy!', 'red'); return; }
      try {
        await navigator.clipboard.writeText(outputText.value);
        showMessage('Copied to clipboard successfully.', 'green');
      } catch (err) {
        try {
          outputText.select();
          document.execCommand('copy');
          showMessage('Copied to clipboard successfully.', 'green');
        } catch (err2) {
          showMessage('Copy failed. Please select the text manually.', 'red');
        }
      }
      window.getSelection().removeAllRanges();
    }

    function ocrRepair(text) {
      if (!text) return '';
      // Browser-safe OCR cleanup fallback (no require/bundler needed)
      let t = text;
      t = t.replace(/[\u2013\u2014]/g, ', ');
      t = t.replace(/\bThls\b/g, 'This')
           .replace(/\bthls\b/g, 'this')
           .replace(/\bwlth\b/gi, 'with')
           .replace(/\bls\b/g, 'is')
           .replace(/\bscanncd\b/gi, 'scanned')
           .replace(/\|/g, 'l')
           .replace(/([A-Za-z])0([A-Za-z])/g, '$1o$2')
           .replace(/([A-Za-z])1([A-Za-z])/g, '$1l$2');
      // Reuse existing formatter for punctuation/paragraph cleanup.
      return formatText(t);
    }

    // Hashtag generator: simple keyword extraction and camel-case formatting
    function generateHashtags(text, max=6) {
      if (!text) return '';
      const stop = new Set(['the','a','an','and','or','to','for','of','in','on','with','is','are','this','that','we','be','it','as','by','from','our','your','you','at','but','not','have','has','will']);
      const cleaned = text.replace(/[^\u0000-]/g, ' ').replace(/[\p{P}$+<=>^`|~]/gu, ' ');
      const tokens = cleaned.toLowerCase().split(/\s+/).filter(Boolean).filter(w => !stop.has(w));
      if (tokens.length === 0) return '';
      // frequency map
      const freq = {};
      tokens.forEach(t => { freq[t] = (freq[t]||0)+1; });
      // unique tokens sorted by freq then length
      const uniques = Array.from(new Set(tokens)).sort((a,b) => (freq[b]-freq[a]) || (b.length - a.length));
      const picks = uniques.slice(0, Math.min(max, uniques.length));
      // also produce bigrams from original sequence
      const bigrams = [];
      const orig = cleaned.toLowerCase().split(/\s+/).filter(Boolean);
      for (let i=0;i<orig.length-1;i++) {
        const a=orig[i], b=orig[i+1];
        if (!stop.has(a) && !stop.has(b)) bigrams.push(a+' '+b);
      }
      const uniqBigrams = Array.from(new Set(bigrams)).slice(0,2);
      const final = picks.concat(uniqBigrams);
      function toTag(s){
        if (!s) return '';
        // preserve 'ai' as 'AI'
        if (/^ai$/i.test(s)) return '#AI';
        return '#'+s.split(/\s+/).map(p => p.charAt(0).toUpperCase()+p.slice(1)).join('');
      }
      const tags = final.map(toTag).filter(Boolean).slice(0, max);
      return tags.join(' ');
    }
    copyBtn.addEventListener('click', copyOutput);

    // Clear
    clearBtn.addEventListener('click', () => {
      rememberState();
      inputText.value = '';
      outputText.value = '';
      showMessage('Cleared!', 'green');
    });

    // Paste as plain text
    pastePlainBtn.addEventListener('click', async () => {
      try {
        const text = await navigator.clipboard.readText();
        rememberState();
        inputText.value += (inputText.value ? '\n' : '') + text.replace(/[\u00A0\u200B\u200C\u200D\uFEFF]/g, ' ');
        debouncedFormat();
        showMessage('Pasted plain text.', 'green');
      } catch (err) {
        showMessage('Paste failed. Please allow clipboard access.', 'red');
      }
    });

    pasteCleanBtn.addEventListener('click', async () => {
      try {
        const text = await navigator.clipboard.readText();
        rememberState();
        inputText.value = text;
        outputText.value = cleanDetectedText(text);
        showMessage('Pasted and cleaned automatically.', 'green');
      } catch (err) {
        showMessage('Paste failed. Please allow clipboard access.', 'red');
      }
    });

    undoBtn.addEventListener('click', undoLastAction);

    // New UI buttons: sentence case, whatsapp clean, smart emoji
    const sentenceBtn = document.getElementById('sentenceBtn');
    const whatsappBtn = document.getElementById('whatsappBtn');
    const geminiNotebookBtn = document.getElementById('geminiNotebookBtn');
    const emojiBtn = document.getElementById('emojiBtn');
    const hashtagBtn = document.getElementById('hashtagBtn');
    const ocrBtn = document.getElementById('ocrBtn');
    const imageOcrBtn = document.getElementById('imageOcrBtn');
    const imageInput = document.getElementById('imageInput');
    const ocrLangSelect = document.getElementById('ocrLang');

    sentenceBtn.addEventListener('click', () => {
      const text = inputText.value;
      if (!text) { showMessage('Please enter text first.', 'red'); return; }
      rememberState();
      outputText.value = sentenceCaseEnglish(text);
      showMessage('Sentence capitalization applied.', 'green');
    });

    whatsappBtn.addEventListener('click', () => {
      const text = inputText.value;
      if (!text) { showMessage('Please enter text first.', 'red'); return; }
      rememberState();
      outputText.value = cleanWhatsAppClipboard(text);
      showMessage('WhatsApp chat cleaned successfully.', 'green');
    });

    geminiNotebookBtn.addEventListener('click', () => {
      const text = inputText.value;
      if (!text) { showMessage('Please enter Gemini Notebook text first.', 'red'); return; }
      rememberState();
      outputText.value = cleanGeminiNotebook(text);
      showMessage('Gemini Notebook formatting cleaned.', 'green');
    });

    emojiBtn.addEventListener('click', () => {
      const text = inputText.value;
      if (!text) { showMessage('Please enter text first.', 'red'); return; }
      rememberState();
      outputText.value = smartEmojiFormat(text);
      showMessage('Smart emoji formatting complete.', 'green');
    });

    hashtagBtn.addEventListener('click', () => {
      const text = inputText.value;
      if (!text) { showMessage('Please enter text first.', 'red'); return; }
      rememberState();
      outputText.value = generateHashtags(text);
      showMessage('Hashtags generated.', 'green');
    });

    ocrBtn.addEventListener('click', () => {
      const text = inputText.value;
      if (!text) { showMessage('Please enter text first.', 'red'); return; }
      rememberState();
      outputText.value = ocrRepair(text);
      showMessage('OCR repair applied.', 'green');
    });

    document.querySelectorAll('.sample-btn').forEach((button) => {
      button.addEventListener('click', () => {
        const sample = button.dataset.sample;
        const samples = {
          whatsapp: '[8/10, 3:36 PM] +94 77 493 2955: Hello there!\n[8/10, 3:38 PM] Sameera Pet Services: Can you send the price?',
          gemini: '### **ජලභීතිකා රෝගය තුරන් කිරීම**\n\n- **බලපත්‍ර ගාස්තුව**: අදාළ පළාත් පාලන ආයතනය වෙත ගෙවිය යුතුය.\n\n🐕 වැඩි විස්තර දැනගැනීමට කැමතිද?',
          facebook: 'යෝජිත මාතෘකා\n1. Product Launch\n2. Brand Story\n\nතෝරාගත් මාතෘකාව\nThe future of digital growth is here',
          plain: 'This is a sample paragraph. It needs better spacing. Keep the message clear and readable.'
        };
        inputText.value = samples[sample] || '';
        outputText.value = '';
        showMessage('Sample loaded. Click a cleaning action to apply it.', 'yellow');
      });
    });

    // Image OCR handling using Tesseract.js (browser-only)
    async function handleImageFile(file) {
      if (!file) return;
      const lang = (ocrLangSelect && ocrLangSelect.value) || 'eng';
      showMessage('Starting OCR...', 'green');
      try {
        if (typeof Tesseract === 'undefined') {
          showMessage('Tesseract.js not loaded.', 'red');
          return;
        }
        const logger = m => {
          if (m && m.status && typeof m.progress === 'number') {
            showMessage(`${m.status} ${Math.round(m.progress*100)}%`, 'green');
          }
        };
        const { data: { text } } = await Tesseract.recognize(file, lang, { logger });
        if (!text) { showMessage('No text recognized.', 'red'); return; }
        // show raw text in input and repaired text in output
        inputText.value = (inputText.value ? inputText.value + '\n' : '') + text.trim();
        // run OCR repair automatically
        const repaired = ocrRepair(text);
        outputText.value = repaired;
        showMessage('Image OCR complete and repaired.', 'green');
      } catch (err) {
        console.error(err);
        showMessage('Image OCR failed.', 'red');
      }
    }

    // File input / button wiring
    imageOcrBtn.addEventListener('click', () => imageInput.click());
    const addImageBtn = document.getElementById('addImageBtn');
    if (addImageBtn) addImageBtn.addEventListener('click', () => imageInput.click());
    imageInput.addEventListener('change', (e) => { if (e.target.files && e.target.files[0]) handleImageFile(e.target.files[0]); });

    // Paste image from clipboard
    document.addEventListener('paste', (e) => {
      try {
        const items = (e.clipboardData || window.clipboardData).items;
        if (!items) return;
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (item.type.indexOf('image') !== -1) {
            const file = item.getAsFile();
            handleImageFile(file);
            e.preventDefault();
            return;
          }
        }
      } catch (err) { /* ignore */ }
    });

    // Download formatted text
    downloadBtn.addEventListener('click', () => {
      if (!outputText.value) { showMessage('Nothing to download', 'red'); return; }
      const blob = new Blob([outputText.value], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'formatted.txt';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showMessage('Download started', 'green');
    });

    // Keyboard shortcuts: Ctrl/Cmd+Enter = format, Ctrl/Cmd+K = clear
    document.addEventListener('keydown', (e) => {
      const cmd = e.ctrlKey || e.metaKey;
      if (cmd && e.key === 'Enter') { e.preventDefault(); doFormat(); }
      if (cmd && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); inputText.value = ''; outputText.value = ''; showMessage('Cleared!', 'green'); }
    });

    // Expose for browser console
    window.formatText = formatText;
    window.cleanFacebookPost = cleanFacebookPost;
    window.protectPlaceholders = protectPlaceholders;
    window.restorePlaceholders = restorePlaceholders;
    window.ocrRepair = ocrRepair;
  }
})();
