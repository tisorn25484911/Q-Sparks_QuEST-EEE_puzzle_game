import type { z } from 'zod';

export type GameId = 'cabinet-of-light' | 'cabinet-of-light-ii' | 'decoherence' | 'lost-city';
export type Source = 'team' | 'host' | 'scheduled';

/** What a rule may know about the world. The time and the dice belong to the server. */
export type Ctx = { leftMs: number; usedMs: number; /** time at the game without what was charged */ runMs: number; random: () => number };

/** What one command did. text is what the game says about it. Nothing in here names the part that was wrong unless the original does. */
export type Outcome = {
  outcome: 'done' | 'right' | 'wrong' | 'open' | 'blocked';
  text?: string;
  out?: unknown;            // evidence that belongs to this one command, for the animation
  costMs?: number;
  experiment?: boolean;     // a paid or free measurement, as opposed to an answer
  progress?: boolean;       // worth a new "last progress" on the host's desk
  begins?: boolean;         // the mission clock starts here, where the authored story starts it
};

export type HintEntry = { kind: 'tier' | 'warn' | 'progress'; tier?: number; text: string[]; clue?: string; left: number; source: Source };
/** The place in the story that a hint would be about. read is the cursor that everybody shares. */
export type Ladder = { stage: string; step: string; scope: string; name: string; read: number; size: number; never: boolean };
export type Place = { stage: string; step: string; scope: string; label: string };

export type Command<S> = { input: z.ZodType; run: (S: S, input: any, ctx: Ctx) => Outcome };

export interface Adapter<S = any> {
  id: GameId;
  limitMs: number;
  hintCostMs: number;
  /** stop: at zero the official run is over. overtime: the crew plays on and the result says so. */
  atZero: 'stop' | 'overtime';
  stages: { id: string; title: string; steps: string[] }[];
  /** Places that belong to no stage, such as the hall between three open benches. */
  between?: Record<string, string>;
  fresh(): S;
  commands: Record<string, Command<S>>;
  /** What the crew has set but not yet committed. Only values the original controls could have produced get in. */
  draft(S: S, draft: unknown): void;
  place(S: S): Place;
  stagesDone(S: S): string[];
  /** The state as the crew may see it, and the names of the packs of words and readings it has earned. */
  view(S: S): { S: unknown; K: unknown; packs: string[] };
  pack(name: string): unknown;
  /** Several tasks may stand open at once. Then somebody has to say which one needs help. */
  tasks(S: S): Ladder[];
  /** The scope of the task the crew is looking at, where several stand open. Null in between, and then the host chooses. */
  facing?(S: S): string | null;
  ladder(S: S, scope?: string): Ladder | null;
  /** The next rung, unread. For the host's preview. */
  rung(S: S, scope?: string): { tier: number; text: string } | null;
  /** Gives exactly the next rung and moves the shared cursor. For the host and the schedule. */
  giveRung(S: S, source: Source, leftMs: number, scope?: string): HintEntry | null;
  /** The game's own answer to a crew that asks: first a word about a wrong try, then the next rung, then where it stands. */
  ask(S: S, leftMs: number): HintEntry | null;
  /** What the next answer of ask() costs, where that is not always the price of a hint. */
  askCostMs?(S: S): number;
  /** The hint window of the game: what has been said about the step in hand. */
  panel(S: S): { ladder: Ladder | null; log: HintEntry[]; over: boolean };
  /** Where the crew stands inside its step, in the game's own sentences. For the host's desk. */
  standing(S: S): string[];
  done(S: S): boolean;
  expire(S: S): void;
  /** The same evidence, going on as practice. */
  practise(S: S): void;
  facts(S: S): Record<string, number | string>;
}
