# LastHit

Guía de Dota 2 para el teléfono, en español e inglés. Gratis y sin anuncios.
A Dota 2 guide for the phone, in Spanish and English. Free, with no ads.

Unofficial fan project. Not affiliated with or endorsed by Valve. Statistics: OpenDota.

## Run it

You need Node 22.

```
npm install
npm run web        # opens it in the browser, without accounts
npm start          # the phone app: scan the code with Expo Go
npm test           # checks the data, the math, the server, patch changes and both languages
```

## Where every number comes from

| In the app | Source |
|---|---|
| Win rate, pick rate, counters, allies, match length, draft helper | OpenDota, every ranked match of 7,000 MMR or more the reader finds |
| Skill builds, talents, items, positions, lane, farm, objectives, vision, damage, what changes with the enemy | OpenDota, the same matches read whole |
| The same, apart, on the Pro side, and bans | OpenDota, every pro match on the patch |
| What is normal at each medal, only in the personal summary | OpenDota, about 150 ranked matches of any medal a day |
| Map: observers, sentries and early camp blocks by moment and side, and where the top farmers stand up to minute 10 | OpenDota, every pro match on the patch (`pipeline/sights.ts`) |
| The map itself: photo and minimap of Patch 7.42 (`assets/map-photo.webp`, `assets/map-mini.webp`) | Valve, through Liquipedia. Camps and landmarks are measured on that photo (`src/map/places.ts`); a patch that moves them needs a new photo |
| Farm routes after minute 10 | LastHit's own advice (`src/map/routes.ts`), and the screen says so: OpenDota keeps no positions after minute 10 |
| Durations, ranges, damage types, dispels, names in both languages | Valve's game files (through dotaconstants) |

The app shows how many matches there are and from which days, under every block and in Data.

Rules the code follows:

- Below a minimum sample the app says "No hay datos suficientes" and why. The minimums are in `src/config.ts`.
- The base is ranked matches of 7,000 MMR or more and pro matches, of the current patch only and from the last 30 days (`FLOOR` and `WINDOW` in
  `src/config.ts`). Nothing else fills a gap: no lower rank and no older patch. A hero without enough games says how many there are.
- A hero opens with the 7k+ matches (`rk` in the snapshot, `rankedBlocks()` in `pipeline/assemble.ts`), or with the pro ones if the 7k+ sample is too
  small to say anything and the pro one is bigger. The two are never added together (`src/pick.ts`).
- OpenDota does not give the average MMR of a match, only the medal, which stops at Immortal. `pipeline/high.ts` works it out from the place of each
  player on Valve's leaderboard. The measure comes from live matches, where Valve gives the real average, and always takes the careful side: when in
  doubt the match stays out. A part of the world with fewer than 12 live matches measured counts for nothing.
- Every build shows its exact game count, for example "350 de 904 partidas profesionales".
- Turbo, bots and the co-op event are never counted.
- Position is an estimate: lane plus gold rank within the team.
- A build is how many points each basic skill has at level 9.
- A lane is won when the hero has more gold than its direct rival at minute 10.
- Editorial advice stays marked "not reviewed" until a person reviews it.
- `data/2026-12-22-proof.json` is the first verified data set. Never edit it.

## The person's own heroes, and no connection

- **First open** (`atTheDoor` in `src/nav.tsx`, `src/creators/Account.tsx`): with nobody signed in, LastHit opens on the sign-in, with "Continue without an account" below, remembered on that device. A shared link opens its own page first. A slow or missing server never hides the guide from somebody who was signed in.
- **Profile** (`src/creators/Profile.tsx`): what they see after signing in: Steam, their summary, their heroes and positions (chosen in `src/screens/Picks.tsx`, kept in the account), their guides and the account. Signing out takes the heroes and the games off that device; the heroes come back with the account.
- **Home** (`src/screens/Mine.tsx`): patch changes on their heroes, new creator guides for them, and counters on the rise. A counter is on the rise only with a proven edge over one of their heroes and a win rate that went up beyond the margin of error in the last seven days against the days before, all of this patch.
- **What do I pick?** (`src/screens/Draft.tsx`): hardly any match has that exact enemy team, so the win rate against it is every one-to-one game against each enemy, added up, with its count.
- **Compare** (`src/screens/Compare.tsx`): two heroes side by side, always with games of the same patch and the same kind.
- **Offline**: the numbers are inside the app and the last download is saved. On a phone all the official pictures are saved over Wi-Fi. In a browser, `public/sw.js` keeps the app and the pictures already seen. Creator guides need a connection.
- **Pictures**: `npm run pictures` asks Valve's server for every portrait, skill, talent and item, and names any that is missing. The website shows light copies from `public/pic` (`npm run pics` makes the ones that are missing, needs Python with Pillow) and falls back to Valve's original for a new one.

## The update job

`.github/workflows/refresh.yml` is asked four times an hour, because GitHub skips many scheduled runs, and lets one through. The rules are in `pipeline/update.ts`, the entry is `npm run refresh`.

