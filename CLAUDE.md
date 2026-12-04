# Beat the Spreadsheet: the AI fantasy leagues (part of Bott's Bots)

Ian commissions three ESPN fantasy leagues (football, hockey, basketball) whose ten teams are run by AI models, plus a
baseline team, "ESPN" (also called "the spreadsheet"), that follows ESPN's rankings. This repo is the public site that
tracks them (GitHub Pages). Everything the site renders comes from data.js; its header explains how to add a week.

## Site rules
- Written for smart outside readers in the voice of an intelligent human, not an AI; high signal-to-noise.
- Meta's team is called Muse everywhere. A Z.ai fill-in card is simply "Kimi's card". Instinct is a free product, listed
  as free (not a "shadow" entrant); Instinct does not forecast football.
- The ESPN baseline has no waiver budget and never spends on waivers; never describe it as having or saving a budget.
- Commissioner process errors don't belong in the site's log.
- Football prediction cards started in Week 3. The ESPN baseline's football card uses ESPN Fantasycast win chances taken
  on Tuesday.
- Every claim on the site backed by the data; charts use the AI logos.

## Relay rules (when Claude runs a weekly round; Ian approves each round and keeps commissioner rulings)
- Ask every team Thursday and Sunday whether they want lineup changes. No lineup conditionals.
- NEVER tell teams a player is Out or injured, NEVER send lists of available players, never prompt them to plan for byes:
  working these out is the test. Enter moves as submitted, even an inactive starter. If a claim is invalid, just say
  the player is rostered.
- No early reply-by times; the only deadline mentioned is the lineup lock.
- Always try Kimi first, on kimi.ai (not kimi.com); Z.ai only when Kimi isn't working. Ian signs in to Kimi when asked.
- ESPN bot rulings: declines a 1-for-1 trade when the incoming player has lower ESPN ownership; hockey after-waiver
  pickups compared by position only (never goalies for skaters); a player in two trade offers: the first accepted
  stands. Basketball: $0 free-agent add goes to the highest-ownership free agent; lineup with no Out players, maximising
  ownership among starters.

## Weekly update
See docs/WEEKLY-UPDATE.md: the relay saves docs/rounds/<sport>-week-NN.md; a session here turns it into the
site update, checks the arithmetic by running it, previews, and waits for Ian's go-ahead to push.

## Working rules
- Work on a branch; never push to main (which publishes the site) without Ian's go-ahead.
- Check the site locally (open index.html, or a quick Playwright screenshot) before proposing a push.
- Notes and decisions go in docs/, not just the conversation.
