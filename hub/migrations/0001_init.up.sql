-- QSparks hub, first migration.
-- Everything lives in the schema "hub". Supabase does not expose that schema to browsers, and on top of that every table has
-- row level security switched on with no policy, so the public keys can read and write nothing. Only the server's own
-- database role works here, and the server checks who is asking before every query.
create schema if not exists hub;

create table hub.hosts (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index hosts_email on hub.hosts (lower(email));

-- One team is one row for ever. Its name may change and may be used again by somebody else. Its id never is.
create table hub.teams (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('guest', 'event')),
  display_name text not null check (char_length(display_name) between 1 and 40),
  group_size smallint check (group_size between 1 and 30),
  owner_ref text,                          -- the verified account behind it, if somebody linked one
  keep_code_hash text,                     -- a guest's way back to its own history on another device
  active_attempt_id uuid,
  view text not null default 'lobby' check (view in ('lobby', 'choosing', 'briefing', 'playing', 'results')),
  view_game text,
  controller_tab text,                     -- the one browser tab that may act
  controller_generation integer not null default 1,
  controller_until timestamptz,
  last_seen timestamptz,
  created_at timestamptz not null default now(),
  purged_at timestamptz
);
create index teams_owner on hub.teams (owner_ref) where owner_ref is not null;
create unique index teams_keep_code on hub.teams (keep_code_hash) where keep_code_hash is not null;

create table hub.rooms (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references hub.hosts (id),
  label text not null check (char_length(label) between 1 and 60),
  mode text not null default 'festival' check (mode in ('festival', 'competition')),
  status text not null default 'lobby' check (status in ('lobby', 'live', 'paused', 'ended', 'archived')),
  capacity smallint not null default 10 check (capacity between 1 and 10),
  window_ms bigint not null check (window_ms between 300000 and 14400000),
  extension_ms bigint not null default 0 check (extension_ms >= 0),
  live_ms bigint not null default 0,       -- unpaused time already behind the room, up to live_since
  live_since timestamptz,                  -- set while the room is running
  started_at timestamptz,
  ended_at timestamptz,
  end_reason text,
  revision integer not null default 1,     -- grows with every control, so an old screen cannot act on a new state
  code text,
  code_expires_at timestamptz,
  admissions_open boolean not null default true,
  roster_locked boolean not null default false,
  approval text not null default 'approval' check (approval in ('approval', 'seat_code')),
  paper_edition text not null default 'printed' check (paper_edition in ('printed', 'digital')),
  edition text not null,                   -- the versions of rules and variants this room is pinned to
  honour_system boolean not null default true,
  ranking boolean not null default false,
  display_policy jsonb not null default '{"names": true, "progress": true}',
  hint_policy jsonb not null default '{"scheduled": "suggest", "cooldownSeconds": 120}',
  retention_days smallint not null default 30 check (retention_days between 1 and 365),
  created_at timestamptz not null default now(),
  purged_at timestamptz
);
create unique index rooms_code on hub.rooms (code) where code is not null;
create index rooms_host on hub.rooms (host_id, created_at desc);

create table hub.seats (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references hub.rooms (id) on delete cascade,
  team_id uuid references hub.teams (id),
  name text not null,
  name_key text not null,
  group_size smallint check (group_size between 1 and 30),
  status text not null check (status in ('reserved', 'pending', 'admitted', 'denied', 'removed', 'expired')),
  seat_code_hash text,                     -- single use, for a seat that was set aside
  transfer_hash text,                      -- single use, for moving to another laptop
  transfer_expires_at timestamptz,
  ready boolean not null default false,
  requested_at timestamptz not null default now(),
  admitted_at timestamptz,
  closed_at timestamptz
);
create unique index seats_name on hub.seats (room_id, name_key) where status in ('reserved', 'pending', 'admitted');
create unique index seats_team on hub.seats (team_id) where team_id is not null;
create unique index seats_code on hub.seats (seat_code_hash) where seat_code_hash is not null;
create unique index seats_transfer on hub.seats (transfer_hash) where transfer_hash is not null;
create index seats_room on hub.seats (room_id, status);