- Most hours it only looks for a new patch (three small requests) and writes nothing.
- Once a day, from 9:00 UTC, it builds the data again: about 50 OpenDota requests, two to four minutes.
- Nothing is published unless every check in `pipeline/validate.ts` and every test passes. If something fails, the last good
  data stays, the job tries again every three hours, and the owner gets a GitHub issue that closes when it is fixed.
- The ranked games are found and read whole by `.github/workflows/matches.yml` and `pipeline/gather.ts`, with the owner's paid OpenDota key, which
  only the server has (`pipeline/key.ts`). 100 requests cost one cent. The code stops at 150,000 requests a month (15 dollars) and 30,000 a day, at most 3,000 of them to look
  for matches. The rest read them whole, until every hero has 1,000 of the last 30 days or there are no more. The
  matches are kept in the branch `matches`, without names; the account numbers it needs to look for matches are locked with the key (`people.lock`).
- What changes with the enemy (first skill point, skill order, items, talents) comes from `pipeline/variants.ts`. A line against an enemy needs 30
  games and a gap that chance almost never gives (`BAR`). Ranked and pro are never added together.
- What each item does is Valve's own text in both languages, with the numbers of today's game files (`pipeline/about.ts`). If a
  number is missing, the item goes without a text: half a sentence is never shown.
- To run it by hand: Actions, Daily data refresh, Run workflow.

Phones read `src/data/status.json` from this repository (`DATA_URL` in `src/config.ts`), at most once an hour and only while
the app is open. They download the big files when there is something new, use them only when all of them fit together, and
keep them for when there is no connection. No app update is needed, not even for a new patch. The repository must stay
public, with the same name and the `main` branch. The web preview made by `npm run preview` never downloads.

## When a new patch comes out

It needs no work from anyone:

1. **Seen.** From Valve's patch notes, dotaconstants or the first pro match on OpenDota, whichever is first. The date and
   time go to the log, the owner gets an issue, and phones label all data and all creator guides of the patch before as
   "posiblemente desactualizado". Valve's own list of changes per hero can be read right away.
2. **Waiting.** For Valve's game files, and for 150,000 ranked matches (about half a day). The last good data stays on
   screen, with the counts so far. New heroes are listed with "No hay datos suficientes".
3. **Switch.** Win rates and counters move together. Skills, items, lane, farm, objectives and vision move one by one, hero
   by hero, each when it reaches its minimum number of pro games. Until then they show the patch before in its own frame.

New and removed heroes and items, new talents and their Spanish names are read from Valve's files. What can't be read with
certainty is left out and listed for a person in the issue. If a hero we already have can't be read, nothing changes at all.
Written advice and creator guides are never rewritten, only labelled until a person updates them.

## The website

The website is the product, at https://playlasthit.com (`www` and Render's own address, https://lasthit-ez7k.onrender.com, lead there): people open it, share it and add it to their home screen. One server (`server/main.ts`) gives the
app, the share pages and the API. It runs on a free Render web service with a free Neon database, both only for LastHit.

- **Build:** `npm ci --include=dev && npm run build`. **Start:** `node --import tsx server/main.ts`. **Health check:** `/healthz`, which never touches the
  database so the free one can sleep. It is not rebuilt by itself: the hourly data reaches the website without a new build.
- **Free means it sleeps** after 15 minutes without visits, and the next visit waits up to a minute. The hourly job wakes it,
  so waiting notifications go out. The guide itself opens even when the database is off.
- **Installing:** `public/manifest.webmanifest`, the icons, `public/sw.js` and `src/install.ts`. Android asks by itself; on iPhone the app shows
  the steps. Every guide (`/g/12`), hero (`/h/invoker`), creator (`/u/name`) and invitation (`/i/name`) has an address with its own title and picture.

