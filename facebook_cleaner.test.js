const { cleanFacebookPost, hasProposedTopicsBlock, detectChatType } = require('./app.js');

const finalPost = [
  'සුවෙන් ආදරයෙන් බලාගත් බව්වන් 24 දෙනෙකුට එකපාරටම ඩිස්ටෙම්පර් වැළඳී මියයද්දී, දිනකට රුපියල් 10,000ක් වන ප්‍රතිකාර වියදම් පියවන්න පිහිටක් වෙමු! 🥺💔',
  '',
  'තව පැය විසිහතරක්වත් පමා වුණොත්, ආදරෙන් රැකබලා ගත්ත ජීවිත විසිහතරකින් කී දෙනෙක් ඉතුරු වෙයිද කියන්නවත් බෑ, පෑලියගොඩ, මීගමුව ප්‍රධාන පාරේ ඔලියමුල්ල රජයේ ආයතන වැඩබිමක සුවෙන් හිටපු බව්වන් 24 දෙනෙකුට එකපාරටම ඩිස්ටෙම්පර් රෝගය වැළඳිලා දැන් එකා පිට එකා මියයමින් ඉන්නවා. කිසිම කරදරයක් නැතුව සතුටින් ජීවත් වුණු මේ අහිංසකයින්ට මේ විදියට හදිසියේම වෛරසය පැතිරෙන්න පටන් ගැනීමත් එක්ක, මුළු වැඩබිමම අද ලොකු ඛේදවාචකයක් බවට පත්වෙලා.',
  '',
  'මේ සතුන් ළඟ ඉඳන් සාත්තු සප්පායම් කරන්න කාරුණික අය ඉන්න නිසා, මේ වෙලාවේ පුළුවන් තරම් ඉක්මනින් හැමෝටම සේලයින් සහ ප්‍රතිකාර ලබාදෙන්න ඕනෙ. දැනටමත් රෝගය වැළඳිලා ඉන්න නිසා මේ අයට දැන්ම එන්නත් කරන්න බැරි වුණත්, මුලින්ම බෙහෙත් කරලා සුවපත් කළාට පස්සේ අනිවාර්යයෙන්ම එන්නත් ලබාදෙන්න ඕනෙ, ඒ වෙනුවෙන් පශු වෛද්‍යවරයෙක් ගෙන්වලා මේ කට්ටියට බෙහෙත් කරන්න දිනකට රුපියල් 10,000ක් විතර වැයවෙනවා.',
  '',
  'බලාගන්න අය කැපවීමෙන් ඉද්දීත් දිනපතා යන වෛද්‍ය ගාස්තු, ඖෂධ සහ සේලයින් වියදම් තනියම දරාගන්න අමාරු නිසා, ඔයාට පුළුවන් මූල්‍යමය දායකත්වයක් ලබාදීලා මේ බව් දරුවන්ගේ ජීවිත බේරගන්න අදම අත්වැලක් වෙන්න. බැංකු ගිණුම් විස්තර ලබාගන්නත්, ඖෂධ හෝ සේලයින් වලින් සහාය වෙන්නත් පමා නොවී පහළ තියෙන අංකයට දැන්ම කතා කරන්න හෝ වට්ස්ඇප් පණිවිඩයක් යොමු කරන්න.',
  '',
  'ඔබට උපකාර කිරීමට අපහසු නම්, මෙම සටහන අන් අය අතරේ Share කර හෝ මේ අහිංසක ජීවිතය බේරාගැනීමට දායක වන්න.',
  '',
  'Bank Details:',
  'Account Name: [Name]',
  'Account Number: [Number]',
  'Bank: [Bank Name]',
  'Branch: [Branch Name]',
  '',
  '📍 ස්ථානය: ඔලියමුල්ල - පෑලියගොඩ, මීගමුව ප්‍රධාන පාර (ගම්පහ දිස්ත්‍රික්කය)',
  '',
  '📞 වැඩි විස්තර :',
  '077 850 9395 (වට්ස්ඇප් ඇත)',
  '',
  '--- ලැබුණු පණිවිඩයකි ---'
].join('\n');

describe('Clean Facebook Post — explicit final post block', () => {
  test('extracts only the post after the explanatory text and opening divider', () => {
    const input = [
      'යෝජිත මාතෘකා:',
      'මෙය පෙර තිබූ දිගු විස්තරාත්මක විශ්ලේෂණයකි.',
      'The final draft is ready.',
      'But it should actually come as follows',
      '---------',
      finalPost,
      '-------------',
      'මෙතැනින් පසු ඇති විස්තර output එකට එකතු නොවිය යුතුය.'
    ].join('\n');

    expect(cleanFacebookPost(input)).toBe(finalPost);
  });

  test('routes an explicit final-post block through the Facebook cleaner', () => {
    const input = 'But it should actually come as follows\n---------\n' + finalPost;
    expect(hasProposedTopicsBlock(input)).toBe(true);
    expect(detectChatType(input)).toBe('facebook');
  });

  test('extracts post when AI instructions mention proposed topics and real header is merged at end', () => {
    const input = [
      "Now let's carefully analyze every detail:",
      "* Start the response directly with යෝජිත මාතෘකා: on the very first line!",
      "* Conversational Spoken Sinhala",
      "* 3 Title Options (Distinct Frameworks, No Quotes):",
      "Let's output the response now!යෝජිත මාතෘකා:",
      " * මාතෘකාව 1",
      " * මාතෘකාව 2",
      " * මාතෘකාව 3",
      finalPost
    ].join('\n');

    expect(cleanFacebookPost(input)).toBe(finalPost);
  });
});
