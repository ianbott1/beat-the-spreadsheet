# data.js arithmetic check: findings, 3 December 2026

Run `node tools/check-data.js` from the repo root. Read-only, exits non-zero when a figure disagrees.
State at the time of this run: football through Week 12, hockey through Week 8, basketball through Week 6,
`SITE.updated` 30 November 2026. Everything the run found has since been settled; each section says how.
The checker now passes.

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

Both views now count a tie as half a win (settled separately, after the W-L-T decision). `pct()` in app.js
originally took W / (W + L), ignoring the T figure, while the week-by-week chart in league.js already scored a
tie as half, so the two views reached their percentage by different arithmetic. `pct()` now takes
(W + T/2) / (W + L + T), which matches the chart and matches the decision to record a tie rather than drop it.
`pct()` is called only on all-play strings, from league.js:15, league.js:67 and app.js:711, all verified before
the change; index.html has a separate local `pct` that formats fractions and is untouched.

Measured across all three leagues, exactly one displayed figure moves: hockey's Muse, 53.52% before against
53.47% now, shown as 54% before and 53% now. The other three tied teams round the same either way, the
"Against the field" sort order is unchanged in all three leagues, and every luck figure is unchanged at the one
decimal the table shows. Comparing the chart's season-to-date value with the table's percentage for all 32
team rows, the two now agree to within 1.4e-14. Because app.js and league.js changed, `app.js?v=` and
`league.js?v=` went to 1205 as well, which is the convention the last two publishes followed.

Still open, not changed here: no page says what the third figure in `38-33-1` means. The table footnotes on
hockey.html and basketball.html give the right totals (seventy-two and sixty-six, which the W-L-T strings now
sum to), but a reader meets the third number with no explanation. Worth a clause in Ian's own voice.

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
- the synthetic benchmarks other than Instinct: "Points-for rule" and the majority and pooled consensus rows in
  each league. data.js does not state which forecasters each one pools, and the points-for rule's confidence is
  scaled by a week-to-week scoring spread whose definition is not in the file. Given those two definitions the
  checker could verify them.

The checks that did run were themselves tested: each of `rec`, `pf`, `pa`, `pred`, `brier`, `allplay`, a game's
winner and a short `scores[]` was altered one at a time in a scratch copy, and every one was caught. After the
all-play check was rewritten for W-L-T it was tested again: a spurious T on an untied team, a wrong T count and
a dropped T are all caught.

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

## SITE.updated is stale on the live site (found, not fixed)

`SITE.updated` reads `"30 November 2026"`. It has read that through four publishes: 2719e65 (1 December) and
ea5165f, 002bbed and 8ecdb86 (all 2 December). league.js:246 renders it, so every league page on the live site
currently tells readers it was updated on 30 November when the last publish was 2 December.

Step 6 of the list in data.js already says to bump it, so this is the procedure being missed rather than a
missing instruction. No arithmetic check can catch it: data.js holds no other date to compare against, and the
only evidence that it is wrong comes from git, not from the file. Two ways to close it, for Ian to pick:
have check-data.js shell out to git and flag `SITE.updated` when it predates the newest commit touching
data.js, or leave it to the eye and keep it on the weekly list. Not changed here, because the right value
depends on when the next publish happens.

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
