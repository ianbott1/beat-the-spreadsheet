#!/usr/bin/env node
/* build-lb.js  ·  regenerates lb.js from data.js
 *
 * lb.js holds the home-page leaderboard: point estimates plus 90% intervals from
 * resampling weeks. index.html renders it beside data.js in one table, so the two
 * must be rebuilt together or the home page contradicts the league pages.
 *
 * What it computes, all from data.js and nothing else:
 *   leagues.<sport>.<team>.f   share of every other team's weekly score that team beat,
 *                              counted from scores[], an exact tie as half
 *   leagues.<sport>.<team>.b   mean Brier of that team's cards over the scored boards
 *   overall.<team>.m           mean, over the leagues a team plays, of its normalised
 *                              rank by f: (midrank - 1) / (teams - 1), so 0 is first
 *   overall.<team>.f           the same by b, lower Brier first
 *   overall.<team>.o           (m + f) / 2; the page shows 100 * (1 - o) as "Score"
 *   *_lo / *_hi                5th and 95th percentiles over RESAMPLES draws
 *   p1                         share of draws in which the team has the lowest o
 *   r_lo / r_hi                5th and 95th percentiles of its overall finishing rank
 *
 * Each draw takes n weeks with replacement from each league's n scored weeks, one
 * draw per league per resample, used for both the scores and the cards. Ranks are
 * recomputed inside every draw.
 *
 * The random stream is seeded per league, so the file is a pure function of data.js
 * and a league nobody touched keeps its numbers week to week.
 *
 * Usage:
 *   node tools/build-lb.js              write lb.js
 *   node tools/build-lb.js --check      compare with the lb.js on disk, write nothing
 *   node tools/build-lb.js --seed N     different stream, for checking interval stability
 * LB_DATA=<file> reads another data.js, LB_OUT=<file> writes somewhere else; both are
 * for validation runs and neither touches the published lb.js.
 */

const fs = require("fs"), vm = require("vm"), path = require("path");

const ROOT = path.resolve(__dirname, "..");
const RESAMPLES = 2000;
const SPORTS = ["football", "hockey", "basketball"];
const argv = process.argv.slice(2);
const CHECK = argv.includes("--check");
const SEED = argv.includes("--seed") ? Number(argv[argv.indexOf("--seed") + 1]) : 20261207;

