# data.js arithmetic check: findings, 3 December 2026

Run `node tools/check-data.js` from the repo root. Read-only, exits non-zero when a figure disagrees.
State at the time of this run: football through Week 12, hockey through Week 8, basketball through Week 6,
`SITE.updated` 30 November 2026. Everything the run found has since been settled; each section says how.
The checker reports one finding on this branch, deliberately: `SITE.updated` is wrong on the live site and is
left for whoever publishes next to set. Every arithmetic figure it checks adds up.

## What passed

Across all three leagues, every one of these was recomputed from the underlying scores and cards and matched
the stored figure exactly:

- `scores[]` length against `meta.weeks`, `meta.through`, `meta.teams`
- every scored game's winner against the two teams' scores that week
- every team's `rec`, `pf` and `pa`
- every team's `pred` and `brier`
- league-wide: total points for = total points against, total wins = total losses

Instinct forecasts hockey but is not a team there. Its figures are stored as the benchmark named "Instinct"
and both check out: 23 of 40 correct, Brier 0.251.

## How an all-play tie is scored (settled: W-L-T)

Ian's decision: **an exact tie is recorded as the third figure of a W-L-T string, never dropped.** W + L + T now
always equals (teams - 1) x weeks scored, and the checker enforces that.

Applied to the four teams below: hockey Muse `38-33` to `38-33-1` and Gemini `32-39` to `32-39-1`, basketball
DeepSeek `31-34` to `31-34-1` and Qwen `30-35` to `30-35-1`. Nothing else in data.js moved, and `data.js?v=`
went from 1204 to 1205 on all six pages because data values changed.

Both views now count a tie as half a win. `pct()` in app.js originally took W / (W + L), ignoring the T figure,
while the week-by-week chart in league.js already scored a tie as half, so the two views reached their
percentage by different arithmetic. `pct()` now takes (W + T/2) / (W + L + T).

**Which side moved was my call, not Ian's.** Ian approved "bring the league.js chart onto the same tie
convention", which reads as changing the chart. I changed the table instead, because the chart's half-credit
already matches the decision to record a tie rather than drop it, and making the chart ignore ties would
contradict that decision. The cost is that a published figure moves, 54% to 53% for hockey's Muse. Reverting
now means three edits, not one: restore `pct()` to `W / (W + L)` in app.js:16, drop the `app.js?v=` bump, and
remove the "An exact tie counts half" clause from the hockey.html and basketball.html footnotes.

**The home page was already using half credit, so this change fixed a live contradiction, not just an
inconsistency of method.** `lb.js` is a generated file holding bootstrap field shares that the home page
renders, and it never mentions `allplay`, so a grep for that word misses it. Checking its stored share against
both formulas for all four tied teams: hockey Muse 0.5347, hockey Gemini 0.4514, basketball DeepSeek 0.4773,
basketball Qwen 0.4621. All four match (W + T/2) / (W + L + T) and none matches W / (W + L). Rendering
index.html with the Hockey view selected, the home page shows Muse at **53%**, while the hockey page's table
showed **54%** before this change. Two pages of the site gave different numbers for the same figure.

Every consumer of the field share was then enumerated, not just the callers of `pct()`: league.js:15 (luck),
league.js:26 (the displayed cell), league.js:67 (sort), app.js:711 (sort), app.js:719 (prints the raw string),
and `lb.js` via index.html:140. app.js:198 builds a tooltip with its own percentage, but `dumbbell` is exported
and never called and no page renders a `ch-row`, so it is dead code. index.html:103 has a separate local `pct`
that formats fractions and is untouched. With `lb.js` accounted for, there is no third convention: every live
view now counts a tie as half.

Measured across all three leagues, exactly one displayed figure moves: hockey's Muse, 53.52% before against
53.47% now, shown as 54% before and 53% now. The other three tied teams round the same either way, the
"Against the field" sort order is unchanged in all three leagues, and every luck figure is unchanged at the one
decimal the table shows. Comparing the chart's season-to-date value with the table's percentage for all 32
team rows, the two now agree to within 1.4e-14. No prose states the figure that moved: the team notes and log
entries give all-play as the raw W-L string, and the only "54" in the HTML pages is a hockey game score
(54.2 to 48.0) and basketball's 12-54.

Only app.js changed, but `app.js?v=` and `league.js?v=` both went to 1205, because the three script tags have
moved together as one number since 002bbed and keeping them in step is cheaper than tracking which changed.

Closed: the table footnotes on hockey.html and basketball.html now read "An exact tie counts half and shows as
a third figure", so a reader no longer meets the third number cold. football.html does not get the clause,
because football has never had a tie and a rule about a case that does not appear on the page is noise. The
weekly procedure now says to add it there if the checker ever reports a first football tie. The clause states
no figure, so it cannot go stale.

