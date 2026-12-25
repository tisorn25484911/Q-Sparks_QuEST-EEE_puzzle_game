-- Undoes the first migration. It deletes every room, team, result and session. Export the reports first.
drop schema if exists hub cascade;
