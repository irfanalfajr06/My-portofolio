// Konfigurasi publik Supabase (Dashboard > Project Settings > API).
// HANYA Project URL dan anon / publishable key. JANGAN service_role / sb_secret_.
// Deploy lewat Git: file ini ditimpa otomatis dari environment variable Netlify.
window.APP_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: ""
};
