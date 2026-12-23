// Dijalankan Netlify saat build: menulis public/config.js dari environment variable.
const fs = require('fs');

// Sisipkan public/extras.js (link website + desain CV) tanpa mengubah index.html asli di repo.
const page = 'public/index.html';
const html = fs.readFileSync(page, 'utf8');
if (!html.includes('src="extras.js"')) {
  const at = html.lastIndexOf('</body>');
  if (at < 0) throw new Error('Tag </body> tidak ditemukan di index.html.');
  fs.writeFileSync(page, html.slice(0, at) + '<script src="extras.js"></script>\n' + html.slice(at));
}

const url = (process.env.SUPABASE_URL || '').trim();
const key = (process.env.SUPABASE_ANON_KEY || '').trim();

if (!url && !key) {
  console.log('Environment variable kosong: public/config.js dipakai apa adanya.');
  process.exit(0);
}
if (!url || !key) throw new Error('SUPABASE_URL dan SUPABASE_ANON_KEY harus diisi keduanya.');

let role = '';
try { role = JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role; } catch {}
if (key.startsWith('sb_secret_') || role === 'service_role') {
  throw new Error('Build dibatalkan: SUPABASE_ANON_KEY berisi secret/service role key.');
}
fs.writeFileSync('public/config.js',
  `window.APP_CONFIG = ${JSON.stringify({ SUPABASE_URL: url, SUPABASE_ANON_KEY: key })};\n`);
console.log('public/config.js dibuat.');
