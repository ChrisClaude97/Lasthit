create table if not exists users (
  id serial primary key, name text not null, key text not null unique, pass text not null, recovery text not null,
  lang text not null default 'es', bio text not null default '', channels jsonb not null default '[]', photo text,
  verified boolean not null default false, owner boolean not null default false,
  banned_at timestamptz, ban_reason text, created_at timestamptz not null, seen_at timestamptz not null
);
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
-- Phones that asked for notifications. Turning them off deletes the row.
create table if not exists devices (
  id serial primary key, token text not null unique, user_id int references users on delete set null, lang text not null, tz text not null, fav jsonb not null default '[]',
  patch boolean not null, creators boolean not null, mine boolean not null, quiet_from smallint, quiet_to smallint, created_at timestamptz not null, seen_at timestamptz not null
);
create index if not exists devices_user on devices (user_id);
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
