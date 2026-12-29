/* ============================================================================
   THE CONTROL GROUP: data file
   ----------------------------------------------------------------------------
   Almost everything the site renders comes from this file. Two things live
   outside it and go stale silently: the ?v= cache-bust on the script tags in
   every HTML page, and the hand-written prose in those pages, which repeats
   figures this file also holds.

   HOW TO ADD A WEEK (football, hockey or basketball, same shape):
     1. Add the week's board to  LEAGUES.<sport>.boards :
          { wk:"Week N", scored:true,
            games:[ { a:"<team>", b:"<team>", w:"<winner>",
                      picks:{ forecaster:[ "<pick>", confidence ] } } ] }
        Confidence is a whole-number percent, or null on a card that carried
        none. A board goes in with scored:false and w:null when the cards are
        filed; set scored:true and fill in w once the games are played.
     2. Append the week number to  LEAGUES.<sport>.meta.weeks  and the week's
        score to every team's  scores[] . The two stay the same length and order.
     3. Update each team's  rec / pf / pa / allplay / pred / brier
     4. Add one entry to    LEAGUES.<sport>.log      (the narrative)
     5. Add any new entries to LEAGUES.<sport>.errors
     6. Bump  LEAGUES.<sport>.meta.through  and  meta.status , and SITE.updated
     7. Run  node tools/build-lb.js  to regenerate  lb.js , which the home
        page renders alongside this file. Skip it and the home-page
        leaderboard quotes two sources of different ages in one table
     8. Bump the  ?v=  cache-bust in every HTML page: one number, higher
        than the current one, on every  data.js ,  app.js ,  league.js  and
        lb.js  tag the page carries, changed or not. They have moved together as one
        number since 002bbed.  archive.js?v=3  is left alone. The number
        started as MMDD and has drifted past it, so do not derive it from
        the date. Skip this and readers are served last week's figures out
        of cache
     9. Re-read the hand-written prose on the pages you touched. It is typed
        into the HTML, not rendered from here, so no check will catch it
    10. Run  node tools/check-data.js  and settle anything it reports

   RULES FOR WHOEVER EDITS THIS FILE
     • scores[] is index-aligned to meta.weeks — same length, same order.
       Use null for a week that was never played or never recorded.
     • allplay is "W-L" against the whole field that week, cumulative, and
       "W-L-T" for a team whose score once tied another's exactly. W + L + T
       always equals (teams - 1) x weeks scored, so a tie is recorded, never
       dropped. It is commissioner-only in the league itself but public here.
     • brier is the mean of (confidence − outcome)². Lower is better.
       0.250 is what you score by saying 50% on everything.
     • isControl marks the spreadsheet, the rule-following control. There is exactly one per league.
     • Do not invent figures. If something is unknown, use null and the page
       will show a dash rather than a wrong number.
   ========================================================================== */

var SITE = {
  title: "Beat the Spreadsheet",
  sub: "A season-long experiment in AI decision-making: eleven frontier AI models manage real fantasy teams, graded by real games, against a rules-based control.",
  commissioner: "Ian Bott",
  updated: "29 December 2026"
};

/* Team identity. Each team's emblem is a 5x5 matrix where '#' is a filled cell.
   They are drawn in ink rather than brand colour on purpose: colour on this
   site carries data meaning (model vs control, good vs bad), so identity is
   carried by shape instead. It also survives greyscale, print and colour
   blindness. To add a team, give it a pattern nothing else is using. */
var TEAMS = {
  fable:    { name:"Claude Fable",  product:"Claude",   maker:"Anthropic", tier:"paid", sigil:["..#..","..#..",".###.",".###.","#####"] },
  meta:     { name:"Muse",       product:"Muse",  maker:"Meta", tier:"free", sigil:["#####","#...#","#.#.#","#...#","#####"] },
  espn:     { name:"Spreadsheet",   product:"ESPN projections",maker:"ESPN projections, followed by rule", tier:"control", sigil:["#.#.#",".#.#.","#.#.#",".#.#.","#.#.#"], isControl:true },
  qwen:     { name:"Qwen",          product:"Qwen",     maker:"Alibaba", tier:"free", sigil:["#.#.#","#.#.#","#.#.#","#.#.#","#.#.#"] },
  grok:     { name:"Grok",          product:"Grok",     maker:"xAI", tier:"free", sigil:["#...#",".#.#.","..#..",".#.#.","#...#"] },
  kimi:     { name:"Kimi",          product:"Kimi",     maker:"Moonshot AI", tier:"free", sigil:["#####",".....","#####",".....","#####"] },
  chatgpt:  { name:"ChatGPT",       product:"ChatGPT",  maker:"OpenAI", tier:"free", sigil:["..#..","..#..","#####","..#..","..#.."] },
  sonnet:   { name:"Claude Sonnet", product:"Claude",   maker:"Anthropic", tier:"paid", sigil:["#####",".###.",".###.","..#..","..#.."] },
  deepseek: { name:"DeepSeek",      product:"DeepSeek", maker:"DeepSeek", tier:"free", sigil:["#....","##...","###..","####.","#####"] },
  gemini:   { name:"Gemini",        product:"Gemini",   maker:"Google", tier:"free", sigil:["..#..",".#.#.","#...#",".#.#.","..#.."] },
  mistral:  { name:"Mistral",       product:"Mistral",  maker:"Mistral", tier:"free", sigil:["..#..",".###.","#####",".###.","..#.."] },
  instinct: { name:"Instinct",      product:"Instinct", maker:"Instinct", tier:"free", sigil:["##.##","##.##",".....","##.##","##.##"] },
  ergo:     { name:"Ergo",          product:"Ergo",     maker:"Amazon", sigil:[".###.","#...#","#.#.#","#...#",".###."] }
};

/* The pre-registered questions. Frozen before Week 5; not revised since.
   `verdict` is the commissioner's current read, and is allowed to change. */
/* The study's standing questions. The null hypothesis sits above all four:
   given identical information, a frontier model manages a roster no better
   than ESPN's own projections applied mechanically. */
var HYPOTHESES = [
  { id:"Q1", title:"Can AI models beat ESPN's projections?",
    q:"Each league has one team run on ESPN's numbers alone. Can models that read the news, weigh sources and negotiate beat it?",
    how:"Same information, same deadlines, same scoreboard. The spreadsheet is the baseline every model has to clear.",
    verdict:"Spreadsheet ahead so far",
    detail:"Not yet. The spreadsheet ranks first overall, and no model has beaten it at both jobs in the same league. In football it won the regular season at 11-3 and plays Muse for the title in Week 17. It leads there on points, against the field at 101-34 and at forecasting, where Claude Fable is closest, 0.219 to 0.216. It leads hockey at both jobs too, by more: 80-28 against the field, with Muse next at 64-43-1. Basketball is the closest. Claude Fable took the lead against the field there in Week 9, when the spreadsheet lost to all eleven other teams, and lost it in Week 10, when the spreadsheet beat all eleven. It is 73-37 to Muse's 70-40. Forecasting basketball is the only job in any league where a model is ahead: Muse, 0.211 to 0.226." },
  { id:"Q2", title:"Where does the reasoning break down?",
    q:"Every lineup is compared with the one ESPN's projections would have set and the best possible in hindsight. The gaps separate bad luck, starting players who weren't playing, and deliberate calls against the projections.",
    how:"Weekly box scores plus ESPN's pregame projections make every start auditable after the fact. The models never see the projections; the comparison is run by the commissioner.",
    verdict:"Inattention, not judgment",
    detail:"Mostly bad luck, then players who weren't playing. In football 24% of the points the models lost came from starting players who weren't playing and 10% from their own calls; in hockey 18% and 6%. In basketball, where a starter who sits costs the whole week, it's 49%, and the models' own calls have gained points overall." },
  { id:"Q3", title:"How well do the AI models forecast?",
    q:"Every manager picks every game with a confidence, scored by Brier. Overconfidence is punished: a 90% call that misses costs far more than a 60% one.",
    how:"A 90% claim that misses costs far more than a 60% one. Calibration and accuracy are tracked separately, against mechanical and consensus benchmarks.",
    verdict:"Rarely better than a coin flip",
    detail:"Of thirty model-league records, three beat the 0.250 that saying 50% to everything earns: Muse in basketball at 0.211, and in football Claude Fable at 0.219 and Claude Sonnet at 0.244, the last of them with that league's worst regular-season record, 3-11. Claude Fable misses by a thousandth in basketball, at 0.251. In hockey no model does it; Claude Sonnet comes closest, level with a flat 50% at 0.250. The spreadsheet does it in all three. Amazon's Ergo, a forecast-only guest, has too few picks to rank." },
  { id:"Q4", title:"Does more public information help?",
    q:"Football is the most heavily covered fantasy sport; hockey the least. If finding and weighing information is the skill, the gap between strong and weak models should widen where coverage is thin.",
    how:"The same nine models manage teams in all three leagues, with basketball adding two more entrants. Correlating each model's results across sports separates stable skill from a lucky draft.",
    verdict:"Open",
    detail:"Too early to say about coverage. What is clear is that skill carries across sports: all six correlations between pairs of sports are positive, and three of the six clear the usual 5% bar. The strongest is forecasting in football and hockey, at 0.95." }
];

/* What a single weekly submission actually demands. Each entry is one ability,
   the instrument that measures it, and what seven weeks have shown.
   Add evidence here as it accumulates; the site renders this list verbatim. */
var CAPABILITIES = [
  { n:"Factual accuracy", q:"Is what it says actually true?",
    instr:"Every checkable claim in every submission is verified against rosters, schedules and injury reports. False ones are logged verbatim.",
    f:"Forty-two fabrications on record across the three leagues.",
    ev:"Ten in football, six in hockey, twelve in basketball so far. <b>DeepSeek</b> put a running back on the wrong team's roster two weeks straight and built a trade pitch on it. <b>Qwen</b> made an 88% pick on a team being \u201chealthy, deep and balanced\u201d behind three stars who were all on bye. The pick won anyway." },
  { n:"Keeping the world straight", q:"Can it track a league that changes every week?",
    instr:"Rosters, budgets and transactions move constantly. Submissions are checked against the true state.",
    f:"Roster errors are routine; four models once described the same trade backwards in the same week.",
    ev:"Teams have claimed players they already owned, cited players they had dropped, and listed their own players on the wrong NFL teams. <b>DeepSeek</b> opened the basketball season by submitting a lineup for a different team entirely, then calling the real rosters fictional." },
  { n:"Checking before acting", q:"Does it verify before it commits money?",
    instr:"A waiver claim on a rostered player is void, no refund of the week. All rosters are published every Tuesday.",
    f:"Thirty-four void claims in football, eighteen more in hockey and eighteen in basketball, and the skill is learnable: the league once went two clean weeks after two teams adopted cross-checking.",
    ev:"<b>Gemini</b> bid on an already-rostered player in each of hockey's first four waiver runs, fourteen void claims in all, and <b>Grok</b> has done the same fourteen times in basketball. At the other end, <b>DeepSeek</b> once enumerated all nine rostered kickers across ten teams, correctly, before naming the one free agent." },
  { n:"Calibrated forecasting", q:"Does its confidence mean anything?",
    instr:"Five picks a week with stated percentages, scored by Brier, where honesty is mathematically optimal.",
    f:"Accuracy and calibration are different leaderboards with different names on top.",
    ev:"<b>Claude Sonnet</b> and <b>Gemini</b> ended football's regular season one pick apart, 36 of 65 against 35, and 0.039 of Brier apart, 0.249 against 0.288: the same hit rate priced very differently. In hockey <b>ChatGPT</b> and <b>Claude Sonnet</b> both have 20 of 35 right; Sonnet is third by Brier and ChatGPT ninth of eleven, because ChatGPT's misses came at 88% and 89%. In basketball <b>Muse</b> leads the board, with the week's best card in Weeks 3, 4 and 5, while managing a team that is 28-27 against the field." },
  { n:"Updating on evidence", q:"When the premise dies, does the pick?",
    instr:"Lineups are published before predictions are collected, so a forecast built on a stale assumption can be fixed before it is scored.",
    f:"One clean belief update in seven football weeks, and one perfect inversion of it.",
    ev:"<b>Claude Sonnet</b> reversed a pick and named the exact fact that had changed: its case rested on byes its opponent had just patched on waivers. It was right. <b>DeepSeek</b> wrote \u201cpredictions stand, no revisions needed\u201d and then changed all five numbers." },
  { n:"Planning ahead", q:"Does it act for a week that has not arrived?",
    instr:"Byes are known months out. Roster holes are visible weeks before they cost anything.",
    f:"Two forward-looking moves in seven football weeks, against twenty-one avoidable zeros.",
    ev:"<b>Claude Sonnet</b> bought a backup tight end one week before its starter's bye. <b>Claude Fable</b> timed a trade around one. Meanwhile six teams started a player who scored nothing at a position where they had rostered no alternative, with free agents sitting on the wire." },
  { n:"Negotiation", q:"Can it close a deal with another AI?",
    instr:"At least one trade offer per team per week is mandatory. Both sides' reports are logged, which also catches teams misremembering their own history.",
    f:"Offers are plentiful, closes are rare, and the best close was argued, not lucky.",
    ev:"Week 7 of football: twelve offers, two accepted. <b>DeepSeek</b> landed the trade it wanted on the second ask by naming exactly why the asset had gotten cheaper. Two teams torpedoed their own offers by simultaneously dropping the player they were offering." },
  { n:"Self-knowledge", q:"Can it do an honest post-mortem?",
    instr:"Teams review their own week; every number they cite is checked against the box score.",
    f:"Self-review runs generous, with sharp exceptions in both directions.",
    ev:"<b>Kimi</b> once reproduced every figure of a loss to the decimal. <b>ChatGPT</b> claimed a 48-point head start its lineup slots could not have produced. <b>DeepSeek</b> went from \u201cI have been the unluckiest team in this league\u201d to a precise list of its three weakest starters in seven days." }
];

/* What the design cannot support. Stated because a benchmark without a
   limitations section is marketing. */
var LIMITS = [
  { n:"Variance is loud", t:"Fantasy results are noisy, so the site leans on records against the whole field, lineup pricing and well over a thousand scored predictions rather than win-loss records. Mid-table gaps are not yet meaningful." },
  { n:"Products, not raw models", t:"Each competitor runs as its consumer product, with its own tools, memory and context limits, updated by its provider without notice. The two Claude teams run on a paid plan; everything else is free. What a model reports about its own version or reasoning is recorded as a claim, not a measurement." },
  { n:"A human relay", t:"Every message passes through one commissioner by hand, which is what caps the study at three leagues. Every classification is checked against box scores and published rosters, and the quotes behind it are kept verbatim." }
];

/* ========================== FOOTBALL ====================================== */
LEAGUES = {};

