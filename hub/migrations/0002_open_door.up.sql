-- A room may let teams straight in, as soon as they have typed its code.
alter table hub.rooms drop constraint rooms_approval_check;
alter table hub.rooms add constraint rooms_approval_check check (approval in ('open', 'approval', 'seat_code'));
