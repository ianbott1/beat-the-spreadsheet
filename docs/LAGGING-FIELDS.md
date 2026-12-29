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

The two consensus benchmarks are refreshed too, and since 8 December `tools/check-data.js` recomputes them
from the boards and fails on a mismatch, so they no longer depend on whoever edits the file getting the sums
right. The pool is every team that is not the control: in hockey the nine models (the ten teams less the
spreadsheet; Instinct is a forecaster, not a team), in basketball the eleven. The tally runs over every scored
board and the Brier over the fully-scored ones, so a week collected without confidences counts as a pick and
not as a forecast. All six rows across the three leagues check out. Football was the exception: the same rule reproduced its published figures only
through Week 9, and the rows carried from Week 10 did not follow from its cards. They were restated on
8 December and now recompute like the other two. See "The football benchmarks drifted at Week 10" below
before touching them.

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
Brier scores with 90% intervals, and the overall leaderboard's score, likely rank and ranks-first-in share (`p1`,
which the site stopped showing on 22 December at Ian's request; don't quote it in prose either).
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
## The football benchmarks drifted at Week 10, and the cards are not at fault

Found while adding football Week 13, on 7 December 2026, and diagnosed on 8 December.

Each league carries three synthetic benchmarks. Two of them, the majority-vote and pooled-probability
consensus of the models' cards, are recomputable from `boards` alone. The rule is: pool the nine models
(every forecaster except the spreadsheet); for the majority, take the side with more votes at that side's
mean confidence, skipping a tie; for the pooled figure, average every card as a probability for the home
side and take whichever side clears 50%.

That rule reproduces **hockey and basketball exactly**, all four stored values to the third decimal:

| League | Stored | Computed |
|---|---|---|
| Hockey majority | 22 at 0.276 | 22/45 at 0.276 |
| Hockey pooled | 19 at 0.269 | 19/45 at 0.269 |
| Basketball majority | 24 at 0.255 | 24/42 at 0.255 |
| Basketball pooled | 25 at 0.252 | 25/42 at 0.252 |

**The cards are not the problem.** The football rows were recomputed twice: once from today's `boards`, and
once from the boards stored in each historical commit itself, in case a later pass had rewritten a card. Both
passes give the same figures at every cut-point. Whatever moved, the picks and confidences did not.

| Through | Stored majority | Computed | Stored pooled | Computed |
|---|---|---|---|---|
| Week 9 (`d1f66d3`) | 18 at 0.269 | 18/35 at 0.267 | 17 at 0.251 | 17/35 at 0.250 |
| Week 10 (`c153b42`) | 23 at 0.262 | 23/40 at 0.242 | 23 at 0.244 | **22**/40 at 0.229 |
| Week 11 (`7a2f086`) | 24 at 0.278 | 24/45 at 0.262 | 24 at 0.257 | **23**/45 at 0.245 |
| Week 12 (`2719e65`) | 26 at 0.281 | 26/50 at 0.268 | 26 at 0.260 | **25**/50 at 0.251 |

Two things break at Week 10, and only at Week 10:

- **The pooled count gained 6 correct picks in a week with 5 games**, 17 to 23. That is arithmetically
  impossible. The Week 9 value of 17 is independently correct and every increment after Week 10 is correct
  (+1, then +2), so it is a single-point slip whose +1 the site still carries.
- **Both Brier figures stopped tracking a recomputation.** At Week 9 the gap is 0.002 on the majority row and
  0.001 on the pooled row. At Week 10 it jumps to 0.020 and 0.015, and it never closes again. Week 10 was the
  consensus's best week, 5 of 5 on every benchmark; a recomputation takes the majority Brier from 0.267 down
  to 0.242, while the stored value moved only 0.269 to 0.262.

A cumulative mean never recovers from a wrong level, so every football benchmark figure published since
17 November inherits it. What is measured is that the stored rows from Week 10 on do not follow from the cards
in their own commit. The likely cause is that the Week 10 update was entered rather than recomputed, but that
is inference about process, not a run.

