// The four stories as the entrance tells them. The titles, clocks and stages come from the games themselves, through the registry.
import registry from './generated/registry.json';
import scenes from './generated/scenes.json';

export type GameId = 'cabinet-of-light' | 'cabinet-of-light-ii' | 'decoherence' | 'lost-city';
/** Three nights: a house in Brussels with two rooms to play in, a harbour, and a city under the ground. */
export const ERAS = { past: 'The past', present: 'The present', future: 'The future' } as const;
export type Era = keyof typeof ERAS;
/** How hard a story is, from one bar to five. It is our own estimate, and no crew has tested it yet. */
export const LEVELS = 5;
/** Where it plays, how hard it is, one line to be curious about, what the crew has to do, how the kit is printed, and what to put on the table at the start. */
type Told = { era: Era; level: number; where: string; line: string; goal: string; print: string; table: string; reflect: string[] };
const TOLD: Record<GameId, Told> = {
  'cabinet-of-light': {
    era: 'past', level: 2, where: 'Brussels, 1927', line: 'A professor took the night train and left his notes locked in glass.',
    goal: 'Open the cabinet before the caretaker locks the hall.', print: 'Print the 12 stage sheets once for each team, on one side.', table: 'Lay out pages 1 to 8 and keep the rest face down.',
    reflect: ['Which bench made you change your mind, and what did you see there?', 'The fourth bench worked all week and stopped on Friday. What had changed, and how could you tell?', 'Which number did you trust first, and what would have made you doubt it?']
  },
  'cabinet-of-light-ii': {
    era: 'past', level: 4, where: 'Brussels, 1927', line: 'A name is missing from tomorrow’s demonstration.',
    goal: 'Recover the signed glass in the upstairs workshop before the caretaker locks the house.', print: 'Print the 12 stage sheets once for each team, on one side.', table: 'Lay out pages 1 to 11 and keep page 12 face down.',
    reflect: ['When two things had changed at once, how did you find out which one had done it?', 'Your first glass was not your last. What told you to stop changing it?', 'Which mark were you sure of before the drawer opened, and what made you sure?']
  },
  decoherence: {
    era: 'present', level: 3, where: 'A harbour, today', line: 'Nok has one hour at the beamline and needs an answer she can trust.',
    goal: 'Repair the machine, decide if you believe it, and tell Nok before her ferry docks.', print: 'Print the 19 pages of the crew kit once for each team, at full size. Fold the five covers, cut the sections down the middle, and lay them inside in order.', table: 'Make five pairs and give each one its packet, still closed.',
    reflect: ['After the repair you tested again. What did the new reading tell you that the old one could not?', 'All five pairs could explain their own reading. What did it take to agree about the whole machine?', 'Nok acted on a count from many runs. How many would you have wanted before you called her?']
  },
  'lost-city': {
    era: 'future', level: 5, where: 'Earth, 2102', line: 'A signal is still calling from under the ruins.',
    goal: 'Find what is calling before your landing window closes.', print: 'Print the 18 stage sheets once for each team, on one side.', table: 'Lay out pages 1 to 6 and keep the rest face down.',
    reflect: ['When was another reading worth its minutes, and when was it not?', 'The machine sometimes gave a wrong answer with its controls set right. How did you notice?', 'Which clue did somebody dismiss that somebody else needed?']
  }
};
export const GAMES = registry.games.map(g => ({ ...g, id: g.id as GameId, ...TOLD[g.id as GameId], scene: scenes[g.id as GameId] }));
export type Story = (typeof GAMES)[number];
/** Those that the server names, in the order of the story, and the same under the three nights. */
export const among = (ids: readonly string[]) => GAMES.filter(g => ids.includes(g.id));
export const nights = (list: Story[]) => (Object.keys(ERAS) as Era[]).map(era => ({ era, name: ERAS[era], games: list.filter(g => g.era === era) })).filter(n => n.games.length);
/** A small number in a sentence. */
export const count = (n: number) => ['no', 'one', 'two', 'three', 'four', 'five'][n] ?? String(n);
export const story = (id: string) => GAMES.find(g => g.id === id);
export const LOGO = scenes.logo, LETTERS = scenes.fonts, LICENCES = scenes.licences;
/** What happens to the clock of a story when a team leaves it. */
export const MODES = {
  festival: { name: 'Festival', leave: 'and its clock waits', away: 'Its clock waits for you. The clock of the room does not.' },
  competition: { name: 'Competition', leave: 'and its clock runs on', away: 'Its clock runs on while you are away.' }
} as const;
export const OUTCOME: Record<string, string> = { on_time: 'Finished on time', overtime: 'Finished late', timed_out: 'Out of time', partial: 'Stopped on the way' };
export const minutes = (ms: number) => { const m = Math.round(ms / 60_000); return ms > 0 && m === 0 ? 'under a minute' : m === 1 ? '1 minute' : `${m} minutes`; };
/** A few minutes as people say them, and an exact time where it matters. */
export const clock = (ms: number) => { const s = Math.max(0, Math.round(Math.abs(ms) / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), two = (n: number) => String(n).padStart(2, '0'); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${two(m)}:${two(s % 60)}`; };
export const about = (g: { clockMinutes: number }) => (g.clockMinutes === 60 ? 'About an hour' : `About ${g.clockMinutes} minutes`);
/** A name in the middle of a line. “Reading survey A” becomes “reading survey A”, and Nok keeps the capital letter. */
export const inline = (t: string) => (/^\S+’s /.test(t) ? t : t.slice(0, 1).toLowerCase() + t.slice(1));
/** "Hall" and "The hall" are one place, so the desk names it once. */
export const sameAs = (a: string, b: string) => { const bare = (t: string) => t.replace(/^the /i, '').toLowerCase(); return bare(a) === bare(b); };
