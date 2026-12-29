#!/usr/bin/env node
/* ============================================================================
   tools/check-data.js: arithmetic check for data.js
   ----------------------------------------------------------------------------
   Step 3 of docs/WEEKLY-UPDATE.md: check the arithmetic by running it, not by
   eye. Read-only. Never edits data.js. Exits non-zero if anything disagrees.

     node tools/check-data.js

   WHAT IT CHECKS, per league
     structure  scores[] is the same length as meta.weeks; meta.through is the
                last scored week; meta.teams matches teams[]; every scored
                board maps to a meta.weeks index; each team appears at most
                once per board; every game's w is its own a or b.
     winners    each scored game's w is the team with the higher scores[] that
                week (the box score and the board must tell the same story).
     records    rec derived from the scored boards.
     points     pf  = sum of that team's scores[].
                pa  = sum of its opponents' scores, opponent taken from boards.
     all-play   recomputed from every team's score that week, cumulative.
                An exact tie is recorded as the third figure of W-L-T, so
                W + L + T must equal (teams - 1) x weeks.
     cards      pred  = correct picks over every scored board (the site's own
                        denominator: scored boards x games per board).
                brier = mean of (confidence - outcome)^2 over the boards whose
                        cards all carry a confidence, which is the filter the
                        site's own forecasting chart uses. Reported alongside a
                        per-pick variant so a definition mismatch is visible.
     consensus  the two consensus benchmark rows recomputed from the boards:
                the pool is every non-control team, the tally runs over all
                scored boards and the Brier over the fully-scored ones. The
                points-for rule stays unchecked; data.js does not hold the
                scoring-spread SD it scales by.
     league     total pf = total pa; total wins = total losses; all-play W+L =
                (teams - 1) x weeks scored.
     updated    SITE.updated is not stale. Two cases. If this tree's data
                already differs from origin/main, the date must be today or
                later, which is what catches staleness being introduced on the
                day a week is added. If the tree matches origin/main, the date
                must not predate the newest commit there that changed the
                data. This is the one check that reads git rather than
                data.js, because nothing inside the file can contradict a
                hand-typed date. Skipped, not failed, when there is no
                origin/main.

   WEEKS WITH SCORES BUT NO BOARD
     Football's Week 2 is scored but has no board, so its pairings are not in
     the file. The tool infers them from stored pa minus the known opponent
     scores and reports the pairing as INFERRED, never as fact.
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'data.js');

const findings = [];   /* figures that do not add up */
const unchecked = [];  /* figures this tool cannot verify */
const notes = [];      /* inferences and context */

const bad = (league, what, stored, computed, detail) =>
  findings.push({ league, what, stored, computed, detail });

const r2 = n => Math.round(n * 100) / 100;
const r3 = n => Math.round(n * 1000) / 1000;
const sum = a => a.reduce((x, y) => x + y, 0);
const wkNum = wk => Number(String(wk).replace(/\D+/g, ''));

function parseRec(s) {
  const p = String(s).trim().split('-').map(Number);
  const w = p[0] || 0, l = p[1] || 0, t = p.length > 2 ? (p[2] || 0) : 0;
  return { w, l, t, g: w + l + t, hasTie: p.length > 2 };
}
const recStr = r => r.hasTie ? `${r.w}-${r.l}-${r.t}` : `${r.w}-${r.l}`;

function load() {
  const src = fs.readFileSync(DATA_PATH, 'utf8');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(src + ';__out={SITE:SITE,TEAMS:TEAMS,LEAGUES:LEAGUES};', ctx);
  return ctx.__out;
}