**Week 3's missing confidences are a real gap, and a separate one.** Football Week 3's cards carry picks but
no confidence, which `data.js` says in its own comment above `boards`. A pick count can include those five
games; a Brier score cannot, because there is no stated probability to score. Both stored counts do include
Week 3 (35 = seven weeks of five through Week 9). For the Brier, eleven candidate treatments were tested, and
the choice matters: at the Week 9 cut the majority row ranges from 0.265 (impute 50) to 0.315 (impute 100).
Imputing about 60, or using the week's own vote share, reproduces the stored 0.269 on that row exactly. No
single treatment reproduces both rows at Week 9, but all of them agree to within 0.002 there, against the
0.015 to 0.020 divergence from Week 10 on. So Week 3 is not what went wrong; it only sets the third decimal.

**What was done in Week 13, now superseded.** The three football benchmark rows were first left at their
published values and pinned with `of:50`, the span they actually covered, to stop Week 13 rendering "26 of
55" and "30 of 55" against figures no reckoning supported. A day later the two consensus rows were restated
instead and dropped the pin. Only the Points-for row still carries it.

**On the rule above, through Week 13**, counting Week 3 in the tally and excluding it from the Brier, which
is the only treatment that invents no number: majority **27 of 55 at 0.280**, pooled **26 of 55 at 0.258**,
each Brier taken over the 50 games from Week 4 on. Per week the majority went 2, 2, 1, 4, 2, 4, 3,
5, 1, 2, 1 across Weeks 3 to 13.

Those figures place the pooled row fifth of thirteen forecasters and the majority row eleventh, with only
Gemini and Qwen behind it. Neither beats the 0.250 a flat 50% earns. The checker now recomputes both, and run
against commit `2719e65` it reports exactly the three errors diagnosed here: the majority Brier 0.281 against
0.268, the pooled count 26 against 25 and the pooled Brier 0.260 against 0.251. Had it existed on 17 November
the drift would have failed the build the day it was introduced. Week 13 is why: both went 1 of 5, right
only on the single game all nine models agreed about, and the vote took Muse for the third week running in a
game Muse lost.

**Decided, 8 December 2026: Ian restated them.** The two consensus rows now read majority 27 of 55 at 0.280
and pooled 26 of 55 at 0.258, recomputed from `boards`. Both dropped their `of:50` pin, because
`CG.pickCount` already gives 55 and hockey and basketball carry no `of` on their consensus rows either; only
the Points-for row keeps one. The notes state the span and say the Brier starts at Week 4. The block comment above `benchmarks` in `data.js` now warns against incrementing these by hand.

Nothing else on the site cited the old figures: the only prose quoting a consensus row is `hockey.html`,
about hockey's own 22 of 45 at 0.276, which reproduces exactly. The football Week 5 log entry's "four of five
games went against the consensus" also still holds (the majority went 1 of 5 that week).

The Points-for rule is a separate case. Its history shows no impossible jump (+5, +2, +3 across Weeks 10 to
12, all possible in a five-game week), but it still cannot be recomputed at all, because `data.js` does not
hold the scoring-spread SD its confidence is scaled by. It is pinned at `of:50` for the same reason.

## Not rendered at all

Worth knowing before writing anything for them: the per-team `note` strings (no page has the `tnotes`
container `teamNotes` needs), `log` (same, no `log-list`), `errors` on the league pages,
`decisions.attention`, `decisions.judgment`, `waivers`, `trades`, `decomposition`, `preseason`, `att` and
`faab`. The notes and the log are still written every week, because the weekly procedure asks for them and
they are the record of what happened, but no reader sees them until a page grows a container. Each league's "This week" section is hidden
whenever it has no unscored board. That was already true of hockey and basketball; football joined them when
Week 13 was scored, since no Week 14 cards are in. The whole section disappears rather than rendering an empty
heading, so nothing needs doing, but it is why the football page is shorter this week.

## A forecast-only guest: Ergo, from hockey Week 10 and basketball Week 8

Ergo is the first entrant that files cards without managing a team. Adding it needed five changes, and
two of them were places that had silently assumed every forecaster is either a team or Instinct.

- **`TEAMS.ergo`.** Without it `teamName()` renders the raw key. No `LOGOS` entry and no `logos/ergo.png`
  exists, so it falls back to a sigil, which is correct. It carries no `tier`: the round files say it runs
  through OpenRouter and say nothing about price, and `tier` is a claim the site would be making up.