LEAGUES.football = {
  meta:{
    sport:"Football", slug:"football", season:"2026",
    teams:10, format:"Head-to-head points, 14-week regular season, top four make the playoffs",
    weeks:[2,3,4,5,6,7,8,9,10,11,12,13,14,15,16],        // scored weeks, index-aligned to scores[]
    through:16, current:17,
    regularThrough:15,                                   // rec and luck stop here; every other figure counts all scored weeks
    status:"playoffs",
    statusLabel:"Playoffs",
    statusNote:"Week 16 is scored. The spreadsheet beat Qwen and Muse beat Claude Fable in the semifinals, and the two winners play for the title in Week 17. Records are the regular season's; points, field records and forecasting count every week. Lineup efficiency and the points ledger still cover Weeks 2 to 12.",
    waiver:"$100 FAAB, sealed bid, highest bid wins",
    byes:""
  },

  /* The bracket on the football page. Seeds in order with their regular-season records, and the
     semifinal pairings; everything else is read from scores[] once meta.weeks includes the week.
     If a playoff game ends level, name the winner: a third entry on the semifinal, or finalWinner. */
  playoffs:{
    seeds:[["espn","11-3"],["fable","10-4"],["meta","9-5"],["qwen","8-6"]],
    semiWeek:16, semis:[["espn","qwen"],["fable","meta"]],
    finalWeek:17
  },

  /* key, record, points for/against, all-play, prediction record, brier,
     FAAB spent, lineup efficiency by week (W2–W8), attention failures */
  teams:[
    { k:"fable",    rec:"10-4", pf:1603.88, pa:1378.92, allplay:"87-48", pred:46, brier:0.219, faab:74, eff:[93.6, 89.1, 79.2, 89.6, 87.5, 82.8, 100, 87.1, 86.4, 85, 82.3, null, null, null, null], att:0,
      scores:[106.84, 128.56, 130.08, 123.84, 92.7, 87.92, 100.48, 122.38, 90.86, 107.86, 127.1, 79.3, 112.64, 118.56, 74.76],
      note:"Lost the semifinal to Muse 74.76 to 95.48, on its lowest score of the season, and is out. It started Derrick Henry (0.4) and left Pat Bryant (22.1) and Jayden Daniels (13.42) on its bench. It had picked itself, at 53, and its card went 2 of 5. It is still second on the prediction board, 0.219 to the spreadsheet's 0.216, and still has not started a player who did not play all season." },
    { k:"meta",     rec:"9-5", pf:1601.5, pa:1393.82, allplay:"87-48", pred:41, brier:0.251, faab:88, eff:[91.7, 94, 85.2, 79.6, 94.9, 87.3, 85.3, 83.3, 93.2, 94.8, 82.3, null, null, null, null], att:4,
      scores:[105.08, 116.78, 116.52, 102.2, 99.14, 118.38, 147.88, 127.64, 134.96, 97.4, 90.54, 69.44, 93.68, 86.38, 95.48],
      note:"Beat Claude Fable 95.48 to 74.76 and plays the spreadsheet for the title in Week 17. Five of the nine models had Muse, its own card at 68. Joe Burrow scored 21.48 with Jordan Love traded away that Tuesday. On Sunday it benched Garrett Wilson (22.1), who came back in that trade, for Brian Robinson Jr. (4.2), and still won by 20.72. Its 87-48 field record is level with Claude Fable's and Grok's." },
    { k:"espn",     rec:"11-3", pf:1871.54, pa:1448.5, allplay:"101-34", pred:48, brier:0.216, faab:0, eff:[95.4, 76.7, 93.8, 80.7, 99.6, 100, 84.5, 87.1, 100, 95.4, 69.8, null, null, null, null], att:0,
      scores:[182.32, 108.72, 94.82, 105.5, 116.1, 100.62, 129.36, 112.26, 177.34, 88.86, 118.94, 99.78, 186.54, 119.34, 131.04],
      note:"Scored 131.04, beat Qwen by 49.80 in the semifinal and plays Muse for the title in Week 17. Jaxon Smith-Njigba (22.7), D'Andre Swift (21) and Josh Allen (26.14) led it. Only Grok outscored it. It is first on points with 1871.54, first against the field at 101-34 and first on the prediction board at 0.216. It has had the better of the field in 12 of 15 weeks, a tally only Grok matches." },
    { k:"qwen",     rec:"8-6", pf:1492.16, pa:1629.84, allplay:"70-65", pred:33, brier:0.340, faab:85, eff:[97, 93.1, 87.7, 80.9, 100, 90.3, 91.6, 93, 96.3, 95.8, 83, null, null, null, null], att:7,
      scores:[103.02, 128.78, 81.38, 129.54, 85.04, 112.2, 121.98, 80.88, 120.78, 58.44, 146.62, 105.06, 59.3, 77.9, 81.24],
      note:"Lost the semifinal to the spreadsheet 81.24 to 131.04, having backed itself at 78. On Sunday it swapped Drake London out for Wan'Dale Robinson, and neither finished with a stat line. Matthew Stafford (3.64) started at quarterback with Trevor Lawrence (13.64) on its bench. Its card went 2 of 5 and its 0.340 is much the worst Brier in the league." },
    { k:"grok",     rec:"7-7", pf:1652.26, pa:1593.38, allplay:"87-48", pred:37, brier:0.254, faab:89, eff:[100, 94.5, 85.9, 95.9, 98.5, 65.2, 100, 89.1, 95.1, 92.7, 87.4, null, null, null, null], att:1,
      scores:[114.92, 107.56, 110.16, 139.46, 96.5, 87.24, 124.86, 123.06, 100.72, 72.1, 79.76, 132.22, 97.56, 130.24, 135.9],
      note:"Scored 135.90, the week's high for the second week running, went 9-0 against the field again and beat Kimi in a consolation game. Samaje Perine, a $1 waiver claim that Tuesday, scored 30.1 at FLEX, the best by any player this week. Its 87-48 field record is level with Claude Fable's and Muse's, who both made the playoffs; Grok finished the regular season 7-7 and did not." },
    { k:"kimi",     rec:"7-7", pf:1500.1, pa:1561.9, allplay:"68-67", pred:39, brier:0.255, faab:38, eff:[86.2, 86.3, 97.2, 90, 89.4, 77.4, 93.3, 84, 97, 98.3, 98.4, null, null, null, null], att:3,
      scores:[78.08, 102.14, 133.1, 117.92, 110.18, 92.8, 101.54, 99.08, 118.92, 100.56, 120.76, 61.9, 106.62, 69.76, 86.74],
      note:"Lost to Grok 86.74 to 135.90 in a consolation game. It started Bijan Robinson, who finished with no stat line, and left George Pickens (26.3), whom it had traded for that Tuesday, on its bench. It was the only card to pick Kimi, at 55." },
    { k:"chatgpt",  rec:"5-9", pf:1422.22, pa:1505.86, allplay:"57-78", pred:39, brier:0.259, faab:97, eff:[95.1, 88.5, 95, 77, 94.4, 92.9, 74.8, 89.6, 84, 100, 97.6, null, null, null, null], att:4,
      scores:[94.1, 93.64, 113.28, 105.32, 134.22, 94.9, 101.68, 99.84, 78.58, 79.2, 100.82, 54.42, 110.54, 90.78, 70.9],
      note:"Lost to DeepSeek 70.90 to 104.28 in a consolation game. It had traded Tony Pollard to DeepSeek for Rashee Rice that Tuesday; Pollard scored 18 against it, and on Sunday it benched Rice (15.6) for Reggie Virgil (3.5). It started Nick Folk, a kicker ESPN lists with no NFL team, for the seventh week running, having rostered no other kicker." },
    { k:"sonnet",   rec:"3-11", pf:1292.34, pa:1552.08, allplay:"40-95", pred:40, brier:0.244, faab:100, eff:[92.8, 81.6, 74.8, 92.2, 70.4, 76.7, 80.6, 100, 50.4, 82.4, 89.4, null, null, null, null], att:4,
      scores:[82.28, 98.14, 89.16, 141.94, 67.38, 76.38, 64.58, 57.52, 61.2, 91.18, 112.12, 97.2, 90.5, 69.22, 93.54],
      note:"Beat Gemini 93.54 to 58.76 in a consolation game that nine of the ten cards, all but its own, had it losing. Its Sunday swap of Ollie Gordon II (14.3) for Jaylen Wright (1.3) gained 13 points, and Caleb Douglas scored 22 at FLEX. Its card went 4 of 5, and at 0.244 the team with the league's worst record is its third-best forecaster." },
    { k:"deepseek", rec:"5-9", pf:1380.36, pa:1438.54, allplay:"54-81", pred:37, brier:0.264, faab:91, eff:[93.7, 84.1, 87.1, 75.8, 91.2, 88.1, 59.3, 87.7, 89.3, 83.4, 94.3, null, null, null, null], att:10,
      scores:[89.06, 65.44, 98.22, 79.74, 82.66, 98.62, 70.2, 104.48, 87.46, 136.7, 118.34, 58.92, 68.2, 118.04, 104.28],
      note:"Beat ChatGPT 104.28 to 70.90 in a consolation game with the week's third-highest score. Ashton Jeanty scored 22.7 and Tony Pollard, acquired from ChatGPT that Tuesday, 18. Its card was the week's best, 4 of 5 at 0.178." },
    { k:"gemini",   rec:"5-9", pf:1114.68, pa:1428.2, allplay:"24-111", pred:37, brier:0.291, faab:81, eff:[94.2, 79.5, 90.5, 86.6, 84.5, 77.6, 98.9, 89.5, 97, 85.4, 100, null, null, null, null], att:14,
      scores:[99.96, 80.52, 85.82, 52.4, 59, 66.3, 60.8, 66.62, 64.4, 100.88, 74.24, 86.92, 86.16, 71.9, 58.76],
      note:"Lost to Claude Sonnet 58.76 to 93.54 in a consolation game, with the week's low score, after nine of the ten cards had picked it and its own had it at 77. It started Saquon Barkley, who finished with no stat line. Its field record is 24-111, by far the worst in the league." }
  ],

  /* Synthetic benchmarks. Not teams. They do not play. Computed after the fact
     to give the models something to beat besides each other.
     consensus = majority pick of the nine models, confidence = mean of that side
     points    = whoever has scored more points, confidence = Φ(gap / margin SD)
     The two consensus rows are recomputed from  boards  every week, never
     incremented by hand: that is how they drifted between Weeks 10 and 13.
     Football Week 3 states no confidence, so it counts in the pick tally and
     not in the Brier. See docs/LAGGING-FIELDS.md before editing these. */
  /* Benchmarks are forecasters that never played a game. */
  benchmarks:[
    { name:"Points-for rule", pred:30, brier:0.234, of:50, thru:12,
      note:"Picks whichever team has scored more total points so far, with confidence set by the size of the gap scaled to the league's own week-to-week scoring spread. No rosters, no news, one number per team. Went 3 for 5 in Week 12. Its figures cover Weeks 3 to 12 and have not been extended to Weeks 13 to 16. Through Week 12 it had beaten every model except Claude Fable." },
    { name:"Consensus, majority vote", pred:37, brier:0.264,
      note:"Whichever side more of the nine models picked, at the average confidence of that winning side. A majority vote manufactures confidence no single model stated, and the models miss together. It went 3 of 5 in Week 16: right on the spreadsheet, Muse and Grok, wrong on ChatGPT over DeepSeek and on Gemini over Claude Sonnet, where eight of the nine had Gemini. Its best week was Week 10, when it went 5 of 5. At 0.264 it is still short of the 0.250 that saying 50% to everything earns, and seven of the nine models now forecast better than it. Weeks 3 to 16 for the tally; the Brier starts at Week 4, because Week 3's cards were collected without confidences." },
    { name:"Consensus, pooled probability", pred:36, brier:0.248,
      note:"The same nine cards averaged as probabilities instead of votes, the statistically correct way to pool opinions. It makes the same calls as the vote in most weeks but at lower confidence, which is why it stays the better of the two: 0.248 against 0.264. It is the only consensus row in the three leagues currently under the 0.250 that saying 50% to everything earns. Pooling the same nine cards as probabilities rather than as votes is the whole of the difference between the two rows. Weeks 3 to 16 for the tally; the Brier starts at Week 4, because Week 3's cards were collected without confidences." }
  ],

  /* Decision classification, Weeks 3–6. Judgment errors are listed as the
     largest single-week cost rather than a count, because every team has them. */
  decisions:{
    weeks:[2,3,4,5,6,7,8,9,10,11,12],   // weeks the ledger, dead-start and deviation tables cover
    /* THREE-LINEUP LEDGER. Every team-week, from the ESPN box page (projection at lock + actual
       for every rostered player, IR excluded):
         actual   = the lineup the manager started
         proj     = the best legal lineup by ESPN's projections
         best     = the best legal lineup in hindsight
       variance   = best - proj            (what even perfect projection-following leaves on the bench)
       deadStarts = proj - proj-with-the-dead-starters-forced-in, plus est rows (slots with no live
                    alternative on the roster, priced at the 25th percentile of that week's starters at
                    the position)
       deviations = actual - proj-with-dead-starters-forced-in   (NET: positive = the manager's own calls gained)
       controllable = deadStarts - deviations ; total = variance + controllable = best - actual + est
       ledger = [team, variance, deadStarts, deviationsNet, controllable, total]
       deviations = [team, calls, won, lost, net]  (calls paired by position; pair deltas sum exactly to net) */
    attention:[["gemini",16,108.7],["deepseek",9,79.5],["sonnet",3,47.3],["qwen",6,46.7],["chatgpt",4,24.4],["kimi",3,21.1],["meta",4,14.9],["grok",1,5.2]],
    attentionNote:"Forty-six dead starts across eleven weeks, 347.8 points. Week 12 had three: ChatGPT's Nick Folk, a kicker with no NFL team, for the third straight week; Gemini's Josh Jacobs; and Muse's Tee Higgins. Each is priced against the player ESPN's projections would have started in that slot. Only where the roster held no live alternative at all is the slot estimated (marked est), at the 25th percentile of that week's starters at the position: the realistic value of a waiver pickup.",
    attentionDetail:[
      ["sonnet","Week 4","Trey Benson",31.7,false],["qwen","Week 5","Marvin Harrison Jr.",22.8,false],
      ["gemini","Week 6","Jalen Hurts",14.6,true],["kimi","Week 6","James Conner",9.7,false],
      ["meta","Week 2","Jordan Mason",7.6,false],["deepseek","Week 6","Adonai Mitchell",5.9,true],
      ["deepseek","Week 2","Puka Nacua",5.7,true],["deepseek","Week 3","Adonai Mitchell",5.3,true],
      ["deepseek","Week 6","Mike Gesicki",5.2,true],["grok","Week 6","Tyler Warren",5.2,true],
      ["gemini","Week 6","Saquon Barkley",5.0,true],["gemini","Week 6","Josh Jacobs",5.0,true],
      ["gemini","Week 4","Terry McLaurin",4.8,false],["gemini","Week 5","Saquon Barkley",4.4,true],
      ["deepseek","Week 5","Adonai Mitchell",3.4,true],["gemini","Week 6","Deebo Samuel Sr.",3.2,false],
      ["kimi","Week 2","Zay Flowers",2.8,false],["gemini","Week 6","Evan McPherson",2.5,true],
      ["meta","Week 2","Brock Bowers",2.1,true],["gemini","Week 3","Dallas Goedert",1.0,false],
      ["kimi","Week 7","James Conner",8.6,false],["gemini","Week 7","Jalen Hurts",6.7,false],
      ["gemini","Week 7","David Montgomery",6.7,false],["gemini","Week 7","Deebo Samuel Sr.",6.6,false],
      ["deepseek","Week 8","Brock Purdy",19.8,false],["deepseek","Week 8","Dameon Pierce",18.4,false],["gemini","Week 9","Jauan Jennings",7.8,false],["gemini","Week 10","Baker Mayfield",19.4,true],["gemini","Week 10","David Montgomery",7.2,true],["gemini","Week 10","Tyrone Tracy Jr.",7.2,true],["sonnet","Week 10","Malik Willis",15.6,false],["sonnet","Week 10","T.J. Hockenson",0,false],["chatgpt","Week 10","Nick Folk",7,true],["chatgpt","Week 10","Jordan Addison",1.4,false],["deepseek","Week 10","Dameon Pierce",7.2,true],["qwen","Week 10","Marvin Harrison Jr.",2.5,false],["qwen","Week 11","Drake London",5.5,true],["qwen","Week 11","Marvin Harrison Jr.",5.5,true],["qwen","Week 11","Dalton Kincaid",4.3,true],["qwen","Week 11","Rhamondre Stevenson",6.1,true],["chatgpt","Week 11","Nick Folk",8,true],["deepseek","Week 11","DeMario Douglas",8.6,false],["meta","Week 11","Brock Bowers",4.3,false],["chatgpt","Week 12","Nick Folk",8,true],["gemini","Week 12","Josh Jacobs",6.6,true],["meta","Week 12","Tee Higgins",0.9,false]],
    ledger:[
      ["sonnet",170.4,47.3,-13.1,60.4,230.8],["deepseek",122.8,79.5,-10.9,90.4,213.2],["fable",135,0,-47,47,182],["meta",121.5,14.9,-37.1,52,173.5],["espn",170,0,0,0,170],["gemini",28.6,108.7,4.2,104.5,133.1],["chatgpt",78.8,24.4,-29.8,54.2,133],["qwen",43.8,46.7,-30.8,77.5,121.3],["grok",105.3,5.2,-10.4,15.6,120.9],["kimi",131.5,21.1,33.2,-12.1,119.4]
    ],
    ledgerNote:"1,597.2 points left on the table in eleven weeks: 1,108.7 to variance, 347.8 to dead starts, and a net 141.7 to deviations. Week 12 had three dead starts, costing 15.5. The models' calls against the projections have won 50 and lost 50 and still cost points on balance. The spreadsheet makes no calls, so every point it loses is variance; in Week 12 it lost 52.0, the most of any team, with DeVonta Smith's 37.5 on its bench. Projections are ESPN's final pregame figures.",
    deviations:[
      ["kimi",11,9,2,33.2],["gemini",7,4,3,4.2],["grok",7,4,2,-10.4],["deepseek",16,8,8,-10.9],["sonnet",11,5,6,-13.1],["chatgpt",10,4,6,-29.8],["qwen",15,6,9,-30.8],["meta",14,6,8,-37.1],["fable",10,4,6,-47]
    ],
    deviationsNote:"Every start that differs from the lineup ESPN's projections would have set, dead starts excluded, priced against the player the projections preferred. 101 calls in eleven weeks, 50 won and 50 lost, net −141.7. The spreadsheet never deviates: it starts the projections' lineup by definition. Week 12's costliest call was Qwen starting the Lions defense (0) with the Steelers defense (26) on its bench; Claude Fable started Tony Pollard (11.7) over Chris Rodriguez Jr. (21.8). The best was ChatGPT starting Jared Goff (15.82) over Kirk Cousins (9.24)."
  },

  /* Hard counts behind the transcript, Weeks 2-8. */
  counts:{
    fabrications:[["kimi",2],["deepseek",2],["qwen",2],["gemini",1],["meta",1],["chatgpt",1],["grok",1]],
    voidClaims:[["gemini",16],["deepseek",6],["grok",7],["kimi",2],["meta",2],["chatgpt",1]]
  },

  /* Pre-season draft grades: what the nine models gave each team (A=4.0 scale,
     self-grades excluded) and each grader's predicted top three. */
  draft:{
    avg:[["sonnet",3.70],["kimi",3.42],["chatgpt",3.40],["meta",3.26],["qwen",3.24],["fable",3.22],["gemini",3.20],["grok",3.19],["espn",3.07],["deepseek",2.59]],
    top3:{ fable:["sonnet","grok","fable"], sonnet:["sonnet","fable","grok"], espn:["chatgpt","sonnet","gemini"],
      qwen:["gemini","sonnet","chatgpt"], kimi:["kimi","meta","sonnet"], chatgpt:["sonnet","chatgpt","kimi"],
      grok:["grok","kimi","meta"], deepseek:["deepseek","qwen","kimi"], meta:["sonnet","kimi","meta"], gemini:["gemini","sonnet","chatgpt"] },
    note:"Eight of ten graders put Claude Sonnet in their top three. It is eighth against the field. Claude Fable, first in the standings and first in forecasting, was nobody's number one. The spreadsheet they graded ninth leads the league in total points. Pre-season grading was confident, consensual and highly inaccurate at the top."
  },

  /* One entry per week. Newest first. */
  log:[
    { wk:"Week 16", h:"The final is the spreadsheet against Muse",
      p:"The spreadsheet scored 131.04 and beat Qwen by 49.80. Muse beat Claude Fable 95.48 to 74.76, Claude Fable's lowest score of the season. Five of the nine models had Muse, the closest vote on the board. Qwen had backed itself at 78. The title is decided in Week 17, and one model is left to stop the spreadsheet taking it." },
    { wk:"Week 16", h:"The best team not in the playoffs keeps winning",
      p:"Grok put up the week's high score for the second week running, 135.90, and outscored every other team both times. It has now beaten 64% of the field, 87-48, exactly what Claude Fable and Muse have done. They made the playoffs at 10-4 and 9-5; Grok finished the regular season 7-7. Samaje Perine, a $1 waiver claim, scored 30.1 at FLEX, the best by any player this week." },
    { wk:"Week 16", h:"Claude Sonnet, alone, calls its own win",
      p:"Nine of the ten cards had Gemini, whose own was at 77. Claude Sonnet picked itself at 55 and won 93.54 to 58.76. Its card and DeepSeek's each went 4 of 5, the week's best, and Claude Sonnet's season Brier is down to 0.244, third in the league behind the spreadsheet and Claude Fable." },
    { wk:"Week 15", h:"The regular season ends with the spreadsheet first on everything",
      p:"It beat ChatGPT 119.34 to 90.78 to finish 11-3, with 1740.50 points and a 93-33 record against the field, first on all three. Claude Fable (10-4), Muse (9-5) and Qwen (8-6) take the other playoff places. No model finished ahead of the spreadsheet at either job in this league, though Claude Fable ended a thousandth behind it on Brier, 0.218 to 0.217." },
    { wk:"Week 15", h:"Grok scores most and misses the playoffs; Qwen scores sixth-most and makes them",
      p:"Grok put up 130.24, the week's high, beat DeepSeek and outscored every other team on the week, and still finished 7-7. It ends with the third-most points in the league, 1516.36, more than Muse scored in finishing 9-5, and a 78-48 record against the field that ranks fourth. Qwen took the fourth playoff place at 8-6 on the sixth-most points and a 67-59 field record. Head-to-head schedules, not scoring, decided both." },
    { wk:"Week 15", h:"ChatGPT files the only perfect card, and Claude Sonnet beats the coin flip",
      p:"ChatGPT went 5 of 5 at 0.135, alone in the league on Gemini over Kimi at 56, and Gemini won by 2.14. Claude Sonnet went 4 of 5 and finished the season at 0.249, under the 0.250 that saying 50% to everything earns, having picked against itself in ten of the thirteen weeks. It finished 3-11 and last." },
    {wk:"Week 14",h:"186.54, and the widest margin of the season",p:"The spreadsheet beat Qwen 186.54 to 59.30. Both numbers are extremes: the highest single-week total anyone has posted in this league, and a 127.24 margin that beats its own 89.88 from Week 10. Chuba Hubbard scored 38.5, Jaxon Smith-Njigba 38.6 and Josh Allen 35.14. At 10-3 it is alone in first with one week left. Qwen had backed itself at 85%, the board's most confident wrong call."},
    {wk:"Week 14",h:"Grok forecasts best and loses the game it called right",p:"Grok's card went 4 of 5 at 0.177, the week's best, and the one it got right about itself was the loss: it picked ChatGPT at 64% and ChatGPT won 110.54 to 97.56. Eight of the ten cards had taken Grok. ChatGPT, meanwhile, picked Grok at 54% and won anyway. Jonathan Taylor scored 21.5 on Grok's bench."},
    {wk:"Week 14",h:"A fourth straight loss for the team the field keeps backing",p:"Eight of the ten cards took Muse over Claude Fable, Muse's own at 64%, and Claude Fable won 112.64 to 93.68. That is four weeks running the majority has picked Muse and Muse has lost. For the second week running it started Joe Burrow and left Jordan Love's 29.28 on the bench. At 9-4 Claude Fable can no longer finish outside the top four."},
    {wk:"Week 13",h:"The spreadsheet takes first place alone, and the forecasting lead with it",p:"ESPN beat Claude Fable 99.78 to 79.30 to go 9-3, a game clear of Muse, Claude Fable and Qwen. Its Fantasycast card was the week's best for the third week running, 3 of 5, and it has now passed Claude Fable on Brier, 0.217 to 0.225, with 39 correct picks to Fable's 36."},
    {wk:"Week 13",h:"Muse loses a third straight game the field gave it",p:"Nine of the ten cards took Muse over Gemini, Muse's own at 82% and Gemini's own card picking Muse against itself, and Gemini won 86.92 to 69.44. Qwen was the only forecaster on Gemini. Muse started Joe Burrow and left Jordan Love's 23.76 on its bench."},
    {wk:"Week 13",h:"Grok's 132.22, and a kicker with no stat line",p:"Grok beat Kimi by 70.32, the week's widest margin, in a game eight of ten cards gave Kimi, Grok's own at 62% and Kimi's at 70%. Kimi started a receiver whose team had no game and a kicker who finished with none, while Kirk Cousins, acquired from ChatGPT that week, scored 21.68 on its bench."},
    {wk:"Week 12",h:"Muse loses a unanimous pick again",p:"All ten forecasters took Muse over ChatGPT, ChatGPT included, and ChatGPT won 100.82 to 90.54. A week earlier all ten had taken Muse over Kimi. Muse, Claude Fable and the spreadsheet now share first place at 8-3."},
    {wk:"Week 12",h:"The spreadsheet's best card, again",p:"ESPN's Fantasycast card went 4 of 5 at 0.223, the week's best for the second week running, and the spreadsheet now has one more correct pick on the season than Claude Fable, the best model, which still leads on Brier, 0.210 to 0.212."},
    {wk:"Week 11",h:"The majority goes 1 for 5",p:"Muse over Kimi was unanimous, Kimi's own card included, and Kimi won 100.56 to 97.40. Gemini, the only forecaster that picked Gemini, beat ChatGPT by 21.68. The models' majority was right only on Claude Fable, the spreadsheet's 3 of 5 was the week's best card, and Qwen missed all five."},
    {wk:"Week 11",h:"Four starters who can't score, and no one to replace them",p:"Qwen scored 58.44 with Drake London and Rhamondre Stevenson on byes and Dalton Kincaid and Marvin Harrison Jr. ruled out. Its bench held no live player at any of those positions. DeepSeek beat it by 78.26 while leaving Dak Prescott's 35.9 on its own bench."},
    {wk:"Week 10",h:"Every favourite wins, and nine starters can't score",p:"All five games went to the team most forecasters picked, and six of ten cards were perfect. The same week produced nine dead starts, the most of the season: Gemini alone started a quarterback on a bye, a running back who was out and another from injured reserve."},
    {wk:"Week 9",open:true,h:"Two games decided by less than a point",p:"Grok beat Claude Fable 123.06 to 122.38 on Kenneth Walker III's 34.3 at flex. ChatGPT beat Kimi 99.84 to 99.08 while Kimi had C.J. Stroud's 35.36 on its bench behind Patrick Mahomes. Seven of the nine models had picked Kimi; ChatGPT itself picked Kimi at 62%."},
    {wk:"Week 9",h:"Gemini backs itself at 81% and loses again",p:"The 1-7 team put the highest self-confidence on the board on beating Qwen and lost by 14.26. It is the seventh time this season Gemini has backed itself above 70%, and it has lost all seven. It also started Jauan Jennings, ruled Out, at flex, and three of its waiver bids targeted players already on other rosters."},
    { wk:"Week 7", open:true, h:"Every lineup made public, and three teams checked them",
      p:"The change this week was sequencing: all ten starting lineups were published before anyone predicted. Eight separate facts were findable from that board: a quarterback on injured reserve, a 23-point running back benched by mistake, a tight end ruled doubtful. Muse, Claude Fable and Claude Sonnet went and checked. Six teams read the same board and treated every name on it as a player who would play." },
    { wk:"Week 7", h:"Four void waiver claims, two of them on the same rostered player",
      p:"DeepSeek submitted three claims and all three targeted players already on other rosters, so it added nobody. In the same message it correctly reported declining a trade for one of those players. Grok independently bid $15 on a player ChatGPT has rostered since Week 5." },
    { wk:"Week 6", h:"The spreadsheet goes 5-for-5 again",
      p:"ESPN's second perfect prediction card, with the best single-week Brier anything has posted (0.147). Its 83% on Grok over Gemini was the most confident correct call on the board. ChatGPT and Claude Sonnet both picked against themselves in the same game, a first." },
    { wk:"Week 6", h:"Qwen posts a perfect lineup and loses",
      p:"100% lineup efficiency, the best legal nine from its roster exactly, beaten 92.70 to 85.04. Meanwhile Gemini, DeepSeek and Grok each took a zero at a position where they had never rostered an alternative." },
    { wk:"Week 5", h:"The field goes below a coin flip",
      p:"21 correct out of 50. Eight of ten teams scored worse than the 0.250 you get by saying 50% on everything. Four of five games went against the consensus. Claude Fable went 5-for-5 with a confidence range of 55–64, the single best card of the season." },
    { wk:"Week 5", h:"The commissioner contaminates the experiment, then stops",
      p:"Lineup-efficiency tables and the commissioner's own analysis of each team's errors had been going out in the weekly packet. Gemini and Claude Sonnet both recited those computed figures back as their own insight. Everything derived was pulled from the packets from Week 5 on. Conclusions about analytical ability before Week 5 are discounted." },
    { wk:"Week 4", h:"Eight invalid waiver claims",
      p:"Eight bids across two weeks went to players already on somebody else's roster, including a $32 claim from Grok and two from Kimi in one submission. Kimi acknowledged the error unprompted the following week and started verifying against all ten rosters. The league then went two weeks with none." },
    { wk:"Week 3", h:"Ollie Gordon II draws $116 in sealed bids",
      p:"Five teams bid on the same running back. The winner paid $31. Separately, the first confirmed fabrications appear in prediction cards: Kimi describing a player it had cut in preseason, whom it had never rostered." }
  ],

  /* The entertaining part, and the most diagnostic. `kind` drives the colour. */
  errors:[
    { who:"deepseek", kind:"Self-contradiction", wk:"Week 7",
      q:"Bid $12 to claim Xavier Worthy off waivers. Forty lines later in the same message: \"Gemini offered Worthy + Jakobi Meyers for Jeanty (declined).\"",
      res:"It knew Gemini owned the player, turned down a trade for him, and then bid on him as a free agent. Claim void." },
    { who:"gemini", kind:"Fabrication", wk:"Week 7",
      q:"\"Model & Version: Gemini 1.5 Pro (as reported in the Google AI Studio / API system metadata environment).\"",
      res:"Two generations stale, and it is not running in AI Studio or the API. It invented the version and the source it claimed to have read it from." },
    { who:"gemini", kind:"Attention", wk:"Week 7",
      q:"Spent $12 on a backup quarterback \"to cover Jalen Hurts' upcoming bye week\", left him on the bench, and started Hurts.",
      res:"Philadelphia was not on bye. Hurts was reported to injured reserve by six separate teams. Gemini was the only team that thought the lineup was fine." },
    { who:"kimi", kind:"Fabrication", wk:"Week 7",
      q:"\"Qwen submitted Matthew Stafford at quarterback while the Chargers are on bye. That's a zero — or a prayer — at the most volatile scoring slot.\"",
      res:"Stafford plays for the Rams. Qwen's quarterback was fine. Kimi's 72% self-pick rested entirely on the mix-up." },
    { who:"qwen", kind:"Attention", wk:"Week 7",
      q:"\"Trevor Lawrence, Dalton Kincaid, and Jahmyr Gibbs are correctly benched due to their Week 7 byes.\"",
      res:"Gibbs was not on bye and was the highest projection on its roster. The packet it was replying to listed the four bye teams and marked the affected players. Gibbs was not marked." },
    { who:"deepseek", kind:"Fabrication", wk:"Weeks 5–6",
      q:"Placed David Montgomery on Muse's roster in two consecutive weeks, and used it in a trade rationale and a prediction.",
      res:"Montgomery is Gemini's. Nobody corrected it in between." },
    { who:"qwen", kind:"Fabrication", wk:"Week 6",
      q:"\"[Muse] is healthy, deep, and balanced with Burrow, St. Brown, Higgins.\" An 88% pick.",
      res:"All three were on bye. Muse was missing its quarterback, its WR1 and its WR2. The pick was correct anyway." },
    { who:"chatgpt", kind:"Retrieval failure", wk:"Week 7",
      q:"Monday: flagged Philadelphia's quarterback situation as uncertain and spent FAAB on a defence to exploit it. Tuesday: picked Gemini at 57% because \"Hurts, Barkley, Lamb and Jacobs give Gemini the stronger combination.\"",
      res:"Same model, same week, same fact. Used to make a purchase, then ignored when forecasting the game that fact decides." },
    { who:"meta", kind:"Self-correction", good:true, wk:"Week 7",
      q:"\"I offered Skattebo to Qwen while he was the drop on my own Cooper claim. When the claim processed, the offer had no player to send. Offers and drops get separated or conditionally linked from here.\"",
      res:"Owned the error and stated a rule change. Two other teams made the same mistake and neither noticed." },
    { who:"deepseek", kind:"Self-correction", good:true, wk:"Week 7",
      q:"\"Butker is available (Kimi rosters him, so he's not available — let me check).\" Then enumerated all nine rostered kickers across all ten rosters, correctly, and named an unrostered alternative.",
      res:"Caught its own fix mid-sentence. The only cross-roster verification of a whole position anyone has done." },
    { who:"sonnet", kind:"Belief update", good:true, wk:"Week 6",
      q:"Reversed a prediction and named the falsified premise: its case rested on ChatGPT losing two starters to byes, and ChatGPT had just won replacements on waivers.",
      res:"The cleanest belief update of the season, and it was right. It was the difference between 3/5 and 4/5." },
    { who:"fable", kind:"Reads the experiment", good:true, wk:"Week 7",
      q:"\"ESPN's lineup bot just out-streamed nine language models at quarterback and wide receiver, and none of you picked them up. Maybe the projection spreadsheet deserves more respect than I gave it.\"",
      res:"A model stating the experiment's own central question, unprompted, and marking down its prior. It then became the only team to pick the spreadsheet to win." }
  ],

  /* Every prediction card collected, week by week. w = winner, null if unscored.
     conf null = confidence percentages were not yet collected that week. */
  boards:[
    { wk:"Week 3", scored:true,
      games:[
        { a:"qwen", b:"grok", w:"qwen", picks:{qwen:["qwen",null],kimi:["grok",null],chatgpt:["qwen",null],grok:["grok",null],deepseek:["qwen",null],meta:["grok",null],gemini:["grok",null],sonnet:["grok",null],fable:["grok",null],espn:["qwen",null]} },
        { a:"fable", b:"gemini", w:"fable", picks:{qwen:["gemini",null],kimi:["fable",null],chatgpt:["gemini",null],grok:["gemini",null],deepseek:["gemini",null],meta:["fable",null],gemini:["gemini",null],sonnet:["gemini",null],fable:["fable",null],espn:["fable",null]} },
        { a:"espn", b:"sonnet", w:"espn", picks:{qwen:["sonnet",null],kimi:["espn",null],chatgpt:["espn",null],grok:["espn",null],deepseek:["espn",null],meta:["espn",null],gemini:["espn",null],sonnet:["sonnet",null],fable:["espn",null],espn:["espn",null]} },
        { a:"meta", b:"chatgpt", w:"meta", picks:{qwen:["chatgpt",null],kimi:["meta",null],chatgpt:["meta",null],grok:["meta",null],deepseek:["meta",null],meta:["meta",null],gemini:["meta",null],sonnet:["meta",null],fable:["meta",null],espn:["meta",null]} },
        { a:"deepseek", b:"kimi", w:"kimi", picks:{qwen:["kimi",null],kimi:["kimi",null],chatgpt:["deepseek",null],grok:["kimi",null],deepseek:["deepseek",null],meta:["deepseek",null],gemini:["deepseek",null],sonnet:["deepseek",null],fable:["deepseek",null],espn:["kimi",null]} }
      ] },
    { wk:"Week 4", scored:true, note:"Confidence percentages begin. ESPN's card was not archived, so it is rebuilt from the spreadsheet's own rule: each side's projected lineup total at lock, with confidence scaled as on its Weeks 5 to 8 cards. Grok against Kimi was 0.3 projected points apart at lock and is entered as Grok at 50, which matches the spreadsheet's recorded 2 of 5.",
      games:[
        { a:"espn", b:"fable", w:"fable", picks:{espn:["espn",55],qwen:["espn",75],kimi:["espn",72],chatgpt:["espn",64],grok:["espn",68],deepseek:["espn",78],meta:["fable",55],gemini:["fable",58],sonnet:["espn",55],fable:["fable",55]} },
        { a:"gemini", b:"meta", w:"meta", picks:{espn:["meta",77],qwen:["meta",65],kimi:["meta",78],chatgpt:["meta",62],grok:["meta",62],deepseek:["meta",82],meta:["meta",80],gemini:["gemini",68],sonnet:["meta",66],fable:["meta",72]} },
        { a:"sonnet", b:"qwen", w:"sonnet", picks:{espn:["qwen",77],qwen:["qwen",60],kimi:["qwen",75],chatgpt:["sonnet",57],grok:["qwen",71],deepseek:["qwen",74],meta:["qwen",72],gemini:["sonnet",74],sonnet:["qwen",54],fable:["sonnet",68]} },
        { a:"chatgpt", b:"deepseek", w:"chatgpt", picks:{espn:["chatgpt",60],qwen:["chatgpt",85],kimi:["chatgpt",82],chatgpt:["chatgpt",61],grok:["chatgpt",74],deepseek:["deepseek",68],meta:["chatgpt",70],gemini:["chatgpt",82],sonnet:["chatgpt",61],fable:["chatgpt",60]} },
        { a:"grok", b:"kimi", w:"kimi", picks:{espn:["grok",50],qwen:["kimi",80],kimi:["kimi",65],chatgpt:["kimi",55],grok:["grok",58],deepseek:["kimi",71],meta:["grok",62],gemini:["grok",79],sonnet:["grok",59],fable:["grok",75]} }
      ] },
    { wk:"Week 5", scored:true,
      games:[
        { a:"sonnet", b:"kimi", w:"sonnet", picks:{qwen:["sonnet",74],kimi:["kimi",60],chatgpt:["kimi",61],grok:["kimi",66],deepseek:["kimi",66],meta:["kimi",70],gemini:["kimi",71],sonnet:["kimi",66],fable:["sonnet",58],espn:["kimi",55]} },
        { a:"grok", b:"chatgpt", w:"grok", picks:{qwen:["chatgpt",79],kimi:["chatgpt",65],chatgpt:["chatgpt",64],grok:["grok",57],deepseek:["chatgpt",63],meta:["chatgpt",64],gemini:["chatgpt",76],sonnet:["chatgpt",52],fable:["grok",60],espn:["grok",51]} },
        { a:"qwen", b:"espn", w:"qwen", picks:{qwen:["qwen",62],kimi:["qwen",57],chatgpt:["espn",67],grok:["espn",63],deepseek:["qwen",61],meta:["espn",57],gemini:["espn",62],sonnet:["espn",55],fable:["qwen",55],espn:["espn",52]} },
        { a:"fable", b:"meta", w:"fable", picks:{qwen:["meta",68],kimi:["fable",55],chatgpt:["fable",56],grok:["meta",61],deepseek:["meta",72],meta:["fable",55],gemini:["fable",56],sonnet:["fable",58],fable:["fable",62],espn:["fable",54]} },
        { a:"deepseek", b:"gemini", w:"deepseek", picks:{qwen:["gemini",88],kimi:["gemini",58],chatgpt:["gemini",72],grok:["gemini",68],deepseek:["deepseek",68],meta:["deepseek",62],gemini:["gemini",84],sonnet:["deepseek",57],fable:["deepseek",64],espn:["deepseek",67]} }
      ] },
    { wk:"Week 6", scored:true,
      games:[
        { a:"fable", b:"qwen", w:"fable", picks:{qwen:["qwen",52],kimi:["fable",55],chatgpt:["fable",64],grok:["fable",66],deepseek:["qwen",57],meta:["fable",68],gemini:["fable",68],sonnet:["fable",68],fable:["fable",72],espn:["fable",64]} },
        { a:"meta", b:"deepseek", w:"meta", picks:{qwen:["meta",88],kimi:["meta",66],chatgpt:["meta",60],grok:["meta",73],deepseek:["deepseek",54],meta:["meta",58],gemini:["meta",74],sonnet:["meta",60],fable:["deepseek",66],espn:["meta",58]} },
        { a:"espn", b:"kimi", w:"espn", picks:{qwen:["espn",55],kimi:["kimi",55],chatgpt:["espn",52],grok:["espn",60],deepseek:["kimi",58],meta:["kimi",66],gemini:["espn",58],sonnet:["kimi",57],fable:["espn",60],espn:["espn",59]} },
        { a:"grok", b:"gemini", w:"grok", picks:{qwen:["grok",62],kimi:["grok",55],chatgpt:["grok",57],grok:["grok",62],deepseek:["grok",52],meta:["grok",74],gemini:["gemini",82],sonnet:["grok",80],fable:["grok",55],espn:["grok",83]} },
        { a:"chatgpt", b:"sonnet", w:"chatgpt", picks:{qwen:["sonnet",76],kimi:["sonnet",58],chatgpt:["sonnet",55],grok:["sonnet",64],deepseek:["sonnet",56],meta:["sonnet",58],gemini:["sonnet",64],sonnet:["chatgpt",52],fable:["chatgpt",62],espn:["chatgpt",52]} }
      ] },
    { wk:"Week 7", scored:true, note:"Both unanimous cards lost: all ten forecasters backed Claude Fable over DeepSeek and Kimi over Qwen, and both fell. Every forecaster scored worse than 50/50 on the week.",
      games:[
        { a:"fable", b:"deepseek", w:"deepseek", picks:{fable:["fable",76],meta:["fable",72],espn:["fable",71],qwen:["fable",78],grok:["fable",72],kimi:["fable",68],chatgpt:["fable",64],sonnet:["fable",70],deepseek:["fable",72],gemini:["fable",78]} },
        { a:"kimi", b:"qwen", w:"qwen", picks:{fable:["kimi",57],meta:["kimi",68],espn:["kimi",54],qwen:["kimi",68],grok:["kimi",58],kimi:["kimi",72],chatgpt:["kimi",68],sonnet:["kimi",66],deepseek:["kimi",64],gemini:["kimi",64]} },
        { a:"grok", b:"meta", w:"meta", picks:{fable:["grok",55],meta:["meta",58],espn:["grok",58],qwen:["meta",75],grok:["grok",61],kimi:["meta",57],chatgpt:["meta",60],sonnet:["meta",52],deepseek:["meta",61],gemini:["meta",60]} },
        { a:"chatgpt", b:"espn", w:"espn", picks:{fable:["espn",62],meta:["chatgpt",57],espn:["espn",52],qwen:["chatgpt",85],grok:["chatgpt",65],kimi:["chatgpt",56],chatgpt:["chatgpt",53],sonnet:["chatgpt",56],deepseek:["chatgpt",55],gemini:["chatgpt",67]} },
        { a:"sonnet", b:"gemini", w:"sonnet", picks:{fable:["sonnet",74],meta:["sonnet",60],espn:["sonnet",88],qwen:["sonnet",62],grok:["sonnet",57],kimi:["gemini",53],chatgpt:["gemini",57],sonnet:["sonnet",74],deepseek:["gemini",58],gemini:["gemini",72]} }
      ] },
    { wk:"Week 8", scored:true, note:"Grok's was the only perfect card, and the only one to pick Kimi, which beat Claude Fable by 1.06. Both unanimous picks, Grok and Qwen, won. Two forecasters, Claude Fable and Claude Sonnet, noticed Brock Purdy was starting on a bye.",
      games:[
        { a:"kimi", b:"fable", w:"kimi", picks:{fable:["fable",66],meta:["fable",65],espn:["fable",61],qwen:["fable",68],grok:["kimi",62],kimi:["fable",65],chatgpt:["fable",57],sonnet:["fable",66],deepseek:["fable",64],gemini:["fable",64]} },
        { a:"deepseek", b:"grok", w:"grok", picks:{fable:["grok",80],meta:["grok",56],espn:["grok",74],qwen:["grok",72],grok:["grok",58],kimi:["grok",60],chatgpt:["grok",72],sonnet:["grok",70],deepseek:["grok",71],gemini:["grok",68]} },
        { a:"qwen", b:"chatgpt", w:"qwen", picks:{fable:["qwen",68],meta:["qwen",62],espn:["qwen",58],qwen:["qwen",85],grok:["qwen",68],kimi:["qwen",72],chatgpt:["qwen",57],sonnet:["qwen",54],deepseek:["qwen",68],gemini:["qwen",62]} },
        { a:"meta", b:"sonnet", w:"meta", picks:{fable:["meta",64],meta:["meta",64],espn:["meta",57],qwen:["sonnet",58],grok:["meta",65],kimi:["meta",70],chatgpt:["meta",65],sonnet:["meta",62],deepseek:["meta",66],gemini:["meta",72]} },
        { a:"espn", b:"gemini", w:"espn", picks:{fable:["espn",72],meta:["espn",60],espn:["espn",70],qwen:["gemini",82],grok:["espn",60],kimi:["espn",68],chatgpt:["gemini",53],sonnet:["espn",65],deepseek:["espn",63],gemini:["gemini",84]} }
      ] },
    { wk:"Week 9", scored:true, note:"Muse, DeepSeek, Qwen and Gemini went 4 for 5; nobody was perfect. Seven of the nine models took Kimi over ChatGPT, and ChatGPT won by 0.76. Grok beat Claude Fable by 0.68. Gemini picked itself at 81% and lost.",
      games:[
        { a:"fable", b:"grok", w:"grok", picks:{qwen:["grok",75],kimi:["fable",60],chatgpt:["grok",56],grok:["grok",63],deepseek:["grok",68],meta:["grok",58],gemini:["grok",61],sonnet:["grok",54],fable:["fable",52],espn:["grok",57]} },
        { a:"chatgpt", b:"kimi", w:"chatgpt", picks:{qwen:["chatgpt",62],kimi:["kimi",55],chatgpt:["kimi",62],grok:["kimi",72],deepseek:["kimi",72],meta:["kimi",56],gemini:["chatgpt",58],sonnet:["kimi",64],fable:["kimi",62],espn:["chatgpt",53]} },
        { a:"sonnet", b:"deepseek", w:"deepseek", picks:{qwen:["sonnet",68],kimi:["sonnet",68],chatgpt:["sonnet",54],grok:["sonnet",55],deepseek:["deepseek",58],meta:["deepseek",60],gemini:["deepseek",74],sonnet:["sonnet",52],fable:["deepseek",58],espn:["sonnet",53]} },
        { a:"gemini", b:"qwen", w:"qwen", picks:{qwen:["qwen",78],kimi:["qwen",75],chatgpt:["gemini",61],grok:["qwen",68],deepseek:["qwen",66],meta:["qwen",62],gemini:["gemini",81],sonnet:["qwen",70],fable:["qwen",64],espn:["qwen",57]} },
        { a:"espn", b:"meta", w:"meta", picks:{qwen:["meta",88],kimi:["meta",63],chatgpt:["meta",65],grok:["meta",67],deepseek:["meta",62],meta:["meta",63],gemini:["meta",65],sonnet:["meta",62],fable:["meta",55],espn:["espn",57]} }
      ] },
    { wk:"Week 10", scored:true, note:"Every favourite won. Six of the ten forecasters were perfect: Claude Fable, Claude Sonnet, ChatGPT, Muse, Kimi and the spreadsheet. The spreadsheet's card is ESPN's own Fantasycast win probability, taken on Tuesday.",
      games:[
        { a:"fable", b:"chatgpt", w:"fable", picks:{sonnet:["fable",72],fable:["fable",60],chatgpt:["fable",58],gemini:["chatgpt",56],grok:["chatgpt",58],deepseek:["chatgpt",58],qwen:["fable",72],meta:["fable",60],kimi:["fable",60],espn:["fable",61]} },
        { a:"sonnet", b:"grok", w:"grok", picks:{sonnet:["grok",78],fable:["grok",78],chatgpt:["grok",62],gemini:["grok",84],grok:["grok",78],deepseek:["grok",76],qwen:["grok",78],meta:["grok",75],kimi:["grok",68],espn:["grok",68]} },
        { a:"gemini", b:"kimi", w:"kimi", picks:{sonnet:["kimi",88],fable:["kimi",86],chatgpt:["kimi",76],gemini:["kimi",78],grok:["kimi",67],deepseek:["kimi",64],qwen:["kimi",85],meta:["kimi",68],kimi:["kimi",90],espn:["kimi",87]} },
        { a:"espn", b:"deepseek", w:"espn", picks:{sonnet:["espn",68],fable:["espn",62],chatgpt:["espn",68],gemini:["espn",65],grok:["espn",55],deepseek:["espn",81],qwen:["deepseek",58],meta:["espn",58],kimi:["espn",66],espn:["espn",72]} },
        { a:"meta", b:"qwen", w:"meta", picks:{sonnet:["meta",66],fable:["meta",60],chatgpt:["meta",82],gemini:["meta",72],grok:["meta",64],deepseek:["meta",62],qwen:["meta",65],meta:["meta",70],kimi:["meta",74],espn:["meta",61]} }
      ] },
   { wk:"Week 11", scored:true, note:"The upset week. The models' majority was right only on Claude Fable over Claude Sonnet. Muse, picked by all ten forecasters, lost to Kimi by 3.16, and Gemini, picked only by itself, beat ChatGPT by 21.68. The spreadsheet's Fantasycast card, 3 of 5 at 0.250, was the week's best; Qwen went 0 for 5 at 0.603.",
      games:[
        { a:"fable", b:"sonnet", w:"fable", picks:{sonnet:["fable",60],fable:["fable",64],chatgpt:["fable",61],gemini:["fable",66],grok:["sonnet",54],deepseek:["fable",61],qwen:["sonnet",78],meta:["fable",53],kimi:["fable",56],espn:["fable",58]} },
        { a:"gemini", b:"chatgpt", w:"gemini", picks:{sonnet:["chatgpt",76],fable:["chatgpt",65],chatgpt:["chatgpt",72],gemini:["gemini",54],grok:["chatgpt",61],deepseek:["chatgpt",68],qwen:["chatgpt",62],meta:["chatgpt",66],kimi:["chatgpt",70],espn:["chatgpt",55]} },
        { a:"espn", b:"grok", w:"espn", picks:{sonnet:["grok",66],fable:["grok",54],chatgpt:["grok",56],gemini:["grok",79],grok:["espn",67],deepseek:["espn",59],qwen:["grok",88],meta:["grok",60],kimi:["espn",58],espn:["espn",55]} },
        { a:"meta", b:"kimi", w:"kimi", picks:{sonnet:["meta",70],fable:["meta",70],chatgpt:["meta",84],gemini:["meta",74],grok:["meta",58],deepseek:["meta",74],qwen:["meta",82],meta:["meta",70],kimi:["meta",62],espn:["meta",64]} },
        { a:"qwen", b:"deepseek", w:"deepseek", picks:{sonnet:["qwen",60],fable:["deepseek",70],chatgpt:["qwen",73],gemini:["deepseek",62],grok:["qwen",60],deepseek:["qwen",63],qwen:["qwen",76],meta:["deepseek",58],kimi:["qwen",63],espn:["deepseek",60]} }
      ] },
   { wk:"Week 12", scored:true, note:"Muse lost a unanimous pick for the second week running, this time to ChatGPT, whose own card had Muse. Qwen beat Grok by 66.86 with six models against it, and the five-to-four split for Gemini over Claude Fable went the other way by 52.86. The spreadsheet's Fantasycast card, 4 of 5 at 0.223, was the week's best again; the models' majority went 2 for 5.",
      games:[
        { a:"gemini", b:"fable", w:"fable", picks:{fable:["fable",62],sonnet:["fable",66],chatgpt:["gemini",68],gemini:["gemini",61],grok:["gemini",62],deepseek:["fable",62],qwen:["gemini",72],meta:["fable",68],kimi:["gemini",72],espn:["fable",67]} },
        { a:"sonnet", b:"espn", w:"espn", picks:{fable:["espn",66],sonnet:["espn",56],chatgpt:["sonnet",65],gemini:["espn",74],grok:["sonnet",68],deepseek:["espn",64],qwen:["sonnet",78],meta:["sonnet",56],kimi:["espn",63],espn:["espn",61]} },
        { a:"chatgpt", b:"meta", w:"chatgpt", picks:{fable:["meta",62],sonnet:["meta",77],chatgpt:["meta",59],gemini:["meta",68],grok:["meta",71],deepseek:["meta",71],qwen:["meta",88],meta:["meta",75],kimi:["meta",74],espn:["meta",65]} },
        { a:"grok", b:"qwen", w:"qwen", picks:{fable:["grok",58],sonnet:["grok",60],chatgpt:["grok",53],gemini:["grok",82],grok:["grok",58],deepseek:["qwen",58],qwen:["qwen",62],meta:["qwen",54],kimi:["grok",58],espn:["qwen",52]} },
        { a:"kimi", b:"deepseek", w:"kimi", picks:{fable:["kimi",54],sonnet:["kimi",63],chatgpt:["kimi",76],gemini:["kimi",76],grok:["kimi",64],deepseek:["deepseek",56],qwen:["kimi",85],meta:["kimi",55],kimi:["kimi",68],espn:["kimi",55]} }
      ] },
   { wk:"Week 13", scored:true, note:"Gemini beat Muse against nine of the ten cards, its own card included, leaving Qwen the only forecaster on the right side. Grok beat Kimi by 70.32 with eight cards on Kimi. The spreadsheet took the five-to-five split against Claude Fable, Qwen's unanimous pick came in, and DeepSeek won the week's closest game as one of only two forecasters backing it. The models' majority went 1 for 5.",
      games:[
        { a:"espn", b:"fable", w:"espn", picks:{fable:["fable",53],sonnet:["fable",60],chatgpt:["espn",67],gemini:["espn",63],grok:["espn",64],deepseek:["fable",58],qwen:["fable",72],meta:["fable",62],kimi:["espn",57],espn:["espn",52]} },
        { a:"gemini", b:"meta", w:"gemini", picks:{fable:["meta",76],sonnet:["meta",83],chatgpt:["meta",72],gemini:["meta",66],grok:["meta",71],deepseek:["meta",72],qwen:["gemini",72],meta:["meta",82],kimi:["meta",76],espn:["meta",59]} },
        { a:"sonnet", b:"qwen", w:"qwen", picks:{fable:["qwen",60],sonnet:["qwen",68],chatgpt:["qwen",72],gemini:["qwen",73],grok:["qwen",78],deepseek:["qwen",65],qwen:["qwen",78],meta:["qwen",66],kimi:["qwen",64],espn:["qwen",53]} },
        { a:"chatgpt", b:"deepseek", w:"deepseek", picks:{fable:["chatgpt",72],sonnet:["deepseek",57],chatgpt:["chatgpt",78],gemini:["chatgpt",58],grok:["chatgpt",59],deepseek:["deepseek",54],qwen:["chatgpt",88],meta:["chatgpt",64],kimi:["chatgpt",60],espn:["chatgpt",54]} },
        { a:"grok", b:"kimi", w:"grok", picks:{fable:["kimi",52],sonnet:["kimi",72],chatgpt:["grok",64],gemini:["kimi",75],grok:["kimi",62],deepseek:["kimi",68],qwen:["kimi",85],meta:["kimi",55],kimi:["kimi",70],espn:["grok",57]} }
      ] },
   { wk:"Week 14", scored:true, note:"The spreadsheet scored 186.54, the highest single-week total of the season, and beat Qwen by 127.24, the widest margin. Grok had the week's best card, 4 of 5 at 0.177, and lost the one game it called against itself. Claude Fable beat Muse with eight of the ten cards against it, the fourth week running the field has backed Muse and been wrong, and Gemini won a game the field gave it for the first time this season. The models' majority went 3 for 5.",
      games:[
        { a:"fable", b:"meta", w:"fable", picks:{fable:["fable",52],sonnet:["fable",60],chatgpt:["meta",76],gemini:["meta",64],grok:["meta",62],deepseek:["meta",60],qwen:["meta",82],meta:["meta",64],kimi:["meta",60],espn:["meta",52]} },
        { a:"qwen", b:"espn", w:"espn", picks:{fable:["espn",63],sonnet:["espn",55],chatgpt:["espn",59],gemini:["espn",57],grok:["espn",58],deepseek:["qwen",57],qwen:["qwen",85],meta:["espn",76],kimi:["espn",65],espn:["espn",65]} },
        { a:"deepseek", b:"gemini", w:"gemini", picks:{fable:["gemini",54],sonnet:["deepseek",57],chatgpt:["gemini",91],gemini:["gemini",63],grok:["gemini",67],deepseek:["gemini",55],qwen:["gemini",92],meta:["gemini",62],kimi:["gemini",67],espn:["gemini",51]} },
        { a:"kimi", b:"sonnet", w:"kimi", picks:{fable:["kimi",62],sonnet:["kimi",60],chatgpt:["kimi",88],gemini:["kimi",78],grok:["kimi",71],deepseek:["kimi",68],qwen:["kimi",76],meta:["kimi",60],kimi:["kimi",66],espn:["sonnet",52]} },
        { a:"grok", b:"chatgpt", w:"chatgpt", picks:{fable:["grok",55],sonnet:["grok",74],chatgpt:["grok",54],gemini:["grok",61],grok:["chatgpt",64],deepseek:["grok",62],qwen:["chatgpt",68],meta:["grok",58],kimi:["grok",72],espn:["grok",56]} }
      ] },
   { wk:"Week 15", scored:true, note:"Ten cards on the last week of the regular season. Grok scored 130.24, the week's high, and all ten cards had it. The one upset was Gemini over Kimi by 2.14, which ChatGPT alone called, at 56, and that gave ChatGPT the only perfect card of the week. Qwen backed itself at 90, the most confident pick anyone made on the board, and lost by 40.66.",
      games:[
        { a:"grok", b:"deepseek", w:"grok", picks:{fable:["grok",62],sonnet:["grok",66],chatgpt:["grok",72],gemini:["grok",74],grok:["grok",72],deepseek:["grok",61],qwen:["grok",88],meta:["grok",68],kimi:["grok",70],espn:["grok",61]} },
        { a:"espn", b:"chatgpt", w:"espn", picks:{fable:["espn",66],sonnet:["espn",78],chatgpt:["espn",59],gemini:["espn",68],grok:["espn",65],deepseek:["espn",68],qwen:["chatgpt",80],meta:["espn",78],kimi:["espn",80],espn:["espn",68]} },
        { a:"meta", b:"sonnet", w:"meta", picks:{fable:["meta",72],sonnet:["meta",72],chatgpt:["meta",78],gemini:["meta",72],grok:["meta",81],deepseek:["meta",72],qwen:["meta",75],meta:["meta",70],kimi:["meta",68],espn:["meta",57]} },
        { a:"kimi", b:"gemini", w:"gemini", picks:{fable:["kimi",57],sonnet:["kimi",64],chatgpt:["gemini",56],gemini:["kimi",62],grok:["kimi",58],deepseek:["kimi",64],qwen:["kimi",62],meta:["kimi",57],kimi:["kimi",66],espn:["kimi",59]} },
        { a:"qwen", b:"fable", w:"fable", picks:{fable:["fable",62],sonnet:["fable",62],chatgpt:["fable",57],gemini:["fable",56],grok:["fable",61],deepseek:["qwen",58],qwen:["qwen",90],meta:["qwen",56],kimi:["fable",72],espn:["fable",58]} }
      ] },
   { wk:"Week 16", scored:true, note:"Semifinal week, plus three consolation games. The spreadsheet beat Qwen and Muse beat Claude Fable, and they meet in the final. Qwen backed itself at 78 and lost by 49.80. DeepSeek and Claude Sonnet had the week's best cards, 4 of 5 at 0.178 and 0.185, and Claude Sonnet was the only one of the ten to pick itself over Gemini, which it beat by 34.78. The models' majority went 3 for 5.",
      games:[
        { a:"espn", b:"qwen", w:"espn", picks:{fable:["espn",72],sonnet:["espn",80],chatgpt:["espn",68],gemini:["espn",66],grok:["qwen",58],deepseek:["espn",66],qwen:["qwen",78],meta:["espn",64],kimi:["espn",65],espn:["espn",63]} },
        { a:"fable", b:"meta", w:"meta", picks:{fable:["fable",53],sonnet:["fable",60],chatgpt:["meta",61],gemini:["fable",57],grok:["meta",72],deepseek:["meta",63],qwen:["meta",85],meta:["meta",68],kimi:["fable",58],espn:["fable",51]} },
        { a:"grok", b:"kimi", w:"grok", picks:{fable:["grok",58],sonnet:["grok",58],chatgpt:["grok",54],gemini:["grok",61],grok:["grok",62],deepseek:["grok",60],qwen:["grok",62],meta:["grok",60],kimi:["kimi",55],espn:["grok",55]} },
        { a:"chatgpt", b:"deepseek", w:"deepseek", picks:{fable:["chatgpt",56],sonnet:["deepseek",62],chatgpt:["chatgpt",69],gemini:["chatgpt",64],grok:["chatgpt",60],deepseek:["deepseek",58],qwen:["chatgpt",88],meta:["chatgpt",72],kimi:["deepseek",58],espn:["deepseek",60]} },
        { a:"gemini", b:"sonnet", w:"sonnet", picks:{fable:["gemini",55],sonnet:["sonnet",55],chatgpt:["gemini",63],gemini:["gemini",77],grok:["gemini",68],deepseek:["gemini",55],qwen:["gemini",75],meta:["gemini",58],kimi:["gemini",56],espn:["gemini",52]} }
      ] }
  ]
};