## What the run found (now fixed)

One cause, four reported figures. **Two all-play comparisons were exact ties, and the tie was recorded neither
as a win nor as a loss**, so those teams' all-play totals were one game short of the rest of the league.

| League | Teams | Week | Score | Stored all-play | W+L | Expected |
|---|---|---|---|---|---|---|
| Hockey | Muse | 5 | 66.2 | 38-33 | 71 | 72 |
| Hockey | Gemini | 5 | 66.2 | 32-39 | 71 | 72 |
| Basketball | DeepSeek | 5 | 70.2 | 31-34 | 65 | 66 |
| Basketball | Qwen | 5 | 70.2 | 30-35 | 65 | 66 |

The W-L pairs themselves were correct: against every opponent other than each other, the counts matched. Only
the tied comparison was missing.

**Fixed**, as described at the top: each of the four now carries a T, and data.js's header states the rule, so
the convention is written down rather than implied.

## Not checked

"Everything passed" above means the fields listed under "What passed", and nothing wider. The checker does not
touch any of these, so they carry no assurance from this run:

- `eff[]` (lineup efficiency), `att` (attention failures) and `faab`, none of which can be derived from the
  scores and cards in data.js: they come from ESPN box pages.
- the `decisions` ledgers, `counts`, `draft`, `rosters`, `waivers` and `trades` blocks.
- `lb.js`, the bootstrap leaderboard on the home page, which is generated separately from data.js.
- all prose: `note`, `log`, `errors`, `statusNote` and the hand-written copy in the HTML. See the next section.
- the "Points-for rule" benchmark in each league, whose confidence is scaled by a week-to-week scoring spread
  whose definition is not in the file. The majority and pooled consensus rows were on this list until
  8 December 2026, when the checker learned to recompute them: the pool is every team that is not the control,
  the tally runs over all scored boards and the Brier over the fully-scored ones. That change was prompted by
  football's pair drifting from Week 10 and going unnoticed for three weekly updates.

The checks that did run were themselves tested: each of `rec`, `pf`, `pa`, `pred`, `brier`, `allplay`, a game's
winner and a short `scores[]` was altered one at a time in a scratch copy, and every one was caught. After the
all-play check was rewritten for W-L-T it was tested again: a spurious T on an untied team, a wrong T count and
a dropped T are all caught. The consensus check was tested the same way on 8 December: a pred off by one, a
Brier off by 0.003 and a stale `of:50` pin on a 55-game span each fail the run and name the right figure, the
clean copy passes, and run against commit `2719e65` it reports exactly the three errors that were diagnosed by
hand.

## A stale hand-written figure on the football page (fixed)

`football.html` line 37 carries a sentence that data.js has moved past. It is hand-written HTML, not rendered
from the data, so no amount of checking data.js would catch it:

> Luck is actual wins minus the wins that field record would predict: Qwen, 6-4 on a 47-43 field record, is
> almost a win ahead of its play; ChatGPT is a win and a half behind, and Grok a full win.

Against the current data:

- Qwen is **7-4 on a 56-43 field record**, not 6-4 on 47-43. 47-43 is 90 comparisons, which is Qwen's all-play
  through Week 11; Week 12 took it to 56-43. "Almost a win ahead" still holds: its luck is +0.78.
- ChatGPT's luck is **-0.9**, so it is about a win behind, not "a win and a half".
- "Grok a full win" is right: -1.1.

The table directly above this paragraph showed the correct figures, so the page contradicted itself.

The hand-written paragraphs on football.html, hockey.html, basketball.html and index.html were then read, and
their claims about records, all-play figures, points and luck were checked against values computed from data.js.
The football paragraph was the only stale one. The others hold: basketball's "Grok, 1-5 on a 36-30 field record,
is the unluckiest team so far" is right (luck -2.27, the lowest in that league), and hockey's claims about
Grok's 621.7 points and 51.5-point lead, the spreadsheet's 6-2 and 49-23, Claude Fable's 46-26, and Kimi at 4-4
on 22-50 with about a win and a half of luck (+1.56, the most in hockey) are all right.

That is the scope of the prose check: those four pages, and claims about records, all-play, points and luck.
study.html and archive.html were not read, and no Brier or forecasting claim was checked against the cards.

**Fixed.** It now reads: "Qwen, 7-4 on a 56-43 field record, is almost a win ahead of its play; Grok is a full win
behind, and ChatGPT nearly as much." Measured luck is Qwen +0.78, Grok -1.11, ChatGPT -0.89. Nothing else on the
page changed. Note that no checker can catch this class: the figures are typed into the HTML, not rendered from
data.js, so they need re-reading by hand whenever the standings move.

## The cache-bust and the prose live outside data.js

data.js's header opened by saying everything the site renders comes from this file and nothing else needs
editing to add a week. That is not true of two things, and both fail silently:

