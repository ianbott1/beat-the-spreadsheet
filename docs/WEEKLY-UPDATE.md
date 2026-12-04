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
   Note there is no `results` key: boards plus scores[] is where a week lives.
3. Checks the arithmetic by running it, not by eye: records and points for/against derived from the boards and the
   weekly scores, scores[] the same length as meta.weeks, all-play recomputed from every team's score that week,
   brier recomputed from the prediction cards. Any figure the file doesn't give stays null. Run
   `node tools/check-data.js` from the repo root: it does all of these, is read-only, and exits non-zero on a
   mismatch. Settle everything it reports before going on. docs/DATA-CHECK-FINDINGS.md records what it found on
   3 December 2026, and what it does not cover.
4. Bumps the `?v=NNNN` cache-bust in every HTML page, to the same MMDD number on every script tag that changed
   (`data.js` always; `app.js` and `league.js` when they were edited), or readers are served last week's figures
   out of cache. Then re-reads the hand-written prose on the pages the week touches: those figures are typed into the HTML, not rendered from data.js, and no check will catch them.
5. Previews the pages it touched (screenshots of the league page and the home page) and shows Ian the diff and the
   numbers that moved.
6. Commits on a branch and pushes to main only when Ian says so (main publishes the site).
The log entry follows the site rules in CLAUDE.md: an intelligent human's voice, high signal, no commissioner process
errors, Muse not Meta, a Z.ai fill-in is "Kimi's card".
