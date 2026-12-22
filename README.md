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
npm test           # 44 checks on the data, the math and both languages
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
  "Parche 7.41". They are never added to or averaged with 7.42. The rule is `first()` in `src/pick.ts`, and it runs on the
  phone: as soon as the daily data reaches the minimum, 7.42 takes over with no other change.
- Talent levels where Valve replaced a talent in 7.42 never show 7.41 picks.
- Every build shows its exact game count, for example "350 de 904 partidas profesionales".
- Turbo, bots and the co-op event are never counted.
- Position is an estimate: lane plus gold rank within the team.
- A build is how many points each basic skill has at level 9.
- A lane is won when the hero has more gold than its direct rival at minute 10.
- Editorial advice stays marked "not reviewed" until a person reviews it.
- `data/2026-12-22-proof.json` is the first verified data set. Never edit it.

## Daily refresh

`npm run refresh` makes about 50 OpenDota requests, well under the free daily limit, and takes about two minutes.
It writes `src/data/snapshot.json` only if every check in `pipeline/validate.ts` passes. If not, yesterday's data stays.

`.github/workflows/refresh.yml` runs it every day at 09:20 UTC, tests the result and saves it here. No keys are needed.
If that run fails, it tries again at 13:20 and 17:20.
To run it by hand: Actions, Daily data refresh, Run workflow. Each run shows its numbers on its page.

Phones download `src/data/snapshot.json` straight from this repository (`SNAPSHOT_URL` in `src/config.ts`), with no app
update. This needs the repository to stay public, with the same name and the `main` branch. A phone asks once its data is
20 hours old, at most once an hour until the new data is there, and keeps it for when it is offline. The web preview made
by `npm run preview` never downloads: it shows the data it was built with.

## When a new patch comes out

Phones never take data of a patch their app doesn't know: they keep the last data of their own patch and ask for an app
update. The refresh stops and says so. Then run, in this order: `npm install dotaconstants@latest`, `npm run static`,
`npm run refresh`, `npm run previous`, `npm test`.
`npm run static` stops and names every ability or item that Valve changed, so nothing outdated is shown as current.
New heroes, items and Spanish names go in `pipeline/valve-base.json`.
`npm run previous` is needed once per patch (about 90 requests, 4 minutes). It rebuilds `src/data/previous.json` from the
patch that just ended. Until then the app shows no older numbers at all.

## Before the app stores

`app.lasthit.guide` in `app.json` is a placeholder. Set your own bundle id, icon and store accounts first.
