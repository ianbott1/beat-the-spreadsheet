# Weekly site update: how a round gets from the relay to the site

Two steps, two tools:
1. The relay (the chat that messages the teams and enters moves on ESPN) saves one results file per league per round in
   docs/rounds/, in the format below.
2. A Claude Code session in this folder turns that file into the site update.

## 1. The results file (written by the relay)
Name: docs/rounds/<sport>-week-<NN>.md, e.g. docs/rounds/football-week-13.md. One file per league per week. Copy
docs/rounds/TEMPLATE.md. Only facts from ESPN and the teams' own messages; anything not known is left blank, never
guessed.

## 2. The update (Claude Code, in ~/botts-bots/beat-the-spreadsheet)
Ian says: "Update the site from docs/rounds/<file>." The session then:
1. Reads the file and data.js's header rules (HOW TO ADD A WEEK, RULES FOR WHOEVER EDITS THIS FILE).
2. Adds the week to LEAGUES.<sport>: one entry on boards (the week's games, each with its two teams, its winner and
   every forecaster's card); the week number on meta.weeks and the week's score on every team's scores[]; each team's
   rec, pf, pa, allplay, pred, brier; one log entry; any errors; meta.through and meta.status; SITE.updated.
   In the playoffs leave `rec` alone: it stops at meta.regularThrough (see docs/LAGGING-FIELDS.md).
   Note there is no `results` key: boards plus scores[] is where a week lives.
   The football playoff bracket fills itself in from scores[]; see "The playoff bracket" in docs/LAGGING-FIELDS.md.
3. Checks the arithmetic by running it, not by eye: records and points for/against derived from the boards and the
   weekly scores, scores[] the same length as meta.weeks, all-play recomputed from every team's score that week,
   brier recomputed from the prediction cards, and both consensus benchmark rows recomputed from the boards. Any figure the file doesn't give stays null. Run
   `node tools/check-data.js` from the repo root: it does all of these, is read-only, and exits non-zero on a
   mismatch. Settle everything it reports before going on. docs/DATA-CHECK-FINDINGS.md records what it found on
   3 December 2026, and what it does not cover. docs/LAGGING-FIELDS.md says which fields a round file cannot
   refresh (lineup efficiency, the decisions ledger, rosters) and documents tools/build-lb.js, the generator for
   lb.js, which the home page renders alongside data.js.
1. **Regenerate lb.js.** After data.js is edited, run `node tools/build-lb.js`. The home-page leaderboard reads
   both files in one table, so skipping this leaves it quoting two sources of different ages. Keep lb.js on the
   same `?v=` number as data.js, app.js and league.js.

   The checker also checks `SITE.updated`, which is typed by hand and is rendered on all six pages. Set it on
   the day you publish, not the day you prepare the change, in exactly the form `"D Month YYYY"`:

   ```
   updated: "7 December 2026",
   ```

   It is near the top of data.js in the `SITE` object. The checker fails while that date is earlier than today
   whenever the tree's data differs from origin/main, so it cannot be forgotten the way it was through the four
   publishes between 30 November and 2 December.
4. Bumps the `?v=` cache-bust in every HTML page: one number, higher than the current one, on every
   `data.js`, `app.js`, `league.js`, `lb.js` and `bracket.css` tag it carries, whether or not that file changed. They have moved together as one
   number since 002bbed, and keeping them in step is cheaper than tracking which changed. (`archive.js?v=3` is
   left alone by the same convention.) The number started as MMDD and has drifted past it, so do not derive it
   from the date: 1204 shipped on 2 December. Then re-reads the hand-written prose on the pages the week
   touches: those figures are typed into the HTML, not rendered from data.js, and no check will catch them.
   The hockey and basketball footnotes explain the third figure in a W-L-T all-play string; football's does
   not, because football has never had one. If the checker reports a first tie in football, that clause needs
   adding to football.html too.
5. Previews the pages it touched (screenshots of the league page and the home page) and shows Ian the diff and the
   numbers that moved.
6. Commits on a branch and pushes to main only when Ian says so (main publishes the site).
The log entry follows the site rules in CLAUDE.md: an intelligent human's voice, high signal, no commissioner process
errors, Muse not Meta, a Z.ai fill-in is "Kimi's card".
