# LastHit

Guía de Dota 2 para el teléfono, en español e inglés. Gratis y sin anuncios.
A Dota 2 guide for the phone, in Spanish and English. Free, with no ads.

Unofficial fan project. Not affiliated with or endorsed by Valve. Statistics: OpenDota.

## Run it

You need Node 22.

```
npm install
npm start          # scan the code with the Expo Go app on your phone
npm run web        # or open it in the browser
npm test           # checks the data, the math, the server, patch changes and both languages
```

## Where every number comes from

| In the app | Source | Sample on Dec 22, 2026 |
|---|---|---|
| Win rate, pick rate, ranks, counters, allies, match length, draft helper | OpenDota, newest ranked matches | 600,000 matches |
| Skill builds, talents, items, positions, bans, lane, farm, objectives, vision, damage | OpenDota, every pro match on the patch | 702 matches |
| Gap filler for the pro rows above | OpenDota, every pro match on patch 7.41 | 9,073 matches, Mar 26 to Nov 18, 2026 |
| Durations, ranges, damage types, dispels, names in both languages | Valve's game files (through dotaconstants) | patch 7.42a |

Rules the code follows:

- Below a minimum sample the app says "No hay datos suficientes" and why. The minimums are in `src/config.ts`.
- Patch 7.41 numbers appear only where 7.42 has too few pro games for that block. They sit in a purple frame labelled
  "Parche 7.41: posiblemente desactualizado". They are never added to or averaged with 7.42. The rule is `first()` in `src/pick.ts`, and it runs on the
  phone: as soon as the daily data reaches the minimum, 7.42 takes over with no other change.
- Talent levels where Valve replaced a talent in 7.42 never show 7.41 picks.
- Every build shows its exact game count, for example "350 de 904 partidas profesionales".
- Turbo, bots and the co-op event are never counted.
- Position is an estimate: lane plus gold rank within the team.
- A build is how many points each basic skill has at level 9.
- A lane is won when the hero has more gold than its direct rival at minute 10.
- Editorial advice stays marked "not reviewed" until a person reviews it.
- `data/2026-12-22-proof.json` is the first verified data set. Never edit it.

## The person's own heroes, and no connection

- **First open** (`src/screens/Welcome.tsx`): positions and heroes, all optional. Kept on the phone (`lh.prefs`), changed in Settings.
- **Home** (`src/screens/Mine.tsx`): patch changes on their heroes, new creator guides for them, and counters on the rise. A counter is on the rise only with a proven edge over one of their heroes and a win rate that went up beyond the margin of error since the first saved day of this patch.
- **What do I pick?** (`src/screens/Draft.tsx`): hardly any match has that exact enemy team, so the win rate against it is every one-to-one game against each enemy, added up, with its count.
- **Compare** (`src/screens/Compare.tsx`): two heroes side by side. Pro numbers of 7.41 keep their label.
- **Offline**: the numbers are inside the app and the last download is saved. On a phone all the official pictures are saved over Wi-Fi. In a browser, `public/sw.js` keeps the app and the pictures already seen. Creator guides need a connection.
- **Pictures**: `npm run pictures` asks Valve's server for every portrait, skill, talent and item, and names any that is missing.

## The update job

`.github/workflows/refresh.yml` runs every hour. The rules are in `pipeline/update.ts`, the entry is `npm run refresh`.

- Most hours it only looks for a new patch (three small requests) and writes nothing.
- Once a day, from 9:00 UTC, it builds the data again: about 50 OpenDota requests, two to four minutes.
- Nothing is published unless every check in `pipeline/validate.ts` and every test passes. If something fails, the last good
  data stays, the job tries again every three hours, and the owner gets a GitHub issue that closes when it is fixed.
- To run it by hand: Actions, Daily data refresh, Run workflow. No keys are needed.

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

## Notifications

Exactly three kinds, each with its own switch in Settings: a new patch, new guides by creators they follow, and a summary of
the likes and comments on their own guides. The texts are in `src/notify.ts`, the rules and the sender in `server/push.ts`.
The database refuses a fourth kind.

- **When the app asks:** at the first favorite hero or the first follow, never on the first open. Its own question comes
  first; the phone's question only after "Yes". Heroes chosen on the first open are asked about from the second one.
- **How many:** a patch is told as soon as the server knows it (a letter patch only to who has a hero that changed). Guides by
  creators, one a day at most, grouped. Likes and comments, one summary a day from 19:00, their time.
- **Night:** nothing from 22:00 to 8:00, their time, unless they change it. That includes patches.
- **What it needs:** the server running, a free Expo account with `EXPO_PUBLIC_PUSH_ID` (the project id) set when the app is
  built, and the keys of Apple and Google in that Expo account. Without the id the app never asks. On the server,
  `EXPO_ACCESS_TOKEN` is optional and `PUSH=off` stops them all.
- A phone's row holds its address, heroes, language, time zone and switches. Turning the three off deletes it, and so do
  deleting the app or 180 days without opening it.

## Timers, learning cards, hero of the week, changelog

- **Match timers** (`src/timings.ts`, `src/timer.tsx`): Roshan, Tormentor, runes, Shrines of Wisdom and stacks, with voice and
  vibration while the app is open. The rules come from Valve's patch notes and were checked against 702 pro games of 7.42.
  Every daily update checks them again: if three games break a rule, the owner gets a review note. When a newer patch is
  out, the page says that the times may have changed.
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
- The dashboard (Creators, My account, Owner dashboard) shows the daily update with its failures, users, published guides,
  pending reports, feedback, active creators, phones with notifications, the review queue and the moderation history.

## Legal texts

`src/legal.ts` holds the four texts in Spanish and English: about (unofficial, no Valve affiliation, OpenDota as the source),
terms, privacy and community rules. On the web they live at `/about`, `/terms`, `/privacy` and `/rules`, which is what the app
stores ask for. `test/legal.test.ts` fails if the server starts keeping something the privacy text doesn't mention or
changes a waiting time. They describe what the app does; they were not written by a lawyer.

## Before the app stores

`app.lasthit.guide` in `app.json` is a placeholder. Set your own bundle id, icon and store accounts first.
