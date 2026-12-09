-- Knock, the dice game at the back table of Brightwater's tavern (dice.ts). One row a game; who cheats lives
-- only in the private lore (a 'shadow' of kind 'cheat'), never here.
create table if not exists knock_games (
  id            uuid primary key default gen_random_uuid(),
  player_id     uuid not null references players(id) on delete cascade,
  day           date not null,
  opponent      text not null,
  stake         bigint not null,
  your_throws   jsonb not null default '[]'::jsonb,
  your_pot      int not null default 0,
  their_throws  jsonb,
  their_pot     int,
  outcome       text,
  status        text not null default 'open' check (status in ('open', 'done', 'void')),
  created_at    timestamptz not null default now()
);
create index if not exists knock_games_player_day on knock_games (player_id, day);
create index if not exists knock_games_opponent on knock_games (opponent, day);
create unique index if not exists knock_games_one_open on knock_games (player_id) where status = 'open';

-- Calling someone a cheat at the table: once a day. Right or wrong, it's remembered.
create table if not exists knock_accusations (
  player_id  uuid not null references players(id) on delete cascade,
  accused    text not null,
  day        date not null,
  was_right  boolean not null,
  created_at timestamptz not null default now(),
  primary key (player_id, day)
);
create index if not exists knock_accusations_accused on knock_accusations (accused, day);

alter table knock_games enable row level security;
alter table knock_accusations enable row level security;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on knock_games, knock_accusations from anon, authenticated;
  end if;
end $$;
