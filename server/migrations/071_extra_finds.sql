-- Finds in a cave the keeper has granted someone today, on top of everyone's usual share (admin: swings).
alter table turns add column if not exists extra_finds int not null default 0;
