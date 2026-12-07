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

## lb.js, which this update breaks

`lb.js` is a generated file holding bootstrap field shares and Brier scores for the home-page leaderboard. It is
not generated from anything in this repo: there is no generator in `tools/`, and `data.js` is the only input it
names. The home page's leaderboard mixes the two sources in one table (index.html:140): "Against the field",
its whiskers and "Brier score" come from `lb.js`, while "Record", "Picks right" and "Points" come from
`data.js`, and the caption is `weekSpan(L)` off `data.js`.

So adding a week to `data.js` alone puts that table in conflict with itself. Measured on 7 December, after this
update:

| League | lb.js covers | data.js covers | Largest field-share gap | Largest Brier gap |
|---|---|---|---|---|
| Football | Week 12 | Week 12 | 0.0000 on every team | 0.000 on every team |
| Hockey | Week 8 | Week 9 | Gemini, 0.451 vs 0.512 | Gemini, 0.308 vs 0.295 |
| Basketball | Week 6 | Week 7 | Gemini and Kimi, 0.071 | the spreadsheet, 0.239 vs 0.217 |

Football matching to four decimals on all ten teams is the proof that `lb.f` and `lb.b` are the same quantities
as the all-play share and the Brier in `data.js`; it is only the week coverage that differs.

Nothing on the home page is typed: every figure and every bolded answer paragraph is generated at load. So the
problem is not stale prose, it is two sources of different ages rendered side by side. The split, read off
index.html:

| Home-page block | Source | State after this update |
|---|---|---|
| Overall leaderboard: score, ranks-first-in, managing, forecasting, likely rank, bars and whiskers | `lb.js` | one week behind in hockey and basketball |
| Per-league leaderboard: "Against the field", whiskers, "Brier score" | `lb.js` | one week behind |
| Per-league leaderboard: "Record", "Picks right", "Points", and the caption's week span | `data.js` | current |
| "Are the best managers also the best forecasters?" chart and paragraph | `lb.js` | one week behind |
| "Does skill carry from one sport to another?" table and paragraph | `lb.js` | one week behind, except the basketball week count spliced in from `data.js` |
| "Where do the models lose points?" chart and paragraph | `data.js` `decisions` | Weeks 1-8 and 1-6, as everywhere |
| "Do the models know when they're guessing?" chart and paragraph | `data.js` `boards` | current, and recomputed to 58%, 44%, 54% of 812, spreadsheet 55 at 73% |
| "Do they make things up?" chart and paragraph | `data.js` `counts` | current, 42 false claims and 42 void |

The visible effect: one row of the hockey leaderboard shows Muse at 53% against the field next to a 6-3 record,
while the hockey page shows the same team at 57%; the table is sorted by the stale figure; and the correlation
paragraph says basketball is "seven weeks old" while the correlations behind it rest on six.

**This is not fixed here.** Regenerating it means writing the 2,000-resample bootstrap from scratch, and the
interval columns are random, so a rebuild would also move football's published whiskers, which nothing this
week changed. That is a decision for Ian, not a side effect of a results update. `lb.js` also carries no `?v=`
on index.html:87, so a rebuild would be served from cache until that is added.

Until it is resolved, the home page contradicts the league pages, and that is the one thing standing between
this branch and a publish.

## Not rendered at all

Worth knowing before writing anything for them: the per-team `note` strings (no page has the `tnotes`
container `teamNotes` needs), `log` (same, no `log-list`), `errors` on the league pages,
`decisions.attention`, `decisions.judgment`, `waivers`, `trades`, `decomposition`, `preseason`, `att` and
`faab`. The notes and the log are still written every week, because the weekly procedure asks for them and
they are the record of what happened, but no reader sees them until a page grows a container. The hockey and basketball "This week" sections are hidden
whenever the league has no unscored board, which has been true for both since before this update.