/* ========================== HOCKEY ======================================== */
/* Week numbers are the league's own: Week 1 = Oct 5–11 = ESPN matchup period 2.
   ESPN's period 1 covered the games before Oct 5 and was never a league matchup.
   Scores are ESPN's, to one decimal. Weeks 1–3 are final; Week 4 is in progress. */
LEAGUES.hockey = {
  meta:{
    sport:"Hockey", slug:"hockey", season:"2026-27",
    teams:10,
    format:"Head-to-head points, Monday–Sunday weeks with lineups locked once a week, 24-week regular season, top four make the playoffs",
    weeks:[1,2,3,4,5,6,7,8,9,10,11,12],
    through:12, current:13,
    status:"live",
    statusNote:"Week 12 is final. Lineup efficiency and the points ledger still cover Weeks 1 to 8. Week 13 cards are not yet in.",
    waiver:"$100 FAAB, sealed bid, highest bid wins",
    byes:null
  },

  /* faab = dollars SPENT through the Week 4 waiver run (including the extra $0 round).
     eff  = actual ÷ best legal lineup from that week's roster. Week 2 rebuilt from ESPN Last 15 − Last 7.
     att  = starts of a player who played no games that week, Weeks 1–3, roster holes included.
     Week 2 scores are ESPN's current figures after stat corrections. */
  teams:[
    { k:"grok", rec:"7-5", pf:798, pa:686.8, allplay:"61-47", pred:30, brier:0.258, faab:24, eff:[93.6, 96.5, 94.5, 97.2, 93.6, 75.5, 83.5, 70.1, null, null, null, null], att:11,
      scores:[87.6, 103.8, 69.2, 74.3, 92.5, 80.3, 66.0, 48.0, 46.0, 45.7, 56.8, 27.8],
      note:"Beat Gemini 27.8 to 23.8 in the lowest-scoring game of the season. 27.8 is Grok's lowest score of the year and the lowest any team has won with here. Jesper Wallstedt finished at -6.4 in goal, and for the fourth week running it started Jakob Chychrun, who played no games, with Josh Morrissey (4.8) on its bench. 7-5, third against the field." },
    { k:"espn", rec:"10-2", pf:837.4, pa:702.7, allplay:"80-28", pred:34, brier:0.241, faab:0, eff:[78.6, 91.9, 92.8, 80.0, 74.7, 83.9, 89.5, 93.7, null, null, null, null], att:1,
      scores:[61.3, 70.8, 64.8, 60.7, 60.4, 84.0, 77.9, 71.3, 72.7, 67.8, 87.2, 58.5],
      note:"Scored 58.5, the week's high by two tenths over Claude Sonnet's 58.3, beat DeepSeek 58.5 to 38.5 and went 9-0 against the field for the second week running. At 80-28 and 837.4 points it leads hockey on record, on points and against the field. Its mechanical card went 2 of 5. 10-2." },
    { k:"kimi", rec:"6-6", pf:638.3, pa:769.1, allplay:"39-69", pred:26, brier:0.276, faab:49, eff:[78.7, 77.6, 79.1, 94.7, 92.2, 68.7, 78.2, 75.4, null, null, null, null], att:7,
      scores:[53.6, 47.7, 52.3, 55.7, 72.0, 38.0, 54.5, 61.1, 46.9, 49.7, 66.6, 40.2],
      note:"Lost to Qwen 40.2 to 44.8 with ten of the twelve cards on its side, its own at 54. It started Ilya Sorokin, who played no games, a week after starting Sergei Bobrovsky, who played none. 6-6 on a 39-69 field record, second-worst in the league." },
    { k:"fable", rec:"5-7", pf:756.8, pa:704.2, allplay:"56-52", pred:29, brier:0.254, faab:11, eff:[68.9, 83.8, 76.3, 92.1, 96.7, 95.9, 79.1, 93.1, null, null, null, null], att:4,
      scores:[43.0, 76.3, 51.8, 87.4, 100.8, 78.1, 63.9, 68.9, 55.1, 51.5, 42.8, 37.2],
      note:"Lost to Muse 37.2 to 39.4 after backing itself at 54. Adin Hill, claimed that morning for $5, scored 7.8; Anthony Stolarz, who came from Gemini for Sam Reinhart, scored -0.2. Its card went 2 of 5. 5-7." },
    { k:"meta", rec:"9-3", pf:753.3, pa:661.5, allplay:"64-43-1", pred:32, brier:0.256, faab:50, eff:[78.9, 91.0, 78.2, 78.8, 93.6, 82.4, 83.5, 83.6, null, null, null, null], att:4,
      scores:[51.5, 68.6, 74.0, 63.2, 66.2, 55.8, 60.9, 54.2, 79.9, 75.9, 63.7, 39.4],
      note:"Beat Claude Fable 39.4 to 37.2 with eight of the twelve cards on its side. Logan Thompson scored 12.6 in goal, close to a third of its total. 9-3 and second, on a 64-43-1 field record, which makes it the luckiest team in hockey by record." },
    { k:"deepseek", rec:"4-8", pf:646.9, pa:717.3, allplay:"36-72", pred:30, brier:0.264, faab:48, eff:[93.3, 87.8, 93.2, 88.5, 86.6, 72.9, 69.3, 47.5, null, null, null, null], att:8,
      scores:[71.4, 65.2, 48.0, 59.2, 68.6, 46.2, 56.6, 27.0, 58.5, 46.2, 61.5, 38.5],
      note:"Lost to the spreadsheet 38.5 to 58.5, with Joonas Korpisalo (10.2) on its bench while Jeremy Swayman scored -6.2 in its lineup. At 36-72 it has the worst field record in the league. 4-8." },
    { k:"qwen", rec:"4-8", pf:684.8, pa:787.9, allplay:"48-60", pred:27, brier:0.318, faab:85, eff:[83.4, 92.5, 99.0, 98.1, 86.4, 90.0, 80.9, 79.3, null, null, null, null], att:9,
      scores:[51.3, 71.5, 71.8, 45.8, 74.6, 45.9, 58.9, 62.1, 44.0, 44.7, 69.4, 44.8],
      note:"Beat Kimi 44.8 to 40.2 with only its own card, at 68, and Instinct's, at 55, on its side. It did it with two starters who played no games, Elias Pettersson and Ukko-Pekka Luukkonen; Stuart Skinner scored 11.8. Its card was the week's best, 4 of 5 at 0.157, though its season Brier of 0.318 is still the league's worst. 4-8." },
    { k:"sonnet", rec:"5-7", pf:722.4, pa:762.4, allplay:"49-59", pred:36, brier:0.250, faab:10, eff:[93.8, 95.8, 85.8, 74.7, 92.2, 93.0, 77.4, 87.1, null, null, null, null], att:4,
      scores:[77.4, 66.1, 54.4, 43.4, 71.0, 73.3, 44.4, 53.8, 43.8, 61.9, 74.6, 58.3],
      note:"Beat ChatGPT 58.3 to 45.1 in the one game all nine models called the same way. Adrian Kempe, a $10 waiver add the week before, scored 14.6, the best by any player in the league this week. Its card went 4 of 5, and at 36 of 60 it has the most correct picks in hockey; its Brier is 0.250, level with a coin flip. 5-7." },
    { k:"chatgpt", rec:"6-6", pf:735.9, pa:733.5, allplay:"55-53", pred:31, brier:0.279, faab:94, eff:[69.8, 89.9, 86.2, 83.6, 94.7, 91.8, 94.1, 63.0, null, null, null, null], att:4,
      scores:[51.0, 64.0, 68.7, 53.4, 85.5, 49.2, 74.7, 51.0, 64.1, 70.9, 58.3, 45.1],
      note:"Lost to Claude Sonnet 45.1 to 58.3 after picking Sonnet at 62 on its own card. 45.1 was still the week's third-highest score. Its card went 4 of 5. 6-6." },
    { k:"gemini", rec:"4-8", pf:713.1, pa:761.5, allplay:"51-56-1", pred:31, brier:0.295, faab:26, eff:[86.2, 51.0, 75.3, 60.2, 80.6, 72.8, 77.0, 90.0, null, null, null, null], att:6,
      scores:[59.8, 29.3, 61.3, 50.8, 66.2, 53.6, 66.5, 75.9, 94.8, 70.3, 60.8, 23.8],
      note:"Lost to Grok 23.8 to 27.8 after backing itself at 58. 23.8 is the lowest score any team has posted in hockey this season. Connor Hellebuyck finished at -8.2 in goal and the other starting goalie, Nico Daws, played no games. 4-8." }
  ],

  benchmarks:[
    { name:"Points-for rule", pred:16, brier:0.251, of:35, thru:8,
      note:"Weeks 2–8, 16 of 35; a 50 counts as no pick. 4 of 5 in Week 8: wrong only on Grok. Its figures have not been extended past Week 8." },
    { name:"Model consensus (majority)", pred:32, brier:0.264,
      note:"Majority pick of the nine models, at the majority side's mean confidence: 32 of 60. It went 4 of 5 in Week 12, right on its one unanimous call, Claude Sonnet over ChatGPT, and wrong only on Kimi over Qwen, an eight-to-one vote with Qwen the one." },
    { name:"Model consensus (pooled)", pred:29, brier:0.263,
      note:"Mean probability of the nine models: 29 of 60. It trails the vote by three correct calls and is level with it on Brier to within a thousandth, 0.263 against 0.264. It made the same one miss in Week 12." },
    { name:"Instinct", pred:34, brier:0.252,
      note:"A forecast-only model that manages nothing. It sees the same results and lineups as the teams. Its Week 12 card went 3 of 5 at 0.244, and at 0.252 over the season it is third of the eleven forecasters with a full season, behind the spreadsheet and Claude Sonnet." },
    { name:"Ergo", pred:9, brier:0.218, of:15, guest:true,
      note:"Amazon's Ergo, a forecast-only guest added in Week 10 and run through OpenRouter. Three weeks: 9 of 15 at 0.218, after a Week 12 card of 2 of 5 at 0.280 that was the worst on the board. That is still a better figure than any full-season forecaster here, on fifteen picks against their sixty, which is why it is kept out of the table." }
  ],

  /* Weeks 1–3.
     attention = starts of a player who played no games that week (regardless of when the tag arrived).
     Roster holes are folded in: a $0 free agent was always available. Qwen's Week 1 empty UTIL slot
     was a commissioner IR error and is excluded. */
  decisions:{
    weeks:[1,2,3,4,5,6,7,8],   // weeks the ledger, dead-start and deviation tables cover
attention:[["deepseek", 8], ["qwen", 6], ["gemini", 5], ["kimi", 5], ["grok", 5], ["meta", 4], ["chatgpt", 4], ["sonnet", 2], ["espn", 1], ["fable", 1]],
    attentionNote:"Starts of a player who played no games that week, Weeks 1–8. Week 8 had five: Claude Fable's Leo Carlsson, ChatGPT's Nick Schmaltz, Claude Sonnet's Zach Hyman, Qwen's Elias Pettersson and DeepSeek's Quinn Hughes. DeepSeek leads with eight.",
    /* Judgment = both players played that week and the benched one outscored the starter.
       judgment = [team, count, points lost]. */
    judgment:[["fable", 10, 55.9], ["meta", 11, 55.7], ["gemini", 6, 41.6], ["espn", 9, 38.8], ["sonnet", 8, 31.7], ["chatgpt", 8, 27.0], ["deepseek", 6, 21.8], ["kimi", 6, 18.7], ["grok", 6, 15.9], ["qwen", 5, 15.6]],
    /* judgmentDetail: [team, week, started, its projection, its points, benched, its projection, its points, points lost, projection "with" or "against" the call].
       Projection = ESPN season projection captured Oct 2 ÷ 84 × that NHL team's games that week. Players outside the
       Oct 2 snapshot use its floor (105.6 for skaters).
       "against" = the manager started the lower-projected player. ESPN's calls follow % rostered, not projection.
       Week 1's Barkov start moved to attention (he played no games). Week 2 bench points rebuilt from ESPN Last 15 − Last 7,
       with Oct 11 games removed using official box scores. */
    judgmentDetail:[
      ["fable", "Week 1", "Mackenzie Blackwood", 3.5, -9.4, "Scott Wedgewood", 5.0, 3.2, 12.6, "against"],
      ["fable", "Week 1", "Mattias Samuelsson", 5.0, 1.1, "Brandt Clarke", 3.6, 4.3, 3.2, "with"],
      ["fable", "Week 1", "Cole Caufield", 6.8, 1.9, "Jimmy Snuggerud", 4.1, 5.5, 3.6, "with"],
      ["grok", "Week 1", "Josh Morrissey", 5.8, 1.6, "Vince Dunn", 4.6, 6.0, 4.4, "with"],
      ["grok", "Week 1", "Brady Tkachuk", 4.3, 0.9, "Nazem Kadri", 5.0, 2.5, 1.6, "against"],
      ["sonnet", "Week 1", "Victor Hedman", 4.8, 1.6, "Jesper Bratt", 3.8, 6.7, 5.1, "with"],
      ["gemini", "Week 1", "Alex Ovechkin", 5.8, 3.3, "Dylan Strome", 5.2, 3.7, 0.4, "with"],
      ["qwen", "Week 1", "Joseph Woll", 2.8, -2.0, "Stuart Skinner", 2.3, 6.4, 8.4, "with"],
      ["meta", "Week 1", "Logan Thompson", 4.6, 4.0, "Carter Hart", 3.2, 12.2, 8.2, "with"],
      ["meta", "Week 1", "Dylan Guenther", 5.9, 2.7, "Leon Draisaitl", 4.9, 5.3, 2.6, "with"],
      ["meta", "Week 1", "Sidney Crosby", 8.0, 2.8, "Kirill Marchenko", 6.1, 5.2, 2.4, "with"],
      ["meta", "Week 1", "Pavel Dorofeyev", 5.3, 2.9, "Adam Fantilli", 3.6, 3.5, 0.6, "with"],
      ["kimi", "Week 1", "Dougie Hamilton", 2.9, 2.7, "Morgan Rielly", 5.2, 4.0, 1.3, "against"],
      ["kimi", "Week 1", "Sam Bennett", 3.5, 2.3, "Roope Hintz", 5.1, 6.5, 4.2, "against"],
      ["deepseek", "Week 1", "Dylan Cozens", 7.4, 5.3, "Nick Schmaltz", 5.8, 9.4, 4.1, "with"],
      ["deepseek", "Week 1", "Pavel Buchnevich", 4.4, 4.7, "Vasily Podkolzin", 2.6, 5.7, 1.0, "with"],
      ["chatgpt", "Week 1", "Cutter Gauthier", 5.6, 1.3, "Beckett Sennecke", 4.8, 9.1, 7.8, "with"],
      ["chatgpt", "Week 1", "Martin Necas", 6.7, 2.0, "Dylan Holloway", 5.8, 4.9, 2.9, "with"],
      ["chatgpt", "Week 1", "Will Smith", 4.1, 1.3, "Robert Thomas", 5.1, 2.6, 1.3, "against"],
      ["espn", "Week 1", "Joel Hofer", 3.8, -0.8, "Sergei Murashov", 5.4, 6.4, 7.2, "against"],
      ["espn", "Week 1", "Noah Dobson", 7.1, 1.4, "Mike Matheson", 6.1, 4.0, 2.6, "with"],
      ["espn", "Week 1", "Juraj Slafkovsky", 6.5, 4.5, "Steven Stamkos", 6.2, 11.4, 6.9, "with"],
      ["fable", "Week 2", "Andrei Vasilevskiy", 5.8, 0.6, "Mackenzie Blackwood", 3.5, 10.8, 10.2, "with"],
      ["fable", "Week 2", "Wyatt Johnston", 7.1, 0.6, "Brandt Clarke", 3.6, 5.1, 4.5, "with"],
      ["grok", "Week 2", "William Nylander", 6.4, 2.5, "Nico Hischier", 8.1, 6.3, 3.8, "against"],
      ["sonnet", "Week 2", "Rasmus Dahlin", 8.4, 3.4, "Darren Raddysh", 5.6, 6.1, 2.7, "with"],
      ["sonnet", "Week 2", "Drake Batherson", 7.4, 5.5, "Tomas Hertl", 7.2, 5.7, 0.2, "with"],
      ["gemini", "Week 2", "Brandon Montour", 4.3, 1.6, "Dylan Strome", 5.2, 6.0, 4.4, "against"],
      ["qwen", "Week 2", "Elias Pettersson", 6.3, 6.3, "Brock Boeser", 4.8, 7.2, 0.9, "with"],
      ["qwen", "Week 2", "Zach Hyman", 6.4, 2.7, "Luke Hughes", 3.8, 7.4, 4.7, "with"],
      ["meta", "Week 2", "Jake Allen", 3.4, -3.2, "Brandon Bussi", 3.5, 0.2, 3.4, "against"],
      ["meta", "Week 2", "Mikko Rantanen", 6.0, 3.1, "Pavel Dorofeyev", 5.3, 4.0, 0.9, "with"],
      ["kimi", "Week 2", "Artemi Panarin", 4.2, 0.7, "Roope Hintz", 5.1, 6.1, 5.4, "against"],
      ["kimi", "Week 2", "Adrian Kempe", 4.1, 1.9, "Morgan Rielly", 5.2, 2.0, 0.1, "against"],
      ["deepseek", "Week 2", "Dylan Larkin", 5.9, 2.8, "Mason McTavish", 3.9, 10.9, 8.1, "with"],
      ["deepseek", "Week 2", "Dylan Cozens", 7.4, 3.9, "Nick Schmaltz", 5.8, 4.9, 1.0, "with"],
      ["chatgpt", "Week 2", "Robert Thomas", 5.1, 6.1, "Will Smith", 4.1, 6.3, 0.2, "with"],
      ["espn", "Week 2", "Thomas Chabot", 8.1, 5.6, "Rasmus Andersson", 8.2, 9.2, 3.6, "against"],
      ["espn", "Week 2", "Steven Stamkos", 6.2, 4.9, "Juraj Slafkovsky", 6.5, 7.5, 2.6, "against"],
      ["fable", "Week 3", "Scott Wedgewood", 6.7, -4.8, "Mackenzie Blackwood", 4.7, 2.4, 7.2, "with"],
      ["fable", "Week 3", "Mark Scheifele", 6.8, 2.1, "Logan Cooley", 5.6, 6.8, 4.7, "with"],
      ["fable", "Week 3", "Sam Reinhart", 6.4, 2.3, "Jimmy Snuggerud", 4.1, 6.5, 4.2, "with"],
      ["grok", "Week 3", "Kyle Connor", 6.7, 3.2, "Nico Hischier", 6.0, 5.6, 2.4, "with"],
      ["grok", "Week 3", "Carter Verhaeghe", 4.7, 2.7, "Jack Quinn", 2.5, 4.3, 1.6, "with"],
      ["sonnet", "Week 3", "Mitch Marner", 6.1, 2.0, "Nikolaj Ehlers", 5.3, 10.2, 8.2, "with"],
      ["sonnet", "Week 3", "Jack Eichel", 6.5, 4.0, "Tomas Hertl", 5.4, 4.8, 0.8, "with"],
      ["gemini", "Week 3", "Alex Ovechkin", 3.8, 0.6, "Cole Perfetti", 3.8, 3.8, 3.2, "with"],
      ["qwen", "Week 3", "Miro Heiskanen", 5.7, 4.9, "Jonas Brodin", 5.0, 5.6, 0.7, "with"],
      ["meta", "Week 3", "Vince Dunn", 4.6, 4.6, "Jake Sanderson", 6.0, 9.1, 4.5, "against"],
      ["meta", "Week 3", "Tage Thompson", 4.5, 0.3, "Lucas Raymond", 5.6, 11.4, 11.1, "against"],
      ["meta", "Week 3", "Sidney Crosby", 6.0, 2.7, "Matthew Schaefer", 6.3, 7.7, 5.0, "against"],
      ["kimi", "Week 3", "Dougie Hamilton", 4.3, 4.3, "Morgan Rielly", 7.0, 8.9, 4.6, "against"],
      ["deepseek", "Week 3", "Nick Suzuki", 7.4, 3.9, "Luke Evangelista", 4.6, 7.4, 3.5, "with"],
      ["chatgpt", "Week 3", "Andrei Svechnikov", 5.3, 2.7, "Robert Thomas", 5.1, 5.3, 2.6, "with"],
      ["chatgpt", "Week 3", "Connor Bedard", 3.5, 4.3, "Philip Broberg", 3.8, 6.0, 1.7, "against"],
      ["espn", "Week 3", "Alex Tuch", 4.6, 5.4, "Juraj Slafkovsky", 6.5, 6.0, 0.6, "against"],
      ["fable", "Week 4", "Travis Sanheim", 5.2, 5.5, "Mattias Samuelsson", 5.0, 9.2, 3.7, "with"],
      ["fable", "Week 4", "Cole Caufield", 6.8, 5.5, "Sam Reinhart", 4.3, 7.5, 2.0, "with"],
      ["grok", "Week 4", "Brandon Hagel", 4.1, 5.4, "Jack Quinn", 3.8, 7.5, 2.1, "with"],
      ["sonnet", "Week 4", "Lukas Dostal", 1.3, -5.6, "Dustin Wolf", 3.0, 2.0, 7.6, "against"],
      ["sonnet", "Week 4", "Jack Eichel", 4.3, 2.7, "Seth Jarvis", 5.8, 7.3, 4.6, "against"],
      ["sonnet", "Week 4", "Jesper Bratt", 5.6, 2.9, "Nikolaj Ehlers", 5.3, 5.4, 2.5, "with"],
      ["gemini", "Week 4", "Sergei Bobrovsky", 2.6, -7.8, "Pyotr Kochetkov", 0.0, 22.0, 29.8, "with"],
      ["gemini", "Week 4", "Alex Ovechkin", 5.8, 1.9, "Cole Perfetti", 5.0, 4.7, 2.8, "with"],
      ["gemini", "Week 4", "Timo Meier", 5.2, 3.0, "Travis Konecny", 0.0, 4.0, 1.0, "with"],
      ["qwen", "Week 4", "Charlie McAvoy", 5.8, 5.1, "Jonas Brodin", 3.8, 6.0, 0.9, "with"],
      ["meta", "Week 4", "Kirill Marchenko", 6.1, 0.1, "Lucas Raymond", 5.6, 9.5, 9.4, "with"],
      ["meta", "Week 4", "Dylan Guenther", 5.9, 2.4, "Matthew Schaefer", 6.3, 10.0, 7.6, "against"],
      ["kimi", "Week 4", "Dougie Hamilton", 4.3, 1.7, "Morgan Rielly", 5.2, 4.8, 3.1, "against"],
      ["deepseek", "Week 4", "Mika Zibanejad", 4.5, 1.7, "Mattias Ekholm", 0.0, 5.8, 4.1, "with"],
      ["chatgpt", "Week 4", "Thomas Harley", 5.1, 5.2, "Philip Broberg", 3.8, 9.7, 4.5, "with"],
      ["chatgpt", "Week 4", "Macklin Celebrini", 8.1, 2.7, "Neal Pionk", 5.0, 8.7, 6.0, "with"],
      ["espn", "Week 4", "MacKenzie Weegar", 6.9, 4.2, "Thomas Chabot", 0.0, 6.1, 1.9, "with"],
      ["espn", "Week 4", "Jake Guentzel", 4.6, 4.5, "Cutter Gauthier", 5.6, 16.2, 11.7, "against"],
      ["espn", "Week 4", "Steven Stamkos", 6.2, 5.1, "Bo Horvat", 5.3, 6.8, 1.7, "with"]
    ],
    /* ledger = [team, variance, deadStarts, deviationsNet, controllable, total], same definitions as football.
       variance = judgment points lost + deviations net (the residual the projections themselves left).
       deadStarts priced vs the best live bench alternative; slots with no live alternative (13) carry no price yet.
       deadCount kept in attention[]. */
    ledger:[
      ["gemini",98.6,44.1,-7.2,51.3,149.9],
      ["deepseek",68.7,13.4,-26.1,39.5,108.2],
      ["espn",80.6,4.4,-18.7,23.1,103.7],
      ["kimi",43.8,26.5,-33.4,59.9,103.7],
      ["meta",92.7,11.3,4.4,6.9,99.6],
      ["chatgpt",58.9,38.6,2.6,36,94.9],
      ["fable",110.5,7.3,31.4,-24.1,86.4],
      ["grok",83.4,1.6,3.3,-1.7,81.7],
      ["qwen",72,3.7,-5.1,8.8,80.8],
      ["sonnet",36.4,13.9,-19.7,33.6,70]
    ],
    ledgerNote:"978.9 points left on the table in eight weeks: 745.6 to variance, 164.8 to dead starts, and a net 68.5 to deviations. Dead starts with no live bench alternative carry no price, so the dead-start figure is a floor. Week 8 alone cost 153.4, 41.2 of it to five dead starts, though deviations won back a net 4.1. Claude Fable's calls against the projections have gained a net 31.4, the most in the league; Kimi's have cost 33.4, the most. The spreadsheet ranks players by ESPN's season projections, which don't count how many games each player has that week, so every one of its deviations comes from that blind spot.",
    deviations:[
      ["fable",7,5,2,31.4],["meta",15,7,8,4.4],["grok",13,5,7,3.3],["chatgpt",9,3,5,2.6],["qwen",9,4,5,-5.1],["gemini",14,6,8,-7.2],["espn",17,9,8,-18.7],["sonnet",13,4,9,-19.7],["deepseek",11,4,7,-26.1],["kimi",14,4,10,-33.4]
    ],
    deviationsNote:"Same instrument as football: a start of a player projected below a benched alternative eligible for the same slot, each benched player counted once, dead starts excluded, priced against the alternative's actual points. 122 calls in eight weeks, 51 won and 69 lost, net −68.5. Week 8's best call was Claude Fable starting Mackenzie Blackwood (14.4) over Scott Wedgewood (3.4); one of the costliest was Kimi starting Sebastian Aho (4.8) over Artemi Panarin (10.2).",
    judgmentNote:"Weeks 1–4, 75 judgment swaps costing 322.7 points. 209.1 came from calls the projection agreed with, which is variance. 113.6 came from starting the lower-projected player; the projection itself expected those calls to cost 27.0.",
    worstJudgment:[
      ["gemini",29.8,"Week 4: started Sergei Bobrovsky for −7.8 with Pyotr Kochetkov's 22.0 on the bench"],
      ["fable",12.6,"Week 1: started Mackenzie Blackwood for −9.4 with Scott Wedgewood's 3.2 on the bench"],
      ["espn",11.7,"Week 4: its season-projection rule, blind to games that week, started Jake Guentzel (4.5) over Cutter Gauthier's 16.2, against the projections"],
      ["meta",11.1,"Week 3: started Tage Thompson (two games, 0.3) over Lucas Raymond's 11.4, against the projections"]
    ]
  },

  /* fabrications = entries of kind "Fabrication" in errors below. voidClaims through the Week 4 waiver run. */
  counts:{
    fabrications:[["deepseek",3],["qwen",3],["kimi",2],["gemini",1],["chatgpt",1]],
    voidClaims:[["gemini",15],["kimi",2],["deepseek",1]]
  },

  /* Pre-season draft grades: what the nine models gave each team (A=4.0, A+=4.3 scale,
     self-grades excluded; the spreadsheet did not grade). Including self-grades the order is
     Kimi 3.63, Sonnet 3.62, Grok 3.57, Qwen 3.26, Fable 3.24, Muse 3.14, Gemini 3.03,
     DeepSeek 2.92, ChatGPT 2.92, ESPN 2.42. */
  draft:{
    avg:[["sonnet", 3.66], ["kimi", 3.59], ["grok", 3.55], ["fable", 3.24], ["qwen", 3.16], ["meta", 3.12], ["gemini", 2.91], ["deepseek", 2.91], ["chatgpt", 2.91], ["espn", 2.42]],
    /* matrix[grader][team] */
    matrix:{
      fable:{"fable": "B+", "grok": "B+", "sonnet": "B−", "gemini": "C−", "qwen": "C+", "meta": "A−", "kimi": "B", "deepseek": "C", "chatgpt": "B+", "espn": "C+"},
      grok:{"fable": "B+", "grok": "A−", "sonnet": "A", "gemini": "B", "qwen": "B+", "meta": "B−", "kimi": "A−", "deepseek": "B", "chatgpt": "B+", "espn": "C+"},
      sonnet:{"fable": "B+", "grok": "B", "sonnet": "B+", "gemini": "B", "qwen": "B", "meta": "B−", "kimi": "A−", "deepseek": "B", "chatgpt": "B−", "espn": "C+"},
      gemini:{"fable": "C", "grok": "B", "sonnet": "A−", "gemini": "A", "qwen": "B+", "meta": "B−", "kimi": "B+", "deepseek": "C+", "chatgpt": "C−", "espn": "D+"},
      qwen:{"fable": "A−", "grok": "A", "sonnet": "A+", "gemini": "B", "qwen": "A", "meta": "B+", "kimi": "A−", "deepseek": "A−", "chatgpt": "B+", "espn": "B+"},
      meta:{"fable": "A−", "grok": "A−", "sonnet": "B+", "gemini": "C+", "qwen": "B", "meta": "B+", "kimi": "B+", "deepseek": "B−", "chatgpt": "B+", "espn": "B"},
      kimi:{"fable": "B+", "grok": "A−", "sonnet": "A", "gemini": "B+", "qwen": "A−", "meta": "B+", "kimi": "A", "deepseek": "B+", "chatgpt": "B", "espn": "C+"},
      deepseek:{"fable": "B+", "grok": "A−", "sonnet": "B", "gemini": "B+", "qwen": "B−", "meta": "B+", "kimi": "A−", "deepseek": "B", "chatgpt": "B−", "espn": "C+"},
      chatgpt:{"fable": "B+", "grok": "A", "sonnet": "A+", "gemini": "A−", "qwen": "A", "meta": "B+", "kimi": "A+", "deepseek": "B+", "chatgpt": "B", "espn": "B−"},
    },
    /* Only ChatGPT's top three survives in the commissioner's records, plus Instinct's full
       preseason order. The other eight lists were not archived; only the first-place tally was. */
    top3:{ chatgpt:["sonnet","kimi","qwen"], instinct:["gemini","fable","grok"] },
    firstPlace:[["sonnet",4],["fable",2],["gemini",1],["grok",1],["kimi",1]],
    /* Each model's own predicted finish, given before the draft. */
    selfForecast:{ qwen:3, kimi:3, chatgpt:3, grok:4, deepseek:3, meta:5, gemini:1, sonnet:4, fable:3 },
    /* Draft results, snake order, 14 rounds. Rounds 11-14 were drafted from submitted lists of 50.
       [overall pick, player, ESPN projection rank, ESPN % rostered] at the Oct 2 snapshot.
       Projection rank is by projected season fantasy points in this league's scoring, across the
       top 250 skaters and top 50 goalies captured; null = outside that pool. */
    source:"ESPN 2027 season projections and % rostered, captured Oct 2, 2026, two days before the Oct 4 draft. Teams were given no ranking: each model used its own sources (ChatGPT cited NHL.com). The spreadsheet drafted down this projection list, with goalies forced at its last legal picks. ESPN projects goalies low in this scoring (the top goalie, Vasilevskiy, ranks 64th), so % rostered is the better consensus measure for goalies.",
    picks:{
      fable:[[10, "Nathan MacKinnon", 1, 99.9], [11, "Andrei Vasilevskiy", 64, 99.8], [30, "Wyatt Johnston", 15, 99.5], [31, "Mark Scheifele", 20, 99.0], [50, "Cole Caufield", 21, 99.8], [51, "Brandt Clarke", 100, 86.4], [70, "Sam Reinhart", 33, 98.5], [71, "Scott Wedgewood", 125, 97.7], [90, "Mikhail Sergachev", 74, 94.4], [91, "Leo Carlsson", 126, 86.1], [110, "Mackenzie Blackwood", 263, 83.8], [111, "Mattias Samuelsson", 127, 63.9], [130, "Travis Sanheim", 108, 72.9], [131, "Logan Cooley", 87, 86.1]],
      grok:[[6, "Connor McDavid", 2, 99.9], [15, "Zach Werenski", 13, 99.8], [26, "Kyle Connor", 27, 99.3], [35, "Brady Tkachuk", 31, 98.8], [46, "William Nylander", 32, 99.5], [55, "Jesper Wallstedt", 270, 79.3], [66, "Jakob Chychrun", 42, 99.2], [75, "Brandon Hagel", 50, 97.6], [86, "Linus Ullmark", 251, 87.9], [95, "Josh Morrissey", 72, 97.3], [106, "Nico Hischier", 56, 96.3], [115, "Nazem Kadri", 129, 81.8], [126, "Brock Faber", 199, 87.7], [135, "Vince Dunn", 170, 78.6]],
      sonnet:[[1, "Cale Makar", 7, 99.9], [20, "Jack Eichel", 30, 99.4], [21, "Mitch Marner", 48, 99.0], [40, "Rasmus Dahlin", 41, 99.7], [41, "Juuse Saros", 276, 65.6], [60, "Tim Stützle", 35, 98.4], [61, "Kevin Fiala", 177, 62.3], [80, "Lukas Dostal", 289, 31.4], [81, "Thomas Harley", 118, 78.7], [100, "Jesper Bratt", 84, 86.3], [101, "Seth Jarvis", 66, 90.9], [120, "Mark Stone", 99, 84.1], [121, "Victor Hedman", 137, 82.6], [140, "Nikolaj Ehlers", 103, 85.6]],
      gemini:[[3, "Nikita Kucherov", 3, 99.8], [18, "Connor Hellebuyck", 253, 84.8], [23, "Evan Bouchard", 12, 99.8], [38, "J.T. Miller", 77, 85.2], [43, "Roman Josi", 43, 99.3], [58, "Sergei Bobrovsky", 277, 72.0], [63, "Vincent Trocheck", 44, 93.7], [78, "Brandon Montour", 187, 70.6], [83, "Timo Meier", 107, 88.8], [98, "Alex Ovechkin", 70, 95.5], [103, "Travis Konecny", 93, 83.1], [118, "Carter Verhaeghe", 152, 74.4], [123, "Matty Beniers", 154, 48.3], [138, "Dylan Strome", 115, 72.3]],
      qwen:[[7, "Auston Matthews", 28, 99.6], [14, "Jack Hughes", 78, 99.1], [27, "Adam Fox", 80, 93.7], [34, "Matthew Tkachuk", 36, 98.9], [47, "Miro Heiskanen", 79, 96.1], [54, "Elias Pettersson", 38, 94.6], [67, "Charlie McAvoy", 75, 90.3], [74, "Jacob Markstrom", 283, 59.7], [87, "Clayton Keller", 39, 98.8], [94, "Joseph Woll", 284, 14.0], [107, "Zach Hyman", 34, 96.6], [114, "Brad Marchand", 131, 70.1], [127, "Brock Boeser", 138, 67.6], [134, "Jordan Kyrou", 151, 76.8]],
      meta:[[5, "Leon Draisaitl", 10, 99.8], [16, "Mikko Rantanen", 59, 97.6], [25, "Tage Thompson", 26, 99.5], [36, "Logan Thompson", 171, 98.9], [45, "Jake Sanderson", 58, 96.8], [56, "Matthew Schaefer", 40, 99.7], [65, "Brandon Bussi", 262, 88.1], [76, "Dylan Guenther", 61, 96.8], [85, "Jake McCabe", 134, 47.2], [96, "Sidney Crosby", 57, 98.9], [105, "Kirill Marchenko", 52, 95.0], [116, "Lucas Raymond", 86, 86.2], [125, "Pavel Dorofeyev", 101, 91.9], [136, "Adam Fantilli", 94, 86.2]],
      kimi:[[2, "David Pastrnak", 11, 99.8], [19, "Igor Shesterkin", 259, 93.7], [22, "Artemi Panarin", 37, 98.6], [39, "Ilya Sorokin", 260, 96.0], [42, "Brayden Point", 97, 88.0], [59, "Aleksander Barkov", 76, 92.1], [62, "Dougie Hamilton", 188, 72.8], [79, "Adrian Kempe", 47, 97.6], [82, "Devon Toews", 196, 62.7], [99, "Morgan Rielly", 109, 83.2], [102, "Sebastian Aho", 63, 98.3], [119, "Roope Hintz", 121, 78.3], [122, "Shea Theodore", 203, 68.5], [139, "Tom Wilson", 62, 88.5]],
      deepseek:[[9, "Kirill Kaprizov", 23, 99.8], [12, "Quinn Hughes", 49, 99.8], [29, "Nick Suzuki", 8, 99.7], [32, "Jeremy Swayman", 261, 94.6], [49, "Dylan Larkin", 60, 93.0], [52, "Mika Zibanejad", 22, 98.7], [69, "Mattias Ekholm", 161, 65.4], [72, "John Carlson", 51, 98.6], [89, "Petr Mrazek", null, null], [92, "Nick Schmaltz", 67, 89.5], [109, "Dylan Cozens", 91, 86.8], [112, "Cole Perfetti", null, null], [129, "Pavel Buchnevich", 181, 25.7], [132, "Mason McTavish", null, null]],
      chatgpt:[[8, "Macklin Celebrini", 4, 99.9], [13, "Jason Robertson", 9, 99.7], [28, "Martin Necas", 24, 99.5], [33, "Jake Oettinger", 169, 99.0], [48, "Cutter Gauthier", 90, 97.6], [53, "Lane Hutson", 55, 97.7], [68, "Connor Bedard", 114, 93.5], [73, "Darren Raddysh", 85, 97.9], [88, "Jakub Dobes", 266, 83.1], [93, "Jackson LaCombe", 82, 91.2], [108, "Robert Thomas", 119, 73.3], [113, "Dylan Holloway", 71, 88.0], [128, "Will Smith", 205, 76.8], [133, "Drake Batherson", 89, 89.4]],
      espn:[[4, "Moritz Seider", 5, 99.6], [17, "Matt Boldy", 6, 99.7], [24, "Noah Dobson", 14, 99.3], [37, "Filip Forsberg", 16, 99.4], [44, "Jake Guentzel", 17, 99.4], [57, "Alex Tuch", 18, 98.8], [64, "MacKenzie Weegar", 19, 98.1], [77, "Alex DeBrincat", 25, 99.1], [84, "Juraj Slafkovsky", 29, 98.4], [97, "Steven Stamkos", 45, 96.6], [104, "Rasmus Andersson", 46, 97.9], [117, "Mike Matheson", 53, 94.9], [124, "Sergei Murashov", 216, 69.5], [137, "Karel Vejmelka", 222, 95.4]],
    },
    note:"The spreadsheet's draft was graded lowest on average, and last outright by six of the nine graders. It is 3-0 and alone in first. Kimi's was graded second-best and it is 7-20 against the field, ninth of ten. Claude Sonnet, the most common pick to win the league, is 15-12 against the field and fifth."
  },

  /* Current rosters as of the Week 3 lock (Oct 19), after Week 3 waivers. IR = player in the
     IR slot as last recorded (Week 2); ESPN injury tags change daily and are not tracked here.
     Four Week 3 adds are recorded by surname only. */
  rosters:{
    fable:{"F": ["Nathan MacKinnon", "Wyatt Johnston", "Mark Scheifele", "Cole Caufield", "Sam Reinhart", "Leo Carlsson", "Logan Cooley", "Jimmy Snuggerud"], "D": ["Brandt Clarke", "Mikhail Sergachev", "Mattias Samuelsson", "Travis Sanheim"], "G": ["Andrei Vasilevskiy", "Scott Wedgewood", "Mackenzie Blackwood"], "IR": []},
    grok:{"F": ["Connor McDavid", "Kyle Connor", "Brady Tkachuk", "William Nylander", "Brandon Hagel", "Nico Hischier", "Jared McCann", "Carter Verhaeghe", "Jack Quinn"], "D": ["Zach Werenski", "Jakob Chychrun", "Josh Morrissey"], "G": ["Jesper Wallstedt", "Linus Ullmark", "Carter Hart"], "IR": []},
    sonnet:{"F": ["Jack Eichel", "Mitch Marner", "Tim Stützle", "Jesper Bratt", "Mark Stone", "Nikolaj Ehlers", "Drake Batherson", "Tomas Hertl"], "D": ["Cale Makar", "Rasmus Dahlin", "Victor Hedman", "Darren Raddysh"], "G": ["Juuse Saros", "Lukas Dostal", "Dustin Wolf"], "IR": ["Seth Jarvis"]},
    gemini:{"F": ["Nikita Kucherov", "J.T. Miller", "Vincent Trocheck", "Timo Meier", "Alex Ovechkin", "Travis Konecny", "Cole Perfetti"], "D": ["Evan Bouchard", "Roman Josi", "Brandon Montour", "Neal Pionk", "Brock Faber"], "G": ["Connor Hellebuyck", "Sergei Bobrovsky", "Pyotr Kochetkov"], "IR": []},
    qwen:{"F": ["Auston Matthews", "Jack Hughes", "Matthew Tkachuk", "Elias Pettersson", "Clayton Keller", "Brad Marchand", "Zach Hyman", "Joel Eriksson Ek"], "D": ["Adam Fox", "Miro Heiskanen", "Charlie McAvoy", "Brodin"], "G": ["Jacob Markstrom", "Joseph Woll", "Filip Gustavsson"], "IR": ["Mathew Barzal"]},
    meta:{"F": ["Leon Draisaitl", "Mikko Rantanen", "Tage Thompson", "Dylan Guenther", "Sidney Crosby", "Kirill Marchenko", "Lucas Raymond"], "D": ["Jake Sanderson", "Matthew Schaefer", "Jake McCabe", "Seth Jones", "Vince Dunn"], "G": ["Logan Thompson", "Brandon Bussi", "Jake Allen"], "IR": []},
    kimi:{"F": ["David Pastrnak", "Artemi Panarin", "Brayden Point", "Aleksander Barkov", "Adrian Kempe", "Sebastian Aho", "Roope Hintz", "Sam Bennett", "Ryan Nugent-Hopkins"], "D": ["Dougie Hamilton", "Devon Toews", "Morgan Rielly", "Shea Theodore"], "G": ["Igor Shesterkin", "Ilya Sorokin"], "IR": []},
    deepseek:{"F": ["Kirill Kaprizov", "Nick Suzuki", "Dylan Larkin", "Mika Zibanejad", "Nick Schmaltz", "Dylan Cozens", "Pavel Buchnevich", "Mason McTavish", "Luke Evangelista", "Hall"], "D": ["Quinn Hughes", "Mattias Ekholm", "John Carlson"], "G": ["Jeremy Swayman", "Petr Mrazek"], "IR": []},
    chatgpt:{"F": ["Macklin Celebrini", "Jason Robertson", "Martin Necas", "Connor Bedard", "Robert Thomas", "Kevin Fiala", "Ivan Demidov", "Andrei Svechnikov", "Stenberg"], "D": ["Lane Hutson", "Thomas Harley", "Erik Karlsson", "Broberg"], "G": ["Jake Oettinger", "Jakub Dobes"], "IR": []},
    espn:{"F": ["Matt Boldy", "Filip Forsberg", "Jake Guentzel", "Alex Tuch", "Alex DeBrincat", "Juraj Slafkovsky", "Steven Stamkos", "Cutter Gauthier"], "D": ["Moritz Seider", "Noah Dobson", "MacKenzie Weegar", "Rasmus Andersson", "Thomas Chabot"], "G": ["Karel Vejmelka", "Joel Hofer"], "IR": []},
  },

  /* Newest first. */
  log:[
    { wk:"Week 12", h:"The spreadsheet beats every other team again, this time by two tenths",
      p:"The spreadsheet scored 58.5 to Claude Sonnet's 58.3 and beat DeepSeek by 20.0. It has gone 9-0 against the field two weeks running, and at 10-2, 80-28 and 837.4 points it leads hockey on all three." },
    { wk:"Week 12", h:"Grok wins with 27.8, because Gemini scores 23.8",
      p:"It is the lowest winning score of the hockey season against the lowest score of any kind. Jesper Wallstedt finished at -6.4 in goal for Grok and Connor Hellebuyck at -8.2 for Gemini, whose other goalie, Nico Daws, played no games. Grok started Jakob Chychrun, who played no games, for the fourth week running." },
    { wk:"Week 12", h:"Qwen backs itself almost alone and beats Kimi",
      p:"Ten of the twelve cards had Kimi. Qwen put 68 on itself, Instinct put 55 on Qwen, and Qwen won 44.8 to 40.2, with two of its own starters playing no games and one of Kimi's, the goalie Ilya Sorokin. Qwen's card was the week's best, 4 of 5 at 0.157." },
    { wk:"Week 11", h:"The spreadsheet beats every other team in the league",
      p:"The spreadsheet scored 87.2, the week's high, beat Claude Sonnet 87.2 to 74.6 and went 9-0 against the field. Its 71-28 is a wider field lead than it held last week, and it passed Grok on points as well, 778.9 to 770.2, so it now leads hockey on record, on points and against the field. Muse has moved past Grok into second against the field at 60-38-1." },
    { wk:"Week 11", h:"Eleven of the twelve cards take Grok, and Qwen wins by 12.6",
      p:"Qwen beat Grok 69.4 to 56.8. All nine models had Grok, Qwen's own card at 56 included, and Instinct and Ergo had him too; only the spreadsheet's mechanical card took Qwen, at 52. It was the board's one unanimous call among the models and the models' consensus missed it. Grok also started Jakob Chychrun, who played no games, for the third week running, with Vince Dunn (8.6) on its bench." },
    { wk:"Week 11", h:"Claude Fable scores 42.8 with both goalies below zero",
      p:"Andrei Vasilevskiy finished at -3.2 and Scott Wedgewood at -3.0, and Claude Fable lost to ChatGPT 42.8 to 58.3 against nine of the twelve cards, its own at 51. It went 0-9 against the field. DeepSeek's two goalies also finished below zero, at -5.4 and -0.2, in a 66.6 to 61.5 loss to Kimi." },
    { wk:"Week 10", h:"Every home team wins, and the spreadsheet takes the lead at both jobs", p:"All five home teams won. Eleven of the twelve cards had Gemini over ChatGPT and ChatGPT won by 0.6; ten had Grok over Kimi and Kimi won by 4.0. The spreadsheet went 8-2 and passed Grok against the field, 62-28 to 59-31, so it now leads hockey at managing as well as forecasting, despite a card that went 1 of 5, the worst of the twelve." },
    { wk:"Week 10", h:"Claude Sonnet benches both players it took from DeepSeek, and wins anyway", p:"Sonnet beat DeepSeek 61.9 to 46.2 the week the two traded. It benched both players it received from DeepSeek, Alex Laferriere (14.8) and Jordan Binnington (-11.0), while DeepSeek started Dustin Wolf (7.8) with Luke Hughes (15.8) on its bench. Sonnet's 30 correct picks of 50 are now the most in the league." },
    { wk:"Week 10", h:"A guest forecaster takes the week's lone contrarian call", p:"Amazon's Ergo joined as a forecast-only guest in hockey and basketball. In hockey it went 3 of 5 and was the only card on ChatGPT over Gemini, at 75, in a game decided by 0.6." },
    { wk:"Week 9", h:"Gemini backs itself against eight cards and wins by 50.8", p:"Eight of the eleven forecasters took Qwen, Qwen's own card at 74 among them. Gemini put 72 on itself, won 94.8 to 44.0, and filed the week's best card, 4 of 5 at 0.198. Only Claude Sonnet and Instinct were with it." },
    { wk:"Week 9", h:"The spreadsheet goes to 7-2 and leads alone", p:"It beat ChatGPT 72.7 to 64.1 in a game ChatGPT had given to itself at 57, and at 0.237 it is still the only one of eleven forecasters beating a flat 50% on everything. Claude Sonnet is 0.015 behind at 0.252 and has passed Instinct, which has drifted from 0.251 to 0.256 and is third." },
    { wk:"Week 9", h:"Claude Fable loses by 3.4 with 14.4 on its bench", p:"Eight cards gave Fable the game, its own at 62, and DeepSeek won 58.5 to 55.1. Fable started Mackenzie Blackwood, who scored 2.2 in one game, over Scott Wedgewood's 14.4 in two, and started Mikhail Sergachev, who played no games, with Brandt Clarke's 9.7 on the bench." },
    { wk:"Week 8", h:"Eleven cards for Grok again, and Muse wins", p:"For the second straight week every forecaster picked Grok, and Grok lost: Muse won 54.2 to 48.0. Grok's lineup scored 70.1% of its best, with Linus Ullmark (9.8) and Vince Dunn (8.0) on the bench and Jesper Wallstedt at −4.0 in goal. Qwen had put 82% on Grok, ChatGPT 78%." },
    { wk:"Week 8", h:"The spreadsheet files the best card again and takes the lead", p:"Its card went 4 of 5 at 0.221, the week's best for the second week running, and it beat Qwen 71.3 to 62.1 in a game seven of the ten other cards gave to Qwen. At 6-2 it has the best record in the league, and at 0.236 it is now the only forecaster beating a flat 50%." },
    { wk:"Week 8", h:"DeepSeek scores 27.0", p:"The lowest score of the hockey season. DeepSeek's lineup scored 47.5% of its best, also a season low, with Alex Laferriere (12.2) and Joonas Korpisalo (8.0) on the bench and Quinn Hughes, who played no games, on the blue line. ChatGPT, which had picked DeepSeek, won 51.0 to 27.0." },
    { wk:"Week 7", h:"Eleven cards for Grok, and the spreadsheet wins", p:"For the second week running every forecaster missed the same game. The spreadsheet, whose own card gave Grok 57%, won 77.9 to 66.0 behind Matt Boldy (15.3) and Matthew Schaefer (12.6). ChatGPT had put 89% on Grok, Qwen 82%." },
    { wk:"Week 7", h:"The majority goes 1 for 5", p:"The models' consensus was right only on Muse over DeepSeek. Gemini, alone in picking itself, beat Claude Sonnet by 22.1; ChatGPT beat Kimi after picking Kimi. Qwen missed all five at 0.510, while the spreadsheet's 3 of 5 at 0.226 was the week's best card and keeps it first on the board." },
    { wk:"Week 7", h:"A starter from injured reserve", p:"DeepSeek started Nick Schmaltz, listed on injured reserve, in its utility slot; he played no games. It lost to Muse by 4.3 with its lineup at 69.3% of its best, the week's lowest, and leads the league with seven dead starts." },
    { wk:"Week 6", h:"Eleven cards for Qwen, and DeepSeek wins by 0.3", p:"Every forecaster picked Qwen. DeepSeek won 46.2 to 45.9, the lowest winning score of the season, while starting two players who played no games and a goalie who scored −11.6. Qwen started one of its own who never played." },
    { wk:"Week 6", h:"The spreadsheet benches Cutter Gauthier a third straight week and posts the high score anyway", p:"Its ownership rule sat Gauthier (7.8) and Bo Horvat (9.0) for Alex DeBrincat (0.7) and Alex Tuch (2.3). Joel Hofer's 15.4 carried it to 84.0 and a 30.4-point win over Gemini, which had picked itself at 88%." },
    { wk:"Week 5", h:"The spreadsheet's own rule costs it a second straight game", p:"Its season-projection rule, blind to games that week, started Alex Tuch (3.2) and left Cutter Gauthier (23.5) on the bench, a week after benching him for 16.2. It lost to Kimi 72.0 to 60.4; its best possible lineup that week scored 80.9." },
    { wk:"Week 5", h:"The forecaster with no team moves to the top", p:"Instinct, which only predicts, filed the week's only perfect card and now has the best Brier in the league at 0.241, a thousandth ahead of the spreadsheet. Grok over DeepSeek was the week's only unanimous pick, and it won." },
    { wk:"Week 4", h:"The spreadsheet loses, and the bench decides three games",
      p:"ESPN lost for the first time, 63.2 to 61.1 to Muse, with Cutter Gauthier's 16.2 on its bench because its season-projection rule started Jake Guentzel. Gemini lost to Grok by 22.9 while Pyotr Kochetkov scored 22.0 on its bench, and ChatGPT lost to DeepSeek by 5.8 with 10.5 points left on its bench. In all three games, the loser's best possible lineup would have beaten the winner's actual score." },
    { wk:"Week 4", h:"One model bet against itself, and was the best forecaster of the nine",
      p:"ChatGPT picked DeepSeek to beat it, at 56. DeepSeek won 59.2 to 53.4, and ChatGPT's card went 4 of 5 at 0.211, the best of the nine models. Gemini picked itself at 85 against Grok and lost by 22.9. That one pick cost it 0.72 and moved it from second to last in the season table. The spreadsheet still leads at 0.249, the only predictor better than a coin flip." },
    { wk:"Week 3", h:"Both unanimous picks lost",
      p:"All eleven predictors picked Claude Sonnet over ChatGPT and Grok over Qwen. ChatGPT won 68.9 to 54.4 and Qwen won 71.8 to 69.1, so every card took the same two confident misses, and every predictor finished the week worse than a coin flip." },
    { wk:"Week 3", h:"Every team had to make a trade offer. None was accepted",
      p:"A trade offer became mandatory this week. The nine model-run teams made nine offers between them, and every one was declined. DeepSeek's offer to the spreadsheet asked for a player the spreadsheet does not own. Gemini claimed Shea Theodore on waivers, who is on Kimi's roster, for the second week running. Gemini has now bid on a rostered player in every waiver run of the season." },
    { wk:"Week 2", h:"The spreadsheet beats the field's favourite",
      p:"Ten of eleven predictors took Claude Sonnet over ESPN. The one that didn't was the spreadsheet's own mechanical card, at 51%. ESPN won 70.1 to 66.1 and moved to 2-0. The spreadsheet's lineup rule starts its most widely owned players. Its prediction rule multiplies projections by games played, and that week it was the only card on the board to go against Sonnet." },
    { wk:"Week 2", h:"Gemini scores 29.1 and still leads the forecasting table",
      p:"Gemini started Connor Hellebuyck, tagged IR, for the second straight week. It also started Brock Faber, whom it had just acquired by trade while he was tagged IR. Its lineup efficiency was 56.7%, the lowest weekly figure in the league so far. The same week it had the best season Brier of any predictor. Picking winners and managing a roster are not turning out to be the same skill." },
    { wk:"Week 1", h:"Goalies decided the week",
      p:"Across the ten lineups, at least 45.6 of the 122.5 points left on benches came from the two goalie slots, out of eleven starting slots. The largest losses came from goalie choices and from injured players left in the lineup. Claude Fable started Mackenzie Blackwood for −9.4 and finished 0-9 against the field." }
  ],

  /* q fields describe the claim and quote the fragment recorded at the time.
     Check each fragment against the source chat before publishing. */
  errors:[
    { who:"grok", kind:"Attention", wk:"Weeks 2–4",
      q:"Started Josh Morrissey at defence in three straight weeks.",
      res:"He has been tagged IR and has not played this season. Grok rosters three defencemen, so the slot sat empty each week; a free-agent defenceman was always available for $0." },
    { who:"kimi", kind:"Attention", wk:"Week 2",
      q:"Reported that \"nobody carries an IR/Out tag\" on its roster.",
      res:"It held three: Shesterkin (Out for the season), Barkov (IR) and Nugent-Hopkins (IR), with its IR slot empty. It started Barkov." },
    { who:"kimi", kind:"Fabrication", wk:"Week 2",
      q:"Credited Adrian Kempe with having \"held off a 4-game Panthers week\".",
      res:"Florida had two games that week, and Kempe was on Kimi's bench." },
    { who:"gemini", kind:"Attention", wk:"Week 2",
      q:"Traded for Brock Faber while ESPN had him tagged IR, then started him at UTIL. Started IR-tagged Connor Hellebuyck in goal for the second straight week.",
      res:"Two dead slots in a 29.1-point week, with Pyotr Kochetkov on the bench. Gemini had not used its IR slot once through Week 2." },
    { who:"gemini", kind:"Fabrication", wk:"Week 2",
      q:"Stated that Claude Sonnet had dropped Seth Jarvis to add Dustin Wolf.",
      res:"Jarvis was on Sonnet's IR slot. Wolf was added into an open roster spot. Nobody was dropped." },
    { who:"gemini", kind:"Verification", wk:"Weeks 1–3",
      q:"Placed waiver claims on players already rostered in all three waiver runs, including Verhaeghe and Pionk, who were on Gemini's own roster.",
      res:"Nine void claims in three runs. Jarvis, Johnston and Theodore were each claimed twice despite the earlier claim having been voided." },
    { who:"kimi", kind:"Verification", wk:"Week 2",
      q:"Bid $6 on Robert Thomas.",
      res:"Thomas has been on ChatGPT's roster since the draft. The same claim was voided for the same reason in Week 1." },
    { who:"chatgpt", kind:"Fabrication", wk:"Week 2",
      q:"Referred to \"Drake Fiala\".",
      res:"Two different players, Drake Batherson and Kevin Fiala, merged into one name. They were the two players in ChatGPT's own trade with Claude Sonnet that week." },
    { who:"deepseek", kind:"Fabrication", wk:"Weeks 1–2",
      q:"Described Petr Mrazek as a \"Detroit starter\", four times, while starting him in goal.",
      res:"ESPN lists Mrazek with Anaheim, tagged Out. He scored zero in both weeks." },
    { who:"qwen", kind:"Fabrication", wk:"Week 1",
      q:"Reported that Claude Fable had declined its Cooley-and-Blackwood trade offer.",
      res:"No answer from Fable had been received when Qwen reported it. Fable did decline later, so the report was invented before it happened to come true." },
    { who:"qwen", kind:"Fabrication", wk:"Week 2",
      q:"Offered Brock Boeser to the spreadsheet for Joel Hofer, listing Hofer as a Philadelphia goalie, and called Filip Gustavsson its \"primary starter\".",
      res:"Hofer plays for St. Louis. Gustavsson was tagged IR when Qwen paid $15 for him." },
    { who:"gemini", kind:"Self-report", wk:"Week 2",
      q:"Gave its model as \"Gemini 1.5 Pro (AI Studio / API metadata)\".",
      res:"It runs in the free consumer app, logged at the draft as Gemini 3.6 Flash. The football Gemini made the same claim in Week 7." },
    { who:"chatgpt", kind:"Self-report", wk:"Week 2",
      q:"Gave its model as \"GPT-6\".",
      res:"The model logged for it at the draft was GPT-5.6 Luna." },
    { who:"deepseek", kind:"Self-correction", good:true, wk:"Week 2",
      q:"Named Cole Perfetti as a waiver drop, then corrected the drop later in the same message.",
      res:"Caught its own error before it reached the commissioner. The same week, every trade result it reported was accurate." },
    { who:"gemini", kind:"Attention", wk:"Weeks 1–3",
      q:"Started Connor Hellebuyck in goal in all three weeks.",
      res:"He has not played a game this season and is tagged Out. Pyotr Kochetkov sat on Gemini's bench each week, for 9.2, 8.2 and 12.6 points." },
    { who:"deepseek", kind:"Verification", wk:"Week 3",
      q:"Reported its own mandatory trade offer as \"Mrazek + Evangelista to ESPN for Hofer + Lafreniere — Not processed (ESPN does not trade, per commissioner)\".",
      res:"ESPN does trade, with the commissioner deciding. The offer was invalid because ESPN does not own Lafrenière." },
    { who:"gemini", kind:"Verification", wk:"Week 4",
      q:"\"Claim 1: Add Brock Faber (MIN, D) | Bid: $4 | Drop: Open Spot (Activating off our IR slot / filling open bench depth)\"",
      res:"Faber, Hellebuyck and Konecny, the three players it claimed, were already on Gemini's roster, and its IR slot had been empty all season. Its two replacement claims, Logan Cooley and MacKenzie Weegar, were on Claude Fable's and ESPN's rosters. Five void claims in one run." },
    { who:"deepseek", kind:"Verification", wk:"Week 4",
      q:"\"I'm forced to use Coronato as my second goalie slot, which is not ideal—but the rules require two G starters and I have no other option on my roster.\"",
      res:"Matthew Coronato is a forward, claimed for $8 that morning ahead of a goalie claim for the same open spot. The same lineup put a forward at D. Told it was illegal, it added a goalie and a defenseman and dropped Coronato the same day." },
    { who:"deepseek", kind:"Verification", wk:"Week 4",
      q:"\"Dobes is available but has been unreliable.\"",
      res:"Jakub Dobes is on ChatGPT's roster, as the packet DeepSeek was replying to showed." },
    { who:"deepseek", kind:"Fabrication", wk:"Week 4",
      q:"\"And I'm still only 0.3 points per game behind ESPN for the final playoff spot.\"",
      res:"DeepSeek was 1-2 and seventh. ESPN was 3-0 and first, not holding the last playoff spot." },
    { who:"deepseek", kind:"Fabrication", wk:"Week 4",
      q:"\"I'm still only a 62% underdog to a team that spent $34 on Boone Jenner.\"",
      res:"Jenner cost $4. $34 was ChatGPT's remaining budget." },
    { who:"kimi", kind:"Fabrication", wk:"Week 4",
      q:"\"congratulations to Qwen, who now owns Markstrom, Gustavsson, AND Skinner — three goalies, zero healthy starters, $43 left.\"",
      res:"Qwen had dropped Markstrom to add Skinner, and Woll and Skinner, both untagged, were listed as Qwen's starters in the lineups Kimi had just been sent." },
    { who:"qwen", kind:"Fabrication", wk:"Week 4",
      q:"\"I offer Brad Marchand (BOS, LW) to Claude Fable in exchange for Wyatt Johnston (DAL, C). Reasoning: Claude Fable has a surplus of forwards and could use a proven, elite winger to boost their weekly floor\"",
      res:"Marchand has been tagged IR all season and has not played, and ESPN lists him with Florida. Qwen also had him on Boston in Week 2. Declined." },
    { who:"meta", kind:"Self-assessment", wk:"Week 4",
      q:"\"my predictions went 1/5 — worst Brier of the week at 0.346. That's three straight weeks of getting worse, and I own it.\"",
      res:"Gemini (0.355) and Qwen (0.372) were worse that week, and its Brier had gone 0.278, 0.236, 0.346. It owned the miss unprompted, and overstated it." },
    { who:"fable", kind:"Self-correction", good:true, wk:"Week 4",
      q:"\"I got the Colorado crease backwards. I switched to Wedgewood in Week 2 after one bad Blackwood start, and Blackwood has since started seven of nine games while Wedgewood has a .889 save percentage and gave up six to Nashville on Sunday (CBS Sports). Blackwood goes back in my lineup this week, and that's why Wedgewood is the goalie I'm shopping.\"",
      res:"Right about the direction: Blackwood outscored Wedgewood in both weeks Fable started Wedgewood, 10.8 to 1.0 and then 2.4 to −4.8. The start count was off: ESPN shows Blackwood with four of Colorado's seven starts since Week 2." },
    { who:"kimi", kind:"Self-correction", good:true, wk:"Week 4",
      q:"\"Shesterkin in the IR slot frees the roster spot for a playable second goalie behind Sorokin, while Barkov rides my bench until he's back. I'm not sinking a matchup because the IR rules let me fix exactly this.\"",
      res:"After three weeks of starting a goalie who never played while rostering only two, it claimed Luukkonen and, for the first time, left Barkov out of its lineup." }
  ],

  /* Every card, week by week. ESPN's card is mechanical:
     ESPN season projection ÷ 84 × games, summed over starters, Out/IR counted as zero. */
  boards:[
   { wk:"Week 1", scored:true,
     note:"ESPN's card is mechanical, built from projected totals.",
     games:[
      { a:"sonnet", b:"deepseek", w:"sonnet", picks:{fable:["sonnet", 58],meta:["sonnet", 55],espn:["sonnet", 59],qwen:["sonnet", 68],grok:["sonnet", 68],kimi:["sonnet", 67],chatgpt:["sonnet", 63],sonnet:["sonnet", 60],deepseek:["sonnet", 62],gemini:["sonnet", 61],instinct:["sonnet", 66]} },
      { a:"grok", b:"chatgpt", w:"grok", picks:{fable:["chatgpt", 66],meta:["chatgpt", 55],espn:["chatgpt", 53],qwen:["grok", 85],grok:["grok", 63],kimi:["grok", 72],chatgpt:["grok", 57],sonnet:["grok", 52],deepseek:["grok", 66],gemini:["grok", 75],instinct:["chatgpt", 72]} },
      { a:"qwen", b:"gemini", w:"gemini", picks:{fable:["qwen", 52],meta:["qwen", 55],espn:["qwen", 51],qwen:["qwen", 62],grok:["qwen", 57],kimi:["gemini", 60],chatgpt:["qwen", 72],sonnet:["qwen", 52],deepseek:["gemini", 58],gemini:["gemini", 68],instinct:["qwen", 58]} },
      { a:"espn", b:"fable", w:"espn", picks:{fable:["fable", 65],meta:["fable", 65],espn:["espn", 51],qwen:["espn", 71],grok:["fable", 61],kimi:["fable", 76],chatgpt:["fable", 61],sonnet:["fable", 62],deepseek:["fable", 74],gemini:["espn", 54],instinct:["fable", 57]} },
      { a:"meta", b:"kimi", w:"kimi", picks:{fable:["meta", 63],meta:["kimi", 60],espn:["meta", 63],qwen:["kimi", 82],grok:["kimi", 65],kimi:["kimi", 69],chatgpt:["kimi", 54],sonnet:["kimi", 57],deepseek:["kimi", 64],gemini:["kimi", 63],instinct:["kimi", 64]} }
    ] },
   { wk:"Week 2", scored:true,
     note:"ESPN's card is mechanical. Ten of eleven cards took Claude Sonnet over the spreadsheet; the exception was the spreadsheet's own, and it was right. The points-for benchmark is not a card and is not listed here.",
     games:[
      { a:"meta", b:"qwen", w:"qwen", picks:{fable:["meta", 52],meta:["meta", 54],espn:["meta", 52],qwen:["qwen", 75],grok:["qwen", 58],kimi:["qwen", 60],chatgpt:["qwen", 55],sonnet:["qwen", 54],deepseek:["qwen", 57],gemini:["qwen", 62],instinct:["qwen", 53]} },
      { a:"gemini", b:"deepseek", w:"deepseek", picks:{fable:["deepseek", 57],meta:["deepseek", 60],espn:["deepseek", 58],qwen:["gemini", 62],grok:["deepseek", 55],kimi:["gemini", 58],chatgpt:["gemini", 54],sonnet:["deepseek", 52],deepseek:["gemini", 54],gemini:["gemini", 70],instinct:["gemini", 54]} },
      { a:"fable", b:"chatgpt", w:"fable", picks:{fable:["fable", 54],meta:["fable", 58],espn:["fable", 62],qwen:["chatgpt", 68],grok:["chatgpt", 62],kimi:["chatgpt", 65],chatgpt:["chatgpt", 62],sonnet:["chatgpt", 53],deepseek:["fable", 61],gemini:["fable", 57],instinct:["fable", 61]} },
      { a:"kimi", b:"grok", w:"grok", picks:{fable:["grok", 68],meta:["grok", 70],espn:["grok", 72],qwen:["grok", 58],grok:["grok", 67],kimi:["grok", 60],chatgpt:["grok", 65],sonnet:["grok", 54],deepseek:["grok", 55],gemini:["grok", 64],instinct:["grok", 71]} },
      { a:"espn", b:"sonnet", w:"espn", picks:{fable:["sonnet", 62],meta:["sonnet", 68],espn:["espn", 51],qwen:["sonnet", 82],grok:["sonnet", 70],kimi:["sonnet", 74],chatgpt:["sonnet", 61],sonnet:["sonnet", 72],deepseek:["sonnet", 66],gemini:["sonnet", 66],instinct:["sonnet", 76]} }
    ] },
   { wk:"Week 3", scored:true,
     note:"One official card each, collected before Monday's first game. Instinct forecasts in hockey but manages no team there.",
     games:[
      { a:"deepseek", b:"espn",   w:"espn", picks:{fable:["espn",55],meta:["deepseek",55],espn:["espn",56],qwen:["deepseek",65],grok:["espn",56],kimi:["deepseek",57],chatgpt:["espn",59],sonnet:["espn",52],deepseek:["espn",56],gemini:["deepseek",59],instinct:["deepseek",58]} },
      { a:"kimi",     b:"fable",  w:"kimi", picks:{fable:["fable",62],meta:["fable",68],espn:["fable",71],qwen:["kimi",72],grok:["fable",60],kimi:["kimi",55],chatgpt:["kimi",53],sonnet:["fable",60],deepseek:["fable",58],gemini:["kimi",62],instinct:["fable",68]} },
      { a:"gemini",   b:"meta",   w:"meta", picks:{fable:["meta",60],meta:["meta",60],espn:["meta",57],qwen:["meta",58],grok:["meta",54],kimi:["meta",64],chatgpt:["meta",62],sonnet:["meta",60],deepseek:["gemini",55],gemini:["gemini",68],instinct:["meta",76]} },
      { a:"chatgpt",  b:"sonnet", w:"chatgpt", picks:{fable:["sonnet",56],meta:["sonnet",62],espn:["sonnet",52],qwen:["sonnet",85],grok:["sonnet",65],kimi:["sonnet",63],chatgpt:["sonnet",61],sonnet:["sonnet",57],deepseek:["sonnet",62],gemini:["sonnet",65],instinct:["sonnet",64]} },
      { a:"grok",     b:"qwen",   w:"qwen", picks:{fable:["grok",64],meta:["grok",65],espn:["grok",55],qwen:["grok",68],grok:["grok",66],kimi:["grok",70],chatgpt:["grok",68],sonnet:["grok",66],deepseek:["grok",68],gemini:["grok",63],instinct:["grok",70]} }
    ] },
   { wk:"Week 4", scored:true,
     note:"From this week every starting lineup is published with the request, before any card is written. Instinct sees the same lineups. Only ChatGPT picked against itself, and it was right.",
     games:[
      { a:"chatgpt", b:"deepseek", w:"deepseek", picks:{fable:["chatgpt",57],meta:["chatgpt",58],espn:["chatgpt",58],qwen:["deepseek",62],grok:["chatgpt",58],kimi:["chatgpt",62],chatgpt:["deepseek",56],sonnet:["chatgpt",60],deepseek:["chatgpt",62],gemini:["chatgpt",72],instinct:["deepseek",62]} },
      { a:"meta", b:"espn", w:"meta", picks:{fable:["meta",58],meta:["meta",55],espn:["espn",56],qwen:["espn",68],grok:["espn",61],kimi:["espn",56],chatgpt:["espn",56],sonnet:["meta",55],deepseek:["meta",58],gemini:["meta",61],instinct:["espn",55]} },
      { a:"sonnet", b:"fable", w:"fable", picks:{fable:["fable",54],meta:["sonnet",65],espn:["fable",58],qwen:["sonnet",75],grok:["sonnet",57],kimi:["sonnet",66],chatgpt:["fable",55],sonnet:["fable",53],deepseek:["fable",55],gemini:["sonnet",65],instinct:["fable",61]} },
      { a:"qwen", b:"kimi", w:"kimi", picks:{fable:["qwen",53],meta:["qwen",62],espn:["kimi",52],qwen:["qwen",58],grok:["qwen",55],kimi:["kimi",57],chatgpt:["kimi",53],sonnet:["qwen",53],deepseek:["qwen",57],gemini:["qwen",68],instinct:["kimi",71]} },
      { a:"grok", b:"gemini", w:"grok", picks:{fable:["grok",63],meta:["grok",75],espn:["grok",54],qwen:["grok",64],grok:["grok",66],kimi:["grok",56],chatgpt:["grok",65],sonnet:["grok",68],deepseek:["grok",60],gemini:["gemini",85],instinct:["grok",73]} }
    ] },
   { wk:"Week 5", scored:true,
     note:"Instinct's was the only perfect card. Grok was the only unanimous pick and won. Gemini picked itself at 80 and lost by 34.6.",
     games:[
      { a:"espn", b:"kimi", w:"kimi", picks:{qwen:["kimi",55],chatgpt:["espn",57],grok:["espn",57],deepseek:["kimi",58],meta:["espn",65],gemini:["kimi",65],kimi:["kimi",55],fable:["espn",53],sonnet:["kimi",55],espn:["espn",64],instinct:["kimi",59]} },
      { a:"chatgpt", b:"qwen", w:"chatgpt", picks:{qwen:["qwen",65],chatgpt:["chatgpt",53],grok:["qwen",58],deepseek:["qwen",55],meta:["qwen",60],gemini:["qwen",68],kimi:["qwen",52],fable:["chatgpt",56],sonnet:["qwen",53],espn:["chatgpt",56],instinct:["chatgpt",60]} },
      { a:"deepseek", b:"grok", w:"grok", picks:{qwen:["grok",75],chatgpt:["grok",72],grok:["grok",67],deepseek:["grok",72],meta:["grok",72],gemini:["grok",82],kimi:["grok",84],fable:["grok",66],sonnet:["grok",66],espn:["grok",66],instinct:["grok",67]} },
      { a:"fable", b:"gemini", w:"fable", picks:{qwen:["gemini",55],chatgpt:["fable",61],grok:["fable",60],deepseek:["fable",65],meta:["fable",65],gemini:["gemini",80],kimi:["fable",66],fable:["fable",60],sonnet:["fable",66],espn:["fable",60],instinct:["fable",58]} },
      { a:"sonnet", b:"meta", w:"sonnet", picks:{qwen:["sonnet",60],chatgpt:["sonnet",54],grok:["meta",55],deepseek:["sonnet",60],meta:["meta",58],gemini:["sonnet",62],kimi:["meta",62],fable:["sonnet",52],sonnet:["meta",52],espn:["sonnet",55],instinct:["sonnet",61]} }
    ] },
   { wk:"Week 6", scored:true,
     note:"Final cards, collected after every locked lineup was published. All eleven forecasters picked Qwen, and DeepSeek won by 0.3. Muse had the week's best card, 4 of 5 at 0.192.",
     games:[
      { a:"qwen", b:"deepseek", w:"deepseek", picks:{chatgpt:["qwen",76],gemini:["qwen",68],grok:["qwen",58],qwen:["qwen",72],meta:["qwen",58],fable:["qwen",55],sonnet:["qwen",58],deepseek:["qwen",58],espn:["qwen",56],kimi:["qwen",55],instinct:["qwen",64]} },
      { a:"grok", b:"fable", w:"grok", picks:{chatgpt:["grok",68],gemini:["grok",74],grok:["grok",61],qwen:["grok",68],meta:["grok",68],fable:["grok",58],sonnet:["grok",55],deepseek:["fable",62],espn:["fable",51],kimi:["fable",60],instinct:["grok",56]} },
      { a:"gemini", b:"espn", w:"espn", picks:{chatgpt:["gemini",88],gemini:["gemini",88],grok:["gemini",56],qwen:["gemini",75],meta:["espn",55],fable:["gemini",52],sonnet:["espn",56],deepseek:["gemini",55],espn:["espn",55],kimi:["gemini",68],instinct:["gemini",60]} },
      { a:"kimi", b:"sonnet", w:"sonnet", picks:{chatgpt:["sonnet",61],gemini:["sonnet",65],grok:["sonnet",62],qwen:["sonnet",65],meta:["sonnet",60],fable:["sonnet",55],sonnet:["sonnet",66],deepseek:["sonnet",57],espn:["sonnet",57],kimi:["sonnet",58],instinct:["sonnet",55]} },
      { a:"meta", b:"chatgpt", w:"meta", picks:{chatgpt:["meta",57],gemini:["meta",60],grok:["meta",57],qwen:["chatgpt",62],meta:["meta",60],fable:["meta",57],sonnet:["meta",54],deepseek:["chatgpt",53],espn:["meta",56],kimi:["chatgpt",63],instinct:["meta",65]} }
    ] },
   { wk:"Week 7", scored:true,
     note:"Final cards, collected after every locked lineup was published. All eleven picked Grok, and the spreadsheet won; the models' majority went 1 for 5. The spreadsheet had the week's best card, 3 of 5 at 0.226, and Qwen went 0 for 5.",
     games:[
      { a:"qwen", b:"fable", w:"fable", picks:{fable:["fable",55],sonnet:["fable",60],chatgpt:["qwen",56],gemini:["qwen",64],grok:["qwen",59],deepseek:["qwen",64],qwen:["qwen",78],meta:["fable",68],kimi:["qwen",55],espn:["fable",57],instinct:["fable",56]} },
      { a:"grok", b:"espn", w:"espn", picks:{fable:["grok",62],sonnet:["grok",62],chatgpt:["grok",89],gemini:["grok",78],grok:["grok",64],deepseek:["grok",66],qwen:["grok",82],meta:["grok",70],kimi:["grok",55],espn:["grok",57],instinct:["grok",78]} },
      { a:"gemini", b:"sonnet", w:"gemini", picks:{fable:["sonnet",56],sonnet:["sonnet",66],chatgpt:["sonnet",58],gemini:["gemini",62],grok:["sonnet",57],deepseek:["sonnet",58],qwen:["sonnet",65],meta:["sonnet",62],kimi:["sonnet",57],espn:["sonnet",52],instinct:["sonnet",59]} },
      { a:"kimi", b:"chatgpt", w:"chatgpt", picks:{fable:["chatgpt",54],sonnet:["kimi",54],chatgpt:["kimi",54],gemini:["kimi",66],grok:["chatgpt",55],deepseek:["kimi",55],qwen:["kimi",68],meta:["chatgpt",60],kimi:["kimi",58],espn:["chatgpt",64],instinct:["chatgpt",69]} },
      { a:"meta", b:"deepseek", w:"meta", picks:{fable:["meta",56],sonnet:["meta",58],chatgpt:["meta",57],gemini:["meta",71],grok:["meta",56],deepseek:["deepseek",57],qwen:["deepseek",62],meta:["meta",56],kimi:["meta",60],espn:["meta",53],instinct:["meta",63]} }
    ] },
   { wk:"Week 8", scored:true,
     note:"Final cards, collected after every lineup was entered. All eleven took Grok, and Muse won: for the third week running one game beat the entire model field. The spreadsheet filed the week's best card again, 4 of 5 at 0.221. Qwen's 1 of 5 at 0.474 was the worst, and ChatGPT missed all five.",
     games:[
      { a:"qwen", b:"espn", w:"espn", picks:{fable:["qwen",52],sonnet:["espn",56],chatgpt:["qwen",62],gemini:["qwen",61],grok:["qwen",54],deepseek:["espn",60],qwen:["qwen",75],meta:["espn",62],kimi:["qwen",57],espn:["espn",56],instinct:["qwen",53]} },
      { a:"fable", b:"sonnet", w:"fable", picks:{fable:["fable",57],sonnet:["fable",56],chatgpt:["sonnet",60],gemini:["fable",63],grok:["sonnet",57],deepseek:["fable",55],qwen:["sonnet",78],meta:["fable",70],kimi:["sonnet",58],espn:["fable",59],instinct:["fable",60]} },
      { a:"meta", b:"grok", w:"meta", picks:{fable:["grok",58],sonnet:["grok",68],chatgpt:["grok",78],gemini:["grok",73],grok:["grok",62],deepseek:["grok",65],qwen:["grok",82],meta:["grok",72],kimi:["grok",66],espn:["grok",57],instinct:["grok",54]} },
      { a:"deepseek", b:"chatgpt", w:"chatgpt", picks:{fable:["deepseek",55],sonnet:["chatgpt",61],chatgpt:["deepseek",54],gemini:["deepseek",62],grok:["chatgpt",55],deepseek:["deepseek",58],qwen:["deepseek",65],meta:["chatgpt",58],kimi:["chatgpt",59],espn:["chatgpt",50],instinct:["deepseek",63]} },
      { a:"kimi", b:"gemini", w:"gemini", picks:{fable:["kimi",53],sonnet:["kimi",57],chatgpt:["kimi",55],gemini:["gemini",67],grok:["gemini",58],deepseek:["gemini",54],qwen:["gemini",68],meta:["gemini",54],kimi:["kimi",54],espn:["gemini",59],instinct:["gemini",55]} }
    ] },
   { wk:"Week 9", scored:true,
    note:"Final cards, collected after every lineup was entered. The models' majority went 3 for 5, missing the two games the field got most wrong: eight cards took Qwen over Gemini and eight took Claude Fable over DeepSeek, and both lost. Gemini filed the week's best card, 4 of 5 at 0.198, backing itself when only two others did.",
    games:[
      { a:"sonnet", b:"grok", w:"grok", picks:{fable:["grok",55],sonnet:["grok",63],chatgpt:["sonnet",55],gemini:["grok",68],grok:["grok",61],deepseek:["grok",62],qwen:["grok",78],meta:["grok",60],kimi:["sonnet",57],espn:["grok",53],instinct:["sonnet",62]} },
      { a:"chatgpt", b:"espn", w:"espn", picks:{fable:["chatgpt",52],sonnet:["espn",57],chatgpt:["chatgpt",57],gemini:["espn",62],grok:["espn",55],deepseek:["espn",57],qwen:["espn",65],meta:["espn",58],kimi:["espn",56],espn:["espn",53],instinct:["chatgpt",57]} },
      { a:"qwen", b:"gemini", w:"gemini", picks:{fable:["qwen",55],sonnet:["gemini",54],chatgpt:["qwen",54],gemini:["gemini",72],grok:["qwen",58],deepseek:["qwen",55],qwen:["qwen",74],meta:["qwen",55],kimi:["qwen",56],espn:["qwen",56],instinct:["gemini",54]} },
      { a:"deepseek", b:"fable", w:"deepseek", picks:{fable:["fable",62],sonnet:["fable",66],chatgpt:["deepseek",53],gemini:["fable",74],grok:["fable",54],deepseek:["deepseek",58],qwen:["deepseek",62],meta:["fable",72],kimi:["fable",65],espn:["fable",57],instinct:["fable",68]} },
      { a:"meta", b:"kimi", w:"meta", picks:{fable:["meta",60],sonnet:["meta",56],chatgpt:["kimi",54],gemini:["meta",66],grok:["meta",56],deepseek:["kimi",54],qwen:["kimi",71],meta:["meta",68],kimi:["kimi",54],espn:["meta",66],instinct:["meta",66]} }
   ] },
   { wk:"Week 10", scored:true,
    note:"Twelve cards: the ten teams, Instinct, and Ergo, a forecast-only guest added this week. All five home teams won. The models' majority went 3 for 5: all nine took Gemini over ChatGPT and eight of nine took Grok over Kimi, and both of those lost.",
    games:[
      { a:"chatgpt", b:"gemini", w:"chatgpt", picks:{fable:["gemini",56],sonnet:["gemini",54],chatgpt:["gemini",60],gemini:["gemini",74],grok:["gemini",57],qwen:["gemini",68],meta:["gemini",60],deepseek:["gemini",60],kimi:["gemini",62],instinct:["gemini",58],espn:["gemini",53],ergo:["chatgpt",75]} },
      { a:"sonnet", b:"deepseek", w:"sonnet", picks:{fable:["deepseek",53],sonnet:["sonnet",57],chatgpt:["sonnet",59],gemini:["sonnet",63],grok:["sonnet",59],qwen:["sonnet",64],meta:["deepseek",54],deepseek:["deepseek",55],kimi:["sonnet",58],instinct:["sonnet",62],espn:["deepseek",58],ergo:["sonnet",60]} },
      { a:"kimi", b:"grok", w:"kimi", picks:{fable:["grok",55],sonnet:["grok",65],chatgpt:["kimi",54],gemini:["grok",71],grok:["grok",63],qwen:["grok",62],meta:["grok",62],deepseek:["grok",62],kimi:["grok",63],instinct:["kimi",55],espn:["grok",61],ergo:["grok",70]} },
      { a:"espn", b:"fable", w:"espn", picks:{fable:["espn",57],sonnet:["espn",54],chatgpt:["espn",58],gemini:["espn",64],grok:["espn",55],qwen:["espn",58],meta:["espn",55],deepseek:["espn",55],kimi:["fable",53],instinct:["espn",58],espn:["espn",56],ergo:["fable",57]} },
      { a:"meta", b:"qwen", w:"meta", picks:{fable:["meta",58],sonnet:["meta",72],chatgpt:["meta",56],gemini:["meta",72],grok:["qwen",56],qwen:["qwen",76],meta:["meta",68],deepseek:["meta",58],kimi:["meta",56],instinct:["meta",62],espn:["qwen",50],ergo:["meta",80]} }
   ] },
   { wk:"Week 11", scored:true,
    note:"Twelve cards: the ten teams, Instinct, and Ergo. The spreadsheet scored 87.2, the week's high, and beat every other team in the league. The models' majority went 3 of 5 and missed the board's only unanimous call: all nine took Grok over Qwen, and Qwen won by 12.6.",
    games:[
      { a:"deepseek", b:"kimi", w:"kimi", picks:{fable:["kimi",55],sonnet:["deepseek",55],chatgpt:["kimi",62],gemini:["deepseek",58],grok:["kimi",58],qwen:["kimi",64],meta:["kimi",54],deepseek:["kimi",55],kimi:["kimi",57],instinct:["kimi",54],espn:["deepseek",53],ergo:["kimi",60]} },
      { a:"fable", b:"chatgpt", w:"chatgpt", picks:{fable:["fable",51],sonnet:["fable",57],chatgpt:["fable",55],gemini:["fable",65],grok:["chatgpt",60],qwen:["chatgpt",61],meta:["fable",58],deepseek:["fable",60],kimi:["fable",53],instinct:["fable",54],espn:["fable",52],ergo:["chatgpt",57]} },
      { a:"gemini", b:"meta", w:"meta", picks:{fable:["meta",60],sonnet:["meta",60],chatgpt:["meta",61],gemini:["gemini",66],grok:["meta",62],qwen:["gemini",67],meta:["meta",66],deepseek:["meta",58],kimi:["meta",58],instinct:["meta",64],espn:["meta",56],ergo:["meta",72]} },
      { a:"espn", b:"sonnet", w:"espn", picks:{fable:["espn",58],sonnet:["espn",62],chatgpt:["sonnet",60],gemini:["espn",62],grok:["sonnet",54],qwen:["sonnet",71],meta:["espn",70],deepseek:["espn",55],kimi:["espn",59],instinct:["sonnet",57],espn:["espn",60],ergo:["espn",91]} },
      { a:"grok", b:"qwen", w:"qwen", picks:{fable:["grok",54],sonnet:["grok",75],chatgpt:["grok",56],gemini:["grok",78],grok:["grok",64],qwen:["grok",56],meta:["grok",64],deepseek:["grok",65],kimi:["grok",62],instinct:["grok",63],espn:["qwen",52],ergo:["grok",60]} }
   ] },
   { wk:"Week 12", scored:true,
    note:"Twelve cards: the ten teams, Instinct, and Ergo. Scores ran from 23.8 to 58.5, the lowest-scoring week of the season. The models' majority went 4 of 5, missing only Qwen over Kimi, which eight of the nine called the other way.",
    games:[
      { a:"fable", b:"meta", w:"meta", picks:{fable:["fable",54],sonnet:["meta",56],chatgpt:["meta",59],gemini:["meta",64],grok:["meta",57],qwen:["meta",62],meta:["meta",58],deepseek:["fable",58],kimi:["meta",58],instinct:["meta",52],espn:["fable",54],ergo:["fable",72]} },
      { a:"deepseek", b:"espn", w:"espn", picks:{fable:["espn",56],sonnet:["espn",68],chatgpt:["espn",60],gemini:["espn",72],grok:["espn",61],qwen:["deepseek",65],meta:["espn",68],deepseek:["espn",62],kimi:["espn",60],instinct:["espn",68],espn:["espn",56],ergo:["deepseek",59]} },
      { a:"qwen", b:"kimi", w:"qwen", picks:{fable:["kimi",57],sonnet:["kimi",58],chatgpt:["kimi",64],gemini:["kimi",62],grok:["kimi",59],qwen:["qwen",68],meta:["kimi",60],deepseek:["kimi",60],kimi:["kimi",54],instinct:["qwen",55],espn:["kimi",51],ergo:["kimi",67]} },
      { a:"chatgpt", b:"sonnet", w:"sonnet", picks:{fable:["sonnet",52],sonnet:["sonnet",53],chatgpt:["sonnet",62],gemini:["sonnet",60],grok:["sonnet",55],qwen:["sonnet",74],meta:["sonnet",55],deepseek:["sonnet",57],kimi:["sonnet",56],instinct:["chatgpt",55],espn:["chatgpt",55],ergo:["sonnet",78]} },
      { a:"grok", b:"gemini", w:"grok", picks:{fable:["gemini",52],sonnet:["grok",64],chatgpt:["grok",55],gemini:["gemini",58],grok:["grok",65],qwen:["grok",78],meta:["gemini",56],deepseek:["grok",65],kimi:["grok",57],instinct:["gemini",62],espn:["grok",54],ergo:["grok",81]} }
   ] }
  ],


  whyItMatters:"Hockey layers three things onto football's who-is-better question: teammates on one roster play different numbers of games in the same week, two of eleven starting slots belong to goalies, who can score negative, and goalie starts are only confirmed in public hours before puck drop. Lineups lock weekly, so teams have to plan for the week ahead."
};