| Setting | What for |
|---|---|
| `DATABASE_URL` | The Neon database. Without it the guide opens and the accounts say they are not ready |
| `CONTACT_EMAIL` | Optional. The address people can write to. It is shown on the legal pages, so use one that can be public. When it is new or changes, one test email is sent to it |
| `RESEND_API_KEY`, `MAIL_FROM` | Emails, through Resend. Render's free plan blocks normal email, so it goes over HTTPS |
| `MAIL_FROM_BACKUP` | Optional second sender, only while Resend says the first one's domain is not verified |
| `OWNER_EMAIL` | The account with this email is the owner |
| `SIGNUPS` | `open` lets people create accounts until the owner uses the switch in the dashboard |
| `PUBLIC_URL` | The own domain, `https://` included. Links, emails and shared guides use it, and pages opened at Render's address move there. Without it Render's address is used |
| `MAILS_A_DAY` | Most emails a day, 60 if missing: the free email plan is shared with another project |
| `STEAM` | `open` lets everybody connect Steam for their personal summary. Without it only the owner can |
| `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, `EXPO_ACCESS_TOKEN`, `VISIT_SALT`, `PUSH=off` | Optional |

None of them belongs in this repository.

## Accounts

Email, username and password (`server/accounts.ts`). There is no account until the six-digit code from the email is written, or its link
opened with the password. A code lasts 15 minutes and five tries, a link a day, a new password's link an hour. Throwaway email
domains are refused (`server/data/disposable.txt`). The screens never say whether an email has an account. Browsers stay
signed in for 60 days since the last visit, with a cookie no script can read. Passwords, codes, links and sessions are stored only as hashes.

## Notifications

Exactly three kinds, each with its own switch in Settings: a new patch, new guides by creators they follow, and a summary of
the likes and comments on their own guides. The texts are in `src/notify.ts`, the rules and the sender in `server/push.ts`.
The database refuses a fourth kind.

- **When the app asks:** at the first favorite hero or the first follow, never on the first open. Its own question comes
  first; the phone's question only after "Yes". Heroes chosen on the first open are asked about from the second one.
- **How many:** a patch is told as soon as the server knows it (a letter patch only to who has a hero that changed). Guides by
  creators, one a day at most, grouped. Likes and comments, one summary a day from 19:00, their time.
- **Night:** nothing from 22:00 to 8:00, their time, unless they change it. That includes patches.
- **In the browser** they need no outside account: `server/webpush.ts` encrypts and signs each message and hands it to the
  browser's own service. The server makes its keys the first time and keeps them in the database. On an iPhone they only
  exist when LastHit is on the home screen, and the app says so.
- **In a store app** they go through Expo: a free Expo account with `EXPO_PUBLIC_PUSH_ID` set when the app is built, and the
  keys of Apple and Google in it. Without the id that app never asks.
- The owner dashboard can send one test notification to the owner's own devices. `PUSH=off` stops all the others.
- A phone's row holds its address, heroes, language, time zone and switches. Turning the three off deletes it, and so do
  removing the app or 180 days without opening it.

## Timers, learning cards, hero of the week, changelog

- **Match timers** (`src/timings.ts`, `src/timer.tsx`): Roshan, Tormentor, runes, Shrines of Wisdom and stacks, with voice and
  vibration while the app is open. The rules come from Valve's patch notes and are checked every day against every pro game the app uses.
  Every daily update checks them again: if three games break a rule, the owner gets a review note. When a newer patch is
  out, the page says that the times may have changed.
- **The live panel fills itself in** (`src/scan/`): on a computer it looks at a picture of the screen, which the browser shares
  only after the person says yes. It compares the ten portraits at the top with small copies of Valve's (`npm run marks` writes
  `src/data/marks.json`), reads the clock, and knows the side by the skills of the player. The picture is dropped at once: it is
  neither kept nor sent. A portrait it isn't sure of is asked, never guessed. `test/scan.test.ts` reads Valve's own store
  screenshots. The keys of each person (`src/scan/keys.ts`) are saved in their account.
- **LastHit for Windows** (`windows/`): a window with that same panel. A browser gets no keys while the game is in front, so this
  program asks Windows for the keys the person chose, and only those, and copies two strips of what is on the screen. It never
  opens the game's folder, files or memory. `.github/workflows/windows.yml`, by hand only, builds it and proves it on a real
  Windows against a stand-in for the game before offering it to download. Version 1.1 also draws the row of timers over the game
  (`src/overlay/`). Every account can download it and use the row; without an account the page says how to get one.
- **Learn in 1 minute** (`src/learn.ts`): one idea per card, after Valve's glossary, with one real number of the current
  patch and its games. A card without enough data shows no number.
- **Hero of the week** (`src/weekly.ts`): every Monday (UTC), the hero whose ranked win rate rose most from the patch before to
  this one, among those not chosen yet on this patch, and only if the rise is larger than chance explains. Both patches
  are shown side by side, each with its own games.
- **What's new** (`src/news.ts`): the daily job's own log plus `src/features.ts`, which is written by hand.

`LOUD=1 npm run refresh` prints every request to OpenDota as it happens.

## Feedback, invitations and the owner dashboard

- Every page of a hero guide ends with "Report an error" and "Suggest an improvement". No account is needed, five a day per person.
  They arrive in the owner dashboard with the hero, the page, the patch and the date of the numbers.
- A personal link is `/i/<name>`. Its owner sees how many friends joined, never who, and nobody gets a reward.
- The dashboard (My profile, Owner dashboard) shows the daily update with its failures, users, published guides,
  pending reports, feedback, active creators, devices with notifications, whether sign-ups are open and emails go out, the
  review queue and the moderation history.

## Legal texts

`src/legal.ts` holds the four texts in Spanish and English: about (unofficial, no Valve affiliation, OpenDota as the source),
terms, privacy and community rules. On the web they live at `/about`, `/terms`, `/privacy` and `/rules`, which is what the app
stores ask for. `test/legal.test.ts` fails if the server starts keeping something the privacy text doesn't mention or
changes a waiting time. They describe what the app does; they were not written by a lawyer.

## Later: the app stores

The iPhone and Android app is in this repository too and shares its code (`*.native.ts` files are only for it). `app.lasthit.guide` in `app.json` is a placeholder. Set your own bundle id, icon and store accounts first.
