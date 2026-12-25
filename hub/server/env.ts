// Every setting the server reads, in one place. Names only are documented in .env.example.
const get = (k: string) => process.env[k]?.trim() || undefined;
/** A hub on one laptop, where a host signs in with the code that npm run dev prints. It wants a database on the same laptop, so no setting that was copied by mistake can open a hub on the internet. */
const local = get('HUB_LOCAL') === '1' && !get('VERCEL') && /@(127\.0\.0\.1|localhost|\[::1\])[:/]/.test(get('DATABASE_URL') ?? '');

export const env = {
  get databaseUrl() {
    const u = get('DATABASE_URL');
    if (!u) throw new Error('DATABASE_URL is not set. For a rehearsal on one laptop run "npm run dev", which starts a database of its own.');
    return u;
  },
  /** Mixed into every stored hash, so a copy of the database alone cannot be tried against guessed codes. */
  get pepper() {
    const p = get('HUB_SECRET');
    if (!p || p.length < 24) throw new Error('HUB_SECRET is missing or shorter than 24 characters.');
    return p;
  },
  supabaseUrl: get('SUPABASE_URL'),
  supabaseKey: get('SUPABASE_PUBLISHABLE_KEY'),
  local,
  localCode: get('HUB_LOCAL_CODE'),
  cronSecret: get('CRON_SECRET'),
  secureCookies: process.env.NODE_ENV === 'production' && !local,
  /** An explorer's stories are kept this long after the last visit, and with an account a year. */
  guestDays: 30, accountDays: 365
};