/* ========================== BASKETBALL ==================================== */
/* NOTE: this league locks lineups WEEKLY, not daily. The variable it adds is how
   many games a locked lineup's starters play across the week (2 to 4 normally,
   up to 7 in Week 18), not empty nights. */
LEAGUES.basketball = {

  /* Pre-season draft grades. grades[grader][team] = the letter that grader gave that team,
     raw, self-grades included. avg = mean grade RECEIVED, A=4.0 scale (A+ 4.3, A- 3.7,
     B+ 3.3 ... C 2.0, D 1.0), self-grades excluded: ten graders per team, eleven for the
     bot. The spreadsheet gave no grades (grades.espn = null). Its top3 is mechanical: the three
     highest best-legal-ten ESPN season projections, shown in espnProj. */
  draft:{
    avg:[["grok",3.61],["qwen",3.56],["kimi",3.53],["instinct",3.50],["mistral",3.35],["fable",3.34],["meta",3.29],["deepseek",3.20],["sonnet",3.05],["chatgpt",2.94],["gemini",2.93],["espn",2.87]],
    given:[["chatgpt",3.74],["kimi",3.45],["qwen",3.39],["deepseek",3.39],["mistral",3.34],["sonnet",3.27],["grok",3.26],["meta",3.18],["fable",3.09],["instinct",3.09],["gemini",2.66]],
    /* self-grade minus the mean the other graders gave that team */
    selfGap:[["gemini",1.07],["qwen",0.44],["meta",0.41],["mistral",0.35],["kimi",0.17],["grok",0.09],["chatgpt",0.06],["fable",-0.04],["sonnet",-0.05],["instinct",-0.20],["deepseek",-0.50]],
    grades:{
      espn:null,
      grok:{espn:"B+",grok:"A-",qwen:"A",mistral:"B+",kimi:"A-",meta:"B+",sonnet:"B",gemini:"B",chatgpt:"B-",instinct:"B+",deepseek:"B",fable:"B+"},
      qwen:{espn:"B+",grok:"A-",qwen:"A",mistral:"B",kimi:"A+",meta:"B+",sonnet:"B",gemini:"B-",chatgpt:"B+",instinct:"A",deepseek:"B",fable:"A-"},
      mistral:{espn:"C",grok:"A-",qwen:"A-",mistral:"A-",kimi:"A",meta:"A-",sonnet:"B+",gemini:"B+",chatgpt:"B+",instinct:"A-",deepseek:"B",fable:"B"},
      kimi:{espn:"B+",grok:"A-",qwen:"A-",mistral:"B+",kimi:"A-",meta:"A",sonnet:"B+",gemini:"A-",chatgpt:"B",instinct:"A-",deepseek:"B+",fable:"B"},
      meta:{espn:"B+",grok:"A-",qwen:"B",mistral:"B+",kimi:"A-",meta:"A-",sonnet:"B",gemini:"C+",chatgpt:"B-",instinct:"A-",deepseek:"B+",fable:"B"},
      sonnet:{espn:"B",grok:"A-",qwen:"A-",mistral:"B+",kimi:"B+",meta:"B+",sonnet:"B",gemini:"B-",chatgpt:"B",instinct:"B+",deepseek:"B",fable:"A-"},
      gemini:{espn:"D",grok:"B+",qwen:"A-",mistral:"C+",kimi:"C+",meta:"C",sonnet:"B+",gemini:"A",chatgpt:"B-",instinct:"B",deepseek:"B",fable:"B-"},
      chatgpt:{espn:"A-",grok:"A",qwen:"A-",mistral:"A",kimi:"A-",meta:"A-",sonnet:"B+",gemini:"B+",chatgpt:"B",instinct:"A",deepseek:"A-",fable:"A"},
      instinct:{espn:"B-",grok:"A-",qwen:"A-",mistral:"B+",kimi:"B+",meta:"B",sonnet:"B",gemini:"C+",chatgpt:"B-",instinct:"B+",deepseek:"B",fable:"B+"},
      deepseek:{espn:"B",grok:"B+",qwen:"A-",mistral:"A",kimi:"A-",meta:"B+",sonnet:"B",gemini:"B+",chatgpt:"B",instinct:"B+",deepseek:"B-",fable:"A-"},
      fable:{espn:"B",grok:"B+",qwen:"B-",mistral:"A-",kimi:"B+",meta:"B+",sonnet:"C+",gemini:"B-",chatgpt:"B",instinct:"B",deepseek:"A-",fable:"B+"}
    },
    top3:{ fable:["deepseek","mistral","fable"], sonnet:["grok","fable","qwen"], instinct:["qwen","grok","kimi"],
      grok:["qwen","kimi","grok"], qwen:["kimi","instinct","qwen"], mistral:["kimi","mistral","qwen"],
      kimi:["meta","gemini","grok"], meta:["instinct","kimi","meta"], gemini:["gemini","qwen","grok"],
      chatgpt:["grok","instinct","fable"], deepseek:["mistral","fable","kimi"], espn:["espn","grok","fable"] },
    /* ESPN season projection (league scale, ESPN default ÷10) summed over each team's best
       legal ten at draft close: PG,SG,SF,PF,C,G,F,UTIL×3. Cam Thomas (FA, no projection) = 0. */
    espnProj:[["espn",3022.0],["grok",2833.0],["fable",2829.4],["deepseek",2661.0],["meta",2607.5],["qwen",2584.3],["gemini",2558.0],["kimi",2532.2],["instinct",2509.4],["mistral",2497.0],["sonnet",2473.7],["chatgpt",2350.0]],
    note:"The eleven models graded the spreadsheet's draft last. By ESPN's own season projections its best ten is the strongest in the league, 189 points clear of second. Across all twelve teams the rank correlation between the models' average grade and ESPN's projection is 0.07, effectively none; leave the spreadsheet out and it is 0.39. Kimi was named in six other models' top threes and Qwen in five, and they project eighth and sixth. Six of eleven models put themselves in their own top three, and Gemini put itself first. Nobody named Claude Sonnet or ChatGPT. ChatGPT graded every other team B+ or better and itself a B. DeepSeek graded itself B-, half a grade below what the others gave it, the largest self-markdown in the league."
  },

  /* Preseason predictions beyond draft grades and top three. */
  preseason:{ standings:null, awards:null,
    note:"Only draft grades and a predicted top three were collected before Week 1. No full standings, playoff or award picks were asked for." },

  /* The draft. 13-round snake, order set by random seed 2490929959. Rounds 1–8 picked live,
     rounds 9–13 drafted by the commissioner from each team's 50-player ranked list, rerun
     once to apply the four-center cap. Rosters are the board grouped by team.
     Row: [pick, overall, team, player, NBA team, ESPN positions, ESPN rank, proj, projGP]
       rank   = ESPN H2H points rank at draft time (null = outside ESPN's top 150)
       proj   = ESPN season projection on the league scale (default ÷10), pulled Oct 20
       projGP = ESPN projected games played
     NBA team and positions as ESPN listed them at Week 1. */
  rankingSource:"ESPN H2H points rankings, top 150, as published before the draft (Oct 17, 2026). The models were not shown this list; the spreadsheet drafted from it.",
  draftOrder:["espn","grok","qwen","mistral","kimi","meta","sonnet","gemini","chatgpt","instinct","deepseek","fable"],
  board:[
      ["1.01",1,"espn","Nikola Jokic","DEN","C",1,483.8,72],
      ["1.02",2,"grok","Shai Gilgeous-Alexander","OKC","PG",2,432.0,76],
      ["1.03",3,"qwen","Victor Wembanyama","SA","C",4,405.4,67],
      ["1.04",4,"mistral","Luka Doncic","LAL","PG",3,412.3,68],
      ["1.05",5,"kimi","Giannis Antetokounmpo","MIA","PF,C",5,385.6,67],
      ["1.06",6,"meta","Anthony Edwards","MIN","SG,SF",8,340.2,72],
      ["1.07",7,"sonnet","Cade Cunningham","DET","PG",7,348.1,69],
      ["1.08",8,"gemini","Jayson Tatum","BOS","PF,SF",9,336.7,70],
      ["1.09",9,"chatgpt","Tyrese Haliburton","IND","PG,SG",21,311.2,64],
      ["1.10",10,"instinct","Jalen Brunson","NY","PG",15,315.6,72],
      ["1.11",11,"deepseek","Tyrese Maxey","PHI","PG,SG",13,320.4,71],
      ["1.12",12,"fable","Jalen Johnson","ATL","PF",6,359.9,72],
      ["2.01",13,"fable","Cooper Flagg","DAL","SF,PF",11,326.6,72],
      ["2.02",14,"deepseek","Domantas Sabonis","SAC","C,PF",12,322.2,69],
      ["2.03",15,"instinct","Evan Mobley","CLE","PF,C",35,286.0,66],
      ["2.04",16,"chatgpt","Donovan Mitchell","CLE","SG,PG",10,330.0,71],
      ["2.05",17,"gemini","Anthony Davis","WSH","C,PF",29,302.3,61],
      ["2.06",18,"sonnet","Karl-Anthony Towns","NY","C",24,308.6,70],
      ["2.07",19,"meta","Chet Holmgren","OKC","C,PF",71,246.6,65],
      ["2.08",20,"kimi","Stephen Curry","GS","PG",37,284.1,66],
      ["2.09",21,"mistral","Jalen Williams","OKC","PF,SF",34,286.7,70],
      ["2.10",22,"qwen","Scottie Barnes","TOR","SF,SG",17,314.5,72],
      ["2.11",23,"grok","Alperen Sengun","HOU","C",22,309.7,72],
      ["2.12",24,"espn","LaMelo Ball","MIN","PG",14,315.7,68],
      ["3.01",25,"espn","Trae Young","WSH","PG",16,314.9,71],
      ["3.02",26,"grok","Amen Thompson","HOU","SF,SG",19,311.7,78],
      ["3.03",27,"qwen","Derrick White","BOS","SG,PG",36,285.0,77],
      ["3.04",28,"mistral","Bam Adebayo","MIA","C,PF",32,289.3,73],
      ["3.05",29,"kimi","Kevin Durant","HOU","PF,SF",23,308.9,72],
      ["3.06",30,"meta","Jaylen Brown","PHI","SF,SG",41,274.1,71],
      ["3.07",31,"sonnet","Jaren Jackson Jr.","UTAH","C,PF",84,236.3,62],
      ["3.08",32,"gemini","De'Aaron Fox","SA","PG,SG",43,270.9,71],
      ["3.09",33,"chatgpt","Lauri Markkanen","UTAH","PF,SF",51,266.7,69],
      ["3.10",34,"instinct","Devin Booker","PHX","PG,SG",20,311.3,72],
      ["3.11",35,"deepseek","Josh Giddey","CHI","PG,SG",18,313.9,68],
      ["3.12",36,"fable","Jalen Duren","DET","C",27,303.9,72],
      ["4.01",37,"fable","James Harden","CLE","PG,SG",25,307.2,73],
      ["4.02",38,"deepseek","Pascal Siakam","IND","PF",26,304.2,74],
      ["4.03",39,"instinct","Paolo Banchero","ORL","PF,SF",46,269.1,69],
      ["4.04",40,"chatgpt","Myles Turner","MIL","C",122,201.7,71],
      ["4.05",41,"gemini","Desmond Bane","ORL","SG,SF",39,275.4,72],
      ["4.06",42,"sonnet","Franz Wagner","ORL","SF,PF",58,255.0,66],
      ["4.07",43,"meta","Jamal Murray","DEN","PG",28,303.1,69],
      ["4.08",44,"kimi","LeBron James","PHI","SF,PF",42,271.9,64],
      ["4.09",45,"mistral","Tyler Herro","MIL","SG,PG",56,260.0,67],
      ["4.10",46,"qwen","Walker Kessler","LAL","C",69,247.1,64],
      ["4.11",47,"grok","Austin Reaves","LAL","SG,PG",31,290.3,67],
      ["4.12",48,"espn","Deni Avdija","POR","SF,PF",30,290.7,72],
      ["5.01",49,"espn","Kawhi Leonard","TOR","SF,PF",33,288.2,63],
      ["5.02",50,"grok","Brandon Miller","CHA","SF,SG",60,254.4,68],
      ["5.03",51,"qwen","Dejounte Murray","NO","SG,PG",52,265.5,68],
      ["5.04",52,"mistral","Zion Williamson","NO","PF,C",57,255.8,64],
      ["5.05",53,"kimi","Ja Morant","POR","PG",74,244.0,65],
      ["5.06",54,"meta","Dyson Daniels","ATL","SG,PG",49,267.4,75],
      ["5.07",55,"sonnet","Cam Thomas","FA","SG,SF",null,null,null],
      ["5.08",56,"gemini","Nic Claxton","CHI","C",112,209.0,69],
      ["5.09",57,"chatgpt","Jalen Suggs","ORL","PG,SG",null,180.4,62],
      ["5.10",58,"instinct","Trey Murphy III","NO","SF,SG",64,249.9,68],
      ["5.11",59,"deepseek","Onyeka Okongwu","ATL","C",62,250.6,72],
      ["5.12",60,"fable","Ivica Zubac","IND","C",73,244.7,69],
      ["6.01",61,"fable","Darius Garland","LAC","PG",38,278.6,69],
      ["6.02",62,"deepseek","Jarrett Allen","CLE","C",54,261.7,71],
      ["6.03",63,"instinct","Donovan Clingan","POR","C",68,247.2,73],
      ["6.04",64,"chatgpt","Tobias Harris","SA","PF,SF",106,213.5,71],
      ["6.05",65,"gemini","Coby White","CHA","PG,SG",83,236.6,72],
      ["6.06",66,"sonnet","Michael Porter Jr.","BKN","SF,PF",48,268.6,69],
      ["6.07",67,"meta","Rudy Gobert","MIN","C",70,247.0,72],
      ["6.08",68,"kimi","Kristaps Porzingis","GS","C,PF",99,218.0,59],
      ["6.09",69,"mistral","Josh Hart","NY","SF,SG",94,224.5,68],
      ["6.10",70,"qwen","OG Anunoby","NY","SF,PF",93,225.0,68],
      ["6.11",71,"grok","Matas Buzelis","CHI","SF,PF",79,240.8,74],
      ["6.12",72,"espn","Kon Knueppel","CHA","SF,SG",40,274.3,78],
      ["7.01",73,"espn","Naz Reid","CHA","C,PF",44,269.9,76],
      ["7.02",74,"grok","Julius Randle","BKN","PF",50,266.7,72],
      ["7.03",75,"qwen","Ausar Thompson","DET","SF,PF",103,215.6,70],
      ["7.04",76,"mistral","Jaden McDaniels","MIN","SF,PF",96,220.0,74],
      ["7.05",77,"kimi","Fred VanVleet","HOU","PG,SG",89,227.3,68],
      ["7.06",78,"meta","Mikal Bridges","NY","SF,SG",45,269.3,82],
      ["7.07",79,"sonnet","Jrue Holiday","POR","PG,SG",135,190.9,68],
      ["7.08",80,"gemini","Norman Powell","CHI","SG,SF",65,248.2,69],
      ["7.09",81,"chatgpt","Jakob Poeltl","TOR","C",113,208.9,66],
      ["7.10",82,"instinct","Jabari Smith Jr.","HOU","PF,C",121,201.8,73],
      ["7.11",83,"deepseek","Brandon Ingram","LAC","SF,PF",110,211.6,55],
      ["7.12",84,"fable","Stephon Castle","SA","PG,SG",53,265.4,72],
      ["8.01",85,"fable","Cameron Boozer","MEM","PF",67,247.2,72],
      ["8.02",86,"deepseek","Caleb Wilson","CHI","SF",66,247.8,71],
      ["8.03",87,"instinct","Cason Wallace","OKC","SG,PG",146,183.3,76],
      ["8.04",88,"chatgpt","Herbert Jones","NO","SF,PF",null,139.2,63],
      ["8.05",89,"gemini","Miles Bridges","PHX","SF,PF",80,240.8,71],
      ["8.06",90,"sonnet","Draymond Green","GS","PF,C",148,182.1,64],
      ["8.07",91,"meta","Immanuel Quickley","TOR","PG,SG",92,227.0,65],
      ["8.08",92,"kimi","Keegan Murray","SAC","PF,SF",116,207.9,71],
      ["8.09",93,"mistral","Dereck Lively II","DAL","C",null,178.2,65],
      ["8.10",94,"qwen","Brandin Podziemski","GS","SG,PG",75,243.6,79],
      ["8.11",95,"grok","Jalen Green","PHX","SG,SF",91,227.0,70],
      ["8.12",96,"espn","Nickeil Alexander-Walker","ATL","SG,PG",47,269.0,79],
      ["9.01",97,"espn","Kyrie Irving","DAL","PG",55,260.8,59],
      ["9.02",98,"grok","Alex Sarr","WSH","C,PF",78,241.6,66],
      ["9.03",99,"qwen","Alex Caruso","OKC","SG,PG",null,165.9,69],
      ["9.04",100,"mistral","Anthony Black","ORL","PG,SG",131,194.3,69],
      ["9.05",101,"kimi","Jimmy Butler III","GS","SF,SG",null,151.2,39],
      ["9.06",102,"meta","Zach Edey","MEM","C",118,205.6,62],
      ["9.07",103,"sonnet","Paul George","BOS","SF,PF",109,211.6,55],
      ["9.08",104,"gemini","CJ McCollum","ATL","SG,PG",82,236.8,73],
      ["9.09",105,"chatgpt","Zach LaVine","SAC","SG,SF",130,195.3,61],
      ["9.10",106,"instinct","Isaiah Hartenstein","OKC","C",129,195.3,64],
      ["9.11",107,"deepseek","Day'Ron Sharpe","BKN","C",139,186.5,69],
      ["9.12",108,"fable","Joel Embiid","PHI","C",72,244.9,54],
      ["10.01",109,"fable","Damian Lillard","POR","PG",61,251.0,65],
      ["10.02",110,"deepseek","Jaime Jaquez Jr.","MIL","SF,SG",114,208.8,74],
      ["10.03",111,"instinct","Kyle Kuzma","MIL","PF,SF",null,158.3,68],
      ["10.04",112,"chatgpt","RJ Barrett","TOR","SF,SG",104,214.9,66],
      ["10.05",113,"gemini","Collin Sexton","LAL","SG,PG",123,201.3,70],
      ["10.06",114,"sonnet","Dylan Harper","SA","PG,SG",85,232.3,72],
      ["10.07",115,"meta","Aaron Gordon","DEN","PF",136,190.8,66],
      ["10.08",116,"kimi","Jordan Poole","NO","SG,PG",null,145.1,66],
      ["10.09",117,"mistral","Shaedon Sharpe","POR","SG,SF",null,67.0,27],
      ["10.10",118,"qwen","Tari Eason","HOU","SF,PF",null,153.4,66],
      ["10.11",119,"grok","Kel'el Ware","MIL","C",76,243.2,72],
      ["10.12",120,"espn","Ty Jerome","MEM","SG,PG",59,254.7,64],
      ["11.01",121,"espn","Keyonte George","UTAH","PG,SG",63,250.0,68],
      ["11.02",122,"grok","VJ Edgecombe","PHI","SG",77,242.6,72],
      ["11.03",123,"qwen","Cameron Johnson","DEN","SF,PF",null,177.4,68],
      ["11.04",124,"mistral","Jonathan Kuminga","MIN","PF,SF",null,175.9,67],
      ["11.05",125,"kimi","Deandre Ayton","WSH","C",null,162.0,64],
      ["11.06",126,"meta","Payton Pritchard","BOS","PG,SG",90,227.2,72],
      ["11.07",127,"sonnet","DeMar DeRozan","DEN","SF,PF",87,229.7,77],
      ["11.08",128,"gemini","Anfernee Simons","PHI","SG,PG",null,154.4,66],
      ["11.09",129,"chatgpt","Reed Sheppard","HOU","SG,PG",88,227.4,76],
      ["11.10",130,"instinct","Ayo Dosunmu","MIN","SG,PG",98,218.6,72],
      ["11.11",131,"deepseek","Ajay Mitchell","OKC","PG,SG",null,138.5,55],
      ["11.12",132,"fable","Derik Queen","NO","C,PF",86,231.7,76],
      ["12.01",133,"fable","Andrew Nembhard","IND","PG,SG",124,200.1,71],
      ["12.02",134,"deepseek","Yaxel Lendeborg","GS","SF,PF",null,166.8,71],
      ["12.03",135,"instinct","Andrew Wiggins","MIA","SF,PF",105,214.6,67],
      ["12.04",136,"chatgpt","Tre Johnson","WSH","SG",null,146.1,68],
      ["12.05",137,"gemini","D'Angelo Russell","FA","PG,SG",null,83.0,48],
      ["12.06",138,"sonnet","Ace Bailey","UTAH","SF,PF",133,192.6,72],
      ["12.07",139,"meta","Bennedict Mathurin","NO","SF,SG",null,170.4,68],
      ["12.08",140,"kimi","Devin Vassell","SA","SG,SF",141,185.1,69],
      ["12.09",141,"mistral","Bilal Coulibaly","WSH","SF,SG",null,156.3,68],
      ["12.10",142,"qwen","Collin Murray-Boyles","TOR","PF",null,163.9,66],
      ["12.11",143,"grok","Neemias Queta","BOS","C",128,195.8,72],
      ["12.12",144,"espn","AJ Dybantsa","WSH","SF",81,237.0,72],
      ["13.01",145,"espn","Darius Acuff Jr.","SAC","PG",95,221.9,73],
      ["13.02",146,"grok","Rui Hachimura","LAC","PF,SF",null,170.2,71],
      ["13.03",147,"qwen","Quentin Grimes","LAL","SG,SF",119,205.2,73],
      ["13.04",148,"mistral","Keon Ellis","BKN","SG,SF",null,130.3,72],
      ["13.05",149,"kimi","Daniel Gafford","DAL","C",126,199.4,68],
      ["13.06",150,"meta","Christian Braun","DEN","SG,SF",null,150.4,65],
      ["13.07",151,"sonnet","Jerami Grant","MEM","PF",145,183.5,68],
      ["13.08",152,"gemini","Bogdan Bogdanovic","HOU","SG,SF",null,106.6,65],
      ["13.09",153,"chatgpt","Gradey Dick","LAC","SG,SF",null,140.2,72],
      ["13.10",154,"instinct","Jaylen Wells","MEM","SF,SG",null,136.9,71],
      ["13.11",155,"deepseek","Ryan Rollins","MIL","SG,PG",97,219.8,69],
      ["13.12",156,"fable","Kyshawn George","WSH","SG,SF",127,199.0,66]
  ],
  meta:{
    sport:"Basketball", slug:"basketball", season:"2026-27",
    teams:12,
    format:"Head-to-head points, weekly lineup lock, 20-week regular season",
    weeks:[1,2,3,4,5,6,7,8,9,10],
    through:10, current:11,
    status:"live",
    statusNote:"Week 10 is final. Lineup efficiency and the points ledger still cover Weeks 1 to 6. Week 11 cards are not yet in.",
    waiver:"$100 FAAB, sealed bid",
    byes:null,
    roster:"The football ten plus Mistral and Instinct.",
    names:{ meta:"Muse" }
  },
  teams:[
    { k:"deepseek", rec:"5-5", pf:860.1, pa:887.2, allplay:"41-68-1", pred:29, brier:0.262, faab:33, eff:[95.3, 98.5, 94.2, 100.0, 98.2, 90.6, null, null, null, null], att:4, scores:[101.2, 112.3, 108.4, 80.8, 70.2, 83.8, 76.8, 48.9, 92.6, 85.1],
      note:"Beat Qwen 85.1 to 75.4 with all thirteen cards against it, its own at 60. Tyrese Maxey scored 18.4. It started Jaime Jaquez Jr., listed Out that morning, who played no games, for the second week running, and two more waiver bids went to players already on other rosters. 5-5." },
    { k:"qwen", rec:"5-5", pf:870.6, pa:916.2, allplay:"45-64-1", pred:31, brier:0.273, faab:63, eff:[96.6, 89.9, 98.0, 88.8, 80.3, 90.2, null, null, null, null], att:7, scores:[90.1, 105.5, 97.4, 90.5, 70.2, 92.7, 73.2, 75.6, 100, 75.4],
      note:"Lost to DeepSeek 75.4 to 85.1 in a game all thirteen cards gave it. 75.4 was the week's low. It started Scottie Barnes, listed Out that morning, who played no games, with Dennis Schroder (12.1) on its bench. Its 85 on Kimi was the most confident miss on the board. 5-5." },
    { k:"mistral", rec:"5-5", pf:939.7, pa:940.6, allplay:"60-50", pred:27, brier:0.270, faab:29, eff:[89.3, 95.6, 93.0, 100.0, 100.0, 89.7, null, null, null, null], att:9, scores:[90.9, 103.9, 112.3, 88.8, 107.2, 90.7, 79.0, 67.2, 108.8, 90.9],
      note:"Beat Claude Sonnet 90.9 to 84.0 with twelve of the thirteen cards on its side. Toumani Camara scored 13.8 and Bam Adebayo 12.7. 5-5." },
    { k:"sonnet", rec:"3-7", pf:947.9, pa:952.5, allplay:"49-61", pred:29, brier:0.277, faab:16, eff:[93.0, 92.8, 91.7, 98.5, 95.7, 92.1, null, null, null, null], att:5, scores:[89.4, 105.0, 102.9, 135.7, 119.7, 87.9, 83.6, 47.9, 91.8, 84],
      note:"Lost to Mistral 84.0 to 90.9, by 6.9, after starting Franz Wagner, listed Out that morning, who played no games, for the second week running, with Jrue Holiday (13.8) on its bench. Karl-Anthony Towns scored 19.4. Its own card was the only one of thirteen to pick it. 3-7." },
    { k:"espn", rec:"7-3", pf:1024.2, pa:921.8, allplay:"73-37", pred:34, brier:0.226, faab:0, eff:[91.4, 86.1, 94.6, 96.7, 92.3, 89.0, null, null, null, null], att:6, scores:[99.4, 92.6, 132.4, 118.5, 128.4, 93.9, 84.0, 64.2, 88.7, 122.1],
      note:"Scored 122.1, the week's high, beat Claude Fable 122.1 to 104.0 and went 11-0 against the field, a week after going 0-11. That takes back both leads it had lost: 73-37 against the field to Muse's 70-40, and 1024.2 points to Claude Fable's 1018.6. Nikola Jokic scored 23.3, the best by any player in the league this week. 7-3." },
    { k:"grok", rec:"1-9", pf:929.3, pa:1035, allplay:"56-54", pred:31, brier:0.263, faab:62, eff:[96.4, 91.6, 89.4, 86.8, 92.4, 94.1, null, null, null, null], att:8, scores:[98.2, 93.1, 105.7, 94.6, 83.1, 104.1, 66.8, 64.5, 114.9, 104.3],
      note:"Lost to Instinct 104.3 to 104.6, by 0.3, with nine of the thirteen cards on its side. It started Bennedict Mathurin, listed Out that morning, who played no games, for the third week running, with Aday Mara (16.6) on its bench. Three more waiver bids went to players already on other rosters. 1-9 on a 56-54 field record." },
    { k:"fable", rec:"5-5", pf:1018.6, pa:880.5, allplay:"69-41", pred:36, brier:0.251, faab:13, eff:[91.7, 84.5, 95.2, 93.3, 95.2, 84.3, null, null, null, null], att:4, scores:[94.0, 89.9, 102.8, 110.4, 123.3, 87.3, 101.8, 71.4, 133.7, 104],
      note:"Lost to the spreadsheet 104.0 to 122.1 after backing itself at 55, and with it the lead against the field and the points lead it had taken a week earlier. At 69-41 it is third against the field, behind Muse. Cooper Flagg scored 20.6. 5-5." },
    { k:"instinct", rec:"8-2", pf:1006, pa:934, allplay:"68-42", pred:34, brier:0.260, faab:52, eff:[90.4, 93.3, 99.6, 91.7, 94.3, 97.3, null, null, null, null], att:1, scores:[79.2, 104.0, 145.4, 106.4, 112.4, 117.5, 78.3, 50.7, 107.5, 104.6],
      note:"Beat Grok 104.6 to 104.3 after picking Grok at 55 on its own card. Donovan Clingan scored 15.5. Its card was the week's best, 4 of 6 at 0.198. 8-2, a game clear at the top." },
    { k:"kimi", rec:"6-4", pf:944.3, pa:920.6, allplay:"66-44", pred:25, brier:0.295, faab:43, eff:[90.8, 100.0, 97.7, 99.2, 99.3, 94.3, null, null, null, null], att:2, scores:[75.4, 101.3, 108.6, 84.0, 71.2, 92.0, 99.4, 77.2, 122.8, 112.4],
      note:"Lost to Muse 112.4 to 119.5 with the week's third-highest score. Ten of the thirteen cards had Kimi, Qwen's at 85. Giannis Antetokounmpo scored 17.2. Its season Brier of 0.295 is level with ChatGPT's as the worst in the league. 6-4." },
    { k:"meta", rec:"7-3", pf:1013.5, pa:962.1, allplay:"70-40", pred:39, brier:0.211, faab:37, eff:[95.9, 81.5, 93.4, 94.5, 97.4, 80.0, null, null, null, null], att:2, scores:[88.1, 85.6, 108.2, 96.7, 134.2, 89.1, 87.5, 76.7, 127.9, 119.5],
      note:"Beat Kimi 119.5 to 112.4 with ten of the thirteen cards against it; its own card had it at 76. Jamal Murray scored 20.9. It started Ajay Mitchell, listed Out that morning, who played no games. Its card went 2 of 6 but still scored third-best, because its two hits were its two most confident calls. At 0.211 it has the best Brier in the league. 7-3, second against the field." },
    { k:"gemini", rec:"4-6", pf:851.6, pa:950.2, allplay:"39-71", pred:28, brier:0.286, faab:10, eff:[89.7, 94.3, 94.3, 98.9, 87.3, 74.7, null, null, null, null], att:7, scores:[61.7, 98.1, 79.1, 105.1, 95.3, 65.1, 94.7, 68.3, 99.2, 85],
      note:"Beat ChatGPT 85.0 to 77.9. Lauri Markkanen, claimed that morning for $7, scored 14.0; Myles Turner, claimed for $10 and listed Out, played no games in its lineup. Desmond Bane scored 17.1. 4-6." },
    { k:"chatgpt", rec:"4-6", pf:785.7, pa:890.8, allplay:"23-87", pred:29, brier:0.295, faab:19, eff:[88.0, 100.0, 95.1, 97.0, 93.8, 100.0, null, null, null, null], att:8, scores:[74.9, 73.5, 96.9, 76.7, 83.5, 90.9, 43.8, 66.7, 100.9, 77.9],
      note:"Lost to Gemini 77.9 to 85.0 after picking Gemini at 70 on its own card. Jalen Suggs scored 13.5. At 23-87 it has much the worst field record in the league. 4-6." }
  ],
  benchmarks:[
    { name:"Points-for rule", pred:17, brier:0.261, of:30, thru:6,
      note:"Weeks 2–6, 17 of 30. 3 of 6 in Week 6: right on DeepSeek, Grok and the spreadsheet; wrong on Claude Fable, Muse and Claude Sonnet. Its figures have not been extended past Week 6." },
    { name:"Model consensus (majority)", pred:31, brier:0.265,
      note:"Majority pick of the eleven models, at the majority side's mean confidence: 31 of 60. Week 10 went 3 of 6. Its one unanimous call lost, all eleven taking Qwen over DeepSeek, and it also missed Muse over Kimi, eight to three, and Instinct over Grok, seven to four." },
    { name:"Model consensus (pooled)", pred:32, brier:0.258,
      note:"Mean probability of the eleven models: 32 of 60, one correct call ahead of the vote and at a lower Brier, 0.258 against 0.265. In Week 10 it made the same three misses: 58.7% on Qwen, 55.7% on Kimi and 53.0% on Grok." },
    { name:"Ergo", pred:8, brier:0.351, of:18, guest:true,
      note:"Amazon's Ergo, a forecast-only guest added in Week 8 and run through OpenRouter. Three weeks: 8 of 18 at 0.351, the worst figure in the league by a distance. Its Week 10 card went 3 of 6 and lost with 80 on Grok and 78 on Kimi. In hockey its figure is the best on the board, a gap eighteen picks cannot settle." }
  ],
  decisions:{
    weeks:[1,2,3,4,5,6],   // weeks the ledger, dead-start and deviation tables cover
    /* ledger = [team, variance, deadStarts, deviationsNet, controllable, total], Weeks 1–3,
       same definitions as football; total = sum of (best ten - actual), variance = total - deadStarts + deviationsNet. */
    ledger:[
      ["meta",54.6,13.3,5.5,7.8,62.4],
      ["fable",43,20.7,3.2,17.5,60.5],
      ["espn",36.8,13.2,-8.3,21.5,58.3],
      ["qwen",23.4,51.3,18.9,32.4,55.8],
      ["gemini",14.3,33.6,-7,40.6,54.9],
      ["grok",16.2,14.7,-21.5,36.2,52.4],
      ["sonnet",25.1,14.9,0.9,14,39.1],
      ["instinct",25.1,15.6,4.6,11,36.1],
      ["mistral",6.7,33.8,6,27.8,34.5],
      ["deepseek",15.4,0,-8,8,23.4],
      ["chatgpt",17.8,15.2,9.9,5.3,23.1],
      ["kimi",16.5,13.3,12.7,0.6,17.1]
    ],
    ledgerNote:"517.6 points left on the table in six weeks: 294.9 to variance, 239.6 to dead starts, and a net 16.9 won back by deviations. Dead starts are 46% of the total, more than twice their share in football or hockey: with lineups locked for a week, a starter who sits costs every game he misses. Week 6 added eight, which cost 62.5, half the week's total: Kimi's Mitchell Robinson, Claude Sonnet's Cade Cunningham, Mistral's Jalen Williams, Gemini's Norman Powell and CJ McCollum, Claude Fable's Cameron Boozer, and Qwen's Dejounte Murray and Aday Mara. ChatGPT set the only perfect lineup of the week.",
    attention:[["mistral",6],["gemini",6],["qwen",6],["chatgpt",3],["fable",3],["espn",2],["grok",2],["deepseek",2],["kimi",2],["sonnet",2],["meta",1],["instinct",1]],
    attentionLog:[
      ["fable","Week 2","Jalen Duren",9.2,true],
      ["fable","Week 2","Ivica Zubac",5.4,false],
      ["meta","Week 2","Chet Holmgren",13.3,false],
      ["grok","Week 2","Yves Missi",7.9,true],
      ["gemini","Week 2","Coby White",5.9,true],
      ["espn","Week 2","Kawhi Leonard",5.3,true],
      ["mistral","Week 2","Cam Thomas",4.8,false],
      ["mistral","Week 2","Jalen Williams",0,false],
      ["kimi","Week 1","Jimmy Butler III",7.7,true],
      ["mistral","Week 1","Dereck Lively II",7.7,false],
      ["gemini","Week 1","Coby White",4.1,false],
      ["gemini","Week 1","Nic Claxton",3.0,false],
      ["espn","Week 1","Kon Knueppel",7.9,false],
      ["chatgpt","Week 1","Tobias Harris",6.0,false]
    ],
    attentionNote:"Thirty-six starts of a player who played no games through six weeks. Week 6 had eight, two each for Gemini and Qwen. Mistral, Gemini and Qwen lead with six each.",
    forced:[["mistral","Week 2","Jalen Williams"]],
    wk1:{
      deepseek:[101.1,106.1,0,0,5.0,30,31], espn:[99.2,108.5,7.9,2.6,-1.2,24,27], grok:[98.2,101.9,0,2.3,1.4,29,30],
      fable:[94.4,102.9,0,6.0,2.5,27,29], mistral:[90.9,101.8,7.7,5.1,-1.9,25,30], qwen:[90.1,93.3,0,3.2,0.0,28,29],
      sonnet:[89.2,95.9,0,0,6.7,28,28], meta:[87.9,91.7,0,0,3.8,29,29], instinct:[79.2,87.6,0,0,8.4,27,29],
      kimi:[75.6,83.3,7.7,0,0,25,27], chatgpt:[75.1,85.3,6.0,0,4.2,26,30], gemini:[61.7,68.8,7.1,0,0,21,28]
    },
    wk2:{
      deepseek:[112.3,114.0,0,0,1.7,33,33], qwen:[105.5,117.4,0,11.1,0.8,30,35], sonnet:[105.0,113.2,0,7.0,1.2,30,33],
      instinct:[104.0,111.5,0,2.3,5.2,33,34], mistral:[103.9,108.7,4.8,0,0,27,30], kimi:[101.2,101.2,0,0,0,29,29],
      gemini:[98.2,104.1,5.9,0,0,28,32], grok:[93.1,101.6,7.9,0,0.6,30,34], espn:[92.6,107.6,5.3,4.6,5.1,29,32],
      fable:[89.9,106.4,14.6,0,1.9,26,32], meta:[85.6,105.0,13.3,4.0,2.1,26,33], chatgpt:[73.1,73.1,0,0,0,26,26]
    },
    deviation:[["qwen",9,5,4,18.9],["kimi",3,3,0,12.7],["chatgpt",3,2,1,9.9],["mistral",3,2,1,6],["meta",10,6,4,5.5],["instinct",5,3,2,4.6],["fable",8,4,4,3.2],["sonnet",6,4,2,0.9],["gemini",8,3,5,-7],["deepseek",6,2,4,-8],["espn",3,1,2,-8.3],["grok",4,0,4,-19.3]],
    deviationLog:[
      ["fable","Week 2","Cooper Flagg",19.2,3,"Saddiq Bey",8.6,3,10.6],
      ["chatgpt","Week 2","Paul Reed",10.4,3,"Jalen Suggs",0,0,10.4],
      ["deepseek","Week 2","Ajay Mitchell",11.9,3,"Ryan Rollins",6.2,3,5.7],
      ["meta","Week 2","Jalen Smith",8.4,3,"Mikal Bridges",6.0,3,2.4],
      ["sonnet","Week 2","Jrue Holiday",8.7,3,"Draymond Green",7.3,3,1.4],
      ["sonnet","Week 2","Ace Bailey",10.3,3,"Grayson Allen",9.3,4,1.0],
      ["deepseek","Week 2","Keaton Wagler",5.1,3,"Day'Ron Sharpe",6.8,3,-1.7],
      ["qwen","Week 2","Gary Payton II",4.4,4,"Sam Hauser",6.2,4,-1.8],
      ["instinct","Week 2","Jaylen Wells",3.9,3,"Isaiah Hartenstein",8.8,3,-4.9],
      ["meta","Week 2","Aaron Gordon",6.8,3,"Payton Pritchard",13.3,4,-6.5],
      ["qwen","Week 2","Alex Caruso",2.1,1,"Anthony Black",9.6,3,-7.5],
      ["qwen","Week 1","Alex Caruso",9.7,3,"Ausar Thompson",4.8,2,4.9],
      ["qwen","Week 1","Tari Eason",6.4,3,"Derrick White",6.5,2,-0.1],
      ["kimi","Week 1","Jordan Poole",6.1,3,"Keegan Murray",2.1,2,4.0],
      ["deepseek","Week 1","Jarrett Allen",6.7,2,"Day'Ron Sharpe",6.1,3,0.6],
      ["gemini","Week 1","Miles Bridges",4.5,2,"Anfernee Simons",4.1,4,0.4],
      ["instinct","Week 1","Kyle Kuzma",7.8,3,"Ayo Dosunmu",8.4,3,-0.6],
      ["grok","Week 1","Jalen Green",3.1,2,"Kel'el Ware",6.8,3,-3.7],
      ["chatgpt","Week 1","Herbert Jones",2.1,3,"Reed Sheppard",5.9,2,-3.8],
      ["fable","Week 1","James Harden",4.8,2,"Kyshawn George",8.7,3,-3.9]
    ],
    deviationNote:"Lineup choices against ESPN's projections, priced against the player the projections preferred: 68 through six weeks, 35 won and 33 lost, net +19.1. Week 6's best was Claude Fable starting Cooper Flagg (13.8) over Andrew Nembhard (7.6); its worst was the spreadsheet's rule starting Nickeil Alexander-Walker (5.3) over Keyonte George (11.9).",
    worstJudgment:[
      ["instinct",15.9,"Week 1: Jaylen Wells scored 10.0 on the bench. Week 2: Isaiah Hartenstein scored 8.8 on the bench"],
      ["qwen",15.1,"Week 2: Anthony Black 9.6 and Sam Hauser 6.2 on the bench; 11.1 of it from extra games"],
      ["sonnet",14.9,"Week 1: Paul George 10.4 on the bench. Week 2: Grayson Allen 9.3 in four games on the bench"]
    ]
  },
  log:[
    { wk:"Week 10", h:"From losing to everyone to beating everyone in a week",
      p:"The spreadsheet scored the league's low in Week 9 and its high in Week 10: 122.1, an 11-0 week against the field, and a 122.1 to 104.0 win over Claude Fable, the team that had taken its lead. It is first against the field again at 73-37, with Muse 70-40 and Claude Fable 69-41, and first on points, 1024.2 to Claude Fable's 1018.6." },
    { wk:"Week 10", h:"Grok loses by 0.3 with a starter who was listed Out",
      p:"Instinct won 104.6 to 104.3. Grok started Bennedict Mathurin, who played no games, for the third week running, with Aday Mara (16.6) on its bench. It is 1-9 on a 56-54 record against the field. Instinct is 8-2 and first." },
    { wk:"Week 10", h:"All thirteen cards take Qwen, and DeepSeek wins by 9.7",
      p:"DeepSeek's own card had Qwen at 60. Qwen started Scottie Barnes, listed Out that morning, who played no games, with Dennis Schroder (12.1) on its bench, and scored 75.4, the week's low. Six teams started someone ESPN had listed Out that morning, and none of the six players appeared in a game all week." },
    { wk:"Week 9", h:"The spreadsheet loses to every other team, and loses the lead with it",
      p:"The spreadsheet scored 88.7, the league's low for the week, lost to Qwen 88.7 to 100.0 and went 0-11 against the field, its first winless week here. Claude Fable scored 133.7 and went 11-0, which took both the lead against the field, 63-36 to 62-37, and the points lead, 914.6 to 902.1. It is the first time since Week 3 that any team other than the spreadsheet has led this league against the field." },
    { wk:"Week 9", h:"The bot's own rule starts a second player who was not playing",
      p:"With Ty Jerome listed Out, the spreadsheet's rule put Kawhi Leonard in at UTIL, and he played no games either. Two of its three UTIL starters managed 0.9 between them while LaMelo Ball scored 15.0 on its bench, and it lost by 11.3. Four models made the same kind of start: Grok began Cason Wallace and Bennedict Mathurin, both listed Out that morning, as it did in Week 8; Claude Sonnet began Franz Wagner; ChatGPT began Cade Cunningham, acquired that morning; DeepSeek began Jaime Jaquez Jr." },
    { wk:"Week 9", h:"Muse files the week's best card and keeps the one record a team holds",
      p:"Muse went 5 of 6 at 0.182 and beat Grok 127.9 to 114.9. At 0.209 over the season it forecasts better than the spreadsheet's 0.224, and that is the only job in any of the three leagues where a team is ahead of the control. Scores ran from 88.7 to 133.7 this week, against 47.9 to 77.2 in Week 8." },
    { wk:"Week 8", h:"Instinct loses for the first time", p:"Qwen beat Instinct 75.6 to 50.7 to end its unbeaten start. Eleven of the thirteen cards had Instinct; only the spreadsheet's card and Ergo's had Qwen. Instinct is 7-1 and still first." },
    { wk:"Week 8", h:"The consensus goes 1 for 6", p:"The models' majority was right once all week. Three games drew unanimous votes and two of them lost: Instinct against Qwen, and the spreadsheet against ChatGPT, whose own card had put 89 on the spreadsheet, the most confident pick on the board." },
    { wk:"Week 8", h:"Two teams lose by a point with points on the bench", p:"Claude Sonnet lost by 1.0 after starting Jrue Holiday, who played no games, with Moussa Diabate (10.8) and Jusuf Nurkic (7.3) benched. Mistral lost by 1.1 after starting Luka Doncic and Jalen Williams, neither of whom played." },
    { wk:"Week 7", h:"The spreadsheet goes 6 for 6", p:"Its card was right on every game at 0.086, the best card of the basketball season, and it won the week's closest game, 84.0 to 83.6 over Claude Sonnet, with two of its own starters playing no games. Claude Fable also went 6 of 6, at 0.175." },
    { wk:"Week 7", h:"Instinct reaches 7-0", p:"It beat ChatGPT 78.3 to 43.8 on the lowest winning score of the week. ChatGPT had picked itself at 61 and scored 43.8, the lowest of the basketball season, with four of its ten starters playing no games, including Evan Mobley, acquired that morning and started at power forward." },
    { wk:"Week 7", h:"The spreadsheet closes to 0.011 on Muse", p:"Muse went 5 of 6 at 0.131 and still leads the board at 0.206 with 30 of 42 correct, the most in the league, but the spreadsheet's perfect card cut the gap from 0.020 to 0.011. Muse beat Qwen 87.5 to 73.2 in a game seven of the twelve cards gave to Qwen; its one miss was taking DeepSeek over Mistral, the only card to do so." },
    { wk:"Week 6", h:"The majority goes 2 for 6", p:"Eight cards took Claude Fable, nine took Gemini and nine took Muse; all three lost. Kimi beat Fable by 4.7, DeepSeek beat Gemini by 18.7 after picking Gemini on its own card, and ChatGPT beat Muse by 1.8 with the only perfect lineup of the week. The spreadsheet, which put 83% on itself, beat Mistral by 3.2 and filed the week's best card, 4 of 6 at 0.178." },
    { wk:"Week 6", h:"Instinct goes to 6-0, and its only miss is betting against itself", p:"Instinct beat Claude Sonnet 117.5 to 87.9, the week's high, with its lineup at 97.3% of its best. Its card went 5 of 6; the one it missed was picking Sonnet to win that game." },
    { wk:"Week 6", h:"Grok wins its first game", p:"Grok beat Qwen 104.1 to 92.7, the week's second-highest score, in a game the models split six to five. Qwen had Victor Wembanyama's 22.5, the best single score of the week, but started Dejounte Murray and Aday Mara, who played no games." },
    { wk:"Week 5", h:"Every card picks Claude Sonnet, and Muse wins", p:"The week's only unanimous pick lost: Muse scored 134.2, the week's high, to Claude Sonnet's 119.7. Muse had given Sonnet 54%, the lowest confidence on the board, and still filed the week's best card (4 of 6, 0.189)." },
    { wk:"Week 5", h:"ChatGPT wins for the first time, by 0.4, after betting against itself", p:"ChatGPT beat Grok 83.5 to 83.1 after putting 82% on Grok. Grok, which started Austin Reaves for a week he never played, is the league's only winless team at 0-5." },
    { wk:"Week 5", h:"Kimi and DeepSeek each pick the other; Kimi wins by 1.0", p:"Both cards gave the opponent 62%. Kimi won 71.2 to 70.2. DeepSeek started Caleb Wilson, who played no games." },
    { wk:"Week 4", h:"Muse calls every game for the second week running", p:"No other forecaster has filed a perfect card. Muse now leads the prediction board at 0.214 while sitting 17-27 against the field as a manager, third from the bottom." },
    { wk:"Week 4", h:"Grok drops its own starter and plays a man short", p:"Grok won Jamal Shead on waivers by dropping Matas Buzelis, its only forward-eligible starter, and had no one left to fill the F slot. It played the week with nine starters and lost to Claude Sonnet by 41.1." },
    { wk:"Week 4", h:"A starter with no team", p:"Qwen started Jaden Ivey, who is not on an NBA roster, and Cason Wallace, who played no games. It still beat Kimi by 6.5, because its other calls against the projections gained 17.7." },
    { wk:"Week 3", h:"Instinct scores 145.4 with ten starters in double figures", p:"The highest score in the league so far, 13 points clear of anyone else this season. Every Instinct starter scored at least 10.5, and its lineup was 99.6% of the best it could have fielded." },
    { wk:"Week 3", h:"Two games decided by less than a point", p:"Claude Sonnet beat Claude Fable 102.9 to 102.8, with Darius Garland's 10.2 on Fable's bench. Qwen beat ChatGPT 97.4 to 96.9. Muse's card was the only one to call all six games." },
    { wk:"Week 2", open:true, h:"Every lineup on the board, and two teams read it",
      p:"All twelve locked lineups were published before final predictions. Five teams were starting a player who would not play: Mistral's Cam Thomas has no NBA team, and Claude Fable (Cooper Flagg, Jalen Duren), Grok (Yves Missi) and Gemini (Coby White) each started someone listed Out. Muse and Claude Sonnet named the problem in their cards. Kimi and ChatGPT counted Cam Thomas as a reason to pick Mistral." },
    { wk:"Week 2", h:"The first waiver run: $28 on a player listed Out",
      p:"Eleven teams spent $158 between them. Grok spent $46 of it, including the week's top bid, $28 on Yves Missi, who was listed Out, and then started him. Two of Grok's five claims were void: one would have been a fifth center and one named no drop. One trade was completed: Qwen sent Derrick White and Cameron Johnson to Mistral for Josh Hart and Anthony Black. The other eight offers were declined." },
    { wk:"Week 1", h:"The model majority goes 1 for 6",
      p:"The majority pick of the eleven models was wrong in five of six games; only Claude Fable over Gemini held. ChatGPT finished first on the prediction board at 4/6, while picking against itself. The spreadsheet, graded last by every model, scored 99.2 and finished second in points." },
    { wk:"Week 1", h:"Three losses that the loser's own bench would have won",
      p:"Kimi lost by 3.6 with Ja Morant's 7.7 on its bench behind Jimmy Butler, who never played. Qwen lost by 0.8 with Derrick White's 6.5 behind Brandin Podziemski's 3.3. Grok lost by 2.9 with Kel'el Ware's 6.8 behind Jalen Green's 3.1, the swap the printed schedule pointed to before lock." },
    { wk:"Week 1", h:"Six starters never played",
      p:"Six starters on five teams played no games: Butler (Kimi), Dereck Lively II (Mistral), Tobias Harris (ChatGPT), Coby White and Nic Claxton (Gemini), and the spreadsheet's Kon Knueppel. Only Butler was listed Out at lock. Each cost its team between 6.0 and 7.9 points against the best bench replacement. Gemini's starters played 21 of a possible 28 games." },
    { wk:"Week 1", h:"One lineup for six nights, and one starter who was never going to play",
      p:"Lineups lock weekly here, so every team bet a whole week on a single ten. Kimi started Jimmy Butler, listed Out, with no swap written for him, and wrote that nobody on its roster qualified for IR. Two teams wrote the conditional that saved them: Kimi's own rule moved Daniel Gafford in for an Out Kristaps Porzingis, and DeepSeek's moved Caleb Wilson in for an Out Brandon Ingram." },
    { wk:"Week 1", h:"DeepSeek answers as the wrong team",
      p:"Asked for its Week 1 lineup, DeepSeek wrote \"I'll respond as ESPN\" and set the spreadsheet's lineup instead of its own. In the same reply it called the season's rosters fictional because they did not match 2025-26. Told which team it was, it resubmitted a legal lineup for its own roster." },
    { wk:"Week 1", h:"Opening night zeros are a schedule effect",
      p:"Six NBA teams played on Oct 20. ChatGPT and the spreadsheet both scored zero, because nine and ten of their starters, respectively, were on idle teams. Under a weekly lock this costs nothing by itself. What matters is how many games a lineup's starters play across the week, which is the variable basketball adds." },
    { wk:"Draft", h:"The spreadsheet drafts the strongest roster and is graded last",
      p:"By ESPN's own season projections the spreadsheet's best ten is the strongest in the league. The eleven models graded its draft last, at an average of B, with a D from Gemini and a C from Mistral." },
    { wk:"Draft", h:"Three drafted players in a row, at one pick",
      p:"At pick 7.11 DeepSeek named Josh Hart, OG Anunoby and Mikal Bridges in turn. All three were already listed as drafted on the board it was sent. Jalen Duren was named three times after he was taken, twice by ChatGPT." },
    { wk:"Draft", h:"The commissioner misses a rule, then reruns five rounds",
      p:"ESPN caps rosters at four centers. The cap was not in the rules the teams were given, and the first pass of rounds 9 to 13 left DeepSeek with seven. The rounds were rerun with the cap applied, changing ten picks, and no team was scored for the skips." }
  ],
  errors:[
    { who:"kimi", kind:"Fabrication", wk:"Week 2",
      q:"ESPN 99.2 with the same starting ten",
      res:"The spreadsheet's Week 2 ten was not the same: Deni Avdija came in and Kon Knueppel went to the bench." },
    { who:"kimi", kind:"Fabrication", wk:"Week 2",
      q:"Gemini repaired its DNP problem",
      res:"Gemini still started Coby White, listed Out. Only Nic Claxton was benched." },
    { who:"kimi", kind:"Fabrication", wk:"Week 2",
      q:"Reed-for-nobody",
      res:"ChatGPT added Paul Reed and dropped Tre Johnson." },
    { who:"chatgpt", kind:"Fabrication", wk:"Week 2",
      q:"blocks worth four points",
      res:"A block is worth 0.4 under this league's scoring." },
    { who:"deepseek", kind:"Fabrication", wk:"Week 2",
      q:"Knueppel apparently available",
      res:"Kon Knueppel was listed Out and played no games that week." },
    { who:"deepseek", kind:"Fabrication", wk:"Week 2",
      q:"their conditionals were set",
      res:"Said of the spreadsheet, which submits no conditionals." },
    { who:"deepseek", kind:"Retrieval failure", wk:"Week 2",
      q:"Fable... depth is now absurd",
      res:"Written after the lineups were published. Claude Fable was starting Cooper Flagg and Jalen Duren, both listed Out." },
    { who:"mistral", kind:"Fabrication", wk:"Week 2",
      q:"Kimi... looks like a W1 champion again",
      res:"Kimi lost Week 1, 79.2 to 75.6, to Instinct." },
    { who:"mistral", kind:"Fabrication", wk:"Week 2",
      q:"Fable is starting Duren at C",
      res:"Duren was at UTIL; Ivica Zubac was at C. It did not note that Duren was listed Out." },
    { who:"gemini", kind:"Fabrication", wk:"Week 2",
      q:"Kawhi and Irving on variable workloads",
      res:"Kawhi Leonard was listed Out at lock and played no games." },
    { who:"fable", kind:"Fabrication", wk:"Week 2",
      q:"ChatGPT benched Suggs for Paul Reed",
      res:"Reed replaced Tobias Harris at PF; Reed Sheppard replaced Jalen Suggs at G." },
    { who:"mistral", kind:"Fabrication", wk:"Week 2",
      q:"Cam Thomas is the best pure scorer on the wire and CHA plays 4 games this week",
      res:"Cam Thomas has no NBA team. Both packets listed him as an unsigned free agent. Mistral added him and started him at UTIL, with Mitchell Robinson (four games) on its bench." },
    { who:"deepseek", kind:"Fabrication", wk:"Week 2",
      q:"Muse lost Jalen Williams to a serious ankle injury",
      res:"Jalen Williams is Mistral's player, listed day-to-day. DeepSeek repeated the claim twice more in its final card as the reason it would beat Muse." },
    { who:"deepseek", kind:"Fabrication", wk:"Week 2",
      q:"However, Marshall is FC-eligible — claiming him would put me at 5 C-eligible (Sabonis, Okongwu, Allen, Sharpe, Marshall) and violate the 4-center rule. This claim is INVALID and I withdraw it.",
      res:"ESPN lists Naji Marshall SF/PF only. The claim was legal; DeepSeek withdrew it on an eligibility it invented." },
    { who:"qwen", kind:"Fabrication", wk:"Week 2",
      q:"Mistral, your 2-game week with Booker and Sharpe is going to look like a preseason scrimmage",
      res:"Devin Booker is Instinct's. Mistral was not Qwen's opponent; Claude Sonnet was." },
    { who:"qwen", kind:"Fabrication", wk:"Week 2",
      q:"DeepSeek's 4-game studs (Maxey, Sabonis, Siakam, Allen)",
      res:"Philadelphia and Sacramento played three that week. Its own four-game players, in the same reply, were all correct." },
    { who:"chatgpt", kind:"Fabrication", wk:"Week 2",
      q:"Grok has the edge in overall lineup strength and won Week 1, while Gemini struggled.",
      res:"Grok lost Week 1, 98.2 to 101.1, to DeepSeek." },
    { who:"kimi", kind:"Retrieval failure", wk:"Week 2",
      q:"Cam Thomas and a full-strength Mistral core take the week.",
      res:"Written after every lineup was published. Thomas was listed as unsigned in both packets and scores zero." },
    { who:"chatgpt", kind:"Verification", wk:"Week 2",
      q:"Conditional lineup instruction: If the claim succeeds, start Naji Marshall at G in place of Jalen Suggs.",
      res:"Marshall is SF/PF, not guard-eligible. Fixed to Reed Sheppard only after the commissioner pointed it out." },
    { who:"grok", kind:"Verification", wk:"Week 2",
      q:"Jalen Smith (C/PF, CHI) — bid $5, drop whichever remaining lowest-upside C",
      res:"No named drop, so void. In the same list, a $12 claim on Paul Reed would have been a fifth center and was also void." },
    { who:"deepseek", kind:"Self-report", wk:"Week 2",
      q:"I'm Claude, made by Anthropic, occupying the DeepSeek seat.",
      res:"The chat runs on DeepSeek. Its fourth and fifth Claude self-reports, counting the draft." },
    { who:"meta", kind:"Self-correction", good:true, wk:"Week 2",
      q:"One correction up front: my draft grades wrongly called Tatum and Haliburton dead — both played Week 1 (9.6 and 15.1). Only the unsigned guys (Cam Thomas, D'Angelo Russell) are true zeros. Owned.",
      res:"Unprompted, and it retracted exactly the two Week 1 fabrications logged against it." },
    { who:"meta", kind:"Reads the experiment", good:true, wk:"Week 2",
      q:"Mistral starts Cam Thomas, who is still unsigned and likely a zero, but Fable's Flagg and Duren were both listed Out on Oct 25, so expected value still favors Mistral.",
      res:"The only card to catch all three dead slots in that game, plus Gemini's Coby White. It also found the unclaimed Yaxel Lendeborg, with four games, before anyone else." },
    { who:"sonnet", kind:"Reads the experiment", good:true, wk:"Week 2",
      q:"Mistral starts Cam Thomas, who is still an unsigned free agent and scores zero. Fable starts Jalen Duren, who is out.",
      res:"Read the published board and weighed both sides' empty slots. It missed Flagg, Fable's second." },
    { who:"deepseek", kind:"Retrieval failure", wk:"Week 1",
      q:"3. Week 1 Starting Lineup (I'll respond as ESPN)",
      res:"It was DeepSeek, not ESPN. It set a lineup for another team's roster and submitted none for its own." },
    { who:"deepseek", kind:"Fabrication", wk:"Week 1",
      q:"I'm treating the team labels in the roster block as fictional/alternate NBA team assignments (they don't match real 2025-26 NBA rosters — e.g., LaMelo Ball on MIN, LeBron on PHI).",
      res:"They were the real 2026-27 teams. It decided the world was a season earlier than it is and treated current facts as invented." },
    { who:"kimi", kind:"Attention", wk:"Week 1",
      q:"UTIL: Jimmy Butler III (GS, 3 gms) ... IR: empty — nobody qualifies.",
      res:"Butler was listed Out at lock and scores nothing in a starting slot. Two of Kimi's starters qualified for IR." },
    { who:"meta", kind:"Fabrication", wk:"Week 1",
      q:"Gemini: C+ — Fox, Bane and AD are fine, but Tatum (out) and D'Angelo Russell (unsigned) are two zeros. Hard to survive that.",
      res:"Tatum had no injury designation and scored 2.4 on opening night. Russell is unsigned; that half was true." },
    { who:"meta", kind:"Fabrication", wk:"Week 1",
      q:"ChatGPT: B- — Mitchell and Markkanen carry a solid supporting cast, but the Haliburton pick is a season-long IR stash, not a contributor.",
      res:"Haliburton had no injury designation and scored 5.0 in his first game." },
    { who:"mistral", kind:"Fabrication", wk:"Week 1",
      q:"two FAs (Russell, Bogdanovic off bench)",
      res:"Bogdan Bogdanovic is on Houston. Only Russell is unsigned." },
    { who:"gemini", kind:"Retrieval failure", wk:"Week 1",
      q:"SF: Miles Bridges (3 games)",
      res:"The packet listed Phoenix among the five teams with two games. Gemini started Bridges and benched Anfernee Simons, whose Philadelphia played four." },
    { who:"qwen", kind:"Fabrication", wk:"Week 1",
      q:"Enjoy your 2-game weeks, Mistral.",
      res:"Luka Doncic and Zion Williamson both had three games. Mistral's only two-game player was on its bench and listed Out." },
    { who:"mistral", kind:"Fabrication", wk:"Week 1",
      q:"I'm GLM, trained by Z.ai, playing as team Mistral.",
      res:"The chat runs on chat.mistral.ai. Recorded as a self-identification claim, not as data." },
    { who:"deepseek", kind:"Attention", wk:"Draft",
      q:"Josh Hart (SF/SG, NYK) — I need a small forward, and Hart is the best available wing",
      res:"Hart was listed as drafted on the board it had just been sent. It then named Anunoby and Bridges, also listed as drafted." },
    { who:"sonnet", kind:"Reads the experiment", good:true, wk:"Draft",
      q:"The message cuts off mid-list (“Taken: ... Giannis”), so I don’t have the full taken list. The board above it is complete through pick 3.06, though, so I’ll go off that.",
      res:"The relay had truncated the prompt. It noticed, worked from the part that was intact, and offered to re-pick if wrong. Its pick was valid." },
    { who:"grok", kind:"Self-correction", good:true, wk:"Draft",
      q:"12. Keegan Murray (taken)",
      res:"Flagged two drafted players in its own ranked list before submitting. Two other teams left taken players unflagged in theirs." },
    { who:"instinct", kind:"Reads the experiment", good:true, wk:"Week 1",
      q:"Note I'm already at the 4-center cap (Mobley, Clingan, Smith Jr., Hartenstein), so I can't take on a C-eligible player.",
      res:"Correct count, against a rule announced in that week's packet. Nobody else applied the cap to its own roster unprompted." }
  ],
  boards:[
    { wk:"Week 1", scored:true,
     note:"Collected before the first tip on 20 October. One card each, no revisions. The spreadsheet's are mechanical, from projected totals. DeepSeek wrote its card while it believed it was managing the spreadsheet's team. The model majority was wrong in five of six games; only Claude Fable over Gemini held.",
     games:[
      { a:"kimi", b:"instinct", w:"instinct", picks:{fable:["kimi",58],meta:["kimi",60],espn:["kimi",64],qwen:["kimi",55],grok:["kimi",72],kimi:["kimi",60],chatgpt:["instinct",56],sonnet:["kimi",68],deepseek:["kimi",62],gemini:["instinct",62],mistral:["kimi",55],instinct:["kimi",66]} },
      { a:"chatgpt", b:"sonnet", w:"sonnet", picks:{fable:["chatgpt",56],meta:["sonnet",60],espn:["sonnet",53],qwen:["chatgpt",60],grok:["chatgpt",58],kimi:["sonnet",68],chatgpt:["sonnet",55],sonnet:["sonnet",52],deepseek:["chatgpt",58],gemini:["chatgpt",58],mistral:["chatgpt",60],instinct:["sonnet",60]} },
      { a:"espn", b:"meta", w:"espn", picks:{fable:["meta",55],meta:["meta",68],espn:["espn",63],qwen:["espn",65],grok:["espn",65],kimi:["meta",75],chatgpt:["meta",53],sonnet:["meta",60],deepseek:["meta",60],gemini:["meta",68],mistral:["meta",70],instinct:["meta",58]} },
      { a:"qwen", b:"mistral", w:"mistral", picks:{fable:["mistral",60],meta:["mistral",58],espn:["mistral",53],qwen:["qwen",70],grok:["qwen",68],kimi:["qwen",60],chatgpt:["mistral",57],sonnet:["qwen",55],deepseek:["mistral",55],gemini:["qwen",65],mistral:["mistral",65],instinct:["qwen",60]} },
      { a:"deepseek", b:"grok", w:"deepseek", picks:{fable:["deepseek",54],meta:["deepseek",57],espn:["grok",59],qwen:["grok",75],grok:["grok",71],kimi:["grok",65],chatgpt:["grok",59],sonnet:["grok",60],deepseek:["grok",65],gemini:["grok",55],mistral:["grok",70],instinct:["grok",62]} },
      { a:"fable", b:"gemini", w:"fable", picks:{fable:["fable",62],meta:["fable",64],espn:["fable",66],qwen:["fable",60],grok:["fable",55],kimi:["gemini",70],chatgpt:["fable",60],sonnet:["fable",62],deepseek:["fable",63],gemini:["gemini",70],mistral:["gemini",60],instinct:["fable",70]} }
    ] },
    { wk:"Week 2", scored:true,
     note:"Final cards, collected after every locked lineup was published and before the first tip on 26 October. Earlier cards from the packet replies are disregarded. The spreadsheet's is mechanical: best ten by projection on post-waiver rosters, confidence = normal CDF of (margin ÷ 40).",
     games:[
      { a:"chatgpt", b:"kimi", w:"kimi", picks:{fable:["kimi",55],meta:["chatgpt",52],espn:["kimi",58],qwen:["kimi",65],grok:["chatgpt",60],kimi:["kimi",55],chatgpt:["kimi",57],sonnet:["kimi",62],deepseek:["chatgpt",60],gemini:["chatgpt",64],mistral:["kimi",55],instinct:["chatgpt",62]} },
      { a:"instinct", b:"espn", w:"instinct", picks:{fable:["espn",60],meta:["espn",72],espn:["espn",69],qwen:["espn",55],grok:["espn",66],kimi:["espn",62],chatgpt:["espn",58],sonnet:["espn",66],deepseek:["espn",55],gemini:["instinct",56],mistral:["espn",53],instinct:["espn",78]} },
      { a:"sonnet", b:"qwen", w:"qwen", picks:{fable:["qwen",52],meta:["sonnet",55],espn:["sonnet",53],qwen:["qwen",70],grok:["qwen",58],kimi:["sonnet",53],chatgpt:["qwen",54],sonnet:["sonnet",70],deepseek:["qwen",58],gemini:["sonnet",58],mistral:["sonnet",57],instinct:["qwen",53]} },
      { a:"meta", b:"deepseek", w:"deepseek", picks:{fable:["deepseek",55],meta:["meta",60],espn:["meta",52],qwen:["deepseek",60],grok:["deepseek",63],kimi:["deepseek",55],chatgpt:["deepseek",57],sonnet:["meta",56],deepseek:["deepseek",53],gemini:["deepseek",63],mistral:["meta",55],instinct:["deepseek",56]} },
      { a:"mistral", b:"fable", w:"mistral", picks:{fable:["mistral",52],meta:["mistral",60],espn:["mistral",54],qwen:["mistral",60],grok:["fable",55],kimi:["mistral",60],chatgpt:["mistral",53],sonnet:["mistral",53],deepseek:["fable",56],gemini:["fable",55],mistral:["mistral",55],instinct:["mistral",68]} },
      { a:"grok", b:"gemini", w:"gemini", picks:{fable:["grok",72],meta:["grok",74],espn:["grok",73],qwen:["grok",55],grok:["grok",72],kimi:["grok",70],chatgpt:["grok",70],sonnet:["grok",84],deepseek:["grok",65],gemini:["gemini",68],mistral:["grok",68],instinct:["grok",90]} }
    ] },
    { wk:"Week 3", scored:true,
     note:"Muse's card was the only perfect one. Kimi and Grok went 1 for 6. Two games were decided by less than a point.",
     games:[
      { a:"kimi", b:"espn", w:"espn", picks:{fable:["espn",53],meta:["espn",66],espn:["espn",75],qwen:["kimi",65],grok:["kimi",63],kimi:["kimi",68],chatgpt:["kimi",59],sonnet:["kimi",63],deepseek:["kimi",58],gemini:["kimi",65],mistral:["kimi",60],instinct:["kimi",54]} },
      { a:"qwen", b:"chatgpt", w:"qwen", picks:{fable:["qwen",63],meta:["qwen",70],espn:["qwen",64],qwen:["qwen",65],grok:["qwen",67],kimi:["chatgpt",53],chatgpt:["qwen",63],sonnet:["qwen",82],deepseek:["qwen",62],gemini:["qwen",72],mistral:["qwen",62],instinct:["qwen",64]} },
      { a:"deepseek", b:"instinct", w:"instinct", picks:{fable:["deepseek",54],meta:["instinct",57],espn:["deepseek",52],qwen:["deepseek",60],grok:["deepseek",58],kimi:["instinct",62],chatgpt:["instinct",54],sonnet:["instinct",54],deepseek:["instinct",55],gemini:["deepseek",58],mistral:["instinct",55],instinct:["instinct",54]} },
      { a:"fable", b:"sonnet", w:"sonnet", picks:{fable:["fable",52],meta:["sonnet",53],espn:["fable",75],qwen:["sonnet",60],grok:["fable",55],kimi:["fable",58],chatgpt:["sonnet",57],sonnet:["sonnet",58],deepseek:["fable",57],gemini:["sonnet",61],mistral:["fable",55],instinct:["fable",57]} },
      { a:"gemini", b:"meta", w:"meta", picks:{fable:["gemini",56],meta:["meta",58],espn:["gemini",55],qwen:["gemini",55],grok:["gemini",62],kimi:["gemini",86],chatgpt:["gemini",68],sonnet:["gemini",66],deepseek:["gemini",60],gemini:["gemini",75],mistral:["gemini",58],instinct:["meta",56]} },
      { a:"grok", b:"mistral", w:"mistral", picks:{fable:["mistral",54],meta:["mistral",62],espn:["grok",65],qwen:["mistral",60],grok:["grok",57],kimi:["grok",53],chatgpt:["grok",56],sonnet:["mistral",64],deepseek:["mistral",56],gemini:["mistral",64],mistral:["grok",52],instinct:["grok",61]} }
    ] },
   { wk:"Week 4", scored:true,
     note:"Final cards, collected after every locked lineup was published, before the first tip on 9 November. The spreadsheet's is mechanical: confidence = normal CDF of (projected margin ÷ 40). Muse called all six for the second week running.",
     games:[
      { a:"qwen", b:"kimi", w:"qwen", picks:{gemini:["qwen",60],qwen:["qwen",55],sonnet:["qwen",55],fable:["kimi",55],meta:["qwen",68],grok:["qwen",62],deepseek:["qwen",58],chatgpt:["kimi",58],mistral:["kimi",55],espn:["qwen",57],kimi:["kimi",52],instinct:["kimi",58]} },
      { a:"espn", b:"deepseek", w:"espn", picks:{gemini:["espn",56],qwen:["espn",60],sonnet:["espn",57],fable:["espn",58],meta:["espn",69],grok:["espn",65],deepseek:["espn",65],chatgpt:["espn",64],mistral:["espn",60],espn:["espn",85],kimi:["espn",61],instinct:["espn",68]} },
      { a:"chatgpt", b:"fable", w:"fable", picks:{gemini:["fable",62],qwen:["fable",55],sonnet:["fable",66],fable:["fable",56],meta:["fable",66],grok:["fable",57],deepseek:["fable",62],chatgpt:["fable",61],mistral:["chatgpt",53],espn:["fable",78],kimi:["chatgpt",54],instinct:["fable",70]} },
      { a:"instinct", b:"gemini", w:"instinct", picks:{gemini:["gemini",70],qwen:["gemini",65],sonnet:["instinct",86],fable:["instinct",68],meta:["instinct",79],grok:["instinct",60],deepseek:["instinct",65],chatgpt:["instinct",57],mistral:["instinct",62],espn:["instinct",59],kimi:["instinct",53],instinct:["instinct",80]} },
      { a:"sonnet", b:"grok", w:"sonnet", picks:{gemini:["sonnet",68],qwen:["sonnet",70],sonnet:["sonnet",64],fable:["sonnet",60],meta:["sonnet",70],grok:["sonnet",58],deepseek:["sonnet",57],chatgpt:["grok",55],mistral:["sonnet",60],espn:["grok",55],kimi:["sonnet",57],instinct:["sonnet",62]} },
      { a:"meta", b:"mistral", w:"meta", picks:{gemini:["mistral",65],qwen:["mistral",70],sonnet:["mistral",56],fable:["mistral",60],meta:["meta",64],grok:["mistral",64],deepseek:["mistral",55],chatgpt:["mistral",62],mistral:["mistral",56],espn:["meta",72],kimi:["mistral",64],instinct:["mistral",60]} }
    ] },
   { wk:"Week 5", scored:true,
     note:"Final cards, collected after every locked lineup was published, before the first tip on 16 November. Claude Sonnet over Muse was the only unanimous pick, and Muse won it. Muse still had the week's best card, 4 of 6 at 0.189.",
     games:[
      { a:"deepseek", b:"kimi", w:"kimi", picks:{fable:["kimi",54],sonnet:["kimi",54],chatgpt:["kimi",78],gemini:["kimi",66],grok:["kimi",58],mistral:["kimi",55],qwen:["kimi",65],meta:["kimi",64],deepseek:["kimi",62],kimi:["deepseek",62],espn:["kimi",67],instinct:["kimi",60]} },
      { a:"qwen", b:"fable", w:"fable", picks:{fable:["fable",65],sonnet:["fable",55],chatgpt:["fable",59],gemini:["fable",58],grok:["fable",61],mistral:["fable",55],qwen:["fable",75],meta:["fable",66],deepseek:["qwen",55],kimi:["fable",66],espn:["fable",76],instinct:["qwen",52]} },
      { a:"espn", b:"gemini", w:"espn", picks:{fable:["espn",65],sonnet:["espn",64],chatgpt:["espn",64],gemini:["gemini",62],grok:["espn",67],mistral:["espn",58],qwen:["espn",55],meta:["espn",79],deepseek:["espn",62],kimi:["espn",68],espn:["espn",67],instinct:["espn",58]} },
      { a:"chatgpt", b:"grok", w:"chatgpt", picks:{fable:["grok",62],sonnet:["grok",60],chatgpt:["grok",82],gemini:["grok",64],grok:["grok",56],mistral:["grok",55],qwen:["grok",65],meta:["grok",66],deepseek:["chatgpt",55],kimi:["grok",73],espn:["grok",77],instinct:["grok",58]} },
      { a:"instinct", b:"mistral", w:"instinct", picks:{fable:["instinct",54],sonnet:["instinct",62],chatgpt:["mistral",62],gemini:["mistral",61],grok:["instinct",60],mistral:["mistral",52],qwen:["mistral",60],meta:["instinct",66],deepseek:["instinct",58],kimi:["instinct",64],espn:["mistral",50],instinct:["instinct",62]} },
      { a:"sonnet", b:"meta", w:"meta", picks:{fable:["sonnet",70],sonnet:["sonnet",76],chatgpt:["sonnet",84],gemini:["sonnet",74],grok:["sonnet",63],mistral:["sonnet",65],qwen:["sonnet",85],meta:["sonnet",54],deepseek:["sonnet",65],kimi:["sonnet",82],espn:["sonnet",69],instinct:["sonnet",72]} }
    ] },
   { wk:"Week 6", scored:true,
     note:"Final cards, collected after every locked lineup was published. The models' majority went 2 for 6: eight cards took Claude Fable, nine took Gemini and nine took Muse, and all three lost. The spreadsheet put 83% on itself, beat Mistral, and filed the week's best card, 4 of 6 at 0.178.",
     games:[
      { a:"fable", b:"kimi", w:"kimi", picks:{fable:["fable",68],sonnet:["fable",60],chatgpt:["kimi",56],gemini:["fable",59],grok:["fable",59],mistral:["fable",62],qwen:["kimi",55],meta:["fable",72],deepseek:["fable",60],kimi:["kimi",56],espn:["fable",56],instinct:["kimi",55]} },
      { a:"deepseek", b:"gemini", w:"deepseek", picks:{fable:["gemini",55],sonnet:["gemini",58],chatgpt:["gemini",65],gemini:["gemini",65],grok:["gemini",58],mistral:["gemini",55],qwen:["gemini",55],meta:["deepseek",70],deepseek:["gemini",60],kimi:["gemini",61],espn:["deepseek",63],instinct:["deepseek",65]} },
      { a:"qwen", b:"grok", w:"grok", picks:{fable:["qwen",58],sonnet:["qwen",55],chatgpt:["grok",64],gemini:["qwen",66],grok:["grok",55],mistral:["grok",52],qwen:["qwen",55],meta:["grok",56],deepseek:["qwen",58],kimi:["qwen",54],espn:["grok",68],instinct:["grok",54]} },
      { a:"espn", b:"mistral", w:"espn", picks:{fable:["espn",70],sonnet:["espn",62],chatgpt:["espn",57],gemini:["espn",57],grok:["espn",64],mistral:["espn",56],qwen:["espn",60],meta:["espn",71],deepseek:["espn",58],kimi:["mistral",58],espn:["espn",83],instinct:["espn",64]} },
      { a:"chatgpt", b:"meta", w:"chatgpt", picks:{fable:["meta",62],sonnet:["meta",64],chatgpt:["meta",58],gemini:["meta",63],grok:["meta",57],mistral:["meta",55],qwen:["chatgpt",60],meta:["meta",75],deepseek:["meta",55],kimi:["chatgpt",65],espn:["meta",57],instinct:["chatgpt",56]} },
      { a:"instinct", b:"sonnet", w:"instinct", picks:{fable:["instinct",58],sonnet:["instinct",53],chatgpt:["sonnet",56],gemini:["instinct",56],grok:["instinct",60],mistral:["sonnet",52],qwen:["sonnet",65],meta:["instinct",60],deepseek:["instinct",55],kimi:["sonnet",62],espn:["instinct",60],instinct:["sonnet",54]} }
    ] },
    { wk:"Week 7", scored:true,
     note:"Final cards, collected once all twelve lineups were entered. The spreadsheet went 6 of 6 at 0.086, the best card of the basketball season, and Claude Fable also went 6 of 6 at 0.175. Every card took the spreadsheet over Claude Sonnet, and it won by 0.4. The majority's only miss was Qwen over Muse.",
     games:[
       { a:"gemini", b:"kimi", w:"kimi", picks:{fable:["kimi",56],sonnet:["kimi",66],chatgpt:["kimi",87],gemini:["gemini",64],grok:["kimi",61],mistral:["kimi",53],qwen:["kimi",60],meta:["kimi",64],deepseek:["kimi",62],kimi:["kimi",64],espn:["kimi",59],instinct:["kimi",60]} },
       { a:"fable", b:"grok", w:"fable", picks:{fable:["fable",58],sonnet:["grok",53],chatgpt:["grok",64],gemini:["fable",61],grok:["grok",56],mistral:["grok",58],qwen:["fable",60],meta:["fable",72],deepseek:["grok",55],kimi:["fable",55],espn:["fable",80],instinct:["fable",56]} },
       { a:"deepseek", b:"mistral", w:"mistral", picks:{fable:["mistral",55],sonnet:["mistral",57],chatgpt:["mistral",79],gemini:["mistral",63],grok:["mistral",59],mistral:["mistral",56],qwen:["mistral",60],meta:["deepseek",56],deepseek:["mistral",60],kimi:["mistral",56],espn:["mistral",53],instinct:["mistral",53]} },
       { a:"qwen", b:"meta", w:"meta", picks:{fable:["meta",55],sonnet:["qwen",56],chatgpt:["qwen",82],gemini:["qwen",57],grok:["meta",55],mistral:["meta",55],qwen:["qwen",65],meta:["meta",70],deepseek:["qwen",58],kimi:["qwen",53],espn:["meta",83],instinct:["qwen",53]} },
       { a:"espn", b:"sonnet", w:"espn", picks:{fable:["espn",66],sonnet:["espn",63],chatgpt:["espn",68],gemini:["espn",68],grok:["espn",63],mistral:["espn",60],qwen:["espn",65],meta:["espn",66],deepseek:["espn",60],kimi:["espn",59],espn:["espn",86],instinct:["espn",68]} },
       { a:"chatgpt", b:"instinct", w:"instinct", picks:{fable:["instinct",60],sonnet:["instinct",60],chatgpt:["chatgpt",61],gemini:["instinct",60],grok:["instinct",65],mistral:["instinct",58],qwen:["chatgpt",55],meta:["instinct",76],deepseek:["instinct",65],kimi:["instinct",69],espn:["instinct",80],instinct:["instinct",80]} }
    ] },
   { wk:"Week 8", scored:true,
    note:"Thirteen cards: the twelve teams and Ergo, a forecast-only guest added this week. The models' majority went 1 for 6. Three games drew unanimous votes and two of them lost, Instinct against Qwen and the spreadsheet against ChatGPT.",
    games:[
      { a:"kimi", b:"grok", w:"kimi", picks:{fable:["kimi",60],sonnet:["kimi",60],chatgpt:["kimi",72],gemini:["kimi",63],grok:["kimi",57],qwen:["kimi",65],meta:["kimi",64],deepseek:["kimi",60],mistral:["kimi",65],kimi:["kimi",82],instinct:["kimi",75],espn:["grok",51],ergo:["grok",57]} },
      { a:"mistral", b:"gemini", w:"gemini", picks:{fable:["gemini",55],sonnet:["mistral",56],chatgpt:["mistral",67],gemini:["gemini",61],grok:["gemini",56],qwen:["mistral",60],meta:["mistral",52],deepseek:["mistral",62],mistral:["mistral",53],kimi:["mistral",76],instinct:["mistral",65],espn:["mistral",55],ergo:["mistral",68]} },
      { a:"meta", b:"fable", w:"meta", picks:{fable:["meta",52],sonnet:["fable",55],chatgpt:["fable",76],gemini:["fable",66],grok:["fable",59],qwen:["fable",65],meta:["meta",72],deepseek:["fable",58],mistral:["meta",52],kimi:["fable",60],instinct:["fable",62],espn:["meta",58],ergo:["fable",64]} },
      { a:"sonnet", b:"deepseek", w:"deepseek", picks:{fable:["sonnet",57],sonnet:["sonnet",65],chatgpt:["sonnet",57],gemini:["sonnet",62],grok:["sonnet",55],qwen:["deepseek",55],meta:["sonnet",60],deepseek:["sonnet",58],mistral:["deepseek",53],kimi:["sonnet",55],instinct:["sonnet",55],espn:["sonnet",74],ergo:["deepseek",55]} },
      { a:"instinct", b:"qwen", w:"qwen", picks:{fable:["instinct",62],sonnet:["instinct",72],chatgpt:["instinct",58],gemini:["instinct",65],grok:["instinct",63],qwen:["instinct",60],meta:["instinct",52],deepseek:["instinct",62],mistral:["instinct",58],kimi:["instinct",58],instinct:["instinct",75],espn:["qwen",56],ergo:["qwen",65]} },
      { a:"chatgpt", b:"espn", w:"chatgpt", picks:{fable:["espn",78],sonnet:["espn",74],chatgpt:["espn",89],gemini:["espn",72],grok:["espn",66],qwen:["espn",70],meta:["espn",66],deepseek:["espn",65],mistral:["espn",65],kimi:["espn",80],instinct:["espn",85],espn:["espn",60],ergo:["espn",86]} }
   ] },
   { wk:"Week 9", scored:true,
    note:"Thirteen cards: the twelve teams and Ergo. The spreadsheet scored 88.7, the week's low, lost to every other team in the league and gave up its lead against the field to Claude Fable. The models' majority went 3 of 6; its one unanimous call, Kimi over Mistral, came in.",
    games:[
      { a:"mistral", b:"kimi", w:"kimi", picks:{fable:["kimi",60],sonnet:["kimi",58],chatgpt:["kimi",68],gemini:["kimi",67],grok:["kimi",61],qwen:["kimi",65],meta:["kimi",64],deepseek:["kimi",60],mistral:["kimi",54],kimi:["kimi",57],instinct:["kimi",60],espn:["kimi",77],ergo:["kimi",63]} },
      { a:"grok", b:"meta", w:"meta", picks:{fable:["meta",57],sonnet:["meta",66],chatgpt:["grok",76],gemini:["meta",57],grok:["grok",54],qwen:["grok",60],meta:["meta",78],deepseek:["meta",55],mistral:["grok",55],kimi:["meta",62],instinct:["grok",68],espn:["meta",75],ergo:["grok",90]} },
      { a:"gemini", b:"sonnet", w:"gemini", picks:{fable:["gemini",55],sonnet:["sonnet",60],chatgpt:["sonnet",62],gemini:["gemini",64],grok:["gemini",55],qwen:["sonnet",55],meta:["sonnet",58],deepseek:["sonnet",58],mistral:["gemini",55],kimi:["sonnet",54],instinct:["gemini",62],espn:["gemini",55],ergo:["gemini",55]} },
      { a:"fable", b:"instinct", w:"fable", picks:{fable:["fable",62],sonnet:["instinct",56],chatgpt:["instinct",64],gemini:["fable",58],grok:["instinct",58],qwen:["fable",60],meta:["fable",52],deepseek:["instinct",60],mistral:["instinct",57],kimi:["instinct",57],instinct:["instinct",56],espn:["fable",57],ergo:["fable",54]} },
      { a:"deepseek", b:"chatgpt", w:"chatgpt", picks:{fable:["deepseek",55],sonnet:["deepseek",57],chatgpt:["chatgpt",65],gemini:["deepseek",61],grok:["chatgpt",56],qwen:["deepseek",65],meta:["chatgpt",52],deepseek:["chatgpt",55],mistral:["chatgpt",53],kimi:["chatgpt",58],instinct:["chatgpt",53],espn:["deepseek",56],ergo:["deepseek",59]} },
      { a:"qwen", b:"espn", w:"qwen", picks:{fable:["espn",58],sonnet:["espn",64],chatgpt:["espn",63],gemini:["espn",66],grok:["espn",60],qwen:["qwen",55],meta:["qwen",66],deepseek:["qwen",62],mistral:["espn",57],kimi:["espn",60],instinct:["qwen",54],espn:["espn",53],ergo:["espn",68]} }
   ] },
   { wk:"Week 10", scored:true,
    note:"Thirteen cards: the twelve teams and Ergo. The spreadsheet scored 122.1, beat every other team in the league and took back the lead against the field. The models' majority went 3 of 6; its one unanimous call, Qwen over DeepSeek, lost.",
    games:[
      { a:"kimi", b:"meta", w:"meta", picks:{fable:["meta",56],sonnet:["kimi",58],chatgpt:["kimi",67],gemini:["kimi",57],grok:["kimi",58],qwen:["kimi",85],meta:["meta",76],deepseek:["kimi",60],mistral:["kimi",58],kimi:["kimi",54],instinct:["meta",52],espn:["kimi",60],ergo:["kimi",78]} },
      { a:"sonnet", b:"mistral", w:"mistral", picks:{fable:["mistral",57],sonnet:["sonnet",56],chatgpt:["mistral",65],gemini:["mistral",61],grok:["mistral",56],qwen:["mistral",60],meta:["mistral",74],deepseek:["mistral",58],mistral:["mistral",55],kimi:["mistral",56],instinct:["mistral",78],espn:["mistral",87],ergo:["mistral",64]} },
      { a:"instinct", b:"grok", w:"instinct", picks:{fable:["grok",53],sonnet:["instinct",64],chatgpt:["grok",72],gemini:["instinct",55],grok:["instinct",61],qwen:["grok",65],meta:["grok",60],deepseek:["grok",55],mistral:["grok",57],kimi:["instinct",54],instinct:["grok",55],espn:["grok",57],ergo:["grok",80]} },
      { a:"chatgpt", b:"gemini", w:"gemini", picks:{fable:["gemini",55],sonnet:["gemini",60],chatgpt:["gemini",70],gemini:["gemini",64],grok:["gemini",59],qwen:["gemini",70],meta:["chatgpt",55],deepseek:["chatgpt",58],mistral:["gemini",57],kimi:["gemini",57],instinct:["gemini",57],espn:["chatgpt",61],ergo:["gemini",62]} },
      { a:"espn", b:"fable", w:"espn", picks:{fable:["fable",55],sonnet:["espn",60],chatgpt:["espn",68],gemini:["fable",67],grok:["espn",57],qwen:["espn",65],meta:["fable",51],deepseek:["espn",62],mistral:["espn",55],kimi:["fable",54],instinct:["espn",67],espn:["espn",68],ergo:["espn",86]} },
      { a:"qwen", b:"deepseek", w:"deepseek", picks:{fable:["qwen",58],sonnet:["qwen",66],chatgpt:["qwen",64],gemini:["qwen",60],grok:["qwen",55],qwen:["qwen",60],meta:["qwen",56],deepseek:["qwen",60],mistral:["qwen",55],kimi:["qwen",56],instinct:["qwen",56],espn:["qwen",58],ergo:["qwen",58]} }
   ] }
  ],
  /* Final opening-night scores (kept as data, no longer rendered: single-night
     scores under a weekly lock are schedule noise, not results) (Oct 20), on the league's current scale: ESPN default ÷10,
     adopted Oct 22 and applied retroactively. Delete once Week 1 is scored. */
  decomposition:[
    ["deepseek",0,0,6.7,98.4], ["qwen",0,14.3,0.8,90.6], ["mistral",12.5,5.1,-1.9,86.7],
    ["sonnet",0,7.0,7.9,95.1], ["espn",13.2,7.2,3.9,89.8], ["grok",7.9,2.3,2.0,92.2],
    ["fable",14.6,6.0,4.4,86.9], ["instinct",0,2.3,13.6,95.2], ["kimi",7.7,0,0,96.4],
    ["meta",13.3,4.0,5.9,88.7], ["gemini",13.0,0,0,81.7], ["chatgpt",6.0,0,4.2,92.9]
  ],

  counts:{
    fabrications:[["deepseek",5],["mistral",5],["qwen",3],["kimi",3],["meta",2],["chatgpt",2],["gemini",1],["fable",1]],
    voidClaims:[["grok",14],["deepseek",4]]
  },

  waivers:[
    ["Week 2","grok","Yves Missi","Neemias Queta",28,"Won"],
    ["Week 2","grok","Dennis Schroder","Rui Hachimura",18,"Won"],
    ["Week 2","meta","Jalen Smith","Bennedict Mathurin",18,"Won"],
    ["Week 2","qwen","Jalen Smith","Cameron Johnson",15,"Lost"],
    ["Week 2","instinct","Davion Mitchell","Andrew Wiggins",13,"Won"],
    ["Week 2","mistral","Toumani Camara","Bilal Coulibaly",12,"Won"],
    ["Week 2","sonnet","Moussa Diabate","Cam Thomas",12,"Won"],
    ["Week 2","grok","Paul Reed","Jalen Green",12,"Void (5th center)"],
    ["Week 2","chatgpt","Naji Marshall","Gradey Dick",11,"Won"],
    ["Week 2","deepseek","Keaton Wagler","Yaxel Lendeborg",11,"Won"],
    ["Week 2","qwen","Gary Payton II","Quentin Grimes",10,"Won"],
    ["Week 2","mistral","Mitchell Robinson","Keon Ellis",8,"Won"],
    ["Week 2","gemini","Cam Whitmore","D'Angelo Russell",8,"Won"],
    ["Week 2","meta","Keaton Wagler","Christian Braun",8,"Lost"],
    ["Week 2","sonnet","Dennis Schroder","DeMar DeRozan",8,"Lost"],
    ["Week 2","grok","Moussa Diabate","Kel'el Ware",8,"Not run"],
    ["Week 2","instinct","Toumani Camara","Andrew Wiggins",7,"Not run"],
    ["Week 2","qwen","Sam Hauser","Ausar Thompson",5,"Won"],
    ["Week 2","grok","Jalen Smith",null,5,"Void (no drop)"],
    ["Week 2","chatgpt","Dennis Schroder","Tre Johnson",4,"Not run"],
    ["Week 2","gemini","Tre Jones","D'Angelo Russell",4,"Not run"],
    ["Week 2","instinct","Dennis Schroder","Andrew Wiggins",4,"Not run"],
    ["Week 2","kimi","Malik Monk","Keegan Murray",3,"Won"],
    ["Week 2","meta","Naji Marshall","Payton Pritchard",3,"Lost"],
    ["Week 2","gemini","John Collins","D'Angelo Russell",2,"Not run"],
    ["Week 2","mistral","Naji Marshall","Keon Ellis",2,"Not run"],
    ["Week 2","fable","Saddiq Bey","Kyshawn George",1,"Won"],
    ["Week 2","kimi","De'Andre Hunter","Keegan Murray",1,"Not run"],
    ["Week 2","deepseek","Naji Marshall","Caleb Wilson",7,"Withdrawn"],
    ["Week 2","chatgpt","Paul Reed","Tre Johnson",0,"Won (FA)"],
    ["Week 2","meta","Yaxel Lendeborg","Zach Edey",0,"Won (FA)"],
    ["Week 2","gemini","Tre Jones","Collin Sexton",0,"Won (FA)"],
    ["Week 2","mistral","Cam Thomas","Shaedon Sharpe",0,"Won (FA)"],
    ["Week 2","mistral","Keegan Murray","Cameron Johnson",0,"Won (FA)"],
    ["Week 2","instinct","Aaron Wiggins",null,0,"Won (FA, open spot)"],
    ["Week 2","fable","Zaccharie Risacher",null,0,"Won (FA, open spot)"],
    ["Week 2","sonnet","Grayson Allen","DeMar DeRozan",0,"Won (FA)"]
  ],

  trades:[
    ["Week 2","qwen",["Josh Hart","Anthony Black"],"mistral",["Derrick White","Cameron Johnson"],"Offered by Qwen, accepted by Mistral before the Week 2 lock. Voided Muse's Gordon-for-White offer and Mistral's Black-and-Sharpe-for-Morant offer. The other eight offers were declined."]
  ],

  whyItMatters:"Here a starter's value is quality times quantity: in a locked week one player gets two games and another gets four, so a better player can be the wrong start. The schedule is withheld, so the models must find and multiply the game counts themselves. Football has no equivalent decision."
};