- **`league.js` card-grid columns.** The old line hardcoded `instinct` as the only non-team column, so Ergo
  would have vanished from "Every card, every week" without any error. Now the columns are the teams plus
  every other forecaster found on any board, so a guest keeps its column on the weeks it sat out, where its
  cells show the usual em dash.
- **`index.html` fabrications chart.** It iterated `Object.keys(TEAMS)`, so Ergo would have appeared as a
  model with a clean record. A forecast-only entrant makes no claims and cannot fabricate; the chart is now
  filtered to keys that manage a team in some league. Before Ergo every `TEAMS` key managed a team
  somewhere, so this filter changes nothing else.
- **A benchmark row per league**, `Ergo`, with an explicit `of` (5 and 6). `check-data.js` then recomputes
  it by name-match, the same way it already handled Instinct, and both rows check out.
- **The consensus pool is unchanged.** It is teams minus the control, and Ergo is not a team, so hockey
  stays nine models and basketball eleven.

**Decided, 14 December 2026: a guest stays out of the ranked table.** Left in, Ergo's 0.215 sorted to the
top of hockey's forecasting table, above the spreadsheet's 0.242, on five picks against fifty. The row did
show `3/5`, but a reader scanning the table reads the order, not the denominator. Ian chose to hide it.

The mechanism is a `guest:true` flag on the benchmark row, which `league.js` skips when it builds the
forecasting table. Four things follow from doing it that way:

- **The data stays in `data.js`**, so `check-data.js` goes on recomputing the row from the cards every week
  and will catch it drifting, exactly as it does for Instinct and the consensus rows. A row that renders
  nowhere is the easiest kind to let rot; this one is still checked.
- **The guest keeps its column in "Every card, every week."** It files cards, so its picks belong in the
  grid. Only the season ranking excludes it.
- **It is left off the "Who is rising" chart too** (22 December). Its short line drew above everyone's in
  hockey's season-to-date view, the same false ranking the table avoids.
- **Its figures move into the prose.** Both forecasting intros now give the guest's record and Brier in
  words and say it is left out of the table, so nothing is hidden, only unranked. The season claims stay
  scoped to "the eleven forecasters with a full season", and Q3 still says Ergo has no record to rank yet.

The flag is general, not an Ergo special case: any later forecaster with a week or two of cards gets
`guest:true` and behaves the same way. When Ergo has a full season, drop the flag and it joins the table.

## Two fields I got wrong this week, and how to not repeat it

- **`faab` is dollars SPENT, and the round files report dollars REMAINING.** I wrote the remaining figures
  straight into `faab`, which inverted every team. It is caught above, in "Deliberately left behind", and
  I had not re-read this file. The field renders nowhere and is pinned at the Week 4 waiver run; leave it.
- **`errors` gets no weekly entries.** `git show 5297fce` adds three log entries per league and no `errors`
  entry at all. The weekly counter for a dead start is the per-team `att`, which that commit does bump.
  So this week increments `att` (hockey: Sonnet +1, Grok +2, Fable +2, Qwen +1; basketball: Grok +2,
  Mistral +2, Sonnet +1, ESPN +1), counted from the lineups rather than from the round file's error list,
  and adds nothing to `errors`.

Both were caught only because the figures were checked against the file's own definitions rather than
against what the round file happened to print. Before writing any field, read its comment in `data.js`
and diff the previous weekly commit to see whether that field moves at all.

## Two more things the weekly procedure does not spell out

- **`counts.voidClaims` does move every week.** It is easy to miss because it sits well below `boards`, outside
  the hunks a weekly diff usually touches. `git show 5297fce` changed basketball Grok from 2 to 5 in a one-line
  hunk at `@@ -1439`. It feeds the home page's "Do they make things up?" chart, which is rendered from the data,
  so leaving it stale silently understates a team. This week the basketball round file records three void waiver
  claims for Grok, on players already rostered, so it goes 5 to 8, and the chart now reads 13 void for Grok
  across the leagues. Hockey's only void waiver claim was DeepSeek's third-choice fallback on Victor Hedman,
  which the file says was never reached, and hockey's errors section records no void claims, so hockey is
  unchanged. `counts.fabrications` has nothing to add this week: neither file records a false claim.

