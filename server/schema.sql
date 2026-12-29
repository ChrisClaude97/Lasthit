-- "email" is only for signing in, the code and the password. Nobody else ever sees it.
create table if not exists users (
  id serial primary key, name text not null, key text not null unique, email text not null unique, pass text not null,
  lang text not null default 'es', bio text not null default '', channels jsonb not null default '[]', photo text,
  verified boolean not null default false, owner boolean not null default false,
  banned_at timestamptz, ban_reason text, created_at timestamptz not null, seen_at timestamptz not null
);
-- A sign-up waiting for its code. There is no account until the email is confirmed; the row goes after a day.
-- "decoy": that email already has an account. The screen looks the same, and no code opens it.
create table if not exists signups (
  email text primary key, name text not null, key text not null unique, pass text not null, lang text not null, inviter text, decoy boolean not null default false,
  code text not null, code_until timestamptz not null, link text not null unique, until timestamptz not null, tries int not null default 0
);
-- A forgotten password. One link per person, for one hour, once.
create table if not exists resets (user_id int primary key references users on delete cascade, hash text not null unique, until timestamptz not null);
create table if not exists sessions (hash text primary key, user_id int not null references users on delete cascade, at timestamptz not null);
create table if not exists guides (
  id serial primary key, user_id int not null references users on delete cascade, hero int not null, pos int not null,
  title text not null, body text not null, build jsonb, videos jsonb not null default '[]', patch text not null, lang text not null,
  state text not null, cleared boolean not null default false, announced boolean not null default false, likes int not null default 0,
  created_at timestamptz not null, updated_at timestamptz not null
);
create index if not exists guides_hero on guides (hero, state);
create index if not exists guides_user on guides (user_id);
create table if not exists likes (user_id int references users on delete cascade, guide_id int references guides on delete cascade, at timestamptz not null, primary key (user_id, guide_id));
create index if not exists likes_guide on likes (guide_id, at);
create table if not exists comments (
  id serial primary key, guide_id int not null references guides on delete cascade, user_id int not null references users on delete cascade,
  body text not null, state text not null, cleared boolean not null default false, at timestamptz not null
);
create index if not exists comments_guide on comments (guide_id, at);
create table if not exists follows (
  follower int references users on delete cascade, creator int references users on delete cascade,
  guide_id int references guides on delete set null, at timestamptz not null, primary key (follower, creator)
);
create index if not exists follows_creator on follows (creator, at);
create table if not exists blocks (user_id int references users on delete cascade, other int references users on delete cascade, primary key (user_id, other));
-- One row per visitor, guide and day. "who" can't be turned back into a person, and rows go after two days.
create table if not exists visits (guide_id int references guides on delete cascade, what text, who text, day date, primary key (guide_id, what, who, day));
create table if not exists counts (guide_id int references guides on delete cascade, day date, views int not null default 0, clicks int not null default 0, primary key (guide_id, day));
create table if not exists reports (
  id serial primary key, kind text not null, ref int not null, by_id int references users on delete cascade, reason text not null, note text not null default '',
  at timestamptz not null, done_at timestamptz, unique (kind, ref, by_id)
);
create table if not exists notices (id serial primary key, user_id int not null references users on delete cascade, kind text not null, data jsonb not null, at timestamptz not null, read_at timestamptz);
create index if not exists notices_user on notices (user_id, at);
create table if not exists actions (id serial primary key, by_name text not null, action text not null, kind text not null, ref int, about text not null, note text not null default '', at timestamptz not null);
create table if not exists limits (key text, win text, n int not null, at timestamptz not null, primary key (key, win));
create table if not exists settings (key text primary key, value jsonb not null);
-- Phones and browsers that asked for notifications. Turning them off deletes the row.
create table if not exists devices (
  id serial primary key, token text not null unique, user_id int references users on delete set null, lang text not null, tz text not null, fav jsonb not null default '[]',
  patch boolean not null, creators boolean not null, mine boolean not null, quiet_from smallint, quiet_to smallint, created_at timestamptz not null, seen_at timestamptz not null
);
create index if not exists devices_user on devices (user_id);
-- A browser: "token" is its address and "keys" what its messages are encrypted with. A phone with the installed app has no keys.
alter table devices add column if not exists keys jsonb;
-- The heroes and positions a person chose, so all their devices show the same.
alter table users add column if not exists prefs jsonb;
-- Three kinds of notification and no more. One key per phone: "creators:2026-12-23" can't exist twice.
create table if not exists pushes (
  id serial primary key, device_id int not null references devices on delete cascade, kind text not null check (kind in ('patch', 'creators', 'mine')), key text not null,
  title text not null, body text not null, url text not null, ref int, state text not null default 'wait', ticket text, error text, at timestamptz not null, sent_at timestamptz, unique (device_id, key)
);
create index if not exists pushes_state on pushes (state, at);
-- Who invited them, by their personal link. Only the number is ever shown.
alter table users add column if not exists invited_by int references users on delete set null;
-- "Report an error" and "suggest an improvement", from anybody, for the owner to read.
create table if not exists feedback (
  id serial primary key, kind text not null check (kind in ('error', 'idea')), body text not null, about jsonb not null default '{}', lang text not null,
  user_id int references users on delete set null, at timestamptz not null, done_at timestamptz
);
create index if not exists feedback_at on feedback (at);
-- Screens that failed in the app: which one, the message and the place in our code. Nothing about who had it. Rows go after 30 days without happening again.
create table if not exists crashes (key text primary key, page text not null, message text not null, spot text not null, platform text not null, n int not null default 1, first_at timestamptz not null, at timestamptz not null);
-- The key only that device has, scrambled. Without it nobody else can change its notifications or turn them off.
alter table devices add column if not exists secret text;
-- The public Dota number of who connected Steam, and whether their games may count in the item numbers. Disconnecting deletes both.
alter table users add column if not exists dota bigint;
alter table users add column if not exists dota_gift boolean not null default false;
-- The general summaries of their games: only counts of each ten, never a match (src/me/general.ts). `until` is the last second they cover. Disconnecting deletes them.
create table if not exists tens (user_id int primary key references users on delete cascade, dota bigint not null, until bigint not null, kept jsonb not null, at timestamptz not null);
-- A Steam sign-in half way: a single-use word, scrambled, for a few minutes.
create table if not exists steam_tries (user_id int primary key references users on delete cascade, hash text not null unique, until timestamptz not null);
-- Public matches that somebody lets us read for the numbers. Nothing here says who. Rows go after three days.
create table if not exists gifts (match bigint primary key, day date not null);
-- Only if they want an answer.
alter table feedback add column if not exists email text;
-- The fourth kind of notification: a big change in LastHit.
alter table devices add column if not exists app boolean not null default false;
alter table pushes drop constraint if exists pushes_kind_check;
alter table pushes add constraint pushes_kind_check check (kind in ('patch', 'creators', 'mine', 'app'));
-- Several Dota accounts in one LastHit account (owner, Dec 28 2026). users.dota is the one in use, and users.dota_gift its permission. Each keeps its own summaries and nothing is ever added up between them.
create table if not exists dotas (user_id int not null references users on delete cascade, dota bigint not null, gift boolean not null default false, at timestamptz not null, primary key (user_id, dota));
insert into dotas (user_id, dota, gift, at) select id, dota, dota_gift, now() from users where dota is not null on conflict do nothing;
do $$ begin if (select count(*) from information_schema.key_column_usage where table_name = 'tens' and constraint_name = 'tens_pkey') = 1 then alter table tens drop constraint tens_pkey; alter table tens add constraint tens_pkey primary key (user_id, dota); end if; end $$;
-- The overlay's subscription, closed until the owner opens it (Dec 28 2026). Stripe keeps the payment; here, only its numbers and until when it is paid. "test": made with Stripe's test cards.
create table if not exists subs (
  user_id int not null references users on delete cascade, test boolean not null, customer text, sub text, page text, status text,
  until timestamptz, ends boolean not null default false, at timestamptz not null, read_at timestamptz, primary key (user_id, test)
);