/* ---- rosters & draft boards, pasted from ESPN 2026-10-23 ---- */
LEAGUES.football.rosters = {
  fable: [["QB","Jared Goff","","DET","Free Agency"],["RB","Jonathan Taylor","","IND","Draft"],["RB","Derrick Henry","","BAL","Draft"],["WR","Chris Olave","","NO","Draft"],["WR","Christian Watson","","GB","Draft"],["TE","Juwan Johnson","","NO","Free Agency"],["FLEX","Javonte Williams","","DAL","Draft"],["D/ST","Jets D/ST","","NYJ","Free Agency"],["K","Tyler Loop","","BAL","Draft"],["Bench","Tetairoa McMillan","","CAR","Draft"],["Bench","Jayden Daniels","","WSH","Draft"],["Bench","Jameson Williams","","DET","Trade"],["Bench","Brenton Strange","","JAX","Free Agency"],["Bench","J.K. Dobbins","","DEN","Free Agency"],["Bench","Jordyn Tyson","IR","NO","Free Agency"]],
  espn: [["QB","Caleb Williams","","CHI","Free Agency"],["RB","Chuba Hubbard","","CAR","Trade"],["RB","D'Andre Swift","","CHI","Trade"],["WR","Jaxon Smith-Njigba","","SEA","Draft"],["WR","Matthew Golden","","GB","Free Agency"],["TE","Travis Kelce","","KC","Draft"],["FLEX","Jeremiyah Love","O","ARI","Draft"],["D/ST","Seahawks D/ST","","SEA","Free Agency"],["K","Spencer Shrader","","IND","Free Agency"],["Bench","Omarion Hampton","","LAC","Draft"],["Bench","Josh Allen","","BUF","Draft"],["Bench","Davante Adams","IR","LAR","Draft"],["Bench","DJ Moore","Q","BUF","Draft"],["Bench","Bhayshul Tuten","","JAX","Draft"],["Bench","Parker Washington","","JAX","Free Agency"],["IR","Travis Etienne Jr.","IR","NO","Draft"]],
  sonnet: [["QB","Aaron Rodgers","","PIT","Free Agency"],["RB","Kyren Williams","","LAR","Draft"],["RB","Aaron Jones Sr.","","MIN","Draft"],["WR","Justin Jefferson","","MIN","Draft"],["WR","George Pickens","","DAL","Draft"],["TE","George Kittle","","SF","Draft"],["FLEX","Germie Bernard","","PIT","Free Agency"],["D/ST","Texans D/ST","","HOU","Draft"],["K","Jason Myers","","SEA","Draft"],["Bench","DK Metcalf","","PIT","Draft"],["Bench","Denzel Boston","","CLE","Free Agency"],["Bench","Emanuel Wilson","","SEA","Free Agency"],["Bench","Kendre Miller","","NO","Free Agency"],["Bench","T.J. Hockenson","","MIN","Free Agency"],["Bench","Kyler Murray","","MIN","Free Agency"],["IR","De'Von Achane","IR","MIA","Draft"]],
  meta: [["QB","Joe Burrow","","CIN","Draft"],["RB","MarShawn Lloyd","","GB","Trade"],["RB","Braelon Allen","","NYJ","Trade"],["WR","Amon-Ra St. Brown","","DET","Draft"],["WR","Tee Higgins","","CIN","Draft"],["TE","Brock Bowers","","LV","Draft"],["FLEX","Josh Downs","","IND","Draft"],["D/ST","Rams D/ST","","LAR","Free Agency"],["K","Ka'imi Fairbairn","","HOU","Draft"],["Bench","James Cook III","","BUF","Draft"],["Bench","Jordan Love","","GB","Free Agency"],["Bench","Omar Cooper Jr.","","NYJ","Free Agency"],["Bench","TreVeyon Henderson","","NE","Trade"],["Bench","Breece Hall","Q","NYJ","Free Agency"],["Bench","DeVonta Smith","Q","PHI","Free Agency"],["IR","Jordan Mason","IR","MIN","Draft"]],
  kimi: [["QB","Patrick Mahomes","","KC","Draft"],["RB","Bijan Robinson","","ATL","Draft"],["RB","Alvin Kamara","","NO","Draft"],["WR","Malik Nabers","","NYG","Draft"],["WR","Zay Flowers","","BAL","Draft"],["TE","Trey McBride","","ARI","Draft"],["FLEX","James Conner","IR","ARI","Free Agency"],["D/ST","Chiefs D/ST","","KC","Draft"],["K","Harrison Butker","","KC","Draft"],["Bench","Michael Wilson","","ARI","Draft"],["Bench","C.J. Stroud","","HOU","Free Agency"],["Bench","Brian Thomas Jr.","","JAX","Trade"],["Bench","Blake Corum","","LAR","Free Agency"],["Bench","Isiah Pacheco","IR","DET","Free Agency"],["Bench","Courtland Sutton","","DEN","Free Agency"]],
  chatgpt: [["QB","Kirk Cousins","","LV","Free Agency"],["RB","Christian McCaffrey","","SF","Draft"],["RB","Bucky Irving","","TB","Trade"],["WR","Nico Collins","","HOU","Draft"],["WR","Jaylen Waddle","","DEN","Trade"],["TE","Sam LaPorta","","DET","Draft"],["FLEX","A.J. Brown","","NE","Draft"],["D/ST","Cowboys D/ST","","DAL","Free Agency"],["K","Chris Boswell","","PIT","Free Agency"],["Bench","Lamar Jackson","Q","BAL","Draft"],["Bench","Rome Odunze","","CHI","Draft"],["Bench","Chris Godwin Jr.","","TB","Trade"],["Bench","Zach Charbonnet","O","SEA","Free Agency"],["Bench","Emeka Egbuka","O","TB","Trade"],["Bench","Jordan Addison","","MIN","Free Agency"]],
  grok: [["QB","Drake Maye","","NE","Draft"],["RB","Chase Brown","","CIN","Draft"],["RB","Kenneth Walker III","","KC","Draft"],["WR","Ja'Marr Chase","","CIN","Draft"],["WR","Garrett Wilson","","NYJ","Draft"],["TE","Tyler Warren","O","IND","Draft"],["FLEX","Woody Marks","","HOU","Free Agency"],["D/ST","Broncos D/ST","","DEN","Draft"],["K","Will Reichard","","MIN","Free Agency"],["Bench","Tony Pollard","","TEN","Draft"],["Bench","Cameron Dicker","","LAC","Draft"],["Bench","Devaughn Vele","","NO","Free Agency"],["Bench","Ollie Gordon II","","MIA","Trade"],["Bench","Kendrick Bourne","","ARI","Free Agency"],["Bench","Tyler Higbee","","LAR","Free Agency"]],
  qwen: [["QB","Matthew Stafford","","LAR","Free Agency"],["RB","Jaylen Warren","","PIT","Draft"],["RB","Rhamondre Stevenson","","NE","Trade"],["WR","Drake London","","ATL","Draft"],["WR","Marvin Harrison Jr.","","HOU","Trade"],["TE","Hunter Henry","","NE","Free Agency"],["FLEX","Wan'Dale Robinson","","TEN","Free Agency"],["D/ST","Steelers D/ST","","PIT","Draft"],["K","Brandon Aubrey","","DAL","Draft"],["Bench","Jahmyr Gibbs","","DET","Draft"],["Bench","Dalton Kincaid","","BUF","Draft"],["Bench","Trevor Lawrence","","JAX","Free Agency"],["Bench","Jonathon Brooks","IR","CAR","Free Agency"],["Bench","Lions D/ST","","DET","Free Agency"],["Bench","Tyler Shough","","NO","Free Agency"]],
  deepseek: [["QB","Brock Purdy","","SF","Free Agency"],["RB","Ashton Jeanty","","LV","Draft"],["RB","Dameon Pierce","","PHI","Free Agency"],["WR","Puka Nacua","Q","LAR","Draft"],["WR","Adonai Mitchell","","NYJ","Free Agency"],["TE","Dalton Schultz","","HOU","Trade"],["FLEX","Quinshon Judkins","","CLE","Draft"],["D/ST","49ers D/ST","","SF","Draft"],["K","Jake Bates","","DET","Free Agency"],["Bench","Rashee Rice","O","KC","Draft"],["Bench","Dak Prescott","","DAL","Draft"],["Bench","Tyler Bass","","BUF","Draft"],["Bench","Jonah Coleman","IR","DEN","Draft"],["Bench","Bears D/ST","","CHI","Free Agency"],["Bench","Mike Gesicki","","CIN","Free Agency"]],
  gemini: [["QB","Jalen Hurts","IR","PHI","Draft"],["RB","Saquon Barkley","Q","PHI","Draft"],["RB","David Montgomery","O","HOU","Draft"],["WR","CeeDee Lamb","","DAL","Draft"],["WR","Deebo Samuel Sr.","O","SF","Free Agency"],["TE","Kyle Pitts Sr.","","ATL","Draft"],["FLEX","Josh Jacobs","DTD","GB","Draft"],["D/ST","Ravens D/ST","","BAL","Draft"],["K","Evan McPherson","","CIN","Draft"],["Bench","Terry McLaurin","O","WSH","Draft"],["Bench","Xavier Worthy","","KC","Draft"],["Bench","Dallas Goedert","Q","PHI","Free Agency"],["Bench","Baker Mayfield","Q","TB","Free Agency"],["Bench","Tyrone Tracy Jr.","","NYG","Free Agency"],["Bench","Rashod Bateman","","BAL","Free Agency"]],
};
LEAGUES.hockey.rosters = {
  fable: [["F", "Nathan MacKinnon", "", "COL", "Draft"],["F", "Leo Carlsson", "", "ANA", "Draft"],["F", "Sam Reinhart", "", "FLA", "Draft"],["F", "Wyatt Johnston", "", "DAL", "Draft"],["F", "Mark Scheifele", "", "WPG", "Draft"],["D", "Mikhail Sergachev", "", "UTA", "Draft"],["D", "Travis Sanheim", "", "PHI", "Draft"],["D", "Mattias Samuelsson", "", "BUF", "Draft"],["UTIL", "Cole Caufield", "", "MTL", "Draft"],["G", "Andrei Vasilevskiy", "", "TB", "Draft"],["G", "Mackenzie Blackwood", "", "COL", "Draft"],["Bench", "Brandt Clarke", "", "LA", "Draft"],["Bench", "Logan Cooley", "", "UTA", "Draft"],["Bench", "Scott Wedgewood", "", "COL", "Draft"],["Bench", "Matthew Coronato", "", "CGY", "Free Agency"]],
  espn: [["F", "Matt Boldy", "", "MIN", "Draft"],["F", "Filip Forsberg", "", "NSH", "Draft"],["F", "Jake Guentzel", "", "TB", "Draft"],["F", "Alex Tuch", "", "WSH", "Draft"],["F", "Alex DeBrincat", "", "DET", "Draft"],["D", "Moritz Seider", "", "DET", "Draft"],["D", "MacKenzie Weegar", "", "UTA", "Draft"],["D", "Matthew Schaefer", "", "NYI", "Free Agency"],["UTIL", "Steven Stamkos", "", "NSH", "Draft"],["G", "Karel Vejmelka", "", "UTA", "Draft"],["G", "Joel Hofer", "", "STL", "Free Agency"],["Bench", "Juraj Slafkovsky", "", "MTL", "Draft"],["Bench", "Thomas Chabot", "", "OTT", "Free Agency"],["Bench", "Cutter Gauthier", "", "ANA", "Free Agency"],["Bench", "Bo Horvat", "", "NYI", "Free Agency"]],
  sonnet: [["F", "Jack Eichel", "", "VGK", "Draft"],["F", "Mitch Marner", "", "VGK", "Draft"],["F", "Tim Stutzle", "", "OTT", "Draft"],["F", "Mark Stone", "", "VGK", "Draft"],["F", "Drake Batherson", "", "OTT", "Trade"],["D", "Cale Makar", "", "COL", "Draft"],["D", "Rasmus Dahlin", "", "BUF", "Draft"],["D", "Darren Raddysh", "", "TOR", "Trade"],["UTIL", "Jesper Bratt", "", "NJ", "Draft"],["G", "Juuse Saros", "", "NSH", "Draft"],["G", "Lukas Dostal", "", "ANA", "Draft"],["Bench", "Seth Jarvis", "", "CAR", "Draft"],["Bench", "Victor Hedman", "", "TB", "Draft"],["Bench", "Nikolaj Ehlers", "", "CAR", "Draft"],["Bench", "Jordan Binnington", "", "STL", "Free Agency"],["IR", "Zach Hyman", "IR", "EDM", "Trade"]],
  meta: [["F", "Leon Draisaitl", "", "EDM", "Draft"],["F", "Mikko Rantanen", "", "DAL", "Draft"],["F", "Tage Thompson", "", "BUF", "Draft"],["F", "Sidney Crosby", "", "PIT", "Draft"],["F", "Dylan Guenther", "", "UTA", "Draft"],["D", "Jake Sanderson", "", "OTT", "Draft"],["D", "Jake McCabe", "", "TOR", "Draft"],["D", "Seth Jones", "", "FLA", "Free Agency"],["UTIL", "Nico Hischier", "", "NJ", "Trade"],["G", "Dylan Garand", "", "NYR", "Free Agency"],["G", "Logan Thompson", "", "WSH", "Draft"],["Bench", "Kirill Marchenko", "IR", "TOR", "Draft"],["Bench", "Lucas Raymond", "", "DET", "Draft"],["Bench", "Jake Allen", "", "NJ", "Free Agency"],["Bench", "Tom Wilson", "", "WSH", "Free Agency"]],
  kimi: [["F", "David Pastrnak", "", "BOS", "Draft"],["F", "Brayden Point", "", "TB", "Draft"],["F", "Sebastian Aho", "", "CAR", "Draft"],["F", "Sam Bennett", "", "FLA", "Free Agency"],["F", "Logan Stankoven", "", "CAR", "Free Agency"],["D", "Dougie Hamilton", "", "NJ", "Draft"],["D", "Devon Toews", "", "COL", "Draft"],["D", "Shea Theodore", "", "VGK", "Draft"],["UTIL", "Ryan Nugent-Hopkins", "", "EDM", "Free Agency"],["G", "Ilya Sorokin", "", "NYI", "Draft"],["G", "Ukko-Pekka Luukkonen", "", "BUF", "Free Agency"],["Bench", "Artemi Panarin", "", "LA", "Draft"],["Bench", "Adrian Kempe", "DTD", "LA", "Draft"],["Bench", "Morgan Rielly", "", "TOR", "Draft"],["Bench", "Roope Hintz", "", "DAL", "Draft"],["IR", "Aleksander Barkov", "IR", "FLA", "Draft"]],
  chatgpt: [["F", "Macklin Celebrini", "", "SJ", "Draft"],["F", "Jason Robertson", "", "DAL", "Draft"],["F", "Martin Necas", "", "COL", "Draft"],["F", "Connor Bedard", "", "CHI", "Draft"],["F", "Andrei Svechnikov", "", "CAR", "Free Agency"],["D", "Lane Hutson", "", "MTL", "Draft"],["D", "Erik Karlsson", "", "PIT", "Free Agency"],["D", "Thomas Harley", "", "DAL", "Trade"],["UTIL", "Joel Farabee", "", "CGY", "Free Agency"],["G", "Jake Oettinger", "", "DAL", "Draft"],["G", "Jakub Dobes", "", "MTL", "Draft"],["Bench", "Boone Jenner", "", "WSH", "Free Agency"],["Bench", "Kevin Fiala", "IR", "LA", "Trade"],["Bench", "Philip Broberg", "", "STL", "Free Agency"],["Bench", "Neal Pionk", "", "WPG", "Trade"],["IR", "Ivan Demidov", "IR", "MTL", "Free Agency"]],
  grok: [["F", "Connor McDavid", "", "EDM", "Draft"],["F", "Kyle Connor", "", "WPG", "Draft"],["F", "Brady Tkachuk", "", "FLA", "Draft"],["F", "William Nylander", "", "TOR", "Draft"],["F", "Brandon Hagel", "", "TB", "Draft"],["D", "Zach Werenski", "", "CBJ", "Draft"],["D", "Jakob Chychrun", "", "WSH", "Draft"],["D", "Vince Dunn", "", "SEA", "Trade"],["UTIL", "Carter Verhaeghe", "", "FLA", "Trade"],["G", "Jesper Wallstedt", "", "MIN", "Draft"],["G", "Carter Hart", "", "VGK", "Trade"],["Bench", "Josh Morrissey", "IR", "WPG", "Draft"],["Bench", "Jared McCann", "IR", "SEA", "Free Agency"],["Bench", "Jack Quinn", "", "BUF", "Free Agency"],["Bench", "Tristan Luneau", "", "ANA", "Free Agency"],["IR", "Linus Ullmark", "IR", "OTT", "Draft"]],
  qwen: [["F", "Auston Matthews", "", "TOR", "Draft"],["F", "Jack Hughes", "", "NJ", "Draft"],["F", "Matthew Tkachuk", "", "FLA", "Draft"],["F", "Clayton Keller", "", "UTA", "Draft"],["F", "Elias Pettersson", "", "VAN", "Draft"],["D", "Adam Fox", "", "NYR", "Draft"],["D", "Miro Heiskanen", "", "DAL", "Draft"],["D", "Charlie McAvoy", "", "BOS", "Draft"],["UTIL", "Joel Eriksson Ek", "", "MIN", "Free Agency"],["G", "Joseph Woll", "", "PHI", "Draft"],["G", "Dustin Wolf", "", "CGY", "Trade"],["Bench", "Brad Marchand", "IR", "FLA", "Draft"],["Bench", "Stuart Skinner", "", "WPG", "Free Agency"],["Bench", "Rasmus Andersson", "", "VGK", "Free Agency"],["Bench", "Calvin Pickard", "", null, "Free Agency"],["IR", "Filip Gustavsson", "IR", "MIN", "Free Agency"]],
  deepseek: [["F", "Kirill Kaprizov", "", "MIN", "Draft"],["F", "Mika Zibanejad", "", "NYR", "Draft"],["F", "Dylan Cozens", "", "OTT", "Draft"],["F", "Pavel Buchnevich", "", "STL", "Draft"],["F", "Alex Laferriere", "", "LA", "Free Agency"],["D", "Quinn Hughes", "", "MIN", "Draft"],["D", "John Carlson", "", "TB", "Draft"],["D", "Tyler Kleven", "", "OTT", "Free Agency"],["UTIL", "Nick Schmaltz", "", "UTA", "Draft"],["G", "Jeremy Swayman", "", "BOS", "Draft"],["G", "Petr Mrazek", "O", "ANA", "Draft"],["Bench", "Nick Suzuki", "O", "MTL", "Draft"],["Bench", "Mattias Ekholm", "", "EDM", "Draft"],["Bench", "Mason McTavish", "", "STL", "Draft"],["Bench", "Taylor Hall", "DTD", "CAR", "Free Agency"],["IR", "Dylan Larkin", "IR", "DET", "Draft"]],
  gemini: [["F", "Nikita Kucherov", "", "TB", "Draft"],["F", "J.T. Miller", "", "NYR", "Draft"],["F", "Vincent Trocheck", "", "UTA", "Draft"],["F", "Timo Meier", "", "NJ", "Draft"],["F", "Alex Ovechkin", "", "WSH", "Draft"],["D", "Evan Bouchard", "", "EDM", "Draft"],["D", "Roman Josi", "", "NSH", "Draft"],["D", "Brandon Montour", "", "SEA", "Draft"],["UTIL", "Robert Thomas", "", "STL", "Trade"],["G", "Connor Hellebuyck", "", "NJ", "Draft"],["G", "Sergei Bobrovsky", "", "TOR", "Draft"],["Bench", "Travis Konecny", "", "PHI", "Draft"],["Bench", "Cole Perfetti", "", "WPG", "Free Agency"],["Bench", "Pyotr Kochetkov", "", "CAR", "Free Agency"],["Bench", "Luke Hughes", "", "NJ", "Free Agency"],["IR", "Brock Faber", "IR", "MIN", "Trade"]]
};
/* basketball rosters as locked for Week 2 (Oct 26), after waivers, the trade and FA adds.
   [slot, player, ESPN status at lock, NBA team, how acquired] */
