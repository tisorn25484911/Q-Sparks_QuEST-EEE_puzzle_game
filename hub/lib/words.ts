import type { Card } from '@/server/play';
import { about, clock } from './stories';
/** The one button of a card, and the one line above it: first how long the story takes, later how it stands. */
export const button = (c: Card | undefined) => (c?.can.includes('resume') ? 'Continue' : c?.can.includes('replay') ? 'Play again' : 'Begin');
export const begun = (c: Card | undefined) => !!c && !['new', 'ready'].includes(c.status);
export const state = (g: { clockMinutes: number }, c: Card | undefined) => (!c || !begun(c) ? about(g) : c.status === 'finished' ? (c.onTime ? 'Finished on time' : 'Finished late') : c.status === 'timed_out' ? 'Out of time' : c.status === 'frozen' ? 'Stopped on the way' : c.leftMs != null && c.leftMs < 0 ? `${clock(c.leftMs)} over` : `${clock(c.leftMs ?? 0)} left`);
