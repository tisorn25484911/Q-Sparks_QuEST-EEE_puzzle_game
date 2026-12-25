// A team's name as it is shown, and the key that decides whether two names are the same.
export function cleanName(raw: string): string | null {
  const s = raw.normalize('NFKC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Co}\p{Cn}]/gu, '').replace(/\s+/gu, ' ').trim();
  const n = [...s].length;
  return n >= 2 && n <= 24 && /[\p{L}\p{N}]/u.test(s) ? s : null;
}
export const nameKey = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase('en').replace(/\s+/gu, ' ').trim();
