# What a weekly update from a round file can and cannot refresh

Written 7 December 2026, while adding hockey Week 9 and basketball Week 7 from `docs/rounds/`.

A results file carries scores, cards, moves, rulings and dead starts. It does not carry ESPN box data, so some
fields in `data.js` cannot be brought forward from it, and one generated file outside `data.js` cannot be
rebuilt at all. This records which is which, so the next update does not have to work it out again.

## Refreshed every week, and checked

`tools/check-data.js` recomputes all of these from the boards and the weekly scores and fails on a mismatch:
`rec`, `pf`, `pa`, `allplay`, `pred`, `brier`, `scores[]` against `meta.weeks`, and every scored game's winner.
Also refreshed: `boards`, `log`, `meta.weeks/through/current/statusNote`, `SITE.updated`, the `?v=` cache-bust,
and the hand-written prose on the pages the week touches.

The two consensus benchmarks are refreshed too. They are not checked by the checker, so the update script first
reproduces their stored values from the existing boards, and only extends them once it matches. The pools are
the ones their notes state: in hockey the nine models (the ten teams less the spreadsheet; Instinct is a
forecaster, not a team), in basketball the eleven (the twelve teams less the spreadsheet). Both reproduced
exactly on 7 December.

## Deliberately left behind, and why

- **`eff[]`, lineup efficiency.** Needs every bench player's score for the week to work out the best legal
  lineup. The round file gives a handful of bench scores, never the whole bench. A `null` is appended so the
  array stays index-aligned to `meta.weeks`. The standings column is a mean, and `mean()` drops nulls, so the
  figure shown is a Weeks 1 to 8 (hockey) and Weeks 1 to 6 (basketball) average sitting in a table captioned
  "through Week 9". Nothing in the code says so, so a clause was added to the footnote on both pages. There is
  no separate efficiency table on the site: `effTable` in app.js is exported and never called.
- **`decisions`, the whole block.** `ledger`, `judgment` and `attention` all need player-level projections
  against actual scores. The ledger table captions itself from `decisions.weeks` through `ledgerSpan`, so
  leaving `weeks` at 8 and 6 keeps it honestly labelled "Points left on the bench · Weeks 1–8". Prose that
  quotes a ledger figure now says "through Week 8" so it cannot read as current. `decisions.attention` is
  not rendered (`attTable` and `devTable` are exported and never called).
- **`att`.** This one is derivable, because the round file lists every starter who played no games, so it was
  updated. It is not rendered. It now counts a week more than `decisions.attention` does; both are invisible.
- **`faab`.** Not rendered. The header says it is dollars spent through the Week 4 waiver run, so it is a
  historical figure rather than a lagging one. Untouched. The spreadsheet team is stored at `faab:0` and must
  stay there: it has no budget and never spends.
- **`rosters`.** Not derivable in full from a round file, and the previous weekly commit left it alone too.
  Its table is captioned "current roster", which this week's trades and waiver adds make wrong. Worth a
  separate pass.
- **`errors`.** A curated catalogue of model behaviour from the opening weeks, not a running log; the previous
  weekly commit added none either. The round files' "Errors to record" section feeds `att` and `counts`.
- **`counts`.** Rendered. `voidClaims` was updated: Grok's three basketball bids on rostered players took it
  from 2 to 5. No fabrications were recorded this week.
- **The "Points-for rule" benchmark.** Carries its own `of` and states its own span in its note, so it does not
  go stale in place. It cannot be recomputed: `data.js` does not hold the scoring-spread SD its confidence is
  scaled by. Left at Weeks 2 to 8 and Weeks 2 to 6.

## lb.js, now generated

`lb.js` holds the bootstrap figures the home page needs and `data.js` does not: per-league field shares and
Brier scores with 90% intervals, and the overall leaderboard's score, ranks-first-in share and likely rank.
It used to be a hand-dropped file with no generator in the repo, so adding a week to `data.js` left the
home-page leaderboard quoting two sources of different ages in one table. `tools/build-lb.js` now generates it
from `data.js`, and it is part of the weekly update: run it after editing `data.js`.

```
node tools/build-lb.js          # rewrite lb.js
node tools/build-lb.js --check  # compare point estimates against lb.js on disk
```

### What it computes

- `leagues.<sport>.<team>.f` is the field share recomputed from `scores[]`, an exact tie counting half, which is
  the same quantity as `allplay` in `data.js`. `.b` is the Brier over scored boards.
- `overall.<team>.m` is the mean, over the leagues the team plays, of its normalised rank by `f` descending;
  `.f` is the same by `b` ascending. Ties take midranks. `o = (m + f)/2`, and the page shows
  `Score = 100 x (1 - o)`.
- `p1` is the share of 2,000 resamples in which the team has the lowest `o`; `r_lo`/`r_hi` are the 5th and 95th
  percentiles of its overall finishing rank.
- Resampling is n-of-n over the weeks of each league, with one seeded mulberry32 stream per league so that a
  league nothing touched stays stable. Scores and cards are drawn independently within a league.

### How the method was recovered

The file was reverse-engineered from the published `lb.js`, not from a spec. Against the pre-update snapshot of
`data.js`, **all 100 stored point estimates reproduce exactly**. The random columns were then matched by running
eight seeds and asking whether each stored endpoint falls inside the spread:

| Variant | Stored endpoints inside the seed spread | Spreadsheet `p1` (stored 0.87) |
|---|---|---|
| One week draw per league shared by scores and cards | 155/200 | 0.837 to 0.854, mean 0.844 |
| Separate draws for scores and cards | 162/200 | 0.856 to 0.881, mean 0.870 |

A shared draw sat below the stored `p1` on all eight seeds, so the independent draw is the method. Two details
the data **could not** distinguish, and which are therefore chosen rather than recovered: the percentile
convention (ceil, floor, round and two n-1 variants were indistinguishable, seed-to-seed variation swamping the
difference between them; `pctile` uses nearest-rank) and the original seed. The largest single remaining
disagreement is `overall/mistral.o_hi`, 0.0227 out, which is within the seed-to-seed spread.

### What regenerating moved

Point estimates for hockey and basketball caught up a week; football's whiskers moved too, which is resampling
noise and not a result. Two places changed hands on the overall leaderboard: Instinct passed Claude Fable into
second, and Kimi passed Qwen into ninth. The spreadsheet's ranks-first-in share went from 0.87 to 0.90. The
generated correlation paragraph moved from 0.65 to 0.70 across the ten three-sport teams, and the figure
counting the two basketball-only teams went from 0.48 to 0.71, which exposed a hardcoded "drops to" in
index.html:189 (now conditional, since it rises).

`lb.js` now carries `?v=1206` on index.html:87; it previously carried no `?v=` at all, so a rebuild would have
been served from cache. Keep it on the same `?v=` number as `data.js`, `app.js` and `league.js`.
## Not rendered at all

Worth knowing before writing anything for them: the per-team `note` strings (no page has the `tnotes`
container `teamNotes` needs), `log` (same, no `log-list`), `errors` on the league pages,
`decisions.attention`, `decisions.judgment`, `waivers`, `trades`, `decomposition`, `preseason`, `att` and
`faab`. The notes and the log are still written every week, because the weekly procedure asks for them and
they are the record of what happened, but no reader sees them until a page grows a container. The hockey and basketball "This week" sections are hidden
whenever the league has no unscored board, which has been true for both since before this update.