-- Who is asking. The cookie holds a random token and this table holds only its hash.
create table hub.sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  kind text not null check (kind in ('guest', 'seat', 'host', 'display')),
  team_id uuid references hub.teams (id) on delete cascade,
  seat_id uuid references hub.seats (id) on delete cascade,
  room_id uuid references hub.rooms (id) on delete cascade,
  host_id uuid references hub.hosts (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  revoked_why text
);
create index sessions_team on hub.sessions (team_id) where revoked_at is null;
create index sessions_room on hub.sessions (room_id, kind) where revoked_at is null;

-- The link for the projector is exchanged once for a session of its own. Turning it off ends every projector at once.
create table hub.display_links (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references hub.rooms (id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);

create table hub.attempts (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references hub.teams (id) on delete cascade,
  room_id uuid references hub.rooms (id) on delete cascade,
  game text not null check (game in ('cabinet-of-light', 'decoherence', 'lost-city')),
  kind text not null check (kind in ('official', 'practice')),
  number smallint not null default 1,
  continued_from uuid references hub.attempts (id) on delete set null,
  game_version text not null,
  rules_version text not null,
  variant text not null,
  status text not null default 'ready' check (status in ('ready', 'running', 'saved', 'finished', 'timed_out', 'frozen', 'abandoned')),
  -- the checkpoint. state never leaves the server as it is: a game's adapter says what a crew has earned
  state jsonb not null,
  draft jsonb not null default '{}',
  revision integer not null default 0,
  step_revision integer not null default 0, -- grows only when the step changes, so a hint for the old step can be told apart
  stage text not null default '',
  step text not null default '',
  scope text not null default '',
  step_fails integer not null default 0,
  stages_done text[] not null default '{}',
  -- the clocks, in milliseconds of the room's own unpaused time, or of the wall clock where there is no room
  limit_ms bigint not null,
  used_ms bigint not null default 0,
  used_from bigint,                        -- set while the mission clock runs
  active_ms bigint not null default 0,
  active_from bigint,                      -- set while the team has this game open
  debit_ms bigint not null default 0,
  started_at timestamptz,
  finished_at timestamptz,
  last_progress_at timestamptz,
  result jsonb,                            -- written once, when the outcome is settled
  provisional boolean not null default false,
  fails integer not null default 0,
  experiments integer not null default 0,
  hints_team integer not null default 0,
  hints_host integer not null default 0,
  hints_scheduled integer not null default 0,
  scheduled_at timestamptz,                -- the last hint that the schedule sent, for its cooldown
  created_at timestamptz not null default now()
);
create unique index attempts_official on hub.attempts (team_id, room_id, game) where kind = 'official';
create index attempts_team on hub.attempts (team_id, created_at);
create index attempts_room on hub.attempts (room_id) where room_id is not null;
alter table hub.teams add constraint teams_active_attempt foreign key (active_attempt_id) references hub.attempts (id) on delete set null;

create table hub.stage_visits (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references hub.attempts (id) on delete cascade,
  stage text not null,
  number smallint not null,
  entered_at timestamptz not null,
  left_at timestamptz,
  active_from bigint,
  active_ms bigint not null default 0,
  solved boolean not null default false,
  fails integer not null default 0,
  cost_ms bigint not null default 0,
  hints_team integer not null default 0,
  hints_host integer not null default 0,
  hints_scheduled integer not null default 0
);
create index visits_attempt on hub.stage_visits (attempt_id, entered_at);
create unique index visits_open on hub.stage_visits (attempt_id) where left_at is null;

-- Every command once. The answer that was given is kept, so asking again changes nothing.
create table hub.actions (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references hub.attempts (id) on delete cascade,
  action_id uuid not null,
  request_hash text not null,
  kind text not null,
  outcome text not null,                   -- a category. What the crew typed is never kept here
  stage text not null,
  step text not null,
  cost_ms bigint not null default 0,
  revision integer not null,
  response jsonb not null,
  at timestamptz not null default clock_timestamp(),
  unique (attempt_id, action_id)
);
create index actions_attempt on hub.actions (attempt_id, at);

create table hub.help_requests (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references hub.rooms (id) on delete cascade,
  seat_id uuid not null references hub.seats (id) on delete cascade,
  attempt_id uuid references hub.attempts (id) on delete set null,
  game text,
  stage text,
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved', 'withdrawn')),
  opened_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  closed_at timestamptz
);
create unique index help_open on hub.help_requests (seat_id) where status in ('open', 'acknowledged');

create table hub.hint_deliveries (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references hub.attempts (id) on delete cascade,
  room_id uuid references hub.rooms (id) on delete cascade,
  seat_id uuid references hub.seats (id) on delete cascade,
  game text not null,
  stage text not null,
  step text not null,
  scope text not null,
  kind text not null check (kind in ('tier', 'warn', 'progress')),
  tier smallint,
  source text not null check (source in ('team', 'host', 'scheduled')),
  cost_ms bigint not null default 0,
  text jsonb not null,
  command_id uuid,
  step_revision integer not null,
  created_at timestamptz not null default clock_timestamp(),
  displayed_at timestamptz,
  acknowledged_at timestamptz,
  expired_at timestamptz,
  constraint tier_has_number check ((kind = 'tier') = (tier is not null))
);
-- the ladder has one cursor: nobody can be given, or charged for, the same rung twice
create unique index hint_once on hub.hint_deliveries (attempt_id, scope, tier) where kind = 'tier';
create index hint_attempt on hub.hint_deliveries (attempt_id, created_at);

create table hub.hint_previews (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references hub.hosts (id),
  room_id uuid not null references hub.rooms (id) on delete cascade,
  items jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create table hub.hint_commands (
  id uuid primary key,
  preview_id uuid not null references hub.hint_previews (id) on delete cascade,
  room_id uuid not null references hub.rooms (id) on delete cascade,
  host_id uuid not null references hub.hosts (id),
  created_at timestamptz not null default now()
);
create table hub.hint_command_items (
  command_id uuid not null references hub.hint_commands (id) on delete cascade,
  seat_id uuid not null references hub.seats (id) on delete cascade,
  outcome text not null,
  delivery_id uuid references hub.hint_deliveries (id) on delete set null,
  at timestamptz not null default clock_timestamp(),
  primary key (command_id, seat_id)
);

create table hub.messages (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  room_id uuid not null references hub.rooms (id) on delete cascade,
  seat_id uuid references hub.seats (id) on delete cascade,   -- empty for an announcement to everybody
  kind text not null check (kind in ('announcement', 'note')),
  text text not null check (char_length(text) between 1 and 400),
  command_id uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  unique (room_id, command_id)
);
create table hub.message_receipts (
  message_id uuid not null references hub.messages (id) on delete cascade,
  seat_id uuid not null references hub.seats (id) on delete cascade,
  displayed_at timestamptz,
  acknowledged_at timestamptz,
  primary key (message_id, seat_id)
);

create table hub.pauses (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references hub.rooms (id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  reason text not null default ''
);
-- A venue outage that the server could not see. It is credited once, and never twice for the same minutes.
create table hub.outages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references hub.rooms (id) on delete cascade,
  from_at timestamptz not null,
  to_at timestamptz not null,              -- the server refuses overlaps while it holds the room's row
  credited_ms bigint not null,
  reason text not null,
  host_id uuid not null references hub.hosts (id),
  created_at timestamptz not null default now(),
  check (to_at > from_at)
);

create table hub.audit (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references hub.rooms (id) on delete cascade,
  actor text not null,
  host_id uuid references hub.hosts (id),
  action text not null,
  reason text not null default '',
  seat_ids uuid[] not null default '{}',
  detail jsonb not null default '{}',
  at timestamptz not null default clock_timestamp()
);
create index audit_room on hub.audit (room_id, at);

create table hub.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);
create table hub.purges (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  rooms integer not null,
  teams integer not null,
  detail jsonb not null default '{}'
);

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'hub' loop
    execute format('alter table hub.%I enable row level security', t);
  end loop;
end $$;
revoke all on schema hub from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on schema hub from anon'; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then execute 'revoke all on schema hub from authenticated'; end if;
end $$;
