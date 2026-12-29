-- A fourth story, The Cabinet of Light II, and a room can say which story its host suggests. What is there already stays as it is.
alter table hub.attempts drop constraint attempts_game_check;
alter table hub.attempts add constraint attempts_game_check check (game in ('cabinet-of-light', 'cabinet-of-light-ii', 'decoherence', 'lost-city'));
alter table hub.rooms add column suggested text check (suggested in ('cabinet-of-light', 'cabinet-of-light-ii', 'decoherence', 'lost-city'));