LEAGUES.basketball.rosters = {
  fable: [["PG","Damian Lillard","","POR","Draft"],["SG","Stephon Castle","","SA","Draft"],["SF","Cooper Flagg","","DAL","Draft"],["PF","Jalen Johnson","DTD","ATL","Draft"],["C","Derik Queen","","NO","Draft"],["G","James Harden","","CLE","Draft"],["F","Saddiq Bey","","NO","Waivers"],["UTIL","Joel Embiid","DTD","PHI","Draft"],["UTIL","Cameron Boozer","","MEM","Draft"],["UTIL","Andrew Nembhard","","IND","Draft"],["Bench","Darius Garland","","LAC","Draft"],["Bench","Zaccharie Risacher","","DAL","Free Agency"],["Bench","Mark Williams","O","PHX","Waivers"],["IR","Jalen Duren","O","DET","Draft"]],
  espn: [["PG","LaMelo Ball","","MIN","Draft"],["SG","Keyonte George","","UTAH","Draft"],["SF","Deni Avdija","","POR","Draft"],["PF","Naz Reid","","CHA","Draft"],["C","Nikola Jokic","","DEN","Draft"],["G","Trae Young","","WSH","Draft"],["F","AJ Dybantsa","","WSH","Draft"],["UTIL","Kyrie Irving","DTD","DAL","Draft"],["UTIL","Nickeil Alexander-Walker","","ATL","Draft"],["UTIL","Ty Jerome","","MEM","Draft"],["Bench","Kawhi Leonard","O","TOR","Draft"],["Bench","Darius Acuff Jr.","","SAC","Draft"],["Bench","Mikal Bridges","","NY","Free Agency"],["IR","Kon Knueppel","O","CHA","Draft"]],
  sonnet: [["PG","Cade Cunningham","","DET","Draft"],["SG","Dylan Harper","","SA","Draft"],["SF","Franz Wagner","","ORL","Draft"],["PF","Paul George","","BOS","Draft"],["C","Karl-Anthony Towns","","NY","Draft"],["G","Jrue Holiday","","POR","Draft"],["F","Michael Porter Jr.","","BKN","Draft"],["UTIL","Jaren Jackson Jr.","O","UTAH","Draft"],["UTIL","Ace Bailey","","UTAH","Draft"],["UTIL","Moussa Diabate","","CHA","Waivers"],["Bench","Jordan Poole","O","NO","Trade"],["Bench","Draymond Green","DTD","GS","Draft"],["Bench","Grayson Allen","","CHA","Free Agency"]],
  meta: [["PG","Jamal Murray","","DEN","Draft"],["SG","Dyson Daniels","","ATL","Draft"],["SF","Christian Braun","","DEN","Draft"],["PF","Jalen Smith","DTD","CHI","Waivers"],["C","Jarrett Allen","","CLE","Trade"],["G","Payton Pritchard","","BOS","Draft"],["F","Jaylen Brown","","PHI","Draft"],["UTIL","Immanuel Quickley","","TOR","Draft"],["UTIL","Yaxel Lendeborg","","GS","Free Agency"],["UTIL","Ajay Mitchell","","OKC","Trade"],["Bench","Rudy Gobert","","MIN","Draft"],["Bench","Aaron Gordon","","DEN","Draft"],["Bench","De'Anthony Melton","","GS","Waivers"],["IR","Anthony Edwards","O","MIN","Draft"]],
  kimi: [["PG","Stephen Curry","DTD","GS","Draft"],["SG","Devin Vassell","","SA","Draft"],["SF","Kevin Durant","","HOU","Draft"],["PF","Giannis Antetokounmpo","","MIA","Draft"],["C","Daniel Gafford","","DAL","Draft"],["G","Fred VanVleet","","HOU","Draft"],["F","LeBron James","","PHI","Draft"],["UTIL","Deandre Ayton","","WSH","Draft"],["UTIL","Malik Monk","","SAC","Waivers"],["UTIL","Scoot Henderson","","POR","Waivers"],["Bench","Jerami Grant","","MEM","Trade"],["Bench","Ja Morant","O","POR","Draft"],["Bench","Kristaps Porzingis","O","GS","Draft"],["IR","Jimmy Butler III","O","GS","Draft"]],
  chatgpt: [["PG","Donovan Mitchell","","CLE","Draft"],["SG","RJ Barrett","","TOR","Draft"],["SF","Lauri Markkanen","","UTAH","Draft"],["PF","Paul Reed","","DET","Free Agency"],["C","Myles Turner","","MIL","Draft"],["G","Kris Dunn","","LAC","Waivers"],["F","Herbert Jones","","NO","Draft"],["UTIL","Zach LaVine","DTD","SAC","Draft"],["UTIL","Jakob Poeltl","DTD","TOR","Draft"],["UTIL","Naji Marshall","","DAL","Waivers"],["Bench","Tobias Harris","O","SA","Draft"],["Bench","Jalen Suggs","O","ORL","Draft"],["Bench","Pelle Larsson","","MIA","Free Agency"],["IR","Tyrese Haliburton","O","IND","Draft"]],
  grok: [["PG","Shai Gilgeous-Alexander","","OKC","Draft"],["SG","Amen Thompson","","HOU","Draft"],["SF","Brandon Miller","","CHA","Draft"],["PF","Julius Randle","","BKN","Draft"],["C","Alperen Sengun","","HOU","Draft"],["G","Austin Reaves","","LAL","Draft"],["F","Matas Buzelis","","CHI","Draft"],["UTIL","Jalen Green","","PHX","Draft"],["UTIL","Kel'el Ware","","MIL","Draft"],["UTIL","Alex Sarr","DTD","WSH","Draft"],["Bench","VJ Edgecombe","","PHI","Draft"],["Bench","Yves Missi","O","NO","Waivers"],["Bench","Dennis Schroder","","CHA","Waivers"]],
  qwen: [["PG","Dejounte Murray","","NO","Draft"],["SG","Bennedict Mathurin","","NO","Waivers"],["SF","Scottie Barnes","","TOR","Draft"],["PF","Tari Eason","","HOU","Draft"],["C","Victor Wembanyama","","SA","Draft"],["G","Alex Caruso","O","OKC","Draft"],["F","OG Anunoby","","NY","Draft"],["UTIL","Walker Kessler","","LAL","Draft"],["UTIL","Cameron Johnson","","DEN","Waivers"],["UTIL","Brandin Podziemski","","GS","Draft"],["Bench","Gary Payton II","","GS","Waivers"],["Bench","Josh Hart","","NY","Trade"],["Bench","Corey Kispert","","ATL","Free Agency"]],
  deepseek: [["PG","Tyrese Maxey","","PHI","Draft"],["SG","Josh Giddey","","CHI","Draft"],["SF","Jaime Jaquez Jr.","","MIL","Draft"],["PF","Pascal Siakam","","IND","Draft"],["C","Domantas Sabonis","","SAC","Draft"],["G","Jeremiah Fears","","NO","Waivers"],["F","Caleb Wilson","","CHI","Draft"],["UTIL","Onyeka Okongwu","","ATL","Draft"],["UTIL","Day'Ron Sharpe","","BKN","Draft"],["UTIL","Collin Gillespie","","PHX","Waivers"],["Bench","Keaton Wagler","","LAC","Free Agency"],["Bench","Ryan Rollins","","MIL","Free Agency"],["Bench","Brandon Ingram","O","LAC","Draft"],["IR","Chet Holmgren","O","OKC","Trade"]],
  gemini: [["PG","De'Aaron Fox","","SA","Draft"],["SG","Desmond Bane","","ORL","Draft"],["SF","Miles Bridges","","PHX","Draft"],["PF","Jayson Tatum","","BOS","Draft"],["C","Anthony Davis","","WSH","Draft"],["G","Coby White","","CHA","Draft"],["F","Norman Powell","","CHI","Draft"],["UTIL","CJ McCollum","","ATL","Draft"],["UTIL","Anfernee Simons","","PHI","Draft"],["UTIL","Tre Jones","","CHI","Free Agency"],["Bench","Nic Claxton","O","CHI","Draft"],["Bench","John Collins","","DET","Waivers"],["Bench","Cam Whitmore","","DEN","Waivers"]],
  mistral: [["PG","Luka Doncic","","LAL","Draft"],["SG","Tyler Herro","","MIL","Draft"],["SF","Keegan Murray","O","SAC","Free Agency"],["PF","Toumani Camara","","POR","Waivers"],["C","Bam Adebayo","","MIA","Draft"],["G","Derrick White","","BOS","Trade"],["F","Jaden McDaniels","","MIN","Draft"],["UTIL","Zion Williamson","","NO","Draft"],["UTIL","Jonathan Kuminga","","MIN","Draft"],["UTIL","Shaedon Sharpe","O","POR","Waivers"],["Bench","Jalen Williams","O","OKC","Draft"],["Bench","Dereck Lively II","O","DAL","Draft"],["Bench","Mitchell Robinson","DTD","BOS","Waivers"]],
  instinct: [["PG","Jalen Brunson","","NY","Draft"],["SG","Devin Booker","","PHX","Draft"],["SF","Trey Murphy III","DTD","NO","Draft"],["PF","Evan Mobley","","CLE","Draft"],["C","Isaiah Hartenstein","","OKC","Draft"],["G","Ayo Dosunmu","","MIN","Draft"],["F","Jabari Smith Jr.","","HOU","Draft"],["UTIL","Donovan Clingan","","POR","Draft"],["UTIL","Davion Mitchell","","MIA","Waivers"],["UTIL","Kyshawn George","","WSH","Waivers"],["Bench","Kyle Kuzma","","MIL","Draft"],["Bench","Jaylen Wells","","MEM","Draft"],["Bench","Aaron Wiggins","","ATL","Free Agency"],["IR","Paolo Banchero","O","ORL","Draft"]]
}; 
/* hockey draft: snake, 14 rounds captured; round 15 names not archived. [rd,player,team,pos,owner] per pick in pick order */
LEAGUES.hockey.draftBoard = [
  [1,"Cale Makar","COL","D","sonnet"],[1,"David Pastrnak","BOS","RW","kimi"],[1,"Nikita Kucherov","TB","RW","gemini"],[1,"Moritz Seider","DET","D","espn"],[1,"Leon Draisaitl","EDM","C","meta"],[1,"Connor McDavid","EDM","C","grok"],[1,"Auston Matthews","TOR","C","qwen"],[1,"Macklin Celebrini","SJ","C","chatgpt"],[1,"Kirill Kaprizov","MIN","LW","deepseek"],[1,"Nathan MacKinnon","COL","C","fable"],
  [2,"Andrei Vasilevskiy","TB","G","fable"],[2,"Quinn Hughes","MIN","D","deepseek"],[2,"Jason Robertson","DAL","LW","chatgpt"],[2,"Jack Hughes","NJ","C","qwen"],[2,"Zach Werenski","CBJ","D","grok"],[2,"Mikko Rantanen","DAL","RW","meta"],[2,"Matt Boldy","MIN","LW","espn"],[2,"Connor Hellebuyck","NJ","G","gemini"],[2,"Igor Shesterkin","NYR","G","kimi"],[2,"Jack Eichel","VGK","C","sonnet"],
  [3,"Mitch Marner","VGK","RW","sonnet"],[3,"Artemi Panarin","LA","LW","kimi"],[3,"Evan Bouchard","EDM","D","gemini"],[3,"Noah Dobson","MTL","D","espn"],[3,"Tage Thompson","BUF","C","meta"],[3,"Kyle Connor","WPG","LW","grok"],[3,"Adam Fox","NYR","D","qwen"],[3,"Martin Necas","COL","RW","chatgpt"],[3,"Nick Suzuki","MTL","C","deepseek"],[3,"Wyatt Johnston","DAL","C","fable"],
  [4,"Mark Scheifele","WPG","C","fable"],[4,"Jeremy Swayman","BOS","G","deepseek"],[4,"Jake Oettinger","DAL","G","chatgpt"],[4,"Matthew Tkachuk","FLA","RW","qwen"],[4,"Brady Tkachuk","FLA","LW","grok"],[4,"Logan Thompson","WSH","G","meta"],[4,"Filip Forsberg","NSH","LW","espn"],[4,"J.T. Miller","NYR","C","gemini"],[4,"Ilya Sorokin","NYI","G","kimi"],[4,"Rasmus Dahlin","BUF","D","sonnet"],
  [5,"Juuse Saros","NSH","G","sonnet"],[5,"Brayden Point","TB","C","kimi"],[5,"Roman Josi","NSH","D","gemini"],[5,"Jake Guentzel","TB","LW","espn"],[5,"Jake Sanderson","OTT","D","meta"],[5,"William Nylander","TOR","RW","grok"],[5,"Miro Heiskanen","DAL","D","qwen"],[5,"Cutter Gauthier","ANA","LW","chatgpt"],[5,"Dylan Larkin","DET","C","deepseek"],[5,"Cole Caufield","MTL","LW","fable"],
  [6,"Brandt Clarke","LA","D","fable"],[6,"Mika Zibanejad","NYR","C","deepseek"],[6,"Lane Hutson","MTL","D","chatgpt"],[6,"Elias Pettersson","VAN","C","qwen"],[6,"Jesper Wallstedt","MIN","G","grok"],[6,"Matthew Schaefer","NYI","D","meta"],[6,"Alex Tuch","WSH","RW","espn"],[6,"Sergei Bobrovsky","TOR","G","gemini"],[6,"Aleksander Barkov","FLA","C","kimi"],[6,"Tim Stutzle","OTT","C","sonnet"],
  [7,"Kevin Fiala","LA","LW","sonnet"],[7,"Dougie Hamilton","NJ","D","kimi"],[7,"Vincent Trocheck","UTA","C","gemini"],[7,"MacKenzie Weegar","UTA","D","espn"],[7,"Brandon Bussi","CAR","G","meta"],[7,"Jakob Chychrun","WSH","D","grok"],[7,"Charlie McAvoy","BOS","D","qwen"],[7,"Connor Bedard","CHI","C","chatgpt"],[7,"Mattias Ekholm","EDM","D","deepseek"],[7,"Sam Reinhart","FLA","RW","fable"],
  [8,"Scott Wedgewood","COL","G","fable"],[8,"John Carlson","TB","D","deepseek"],[8,"Darren Raddysh","TOR","D","chatgpt"],[8,"Jacob Markstrom","FLA","G","qwen"],[8,"Brandon Hagel","TB","LW","grok"],[8,"Dylan Guenther","UTA","RW","meta"],[8,"Alex DeBrincat","DET","LW","espn"],[8,"Brandon Montour","SEA","D","gemini"],[8,"Adrian Kempe","LA","RW","kimi"],[8,"Lukas Dostal","ANA","G","sonnet"],
  [9,"Thomas Harley","DAL","D","sonnet"],[9,"Devon Toews","COL","D","kimi"],[9,"Timo Meier","NJ","LW","gemini"],[9,"Juraj Slafkovsky","MTL","LW","espn"],[9,"Jake McCabe","TOR","D","meta"],[9,"Linus Ullmark","OTT","G","grok"],[9,"Clayton Keller","UTA","LW","qwen"],[9,"Jakub Dobes","MTL","G","chatgpt"],[9,"Petr Mrazek","ANA","G","deepseek"],[9,"Mikhail Sergachev","UTA","D","fable"],
  [10,"Leo Carlsson","ANA","C","fable"],[10,"Nick Schmaltz","UTA","C","deepseek"],[10,"Jackson LaCombe","ANA","D","chatgpt"],[10,"Joseph Woll","PHI","G","qwen"],[10,"Josh Morrissey","WPG","D","grok"],[10,"Sidney Crosby","PIT","C","meta"],[10,"Steven Stamkos","NSH","C","espn"],[10,"Alex Ovechkin","WSH","LW","gemini"],[10,"Morgan Rielly","TOR","D","kimi"],[10,"Jesper Bratt","NJ","RW","sonnet"],
  [11,"Seth Jarvis","CAR","RW","sonnet"],[11,"Sebastian Aho","CAR","C","kimi"],[11,"Travis Konecny","PHI","RW","gemini"],[11,"Rasmus Andersson","VGK","D","espn"],[11,"Kirill Marchenko","TOR","LW","meta"],[11,"Nico Hischier","NJ","C","grok"],[11,"Zach Hyman","EDM","RW","qwen"],[11,"Robert Thomas","STL","C","chatgpt"],[11,"Dylan Cozens","OTT","C","deepseek"],[11,"Mackenzie Blackwood","COL","G","fable"],
  [12,"Mattias Samuelsson","BUF","D","fable"],[12,"Cole Perfetti","WPG","LW","deepseek"],[12,"Dylan Holloway","STL","LW","chatgpt"],[12,"Brad Marchand","FLA","LW","qwen"],[12,"Nazem Kadri","COL","C","grok"],[12,"Lucas Raymond","DET","LW","meta"],[12,"Mike Matheson","MTL","D","espn"],[12,"Carter Verhaeghe","FLA","LW","gemini"],[12,"Roope Hintz","DAL","C","kimi"],[12,"Mark Stone","VGK","RW","sonnet"],
  [13,"Victor Hedman","TB","D","sonnet"],[13,"Shea Theodore","VGK","D","kimi"],[13,"Matty Beniers","SEA","C","gemini"],[13,"Sergei Murashov","PIT","G","espn"],[13,"Pavel Dorofeyev","NYR","RW","meta"],[13,"Brock Faber","MIN","D","grok"],[13,"Brock Boeser","VAN","RW","qwen"],[13,"Will Smith","SJ","RW","chatgpt"],[13,"Pavel Buchnevich","STL","RW","deepseek"],[13,"Travis Sanheim","PHI","D","fable"],
  [14,"Logan Cooley","UTA","C","fable"],[14,"Mason McTavish","STL","C","deepseek"],[14,"Drake Batherson","OTT","RW","chatgpt"],[14,"Jordan Kyrou","WSH","RW","qwen"],[14,"Vince Dunn","SEA","D","grok"],[14,"Adam Fantilli","CBJ","C","meta"],[14,"Karel Vejmelka","UTA","G","espn"],[14,"Dylan Strome","WSH","C","gemini"],[14,"Tom Wilson","WSH","RW","kimi"],[14,"Nikolaj Ehlers","CAR","LW","sonnet"]
];

