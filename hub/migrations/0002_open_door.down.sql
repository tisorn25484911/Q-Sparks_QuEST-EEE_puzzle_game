-- Undoes the second migration. In a room with an open door the host lets each team in again.
update hub.rooms set approval = 'approval' where approval = 'open';
alter table hub.rooms drop constraint rooms_approval_check;
alter table hub.rooms add constraint rooms_approval_check check (approval in ('approval', 'seat_code'));
