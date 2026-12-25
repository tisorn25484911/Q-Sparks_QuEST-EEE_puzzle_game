import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';
import { env } from './env';

// No letter that could be taken for another one when somebody reads it out across a lecture theatre.
const ALPHABET = 'ACDEFGHJKMNPQRTUVWXY34679';
export const token = () => randomBytes(32).toString('base64url');
export const spoken = (n: number) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
/** A code that belongs to one thing for good. It is worked out again whenever somebody asks, so it never has to be kept or replaced. */
export const lasting = (n: number, what: string) => [...createHmac('sha256', env.pepper).update(what).digest()].slice(0, n).map(b => ALPHABET[b % ALPHABET.length]).join('');
export const tidyCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const hash = (s: string) => createHmac('sha256', env.pepper).update(s).digest('hex');
/** A fingerprint of a request, so the same command id with different contents is noticed. Keys are sorted first. */
export const fingerprint = (v: unknown) => createHash('sha256').update(JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x)) ?? '').digest('hex');
