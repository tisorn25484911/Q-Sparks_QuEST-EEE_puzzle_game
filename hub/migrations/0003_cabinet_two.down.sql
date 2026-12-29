-- Undoes the third migration, but only while nobody has played The Cabinet of Light II. Its runs would have to go, and they are not this file's to throw away.
-- To take the story off a site and keep everything, turn CABINET_II_ENABLED off instead.
do $$ begin
  if exists (select 1 from hub.attempts where game = 'cabinet-of-light-ii') then
    raise exception 'There are runs of The Cabinet of Light II in this database, so nothing was undone. Turn CABINET_II_ENABLED off instead.';
  end if;
end $$;
alter table hub.attempts drop constraint attempts_game_check;
alter table hub.attempts add constraint attempts_game_check check (game in ('cabinet-of-light', 'decoherence', 'lost-city'));
alter table hub.rooms drop column suggested;
