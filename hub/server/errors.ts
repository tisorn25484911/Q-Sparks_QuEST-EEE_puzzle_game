// What can go wrong, in words that a crew or a host can act on. The code is for the page, the text is for the reader.
export const TEXT = {
  signed_out: 'This device is not signed in any more.',
  forbidden: 'That belongs to somebody else.',
  not_found: 'There is nothing here by that name.',
  bad_input: 'Something in that request was not understood.',
  bad_origin: 'That request did not come from this site.',
  slow_down: 'That was a lot at once. Wait a moment, then try again.',
  code_unknown: 'No room answers to that code. Check it with your host.',
  code_expired: 'That code has run out. Ask your host for the new one.',
  room_closed: 'The host is not letting new teams in at the moment.',
  room_locked: 'The host has locked the list of teams.',
  room_full: 'Every seat in this room is taken.',
  room_ended: 'The event is over. What you had is kept.',
  room_paused: 'The host has stopped the clock. Nothing is lost.',
  room_not_live: 'The event has not started yet.',
  name_taken: 'Another team already has that name. Choose a different one.',
  name_bad: 'A name needs 2 to 24 characters, with at least one letter or number.',
  seat_code_needed: 'This room gives every team a seat code. Ask your host for yours.',
  seat_code_bad: 'That seat code does not work. It may have been used already.',
  transfer_bad: 'That moving code does not work. It may have run out. Ask your host for a new one.',
  keep_bad: 'We know no team by that code. Check it letter by letter.',
  seat_moved: 'Your team is playing on another device now.',
  seat_closed: 'Your host has closed this seat.',
  read_only: 'Another tab is in charge of this team.',
  stale: 'The room has moved on since then. Here is where it stands now.',
  conflict: 'That was already sent with something different in it.',
  no_attempt: 'Open one of the stories first.',
  story_closed: 'That story is not open at the moment.',
  attempt_over: 'This run is finished. You can play it again.',
  official_used: 'You have played this one for the event. You can still play it again for fun.',
  not_allowed: 'That cannot be done at this point in the story.',
  host_bad: 'That is not the hosting code.',
  host_off: 'This server has no hosting code yet.',
  code_wrong: 'That code is not right, or it has run out.',
  auth_off: 'Signing in is not set up on this server yet.',
  preview_expired: 'That preview is too old. Look again before you send.',
  overlap: 'Some of those minutes have been given back already.',
  server: 'Something broke on our side. Try again in a moment.'
} as const;
export type ErrorCode = keyof typeof TEXT;
const STATUS: Partial<Record<ErrorCode, number>> = {
  signed_out: 401, forbidden: 403, bad_origin: 403, host_bad: 403, host_off: 403, not_found: 404, code_unknown: 404, bad_input: 400, name_bad: 400, slow_down: 429, seat_moved: 409, read_only: 409, stale: 409, conflict: 409,
  room_ended: 410, room_paused: 423, server: 500, auth_off: 503
};
export class HubError extends Error {
  status: number;
  constructor(public code: ErrorCode, public data?: Record<string, unknown>) {
    super(TEXT[code]);
    this.status = STATUS[code] ?? 409;
  }
}
export const fail = (code: ErrorCode, data?: Record<string, unknown>): never => { throw new HubError(code, data); };
