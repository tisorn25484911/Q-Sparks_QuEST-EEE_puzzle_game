/** The same wrong try once more within half a second is a key that is held down or a double click, and nobody pays for it twice. The pages
 *  of both Cabinets and of The Lost City draw the same line, so that this one is only for whatever gets past them. What was tried is
 *  remembered until the next try. */
const MOMENT = 500;
export function again(s: { lately?: { what: string; at: number } }, what: string, runMs: number): boolean {
  const l = s.lately, yes = !!l && l.what === what && runMs - l.at >= 0 && runMs - l.at < MOMENT;
  s.lately = { what, at: Math.round(runMs) };
  return yes;
}