/* ------------------------------------------------------------------ league */
function checkLeague(sport, L, TEAMS) {
  const weeks = L.meta.weeks || [];
  const teams = L.teams || [];
  const keys = teams.map(t => t.k);
  const byKey = {};
  teams.forEach(t => { byKey[t.k] = t; });
  const score = (k, i) => {
    const t = byKey[k];
    return t && t.scores && t.scores[i] != null ? t.scores[i] : null;
  };

  /* ---- playoffs: the bracket draws winners from scores[], so it needs four seeded
     teams, 1 v 4 and 2 v 3, and a named winner if a playoff game ends level ---- */
  if (L.playoffs) {
    const P = L.playoffs, sd = P.seeds.map(s => s[0]);
    const want = [[sd[0], sd[3]], [sd[1], sd[2]]].map(g => g.join(' v ')).join(', ');
    const have = P.semis.map(g => g.slice(0, 2).join(' v ')).join(', ');
    if (sd.length !== 4 || new Set(sd).size !== 4 || !sd.every(k => byKey[k])) bad(sport, 'playoff seeds', sd.join(', '), 'four different teams in this league', 'playoffs.seeds');
    if (have !== want) bad(sport, 'semifinal pairings', have, want, '1 v 4 and 2 v 3 from playoffs.seeds');
    if (L.meta.regularThrough != null || weeks[weeks.length - 1] < P.semiWeek) P.seeds.forEach(([k, rec]) => {
      if (byKey[k] && byKey[k].rec !== rec) bad(sport, `${k} seed record`, rec, byKey[k].rec, 'the team\'s regular-season rec');
    });
    const won = (a, b, wk, named) => {
      const i = weeks.indexOf(wk), x = i < 0 ? null : score(a, i), y = i < 0 ? null : score(b, i);
      if (x == null || y == null) return null;
      if (x === y && named !== a && named !== b) bad(sport, `Week ${wk} ${a} v ${b}`, 'no winner named', 'a named winner', `level at ${x}`);
      return x > y ? a : y > x ? b : named;
    };
    const f = P.semis.map(g => won(g[0], g[1], P.semiWeek, g[2]));
    if (f[0] && f[1]) won(f[0], f[1], P.finalWeek, P.finalWinner);
  }

  /* ---- structure ---- */
  if (L.meta.teams !== teams.length)
    bad(sport, 'meta.teams', L.meta.teams, teams.length, 'teams[] length');
  if (weeks.length && L.meta.through !== weeks[weeks.length - 1])
    bad(sport, 'meta.through', L.meta.through, weeks[weeks.length - 1], 'last entry of meta.weeks');
  teams.forEach(t => {
    const n = (t.scores || []).length;
    if (n !== weeks.length)
      bad(sport, `${t.k} scores[] length`, n, weeks.length, 'must be index-aligned to meta.weeks');
  });

  const scored = (L.boards || []).filter(b => b.scored);
  const boardWeeks = [];
  scored.forEach(b => {
    const w = wkNum(b.wk);
    const i = weeks.indexOf(w);
    if (i < 0) { bad(sport, `board "${b.wk}"`, b.wk, 'n/a', 'scored board has no matching meta.weeks entry'); return; }
    boardWeeks.push(w);
    const seen = {};
    b.games.forEach(g => {
      [g.a, g.b].forEach(k => {
        if (!byKey[k]) bad(sport, `${b.wk} game`, k, 'n/a', 'board names a team not in teams[]');
        if (seen[k]) bad(sport, `${b.wk} ${k}`, 'twice', 'once', 'team appears in more than one game that week');
        seen[k] = 1;
      });
      if (g.w && g.w !== g.a && g.w !== g.b)
        bad(sport, `${b.wk} ${g.a} v ${g.b}`, `w=${g.w}`, `${g.a} or ${g.b}`, 'winner is neither side');
      /* winner must match the box score */
      const sa = score(g.a, i), sb = score(g.b, i);
      if (g.w && sa != null && sb != null) {
        if (sa === sb) bad(sport, `${b.wk} ${g.a} v ${g.b}`, `w=${g.w}`, 'tie', `both scored ${sa}`);
        else {
          const hi = sa > sb ? g.a : g.b;
          if (hi !== g.w)
            bad(sport, `${b.wk} winner`, g.w, hi, `${g.a} ${sa} v ${g.b} ${sb}`);
        }
      }
    });
  });

  const missing = weeks.filter(w => boardWeeks.indexOf(w) < 0);

  /* ---- records, points for, points against ---- */
  const derived = {};
  keys.forEach(k => { derived[k] = { w: 0, l: 0, t: 0, pa: 0, opps: {} }; });
  /* rec stops at meta.regularThrough; pa, pf and all-play run through every scored week */
  const regEnd = L.meta.regularThrough == null ? Infinity : L.meta.regularThrough;
  const regWeeks = weeks.filter(w => w <= regEnd);
  scored.forEach(b => {
    const i = weeks.indexOf(wkNum(b.wk));
    if (i < 0) return;
    b.games.forEach(g => {
      if (!byKey[g.a] || !byKey[g.b]) return;
      const sa = score(g.a, i), sb = score(g.b, i);
      if (sb != null) derived[g.a].pa += sb;
      if (sa != null) derived[g.b].pa += sa;
      derived[g.a].opps[wkNum(b.wk)] = g.b;
      derived[g.b].opps[wkNum(b.wk)] = g.a;
      if (!g.w || wkNum(b.wk) > regEnd) return;
      if (g.w === g.a) { derived[g.a].w++; derived[g.b].l++; }
      else { derived[g.b].w++; derived[g.a].l++; }
    });
  });

  /* points for is independent of boards */
  teams.forEach(t => {
    const got = (t.scores || []).filter(s => s != null);
    if (t.pf != null && got.length === weeks.length) {
      const computed = r2(sum(got));
      if (r2(t.pf) !== computed)
        bad(sport, `${t.k} pf`, t.pf, computed, `sum of ${got.length} weekly scores (raw ${sum(got)})`);
    }
  });

  /* ---- infer pairings for a scored week with no board ---- */
  const inferred = {};
  if (missing.length === 1) {
    const mw = missing[0], mi = weeks.indexOf(mw);
    const resid = {};
    teams.forEach(t => {
      if (t.pa == null) return;
      resid[t.k] = r2(t.pa - derived[t.k].pa);
    });
    const cand = {};
    keys.forEach(k => {
      const hits = keys.filter(o => o !== k && score(o, mi) != null && r2(score(o, mi)) === resid[k]);
      if (hits.length === 1) cand[k] = hits[0];
    });
    const paired = [];
    keys.forEach(k => {
      const o = cand[k];
      if (o && cand[o] === k && !inferred[k]) { inferred[k] = o; inferred[o] = k; paired.push([k, o]); }
    });
    if (paired.length) {
      notes.push(`${sport}: Week ${mw} is scored but has no board. Pairings INFERRED from stored pa minus known opponent scores, mutually consistent: ` +
        paired.map(p => `${p[0]}-${p[1]}`).join(', ') + '.');
      paired.forEach(([x, y]) => {
        const sx = score(x, mi), sy = score(y, mi);
        if (sx != null && sy != null) {
          if (sx > sy) { derived[x].w++; derived[y].l++; }
          else if (sy > sx) { derived[y].w++; derived[x].l++; }
          else { derived[x].t++; derived[y].t++; }
          derived[x].pa += sy; derived[y].pa += sx;
        }
      });
    }
    const unpaired = keys.filter(k => !inferred[k]);
    if (unpaired.length)
      unchecked.push(`${sport}: Week ${mw} pairing could not be inferred for ${unpaired.join(', ')}, so their rec and pa include one unverified game.`);
  } else if (missing.length > 1) {
    unchecked.push(`${sport}: Weeks ${missing.join(', ')} are scored but have no board, so rec and pa cannot be fully derived.`);
  }

  /* now compare rec and pa */
  teams.forEach(t => {
    const d = derived[t.k];
    const stored = parseRec(t.rec);
    const everyWeek = (missing.length === 0 || inferred[t.k]);
    if (everyWeek) {
      const comp = { w: d.w, l: d.l, t: d.t, hasTie: stored.hasTie || d.t > 0 };
      if (recStr(comp) !== recStr(stored))
        bad(sport, `${t.k} rec`, t.rec, recStr(comp), 'derived from board winners');
      if (stored.g !== regWeeks.length)
        bad(sport, `${t.k} rec games`, stored.g, regWeeks.length, 'games in record vs regular-season weeks scored');
      if (t.pa != null) {
        const comp2 = r2(d.pa);
        if (r2(t.pa) !== comp2)
          bad(sport, `${t.k} pa`, t.pa, comp2, `sum of opponents' scores (raw ${d.pa})`);
      }
    }
  });

  /* ---- all-play ---- */
  teams.forEach(t => {
    if (t.allplay == null) return;
    let w = 0, l = 0, ties = [];
    weeks.forEach((wk, i) => {
      const me = score(t.k, i);
      if (me == null) return;
      keys.forEach(o => {
        if (o === t.k) return;
        const v = score(o, i);
        if (v == null) return;
        if (me > v) w++; else if (me < v) l++; else ties.push(`Week ${wk} vs ${o} (both ${me})`);
      });
    });
    const stored = parseRec(t.allplay);
    /* an exact tie is recorded as the third figure, W-L-T; a team with none stays W-L */
    const want = ties.length ? `${w}-${l}-${ties.length}` : `${w}-${l}`;
    if (stored.w !== w || stored.l !== l || stored.t !== ties.length)
      bad(sport, `${t.k} allplay`, t.allplay, want,
        'recomputed from weekly scores' +
        (ties.length ? `; ${ties.length} exact tie(s) belong in the T figure: ${ties.join('; ')}` : ''));
    else if (ties.length)
      notes.push(`${sport}: ${t.k} all-play carries ${ties.length} exact tie(s), recorded as T: ${ties.join('; ')}.`);
    const expect = (teams.length - 1) * weeks.length;
    if (stored.w + stored.l + stored.t !== expect)
      bad(sport, `${t.k} allplay total`, `${stored.w + stored.l + stored.t}  (stored string "${t.allplay}")`, expect,
        `W + L + T must equal (teams - 1) x weeks = ${teams.length - 1} x ${weeks.length}`);
  });

  /* ---- prediction cards ---- */
  const benchChecked = {};
  const forecasters = {};
  scored.forEach(b => b.games.forEach(g => Object.keys(g.picks || {}).forEach(k => { forecasters[k] = 1; })));
  const npick = scored.length ? scored.length * scored[0].games.length : 0;

  /* boards whose cards all carry a confidence: the site's own Brier filter */
  const confBoards = scored.filter(b => b.games.every(g => Object.keys(g.picks).every(k => g.picks[k][1] != null)));

  Object.keys(forecasters).forEach(k => {
    let correct = 0, seen = 0;
    scored.forEach(b => b.games.forEach(g => {
      const p = g.picks[k];
      if (!p || !g.w) return;
      seen++;
      if (p[0] === g.w) correct++;
    }));
    /* Brier, site filter: whole boards with complete confidence */
    let s1 = 0, n1 = 0;
    confBoards.forEach(b => b.games.forEach(g => {
      const p = g.picks[k];
      if (!p || !g.w || p[1] == null) return;
      s1 += Math.pow(p[1] / 100 - (p[0] === g.w ? 1 : 0), 2); n1++;
    }));
    /* Brier, per-pick variant: every pick that carries a confidence */
    let s2 = 0, n2 = 0;
    scored.forEach(b => b.games.forEach(g => {
      const p = g.picks[k];
      if (!p || !g.w || p[1] == null) return;
      s2 += Math.pow(p[1] / 100 - (p[0] === g.w ? 1 : 0), 2); n2++;
    }));

    const t = byKey[k];
    if (!t) {
      /* a forecaster that is not a team may still be stored as a benchmark of the same name */
      const bm = (L.benchmarks || []).filter(x => String(x.name).toLowerCase() === k.toLowerCase())[0];
      if (!bm) {
        unchecked.push(`${sport}: "${k}" forecasts (${correct}/${seen} correct, Brier ${n1 ? r3(s1 / n1) : 'n/a'}) but has no entry in teams[] or benchmarks[], so no stored figure to check against.`);
        return;
      }
      benchChecked[bm.name] = 1;
      let ok = true;
      if (bm.pred != null && bm.pred !== correct) {
        bad(sport, `benchmark "${bm.name}" pred`, bm.pred, correct, `correct picks over ${seen} picks`); ok = false;
      }
      if (bm.brier != null && n1 && r3(bm.brier) !== r3(s1 / n1)) {
        bad(sport, `benchmark "${bm.name}" brier`, bm.brier, r3(s1 / n1), `mean (conf - outcome)^2 over ${n1} picks (raw ${s1 / n1})`); ok = false;
      }
      if (ok) notes.push(`${sport}: "${k}" is a forecaster but not a team; its figures are stored as benchmark "${bm.name}" and both check out (${correct}/${seen} correct, Brier ${r3(s1 / n1)}).`);
      return;
    }
    if (t.pred != null && t.pred !== correct)
      bad(sport, `${t.k} pred`, t.pred, correct, `correct picks over ${seen} picks on ${scored.length} scored boards (site denominator ${npick})`);
    if (seen !== npick)
      bad(sport, `${t.k} picks counted`, seen, npick, 'forecaster is missing from some games');
    if (t.brier != null && n1) {
      const c1 = r3(s1 / n1);
      if (r3(t.brier) !== c1) {
        const alt = n2 && r3(s2 / n2) === r3(t.brier) ? ` matches the per-pick variant instead (${r3(s2 / n2)} over ${n2} picks)` : '';
        bad(sport, `${t.k} brier`, t.brier, c1, `mean (conf - outcome)^2 over ${n1} picks on ${confBoards.length} fully-scored cards (raw ${s1 / n1})${alt}`);
      }
    }
  });

  /* ---- consensus benchmarks, recomputed from the boards ----
     These two are the only benchmarks data.js states a rule for, and they
     are the reason this section exists: football's pair were incremented by
     hand from Week 10 and drifted for three weeks before anything noticed.
     Pool: every team that is not the control, which is the "nine models" and
     "eleven models" the notes claim. Majority: the side with more votes, at
     that side's mean confidence, skipping a tie. Pooled: every card read as a
     probability for side a, whichever side clears 50%.
     The tally runs over every scored board; the Brier runs over confBoards,
     the same filter each team's own Brier uses, so a week collected without
     confidences counts as a pick and not as a forecast. */
  const pool = keys.filter(k => !(TEAMS[k] || {}).isControl);
  const isConf = new Set(confBoards);
  const C = { maj: { c: 0, n: 0, s: 0, bn: 0 }, poo: { c: 0, n: 0, s: 0, bn: 0 } };
  let consTies = 0;
  scored.forEach(b => {
    const scoreIt = isConf.has(b);
    b.games.forEach(g => {
      if (!g.w) return;
      const votes = pool.map(k => g.picks[k]).filter(Boolean);
      if (!votes.length) return;
      const tally = {};
      votes.forEach(v => { tally[v[0]] = (tally[v[0]] || 0) + 1; });
      const sides = Object.keys(tally).sort((x, y) => tally[y] - tally[x]);
      const top = sides[0];
      if (sides.length > 1 && tally[sides[1]] === tally[top]) {
        consTies++;                       /* a split vote states no pick */
      } else {
        C.maj.n++; if (top === g.w) C.maj.c++;
        const cs = votes.filter(v => v[0] === top).map(v => v[1]);
        if (scoreIt && cs.every(c => c != null)) {
          const pr = sum(cs) / cs.length / 100;
          C.maj.s += Math.pow(pr - (top === g.w ? 1 : 0), 2); C.maj.bn++;
        }
      }
      const full = votes.every(v => v[1] != null);
      const pa = full
        ? sum(votes.map(v => (v[0] === g.a ? v[1] / 100 : 1 - v[1] / 100))) / votes.length
        : votes.filter(v => v[0] === g.a).length / votes.length;
      const pick = pa >= 0.5 ? g.a : g.b;
      C.poo.n++; if (pick === g.w) C.poo.c++;
      if (scoreIt && full) {
        const pr = pa >= 0.5 ? pa : 1 - pa;
        C.poo.s += Math.pow(pr - (pick === g.w ? 1 : 0), 2); C.poo.bn++;
      }
    });
  });

  [['majority', C.maj], ['pool', C.poo]].forEach(([word, c]) => {
    const row = (L.benchmarks || []).filter(b =>
      /consensus/i.test(b.name) && new RegExp(word, 'i').test(b.name))[0];
    if (!row) return;
    benchChecked[row.name] = 1;
    let ok = true;
    if (row.pred != null && row.pred !== c.c) {
      bad(sport, `benchmark "${row.name}" pred`, row.pred, c.c,
        `correct calls over ${c.n} games, pooling ${pool.length} forecasters`); ok = false;
    }
    const den = row.of || npick;
    if (den !== c.n) {
      bad(sport, `benchmark "${row.name}" denominator`, den, c.n,
        row.of ? 'stored of' : `site denominator (${npick})`); ok = false;
    }
    if (row.brier != null && c.bn && r3(row.brier) !== r3(c.s / c.bn)) {
      bad(sport, `benchmark "${row.name}" brier`, row.brier, r3(c.s / c.bn),
        `mean (conf - outcome)^2 over ${c.bn} games on ${confBoards.length} fully-scored boards (raw ${c.s / c.bn})`); ok = false;
    }
    if (ok) notes.push(`${sport}: benchmark "${row.name}" recomputed from the boards and checks out (${c.c}/${c.n}, Brier ${(c.s / c.bn).toFixed(3)} over ${c.bn} games).`);
  });
  if (consTies) notes.push(`${sport}: ${consTies} game(s) split the ${pool.length}-forecaster vote evenly, so the majority row states no pick on them.`);

  (L.benchmarks || []).forEach(b => {
    if (benchChecked[b.name]) return;
    unchecked.push(`${sport}: benchmark "${b.name}" (pred ${b.pred}, Brier ${b.brier}) is not recomputed: data.js does not hold the scoring-spread SD its confidence is scaled by. The consensus rows above are recomputed; this one cannot be.`);
  });

  /* ---- league-wide invariants ---- */
  const tpf = r2(sum(teams.filter(t => t.pf != null).map(t => t.pf)));
  const tpa = r2(sum(teams.filter(t => t.pa != null).map(t => t.pa)));
  if (teams.every(t => t.pf != null && t.pa != null) && tpf !== tpa)
    bad(sport, 'total pf vs total pa', tpf, tpa, 'every point scored is a point allowed by someone');
  const tw = sum(teams.map(t => parseRec(t.rec).w));
  const tl = sum(teams.map(t => parseRec(t.rec).l));
  if (tw !== tl) bad(sport, 'total wins vs total losses', tw, tl, 'every win is someone else\'s loss');

  if (missing.length) {
    const covered = weeks.length - missing.length;
    notes.push(`${sport}: boards cover ${covered} of ${weeks.length} scored weeks (no board for Week ${missing.join(', ')}).`);
  }
}