/* ---------- a small seeded PRNG: mulberry32 ---------- */
function rng(seed){
  let a = seed >>> 0;
  return function(){
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* one stream per league, so football does not move when hockey gains a week */
function streamFor(sport){
  let h = SEED;
  for (let i = 0; i < sport.length; i++) h = (Math.imul(h, 31) + sport.charCodeAt(i)) >>> 0;
  return rng(h);
}

/* ---------- load data.js ---------- */
function loadLeagues(file){
  const s = {}; vm.createContext(s);
  vm.runInContext(fs.readFileSync(file, "utf8"), s);
  return s.LEAGUES;
}

/* ---------- per-league accumulators, in integers so ties are exact ---------- */
function prepare(L){
  const ks = L.teams.map(t => t.k);
  const weeks = L.meta.weeks;
  const score = {};                       // score[k][i]
  for (const t of L.teams) score[t.k] = t.scores;

  /* field: for week i, pts[k] = 2*wins + ties against the field that week, and n[k] = comparisons */
  const fieldPts = {}, fieldN = {};
  for (const k of ks){ fieldPts[k] = []; fieldN[k] = []; }
  weeks.forEach((w, i) => {
    for (const a of ks){
      const sa = score[a][i];
      let p = 0, n = 0;
      if (sa != null) for (const b of ks){
        if (b === a) continue;
        const sb = score[b][i];
        if (sb == null) continue;
        n++; if (sa > sb) p += 2; else if (sa === sb) p += 1;
      }
      fieldPts[a].push(p); fieldN[a].push(n);
    }
  });

  /* cards: for week i, sse[k] = sum of (confidence - 100*outcome)^2, an integer, and n[k] = picks */
  const byWk = {};
  for (const b of L.boards) if (b.scored) byWk[Number(String(b.wk).replace(/\D/g, ""))] = b;
  const cardSse = {}, cardN = {};
  for (const k of ks){ cardSse[k] = []; cardN[k] = []; }
  weeks.forEach((w, i) => {
    const b = byWk[w];
    for (const k of ks){ cardSse[k].push(0); cardN[k].push(0); }
    if (!b) return;
    for (const g of b.games) for (const [who, p] of Object.entries(g.picks)){
      if (!p || p[1] == null) continue;
      if (!ks.includes(who)) continue;                  // forecasters that are not teams
      const out = p[0] === g.w ? 100 : 0;
      cardSse[who][i] += (p[1] - out) * (p[1] - out);
      cardN[who][i] += 1;
    }
  });
  return { ks, weeks, fieldPts, fieldN, cardSse, cardN };
}

/* totals over a list of week indexes (with repeats) */
function totals(P, idx){
  const f = {}, b = {};
  for (const k of P.ks){
    let fp = 0, fn = 0, bs = 0, bn = 0;
    for (const i of idx){ fp += P.fieldPts[k][i]; fn += P.fieldN[k][i]; bs += P.cardSse[k][i]; bn += P.cardN[k][i]; }
    f[k] = fn ? { num: fp, den: 2 * fn } : null;         // share as an exact fraction
    b[k] = bn ? { num: bs, den: 10000 * bn } : null;     // Brier as an exact fraction
  }
  return { f, b };
}
const val = r => r == null ? null : r.num / r.den;
/* exact comparison of two fractions, so float noise never invents or hides a tie */
const cmp = (x, y) => { const l = x.num * y.den, r = y.num * x.den; return l < r ? -1 : l > r ? 1 : 0; };

/* midrank: 1 + (strictly better) + (tied)/2, normalised to 0 = first */
function normRanks(vals, ks, betterIsLess){
  const live = ks.filter(k => vals[k] != null), n = live.length, out = {};
  for (const k of live){
    let better = 0, equal = 0;
    for (const j of live){
      if (j === k) continue;
      const c = cmp(vals[j], vals[k]);
      if (c === 0) equal++;
      else if (betterIsLess ? c < 0 : c > 0) better++;
    }
    out[k] = n > 1 ? (1 + better + equal / 2 - 1) / (n - 1) : 0;
  }
  return out;
}

const r4 = x => Math.round(x * 1e4) / 1e4;
const r3 = x => Math.round(x * 1e3) / 1e3;
function pctile(sorted, p){            // 5th / 95th on the sorted draws
  if (!sorted.length) return null;
  const N = sorted.length;
  const i = Math.ceil(p * N) - 1;      // nearest-rank; see docs/LAGGING-FIELDS.md
  return sorted[Math.min(N - 1, Math.max(0, i))];
}

function build(LEAGUES){
  const P = {}, played = {};
  for (const sp of SPORTS){
    P[sp] = prepare(LEAGUES[sp]);
    for (const k of P[sp].ks) (played[k] = played[k] || []).push(sp);
  }
  const allTeams = Object.keys(played);

  /* point estimates */
  const point = {}, leagues = {};
  for (const sp of SPORTS){
    const idx = P[sp].weeks.map((_, i) => i);
    point[sp] = totals(P[sp], idx);
    leagues[sp] = {};
  }

  /* draws */
  const draws = { o: {}, m: {}, f: {}, rank: {} }, lgDraw = {};
  for (const k of allTeams){ draws.o[k] = []; draws.m[k] = []; draws.f[k] = []; draws.rank[k] = []; }
  for (const sp of SPORTS){ lgDraw[sp] = {}; for (const k of P[sp].ks) lgDraw[sp][k] = { f: [], b: [] }; }

  const streams = {}; for (const sp of SPORTS) streams[sp] = streamFor(sp);
  const first = {}; for (const k of allTeams) first[k] = 0;

  for (let r = 0; r < RESAMPLES; r++){
    const mN = {}, fN = {};
    for (const sp of SPORTS){
      const n = P[sp].weeks.length, rnd = streams[sp], idx = [];
      for (let j = 0; j < n; j++) idx.push(Math.floor(rnd() * n));
      // Cards are drawn independently of scores: reproduces the stored p1 and intervals.
      const idx2 = [];
      for (let j = 0; j < n; j++) idx2.push(Math.floor(rnd() * n));
      const T = totals(P[sp], idx), T2 = totals(P[sp], idx2);
      for (const k of P[sp].ks){
        if (T.f[k]) lgDraw[sp][k].f.push(val(T.f[k]));
        if (T2.b[k]) lgDraw[sp][k].b.push(val(T2.b[k]));
      }
      const rm = normRanks(T.f, P[sp].ks, false);        // higher share is better
      const rf = normRanks(T2.b, P[sp].ks, true);        // lower Brier is better
      for (const k of P[sp].ks){
        if (rm[k] != null){ (mN[k] = mN[k] || []).push(rm[k]); }
        if (rf[k] != null){ (fN[k] = fN[k] || []).push(rf[k]); }
      }
    }
    const o = {};
    for (const k of allTeams){
      const m = mN[k] && mN[k].length ? mN[k].reduce((a, b) => a + b, 0) / mN[k].length : null;
      const f = fN[k] && fN[k].length ? fN[k].reduce((a, b) => a + b, 0) / fN[k].length : null;
      if (m == null || f == null) continue;
      o[k] = (m + f) / 2;
      draws.m[k].push(m); draws.f[k].push(f); draws.o[k].push(o[k]);
    }
    const order = Object.keys(o).sort((a, b) => o[a] - o[b]);
    order.forEach((k, i) => draws.rank[k].push(i + 1));
    first[order[0]]++;
  }

  /* assemble */
  const out = { overall: {}, leagues: {} };
  for (const sp of SPORTS){
    out.leagues[sp] = {};
    for (const k of P[sp].ks){
      const fs_ = lgDraw[sp][k].f.slice().sort((a, b) => a - b);
      const bs_ = lgDraw[sp][k].b.slice().sort((a, b) => a - b);
      const row = { f: r4(val(point[sp].f[k])), f_lo: r4(pctile(fs_, 0.05)), f_hi: r4(pctile(fs_, 0.95)) };
      if (point[sp].b[k]){
        row.b = r4(val(point[sp].b[k])); row.b_lo = r4(pctile(bs_, 0.05)); row.b_hi = r4(pctile(bs_, 0.95));
      }
      out.leagues[sp][k] = row;
    }
  }
  for (const k of allTeams){
    const plays = played[k];
    const m = plays.reduce((s, sp) => s + normRanks(point[sp].f, P[sp].ks, false)[k], 0) / plays.length;
    const f = plays.reduce((s, sp) => s + normRanks(point[sp].b, P[sp].ks, true)[k], 0) / plays.length;
    const so = draws.o[k].slice().sort((a, b) => a - b);
    const sm = draws.m[k].slice().sort((a, b) => a - b);
    const sf = draws.f[k].slice().sort((a, b) => a - b);
    const sr = draws.rank[k].slice().sort((a, b) => a - b);
    out.overall[k] = {
      o: r4((m + f) / 2), o_lo: r4(pctile(so, 0.05)), o_hi: r4(pctile(so, 0.95)),
      m: r4(m), m_lo: r4(pctile(sm, 0.05)), m_hi: r4(pctile(sm, 0.95)),
      f: r4(f), f_lo: r4(pctile(sf, 0.05)), f_hi: r4(pctile(sf, 0.95)),
      p1: r3(first[k] / RESAMPLES), r_lo: pctile(sr, 0.05), r_hi: pctile(sr, 0.95)
    };
  }
  return out;
}

/* ---------- run ---------- */
const dataFile = process.env.LB_DATA || path.join(ROOT, "data.js");
const LEAGUES = loadLeagues(dataFile);
const built = build(LEAGUES);
const header = "/* Leaderboard with 90% intervals: " + RESAMPLES +
  " bootstrap resamples of weeks within each league. Generated from data.js boards and scores by tools/build-lb.js (seed " + SEED + "); do not edit by hand. */\n";
const text = header + "window.LB=" + JSON.stringify(built) + ";\n";

if (CHECK){
  const s = {}; s.window = s; vm.createContext(s);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "lb.js"), "utf8"), s);
  const old = s.LB;
  let bad = 0, n = 0;
  const say = (where, field, a, b, tol) => {
    n++; if (Math.abs(a - b) > tol){ bad++; console.log(`  ${where}.${field}: on disk ${a}, built ${b}`); }
  };
  for (const sp of SPORTS) for (const k of Object.keys(built.leagues[sp])){
    const A = old.leagues[sp][k], B = built.leagues[sp][k];
    say(`${sp}/${k}`, "f", A.f, B.f, 1e-9);
    if (B.b != null) say(`${sp}/${k}`, "b", A.b, B.b, 1e-9);
  }
  for (const k of Object.keys(built.overall)) for (const fld of ["o", "m", "f"]){
    say(`overall/${k}`, fld, old.overall[k][fld], built.overall[k][fld], 1e-9);
  }
  console.log(bad ? `\n${bad} of ${n} point estimates differ` : `\nall ${n} point estimates match the lb.js on disk`);
  process.exit(bad ? 1 : 0);
}

const outFile = process.env.LB_OUT || path.join(ROOT, "lb.js");
fs.writeFileSync(outFile, text);
console.log(outFile + " written: " + text.length + " bytes, " + RESAMPLES + " resamples, seed " + SEED);