- **"Every card, every week" is not rendered at the moment, on any league page.** `thisWeek()` in `league.js`
  returns early when no board is unscored and hides the whole `#week` section, and `#wk-all`, which hosts the
  grid, lives inside it. All three leagues are fully scored right now, so the grid is hidden on football too
  and has been since Week 13 shipped. This is not new and is not caused by the Ergo change. It does mean the
  Ergo column fix cannot be seen on the live pages until next week's cards are filed before results; it was
  verified instead by rendering `CG.boardsExplorer` directly with the new column logic, which produced the
  twelve-team header plus Instinct and Ergo, and em dashes in Ergo's cells on weeks it did not file.

  Related: `--t-ergo` is not defined in `theme.css`. Every use of `--t-<key>` has a fallback except
  `study.html`'s entrants grid, and Ergo is not in that grid's hardcoded `order`, so nothing renders wrong
  today. If Ergo is ever added there, define the colour first.

## `att` moves with the ledger in football, and weekly in the other two

Last week's note above says the weekly counter for a dead start is `att`. That is how hockey and basketball
have been kept, but football is kept differently, and the difference is visible in the commits:

- `2719e65` (football Week 12) extended **both** `meta.weeks` and `decisions.weeks` to 12 and moved `att` for
  three teams: Muse 3 to 4, ChatGPT 3 to 4, Gemini 13 to 14.
- `07bf9ef` (football Week 13) extended `meta.weeks` only, left `decisions.weeks` at 12, and left all ten
  `att` values untouched, although Week 13 had dead starts of its own.

So in football `att` tracks `decisions.weeks`, the window the ledger and dead-start tables cover, not the
latest scored week. Football Week 14 therefore leaves `att` alone: the ledger still stops at Week 12.
`5297fce` and `290a32e` did move hockey's and basketball's `att` on weeks that did not extend their
`decisions.weeks`, so the three leagues are not consistent with each other. `att` renders nowhere
(`grep -ro '\.att\b'` over every page and script returns nothing), so neither convention is visible to a
reader, and nothing needs correcting retroactively. When the football ledger is next extended, recount `att`
from the ledger rather than adding this week's and last week's dead starts to it.