/* ------------------------------------------------- SITE.updated vs history

   SITE.updated is typed by hand and is rendered on all six pages
   (league.js, index.html, study.html, archive.html). Nothing inside data.js
   can contradict it, so the only evidence that it is stale comes from git:
   if origin/main already carries a data change dated after SITE.updated,
   readers are being told the site is older than it is.

   Compares against origin/main, not the working branch, because "updated"
   means last published. Work in progress on a branch is not stale.
   Commits that changed only comments or only SITE itself do not count, so
   the signature below is TEAMS and LEAGUES only.                            */

const MONTHS = ['january','february','march','april','may','june','july',
                'august','september','october','november','december'];

function parseSiteDate(s) {
  const m = String(s).trim().match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (!m) return null;
  const mi = MONTHS.indexOf(m[2].toLowerCase());
  if (mi < 0) return null;
  return Date.UTC(Number(m[3]), mi, Number(m[1]));
}

function dataSignature(src) {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(src + ';__out=JSON.stringify({T:TEAMS,L:LEAGUES});', ctx);
  return ctx.__out;
}

function checkUpdated(SITE) {
  const git = args => cp.execSync('git ' + args,
    { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 });

  try { git('rev-parse --verify --quiet origin/main'); }
  catch (e) {
    unchecked.push('SITE.updated: no origin/main in this checkout, so there is no published history to compare it against.');
    return;
  }

  const stated = parseSiteDate(SITE.updated);
  if (stated == null) {
    unchecked.push(`SITE.updated ("${SITE.updated}") does not parse as "D Month YYYY", so it cannot be compared against the publish history.`);
    return;
  }

  /* Case 1: this tree already differs from what is published. Whatever is
     here is about to become the site, so the date must not predate today.
     This is the case that catches staleness being INTRODUCED, which the
     published-history check below cannot see: on the day a week is added,
     origin/main still carries the old data and the old date agrees with it. */
  let published = null;
  try { published = dataSignature(git('show origin/main:data.js')); } catch (e) { /* unreadable */ }
  if (published !== null) {
    const here = dataSignature(fs.readFileSync(DATA_PATH, 'utf8'));
    if (here !== published) {
      const now = new Date();
      const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      if (stated < today) {
        bad('site', 'SITE.updated',
          `"${SITE.updated}"`,
          'today or later',
          'the data in this working tree already differs from origin/main, so publishing it would put a date on the site earlier than the day the data changed.');
      }
      return;
    }
  }

  /* Case 2: this tree matches origin/main, so only the published history can
     show the date is wrong. */
  let revs;
  try {
    revs = git('log --format=%H%x09%ad --date=short -15 origin/main -- data.js')
      .trim().split('\n').filter(Boolean).map(l => l.split('\t'));
  } catch (e) {
    unchecked.push('SITE.updated: could not read the git history of data.js, so staleness is not checked.');
    return;
  }

  const seen = revs.map(([sha, date]) => {
    let sig = null;
    try { sig = dataSignature(git(`show ${sha}:data.js`)); } catch (e) { /* unreadable revision */ }
    return { sha, date, sig };
  });

  let last = null;
  for (let i = 0; i < seen.length - 1; i++) {
    if (seen[i].sig && seen[i + 1].sig && seen[i].sig !== seen[i + 1].sig) { last = seen[i]; break; }
  }
  if (!last) {
    unchecked.push('SITE.updated: no data-changing commit found in the last 15 revisions of data.js on origin/main, so staleness is not checked.');
    return;
  }

  const lastChange = Date.parse(last.date + 'T00:00:00Z');
  if (stated < lastChange) {
    bad('site', 'SITE.updated',
      `"${SITE.updated}"`,
      `"${last.date}" or later`,
      `origin/main ${last.sha.slice(0, 7)} changed the data on ${last.date}, after the date the site claims. It is rendered on all six pages, so readers are told the site is older than it is.`);
  }
}

/* -------------------------------------------------------------------- main */
const { SITE, TEAMS, LEAGUES } = load();
console.log(`check-data.js  ·  ${DATA_PATH}`);
console.log(`SITE.updated = ${SITE.updated}\n`);
Object.keys(LEAGUES).forEach(sport => checkLeague(sport, LEAGUES[sport], TEAMS));
checkUpdated(SITE);

function section(title, rows) {
  console.log('='.repeat(76));
  console.log(`${title} (${rows.length})`);
  console.log('='.repeat(76));
  if (!rows.length) { console.log('  none\n'); return; }
  rows.forEach(r => console.log('  ' + r));
  console.log('');
}

section('FIGURES THAT DO NOT ADD UP', findings.map(f =>
  `${f.league} · ${f.what}\n      stored:   ${f.stored}\n      computed: ${f.computed}\n      from:     ${f.detail}`));
section('NOT CHECKED', unchecked);
section('NOTES AND INFERENCES', notes);

console.log(findings.length
  ? `FAIL · ${findings.length} figure(s) disagree with the data.`
  : 'PASS · every figure checked adds up.');
process.exit(findings.length ? 1 : 0);
