// Every setting the server reads, in one place. Names only are documented in .env.example.
const get = (k: string) => process.env[k]?.trim() || undefined;
/** A hub on one laptop, where npm run dev prints the hosting code. It wants a database on the same laptop, so no setting that was copied by mistake can open a hub on the internet. */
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
  /** What the organisers type to host, the same for all of them. The repository is public, so the code stands only in the settings of the server. */
  hostCode: get('HUB_HOST_CODE'),
  /** Nothing needs a mail. Where somebody has set one up, explorers can also keep their stories under an address. */
  mail: local ? !!get('HUB_LOCAL_CODE') : !!(get('SUPABASE_URL') && get('SUPABASE_PUBLISHABLE_KEY')),
  cronSecret: get('CRON_SECRET'),
  secureCookies: process.env.NODE_ENV === 'production' && !local,
  /** Whether teams can begin The Cabinet of Light II here. A site on the internet has to be told so. A laptop and the tests need no setting. It is read anew each time, so it is never built into a page. */
  get cabinetTwo() { const v = get('CABINET_II_ENABLED'); return v ? /^(1|true|on|yes)$/i.test(v) : process.env.NODE_ENV !== 'production' || this.local; },
  /** An explorer's stories are kept this long after the last visit, and with an account a year. */
  guestDays: 30, accountDays: 365
};
/** A story that is on this server and not open to teams yet. Runs that exist can be read and resumed all the same. */
export const heldBack = (id: string) => id === 'cabinet-of-light-ii' && !env.cabinetTwo;
