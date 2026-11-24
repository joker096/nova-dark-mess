import { mkdirSync, writeFileSync } from 'fs';

// Curated emoji set for sticker pack (Twemoji 14.0.3 codes)
const emojiCodes = [
  // Faces - positive
  '1f600', '1f603', '1f604', '1f601', '1f606', '1f605', '1f923', '1f602', '1f642', '1f643',
  '1f609', '1f60a', '1f607', '1f970', '1f60d', '1f929', '1f618', '1f617', '1f61a', '1f619',
  // Faces - neutral/skeptical
  '1f610', '1f611', '1f636', '1f60f', '1f612', '1f644', '1f928', '1f9d0', '1f92a', '1f92b',
  // Faces - negative
  '1f613', '1f614', '1f615', '1f616', '1f61e', '1f61f', '1f622', '1f623', '1f624', '1f625',
  '1f626', '1f627', '1f628', '1f629', '1f62a', '1f62b', '1f62c', '1f62d', '1f62e', '1f62f',
  '1f630', '1f631', '1f632', '1f633', '1f635', '1f637', '1f910', '1f911', '1f912', '1f913',
  // Hearts
  '2764', '1f493', '1f494', '1f495', '1f496', '1f497', '1f498', '1f499', '1f49a', '1f49b',
  '1f49c', '1f5a4', '1f90d', '1f90e', '1f9e1',
  // Hands/gestures
  '1f44b', '1f44c', '1f44d', '1f44e', '1f44f', '1f590', '1f595', '1f596', '1f918', '1f919',
  '1f91a', '1f91b', '1f91c', '1f91d', '1f91e', '1f91f', '1f90f', '1f931', '1f932', '1f933',
  // People/activities
  '1f483', '1f484', '1f485', '1f486', '1f487', '1f469', '1f468', '1f467', '1f466', '1f9d1',
  '1f9d2', '1f9d3', '1f9d4', '1f935', '1f936', '1f937', '1f938', '1f939', '1f93a', '1f93b',
  // Animals
  '1f431', '1f436', '1f439', '1f43a', '1f43b', '1f43c', '1f43d', '1f43e', '1f43f', '1f440',
  '1f441', '1f442', '1f98a', '1f98b', '1f98c', '1f98d', '1f98e', '1f98f', '1f990', '1f991',
  // Objects
  '1f389', '1f388', '1f38a', '1f38b', '1f38c', '1f38d', '1f38e', '1f38f', '1f390', '1f391',
  '1f392', '1f393', '1f4af', '1f4a1', '1f4a2', '1f4a3', '1f4a4', '1f4a5', '1f4a6', '1f4a7',
  // Weather/nature
  '1f300', '1f301', '1f302', '1f303', '1f304', '1f305', '1f306', '1f307', '1f308', '1f309',
  '1f30a', '1f30b', '1f30c', '1f30d', '1f30e', '1f30f', '1f310', '1f311', '1f312', '1f313',
  // Food
  '1f347', '1f348', '1f349', '1f34a', '1f34b', '1f34c', '1f34d', '1f34e', '1f34f', '1f350',
  '1f351', '1f352', '1f353', '1f354', '1f355', '1f356', '1f357', '1f358', '1f359', '1f35a',
];

const BASE_URL = 'https://raw.githubusercontent.com/twitter/twemoji/gh-pages/v/14.0.3/svg/';
const OUT_DIR = 'figma/twemoji-sticker-pack/raw';

mkdirSync(OUT_DIR, { recursive: true });

async function downloadEmoji(code) {
  const url = `${BASE_URL}${code}.svg`;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.log(`  ✗ ${code} - ${res.status}`);
      return false;
    }
    const svg = await res.text();
    writeFileSync(`${OUT_DIR}/${code}.svg`, svg);
    console.log(`  ✓ ${code}`);
    return true;
  } catch (e) {
    console.log(`  ✗ ${code} - ${e.message}`);
    return false;
  }
}

async function main() {
  console.log(`Downloading ${emojiCodes.length} emojis...`);
  let success = 0;
  
  // Download in batches of 10 to be nice to the server
  for (let i = 0; i < emojiCodes.length; i += 10) {
    const batch = emojiCodes.slice(i, i + 10);
    const results = await Promise.all(batch.map(downloadEmoji));
    success += results.filter(r => r).length;
    
    // Small delay between batches
    if (i + 10 < emojiCodes.length) {
      await new Promise(r => setTimeout(r, 500));
    }
  }
  
  console.log(`\nDone: ${success}/${emojiCodes.length} downloaded to ${OUT_DIR}`);
}

main();