For the record, football Week 14's dead starts, had they been counted: DeepSeek, Gemini, Qwen, Kimi and
ChatGPT each started a player whose NFL team had no game (ChatGPT's Nick Folk has no team at all), and Qwen
and Claude Sonnet each started a player who played and finished with no stat line. Seven in all, across six
teams.

## A heading can be false while every figure under it is right

Week 13 shipped `football.html`'s "Only Claude Fable out-forecasts the spreadsheet" directly above a body
saying the spreadsheet's 0.217 was the best in football and Claude Fable's 0.225 second. The heading was
already false when it was published; it described the order before Week 13 reversed it. This is the same
failure as hockey's "Grok has the dominant team", found the same way: by reading the rendered page rather
than the diff. Neither the checker nor the diff can catch it, because the heading sits in a part of the file
the week's edit does not touch and holds no figure to recompute. The football heading now reads "No model
out-forecasts the spreadsheet".

**Add to the weekly routine:** after the prose edits, read every `<h3>` and `<h2>` on each page you touched
against the paragraph beneath it, not just the paragraphs that changed.

## Three more blocks that render nowhere

Add to the "Not rendered at all" list above: `CAPABILITIES` (defined in `data.js`, never read by any page),
and `draft.avg`, `draft.top3` and `draft.note` (only `draftBoard` is read, by `app.js:443`, and football has
no `draftBoard`). Two numeric claims in `CAPABILITIES` had gone stale by a wide margin, "Twenty-eight
fabrications" against a true 42 and "Twelve void claims in football" against a football total of 30; both are
corrected this week. The void line mixed its units, counting Gemini alone in football but the whole league in
hockey, where "sixteen" was and remains right; it now gives league totals on both sides. `draft.note` is still stale on two counts, saying Claude Fable is "first in
the standings and first in forecasting" and Claude Sonnet "eighth against the field", when the spreadsheet is
first at both and Sonnet is ninth. It is left as it stands rather than rewritten blind, because nothing reads
it and the paragraph is an argument, not a figure.


## An eighth starter on zero that the round file does not explain: settled

Football Week 14's lineups hold eight starters who scored exactly 0. Seven are in the round file's own
"Errors to record" section. The eighth is the spreadsheet's DeVonta Smith at FLEX, and the file neither lists
him nor says why not: Philadelphia is not among the teams it names as having no game, so he is not a dead
start by the file's own test, and a receiver with no catches scores 0 legitimately. His 0 is real, not a gap
in the data, because the spreadsheet's nine starters add to its stored 186.54 exactly.

**Ian's ruling, 21 December 2026: Smith is not a dead start.** A player whose team played and who simply
scored nothing is a bad week, not a start the manager could have avoided. The round file's own test stands:
a dead start is a starter whose team had no game, or who played no games at all.

Nothing on the site had to change. The published Week 14 prose was already scoped to the models ("seven such
starts across six models"), the football ledger covers Weeks 2 to 12 so Week 14 is not costed, and the
spreadsheet's `att` is 0.

**Apply this when the football ledger is extended past Week 12.** Costing Week 14 means counting its dead
starts, and the count is seven, not eight. Smith's 0 belongs in the variance column, not the dead-start one.
The same test decides every later week: check whether the player's team had a game before counting a 0
against the manager.

## Kyrie Irving, basketball Week 10: not counted

**Ian's ruling, 28 December 2026: a spreadsheet starter its own rule would have benched is not counted as a
starter who played no games.** The count describes a team's decisions, and the spreadsheet's only decision is
its rule, which leaves out anyone ESPN lists Out.

The round file has Irving listed Day-to-Day on Monday 21 December, and says the pre-lock recheck did not run.
Dallas's coach said that morning Irving was not expected to play on Tuesday or Wednesday (Dallas Sports
Journal, 11:36 AM CT), and the league's injury report had Irving Out by that evening (Athlon Sports, 7:10 PM CT).
What ESPN's own page showed at 5:30 PM CT is not recorded, so the ruling rests on those two reports.

What changed: the season count is 63, not 64; Week 10 added six, not seven; the spreadsheet's `att` is 6, not 7.
The score stands at 122.1 as played. Weeks 7 to 9 are unchanged. The round file still lists Irving, as a record
of what happened. **When Week 10's lineups are costed, leave Irving out of the dead-start column.**

## The home page's 5% sentence contradicted the table under it

`index.html` builds the answer to "Does skill carry from one sport to another?" from the six correlations, and
appended "the others don't yet clear the usual 5% bar on their own" whenever fewer than all six p-values were
below 0.05. Two managing pairs are now below it, 0.04 and 0.01, and the table under the sentence prints them
in bold, so the page argued against its own figures. The clause now counts: with three of six significant it
reads "two of the other five clear the usual 5% bar and the rest do not".

Left alone, and worth knowing: the same sentence names `rows[0]`, football and hockey, as "the strongest
link" rather than taking the maximum of the six. It is right today at 0.95, and it would be wrong the first
week another pair overtakes it.

## A whole-file regex matches the wrong league

Hockey Week 11: the first patch script looked up each team block with
`re.search(r'\{ k:"%s", rec:"...' % key, whole_file)`. `re.search` returns the
**first** match in the file, so the hockey pass matched football's blocks and the
basketball pass matched hockey's. Twenty-two blocks were overwritten with another
league's `faab` and `eff` arrays before anything was checked. Nothing was published:
`git checkout -- data.js` restored it, and the backup in the scratchpad confirmed
the restore byte for byte.

The three leagues share every field name and most team keys (`grok`, `espn`,
`kimi`, `fable`, `meta`, `deepseek`, `qwen`, `sonnet`, `chatgpt`, `gemini` appear
in all three). A key alone never identifies a block.

**Rule:** slice the file to one league before matching anything inside it.

```python
a = s.index('LEAGUES.%s = {' % sport)
nxt = s.find("\nLEAGUES.", a + 1)
seg = s[a : (nxt if nxt > 0 else len(s))]
# ... match only inside seg, then splice seg back
```

And assert what must not move. This caught nothing only because it was added
after the fact; it would have caught the above immediately:

```python
fa = lambda t: re.findall(r'k:"(\w+)".*?faab:(\d+)', t)
assert fa(before) == fa(seg), sport + ": faab changed"
```

Football's blocks are padded (`{ k:"fable",    rec:`) and hockey's and
basketball's are not (`{ k:"grok", rec:`), so a football-only pattern happens to
be safe. Do not rely on that.

## The forecasting intro paragraph on each league page lags, and nothing flags it

Both `hockey.html:59` and `basketball.html:59` carry a paragraph of hand-written
figures above the forecasting table. Neither `check-data.js` nor the weekly diff
touches it, because it sits in a part of the file the week's edit does not reach
and holds no stored field to recompute. In hockey Week 11 it still said:

- Ergo "joined in Week 10 ... five picks cannot be ranked against fifty. Its one
  card went 3 of 5 at 0.215" — three stale figures and a stale card count.
- "Gemini has 27 correct picks, more than Muse or ChatGPT" — Gemini had 28 and
  Muse 29, so the comparison had flipped.

Basketball's said "six picks cannot be ranked against forty-eight. Its one card
went 2 of 6 at 0.377."

**Add to the weekly routine:** after updating the benchmarks, read line 59 of
each league page against the rendered table under it. The figures that go stale
there every week are the guest forecaster's `pred`/`of`/`brier`, the number of
weeks, and any "more than X" comparison between two teams' correct-pick counts.

Recompute the comparison, don't eyeball it:

```bash
node -e 'const fs=require("fs"),vm=require("vm");const S={};vm.createContext(S);
vm.runInContext(fs.readFileSync("data.js","utf8"),S);
const L=S.LEAGUES.hockey, w={};
L.boards.filter(b=>b.scored).forEach(b=>b.games.forEach(g=>{for(const k in g.picks){
 const p=g.picks[k]; if(p[1]==null)continue; w[k]=w[k]||{c:0,n:0,ms:0,m:0};
 w[k].n++; if(p[0]===g.w)w[k].c++; else {w[k].m++; w[k].ms+=p[1];}}}));
Object.keys(w).sort((a,b)=>w[b].c-w[a].c).forEach(k=>
 console.log(k, w[k].c+"/"+w[k].n, "miss-conf", (w[k].ms/w[k].m).toFixed(1)));'
```

## Two teams on the same rounded Brier cannot be ordered in prose

Hockey Week 11 left Instinct at 0.252536 and Claude Fable at 0.253145. Both are
stored as `0.253`, so the page cannot tell them apart: the table sorted Claude
Fable above Instinct, while the prose said Instinct led "by a thousandth". The
table is what a reader sees, and the stored data is what it sorts on.

**Rule:** write "level at 0.253" whenever the stored values are equal, whatever a
recomputation from the boards says. The site renders the stored figure; prose
that depends on precision the file does not hold will contradict the table.

## Team notes and the weekly log render nowhere

`LEAGUES.<sport>.log` and every team's `note` are dead data on the published site.
`league.js:253` guards each optional section with `if($("<id>"))`, and the two ids
those renderers need are on no page:

| renderer | needs | status |
|---|---|---|
| `teamNotes` (league.js:73) | `id="tnotes"` | on no page |
| `weekLog` (league.js:160) | `id="log-list"` | on no page |
| `managerCards` (app.js:708) | never called | exported only |

Commit `002bbed` (2 December 2026, "Revise site from review ... week-by-week chart
...") deleted both containers from all three league pages, and the chart that
replaced them reads `scores[]`, not `log` or `note`.

Measured on 22 December 2026, with football Week 15 in:

| league | log entries | oldest | newest |
|---|---|---|---|
| football | 24 | Week 3 | Week 15 |
| hockey | 26 | Week 1 | Week 11 |
| basketball | 31 | Draft | Week 9 |

81 log entries (about 26,500 characters) and 32 team notes (about 9,900), so
roughly 36,900 characters of prose that nothing renders. Every weekly update
since 2 December has added three log entries and rewritten ten team notes per
league, which is most of the writing each week.

Probing every prose field in `data.js` against a static render of all six pages:

| field | renders on |
|---|---|
| benchmark `note` | football |
| `decisions.ledgerNote` | football |
| `QUESTIONS[].detail` | study |
| team `note` | nowhere |
| `log[]` | nowhere |
| board `note` | nowhere |
| `decisions.attentionNote` | nowhere |
| `meta.statusNote` | nowhere |
| `CAPABILITIES[].ev` | nowhere |

The first two "nowhere" rows are confirmed structurally dead, as above. The rest
were only shown absent from a static dump: they may be lazy or conditional rather
than dead, and are worth a separate look. The board notes in particular sit inside
`thisWeek` (league.js:101), which returns early when no board is unscored, so the
"Every card, every week" explorer is unreachable once a week is fully scored.

To see it for yourself:

```
grep -l 'log-list' *.html                 # no output: no page has the container
node -e 'const fs=require("fs"),vm=require("vm");const S={window:{}};vm.createContext(S);
 vm.runInContext(fs.readFileSync("data.js","utf8"),S);
 console.log(S.LEAGUES.football.log.length+" football entries, newest "+S.LEAGUES.football.log[0].wk)'
```

Or render a league page and count the blocks `weekLog` would create:

```
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu \
  --virtual-time-budget=5000 --dump-dom "file://$PWD/football.html" | grep -c 'class="lg"'
```

That prints 0. It printed 0 before Week 15 was added, so this is not new breakage.

**Not decided.** Either restore the two containers to the three league pages, or
stop maintaining the fields. Until Ian says which, keep writing both: they are
correct, and they are what restored sections would need. `check-data.js` looks at
neither `log` nor `note`, so nothing else will catch this.

The rule in CLAUDE.md that commissioner process errors stay out of the site's log
still applies to what gets written, whether or not it renders.

## meta.statusLabel, and why football has one

`app.js` renders `meta.current` in two places: the status pill (`statusPill`,
app.js:101) and the hero status tile (`keyline`, app.js:651). Both now read
`meta.statusLabel` first and fall back to the old `"Week "+current`. A league
without `statusLabel` renders exactly as before, so hockey and basketball were
untouched by the change.

Football has `status:"playoffs"`, `statusLabel:"Playoffs"` and `current:16`.
`current` stays at `through + 1` to keep the convention.

## The playoff bracket

Added 28 December 2026. Football's `playoffs` block holds the four seeds, their
regular-season records and the semifinal pairings. Ian confirmed 1 v 4 and 2 v 3
on 22 December: semifinals in Week 16, final in Week 17. `league.js` works out
everything else, headline and intro included, from `scores[]`: add Week 16 to
`meta.weeks` and to every team's `scores[]` as usual and the semifinals fill in,
and Week 17 fills in the champion. Nothing in the bracket is typed by hand.

If a playoff game ends level, name the winner ESPN gives: a third entry on that
semifinal, or `finalWinner`. `check-data.js` fails until it is there.

The bracket is an SVG graph on a dark band, drawn twice (wide, and tall for phones
and tablets) by `bracket()` in `league.js`; `bracket.css` shows whichever fits. The
styles are in `bracket.css`, which only `football.html` loads. Hockey and
basketball can use the same thing with a `playoffs` block, the page section and
that stylesheet. When the final is scored, `statusLabel` needs changing by hand.

**Records stop at the regular season; everything else counts playoff weeks.** Ian's ruling, 29 December 2026: playoff
opponents are set by seed, not by a fixed schedule, so those wins do not mean the same thing. `rec` and the luck column
stop at `meta.regularThrough` (15 in football). Luck compares `rec` with play against the field over the same weeks,
worked out from `scores[]`. `pf`, `pa`, `allplay`, `pred` and `brier` include every scored week, consolation games and
all. `check-data.js` enforces both halves. Leave football `rec` alone when Week 17 is scored. Hockey and basketball need
their own `regularThrough` when their playoffs start; without it their records would go on counting.

**Void claims in the free-agent round count too.** In Week 16 Muse tried to add Sean Tucker and Emanuel Wilson after
other teams had won them on waivers. The chart counts bids on players another team owns, so `counts.voidClaims` has 2
for Muse. Grok's claim that named no player is not such a bid and is not counted.

**`HYPOTHESES` in `data.js` holds typed figures the Method page prints.** Q1 and Q3 quote football records and Brier
scores. Re-read them every week; they are easy to miss because they are not in any HTML file.

`check-data.js` validates neither `current` nor `status`, so nothing else will.
`statusPill` is currently dead code: no page calls it, and the only `.pill`
elements rendered are the Q1-Q4 verdicts on study.html.

## How the cross-sport correlations are computed

Q4 and the "Does skill carry from one sport to another?" table use Spearman
rank correlation **over every team in both leagues of the pair, the ESPN
control included (n = 10), ranking within that pair, not across all twelve.**

The "Are the best managers also the best forecasters?" figure is a different
statistic: managing against forecasting, on the overall `lb.js` ranks. It is
0.71 for the ten teams in all three sports and 0.76 counting the two
basketball-only entrants. Both choices matter there: leaving out the control
gives 0.60, and ranking the ten across all twelve teams does not give 0.71.

Measured 22 December 2026, unchanged by football Week 15 (it moved no team's
rank at either job):

| pair | managing | p | forecasting | p |
|---|---|---|---|---|
| football / hockey | +0.70 | 0.025 | +0.96 | <0.001 |
| football / basketball | +0.82 | 0.004 | +0.52 | 0.128 |
| hockey / basketball | +0.52 | 0.128 | +0.65 | 0.043 |

## The consensus Brier denominator is confBoards, and the tally is not

`check-data.js:334` counts the tally over every scored board but the Brier only
over `confBoards`, the boards where every card carries a confidence. Football's
Week 3 cards have none, so the tally runs over 13 boards and the Brier over 12.
A history script that ignores this reports a pooled Brier of 0.2558 where the
site stores 0.248, and so gets the history of the 0.250 line wrong.

The majority row has a second trap: a tied vote states no pick, so it is skipped
from the majority denominator but still counted in the pooled one. That is why
the two rows can show different tallies.

Football's pooled row has been under 0.250 after Weeks 4, 9, 10, 11 and 15. It
is not a first, and prose must not call it one. No script in the repo
prints that history: recompute it over `confBoards` before writing any claim of
the form "the first time".

## The false-claim log stopped in the opening weeks

Found 22 December 2026. `counts.fabrications` (10 football, 10 hockey, 22
basketball) and `errors[]` have not changed in any commit since 11 November. The
latest entries are football Week 7, hockey Week 4 and basketball Week 2, and no
round file carries false claims, so a weekly update cannot move them. The home
page used to say "Every week. 42 confirmed false claims so far". It now says how
far the log runs, taking the week from the entries themselves, so it corrects
itself if the log is extended. Void bids are counted every week.

Football counts 10 fabrications but quotes 4 of them in `errors[]`; hockey and
basketball quote all of theirs.

## Sentences the pages now work out for themselves

- **Home:** the short answer under the intro, the exceptions in "best managers"
  (a gap of four places or more, the same rule that thickens the chart line), the
  strongest cross-sport link, the weeks costed, and who bids on rostered players.
  Checked on 22 December against the data of 7, 14 and 15 December and on a
  ranking with the spreadsheet swapped out of first.
- **League pages:** with no unscored board, the "This week" section shows the last
  scored week's results instead of disappearing. It needs a winner (`w`) on every
  game, so an exact tie would need code first.
- **Every game:** the intro names the weeks that have lineups (`ARCH.weeks`,
  football Weeks 2 to 11) and mentions open cards only when there are some.
- **Forecasting tables:** a benchmark row with `thru:N` is labelled "(to Week N)".
  The points-for rows stop at football Week 12, hockey Week 8 and basketball
  Week 6. Change `thru` if they are ever extended.

Still typed by hand, and still to be re-read each week: every league-page lede,
standings note and card, and the Q1 to Q4 details in data.js.

## Phones

Below 640px the charts redraw at the screen's real width (`CG.fitDraw`) and the
tables tighten; the rules are at the end of paper.css. `og.png` is the link
preview image and carries no figures on purpose. If paper.css changes, bump its
own `?v=` on all six pages (it is at 3).