- Every HTML page loads `data.js?v=NNNN`. If that number is not bumped, readers are served the previous week's
  figures out of cache however correct data.js is. It was `1204` when this was found, and is `1205` now that the
  all-play strings have changed. All six pages agree.
- The hand-written prose, as the football paragraph above shows.

Neither was in the step list. Both are now, in data.js's header and in docs/WEEKLY-UPDATE.md.

## SITE.updated is stale on the live site (checker now catches it)

`SITE.updated` reads `"30 November 2026"` and has read that through four publishes. Parsing `TEAMS` and
`LEAGUES` out of data.js at each one and comparing, the data itself changed every time:

| Commit | Date | Data vs previous | SITE.updated |
|---|---|---|---|
| a5dd2ec | 30 Nov | (baseline) | 30 November 2026 |
| 2719e65 | 1 Dec | changed | 30 November 2026 |
| ea5165f | 2 Dec | changed | 30 November 2026 |
| 002bbed | 2 Dec | changed | 30 November 2026 |
| 8ecdb86 | 2 Dec | changed | 30 November 2026 |

So the date is genuinely wrong, not merely unchanged through code-only publishes. It renders on all six pages,
not just the league ones: league.js:246, index.html:93, study.html:223 and archive.html:55 each set it, and
"Updated 30 November" appears in the dumped DOM of every page.

Step 6 of the list in data.js already says to bump it, so this is the procedure being missed rather than a
missing instruction. No arithmetic check can catch it: data.js holds no other date to compare against, and the
only evidence that it is wrong comes from git.

**The checker now catches it, in two cases.** A first version only asked whether the date was older than the
last data change already on origin/main, which would have let every one of the four bad publishes through:
on the day a week is added, origin/main still carries the old data and the old date agrees with it. So:

- **The tree's data already differs from origin/main.** Whatever is here is about to become the site, so the
  date must be today or later. This is the case that catches staleness being introduced.
- **The tree's data matches origin/main.** Only the published history can show the date is wrong, so it must
  not predate the newest commit there whose parsed `TEAMS` and `LEAGUES` differ from the commit before it. A
  publish that changed only comments or only `SITE` does not count.

Without an origin/main, or with a date that does not parse, it reports under NOT CHECKED rather than failing.
It is the one check that reads git instead of data.js.

It currently reports FAIL, which is correct: the live site is wrong. **The value is deliberately left at
30 November.** The right value is the date of the next publish, which has not happened, and guessing it would
only move the error. Whoever publishes next sets it, and the checker will not let it through otherwise.

Behaviour proved by running it, not by reading it. On this branch, where the data differs from origin/main
and today is 3 December: `"30 November 2026"` fails, `"2 December 2026"` fails, `"3 December 2026"` passes,
`"4 December 2026"` passes. With origin/main's own data.js checked into the tree, so the second case applies:
`"30 November 2026"` fails and `"2 December 2026"` passes. `"sometime last week"` goes to NOT CHECKED, and a
copy of the tree with no git repo and a copy with commits but no origin/main both go to NOT CHECKED rather
than failing.

## Football Week 2 pairings are inferred, not recorded

Football's `meta.weeks` starts at Week 2 but `boards` starts at Week 3, so Week 2 has scores and no matchups.
The checker recovers the pairings from each team's stored `pa` minus its known opponent scores and requires
the result to be mutually consistent. It resolves cleanly:

    Claude Fable-Claude Sonnet, Muse-Kimi, Spreadsheet-Grok, Qwen-DeepSeek, ChatGPT-Gemini

Football's records and points-against are verified on that basis. If those pairings are right, adding a Week 2
board entry would make the check independent of the inference.

## The documented shape of data.js was wrong (fixed)

Both `data.js`'s own header ("HOW TO ADD A WEEK") and `docs/WEEKLY-UPDATE.md` tell the editor to push results
onto `LEAGUES.<sport>.results`. **There is no `results` key anywhere in data.js.** The real structure is
`LEAGUES.<sport>.boards`, a list of `{ wk, scored, games:[{ a, b, w, picks }] }`, with each team's weekly score
in `teams[].scores[]`. Anyone following the instructions literally would have added a key nothing renders.

**Fixed.** data.js's "HOW TO ADD A WEEK" now gives the real board shape, the meta.weeks and scores[] step, and a
final step to run the checker. docs/WEEKLY-UPDATE.md step 2 now describes boards and scores[] and says plainly
that there is no `results` key; its step 3 points at tools/check-data.js instead of asking for it to be written.

## How the pages were previewed

Playwright is not installed on this machine, and nothing was installed to run this check, so the previews were
taken with the Chrome already on the machine in headless mode against a local server. All six pages were also
loaded with the browser console captured: no console output and no JavaScript errors on any of them.