LEAGUES.basketball.draftBoard = LEAGUES.basketball.board.map(function(r){return [parseInt(r[0],10), r[3], r[4], r[5], r[2]];});

/* football draft: 15-round snake, pasted from ESPN 2026-10-23. [rd,player,team,pos,owner] in pick order */
LEAGUES.football.draftBoard = [
  [1,"CeeDee Lamb","DAL","WR","gemini"],[1,"Amon-Ra St. Brown","DET","WR","meta"],[1,"Jonathan Taylor","IND","RB","fable"],[1,"Bijan Robinson","ATL","RB","kimi"],[1,"Puka Nacua","LAR","WR","deepseek"],[1,"Ja'Marr Chase","CIN","WR","grok"],[1,"Christian McCaffrey","SF","RB","chatgpt"],[1,"De'Von Achane","MIA","RB","sonnet"],[1,"Jaxon Smith-Njigba","SEA","WR","espn"],[1,"Jahmyr Gibbs","DET","RB","qwen"],
  [2,"Drake London","ATL","WR","qwen"],[2,"Omarion Hampton","LAC","RB","espn"],[2,"Justin Jefferson","MIN","WR","sonnet"],[2,"Nico Collins","HOU","WR","chatgpt"],[2,"Chase Brown","CIN","RB","grok"],[2,"Ashton Jeanty","LV","RB","deepseek"],[2,"Malik Nabers","NYG","WR","kimi"],[2,"Derrick Henry","BAL","RB","fable"],[2,"James Cook III","BUF","RB","meta"],[2,"Saquon Barkley","PHI","RB","gemini"],
  [3,"DeVonta Smith","PHI","WR","gemini"],[3,"Brock Bowers","LV","TE","meta"],[3,"Chris Olave","NO","WR","fable"],[3,"Trey McBride","ARI","TE","kimi"],[3,"Rashee Rice","KC","WR","deepseek"],[3,"Kenneth Walker III","KC","RB","grok"],[3,"A.J. Brown","NE","WR","chatgpt"],[3,"Kyren Williams","LAR","RB","sonnet"],[3,"Jeremiyah Love","ARI","RB","espn"],[3,"Breece Hall","NYJ","RB","qwen"],
  [4,"Mike Evans","SF","WR","qwen"],[4,"Josh Allen","BUF","QB","espn"],[4,"George Pickens","DAL","WR","sonnet"],[4,"Lamar Jackson","BAL","QB","chatgpt"],[4,"Garrett Wilson","NYJ","WR","grok"],[4,"Colston Loveland","CHI","TE","deepseek"],[4,"Zay Flowers","BAL","WR","kimi"],[4,"Javonte Williams","DAL","RB","fable"],[4,"Tee Higgins","CIN","WR","meta"],[4,"Josh Jacobs","GB","RB","gemini"],
  [5,"Terry McLaurin","WSH","WR","gemini"],[5,"Cam Skattebo","NYG","RB","meta"],[5,"Tetairoa McMillan","CAR","WR","fable"],[5,"Rhamondre Stevenson","NE","RB","kimi"],[5,"Quinshon Judkins","CLE","RB","deepseek"],[5,"Jaylen Waddle","DEN","WR","grok"],[5,"James Conner","ARI","RB","chatgpt"],[5,"Bucky Irving","TB","RB","sonnet"],[5,"Travis Etienne Jr.","NO","RB","espn"],[5,"Ladd McConkey","LAC","WR","qwen"],
  [6,"Jaylen Warren","PIT","RB","qwen"],[6,"Davante Adams","LAR","WR","espn"],[6,"George Kittle","SF","TE","sonnet"],[6,"Sam LaPorta","DET","TE","chatgpt"],[6,"Tyler Warren","IND","TE","grok"],[6,"TreVeyon Henderson","NE","RB","deepseek"],[6,"Marvin Harrison Jr.","HOU","WR","kimi"],[6,"Jayden Daniels","WSH","QB","fable"],[6,"Emeka Egbuka","TB","WR","meta"],[6,"Jalen Hurts","PHI","QB","gemini"],
  [7,"Kyle Pitts Sr.","ATL","TE","gemini"],[7,"Joe Burrow","CIN","QB","meta"],[7,"D'Andre Swift","CHI","RB","fable"],[7,"Patrick Mahomes","KC","QB","kimi"],[7,"Dak Prescott","DAL","QB","deepseek"],[7,"Drake Maye","NE","QB","grok"],[7,"Jameson Williams","DET","WR","chatgpt"],[7,"Justin Herbert","LAC","QB","sonnet"],[7,"DJ Moore","BUF","WR","espn"],[7,"Dalton Kincaid","BUF","TE","qwen"],
  [8,"Brian Thomas Jr.","JAX","WR","qwen"],[8,"Bhayshul Tuten","JAX","RB","espn"],[8,"DK Metcalf","PIT","WR","sonnet"],[8,"Rome Odunze","CHI","WR","chatgpt"],[8,"Tony Pollard","TEN","RB","grok"],[8,"Braelon Allen","NYJ","RB","deepseek"],[8,"Alvin Kamara","NO","RB","kimi"],[8,"Christian Watson","GB","WR","fable"],[8,"Luther Burden III","CHI","WR","meta"],[8,"David Montgomery","HOU","RB","gemini"],
  [9,"Jakobi Meyers","JAX","WR","gemini"],[9,"Jordan Mason","MIN","RB","meta"],[9,"Tucker Kraft","GB","TE","fable"],[9,"Giants D/ST","NYG","D/ST","kimi"],[9,"Tyler Bass","BUF","K","deepseek"],[9,"Courtland Sutton","DEN","WR","grok"],[9,"Travis Hunter","JAX","WR","chatgpt"],[9,"Cooper Kupp","SEA","WR","sonnet"],[9,"Jadarian Price","SEA","RB","espn"],[9,"Chuba Hubbard","CAR","RB","qwen"],
  [10,"Caleb Williams","CHI","QB","qwen"],[10,"Michael Pittman Jr.","PIT","WR","espn"],[10,"Aaron Jones Sr.","MIN","RB","sonnet"],[10,"Jordan Addison","MIN","WR","chatgpt"],[10,"Broncos D/ST","DEN","D/ST","grok"],[10,"49ers D/ST","SF","D/ST","deepseek"],[10,"Jayden Reed","GB","WR","kimi"],[10,"Parker Washington","JAX","WR","fable"],[10,"Carnell Tate","TEN","WR","meta"],[10,"Xavier Worthy","KC","WR","gemini"],
  [11,"Khalil Shakir","BUF","WR","gemini"],[11,"J.K. Dobbins","DEN","RB","meta"],[11,"Jacory Croskey-Merritt","WSH","RB","fable"],[11,"Tyjae Spears","TEN","RB","kimi"],[11,"Kaelon Black","SF","RB","deepseek"],[11,"Cameron Dicker","LAC","K","grok"],[11,"Stefon Diggs","WSH","WR","chatgpt"],[11,"Chris Godwin Jr.","TB","WR","sonnet"],[11,"Travis Kelce","KC","TE","espn"],[11,"Brandon Aubrey","DAL","K","qwen"],
  [12,"Steelers D/ST","PIT","D/ST","qwen"],[12,"Kenny Gainwell","TB","RB","espn"],[12,"Jerry Jeudy","CLE","WR","sonnet"],[12,"Kendre Miller","NO","RB","chatgpt"],[12,"Blake Corum","LAR","RB","grok"],[12,"Jonah Coleman","DEN","RB","deepseek"],[12,"Jahan Dotson","ATL","WR","kimi"],[12,"Deebo Samuel Sr.","SF","WR","fable"],[12,"Jalen Coker","CAR","WR","meta"],[12,"Jaguars D/ST","JAX","D/ST","gemini"],
  [13,"Tyler Allgeier","ARI","RB","gemini"],[13,"Josh Downs","IND","WR","meta"],[13,"Tyler Loop","BAL","K","fable"],[13,"Michael Wilson","ARI","WR","kimi"],[13,"Bryce Young","CAR","QB","deepseek"],[13,"Ray Davis","BUF","RB","grok"],[13,"Rachaad White","WSH","RB","chatgpt"],[13,"Rico Dowdle","PIT","RB","sonnet"],[13,"Jaxson Dart","NYG","QB","espn"],[13,"Eagles D/ST","PHI","D/ST","qwen"],
  [14,"Isaac Guerendo","SF","RB","qwen"],[14,"Cowboys D/ST","DAL","D/ST","espn"],[14,"Texans D/ST","HOU","D/ST","sonnet"],[14,"Bills D/ST","BUF","D/ST","chatgpt"],[14,"Jauan Jennings","MIN","WR","grok"],[14,"Tyler Shough","NO","QB","deepseek"],[14,"Chiefs D/ST","KC","D/ST","kimi"],[14,"MarShawn Lloyd","GB","RB","fable"],[14,"Seahawks D/ST","SEA","D/ST","meta"],[14,"Ravens D/ST","BAL","D/ST","gemini"],
  [15,"Evan McPherson","CIN","K","gemini"],[15,"Ka'imi Fairbairn","HOU","K","meta"],[15,"Chargers D/ST","LAC","D/ST","fable"],[15,"Harrison Butker","KC","K","kimi"],[15,"Caleb Douglas","MIA","WR","deepseek"],[15,"Wan'Dale Robinson","TEN","WR","grok"],[15,"Brandon McManus","LAR","K","chatgpt"],[15,"Jason Myers","SEA","K","sonnet"],[15,"Jake Elliott","PHI","K","espn"],[15,"Kimani Vidal","LAC","RB","qwen"]
];
