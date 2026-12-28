/* Shared renderer for the three league pages. Each page supplies its own prose; every number in a table comes from data.js. */
(function(){
var el = CG.el, team = CG.team, pct = CG.pct;

function wins(rec){ var p = rec.split("-").map(Number); return {w:p[0], l:p[1], t:p[2]||0, g:p[0]+p[1]+(p[2]||0)}; }

function standings(tb, L){
  var head = el("thead"), hr = el("tr");
  [["",""],["Team",""],["Record","wins"],["Against the field","ap"],["Luck, in wins","luck"],["Points","pf"],["Lineup efficiency","eff"]].forEach(function(h){
    var th = el("th",null,h[0]); if(h[1]) th.dataset.key = h[1]; if(h[0]==="Team") th.className = "name"; hr.appendChild(th);
  });
  head.appendChild(hr); tb.appendChild(head);
  var body = el("tbody");
  L.teams.forEach(function(t){
    var r = wins(t.rec), field = pct(t.allplay)/100, luck = (r.w + r.t/2) - field*r.g;
    var effM = t.eff && t.eff.length ? CG.mean(t.eff) : null;
    var tr = el("tr"); if(team(t.k).isControl) tr.className = "is-control";
    tr.setAttribute("data-wins", r.w + r.t/2);
    tr.setAttribute("data-ap", (field*100).toFixed(1));
    tr.setAttribute("data-luck", luck.toFixed(2));
    tr.setAttribute("data-pf", t.pf);
    tr.setAttribute("data-eff", effM==null ? -1 : effM.toFixed(1));
    var rk = el("td","rk",""); rk.style.color = "var(--ink-4)"; rk.style.width = "2em"; tr.appendChild(rk);
    var td = el("td","name"); td.appendChild(CG.nameTag(t.k)); tr.appendChild(td);
    tr.appendChild(el("td",null,t.rec));
    tr.appendChild(el("td",null,t.allplay+"  ("+(field*100).toFixed(0)+"%)"));
    var lk = el("td",null,(luck>0.05?"+":"")+(Math.abs(luck)<0.05?"0.0":luck.toFixed(1)));
    if(luck >= 0.75) lk.style.color = "var(--good)"; if(luck <= -0.75) lk.style.color = "var(--serious)";
    tr.appendChild(lk);
    tr.appendChild(el("td",null,(+t.pf).toFixed(1)));
    tr.appendChild(el("td",null,effM==null ? "—" : effM.toFixed(1)+"%"));
    body.appendChild(tr);
  });
  tb.appendChild(body);
  CG.sortable(tb,"ap");
}

function forecasting(tb, L){
  var NPICK = CG.pickCount(L);
  tb.appendChild(el("caption",null,"Forecasting · "+CG.boardSpan(L)+" · lower Brier is better · click to sort"));
  var head = el("thead"), hr = el("tr");
  [["Forecaster",""],["Correct","c"],["Accuracy","acc"],["Brier","br"],["Against always saying 50%","d"]].forEach(function(h){var th=el("th",null,h[0]);if(h[1])th.dataset.key=h[1];hr.appendChild(th);});
  head.appendChild(hr); tb.appendChild(head);
  var rows = L.teams.map(function(t){ return {k:t.k, pred:t.pred, brier:t.brier, ctrl:team(t.k).isControl, n:NPICK}; });
  /* A benchmark marked guest:true is a forecaster with only a week or two of cards.
     Its Brier would sort among season-long records it cannot be compared with, so it
     is kept out of this table; its figures are given in the prose above instead. It
     still files cards, so it keeps its column in "Every card, every week". */
  (L.benchmarks||[]).forEach(function(b){
    if(b.guest) return;
    rows.push({k:null, name:b.name, note:b.note, thru:b.thru, pred:b.pred, brier:b.brier, synth:true, n:b.of||NPICK});
  });
  var body = el("tbody");
  rows.forEach(function(r){
    var tr = el("tr"); if(r.ctrl) tr.className = "is-control"; if(r.synth) tr.className = "is-synth";
    tr.setAttribute("data-c",r.pred); tr.setAttribute("data-acc",(100*r.pred/r.n).toFixed(1));
    tr.setAttribute("data-br",(-r.brier).toFixed(3)); tr.setAttribute("data-d",(0.250-r.brier).toFixed(3));
    var td = el("td","name");
    if(r.k) td.appendChild(CG.nameTag(r.k)); else { td.textContent = r.name+(r.thru ? " (to Week "+r.thru+")" : ""); if(r.note) td.title = r.note; }
    tr.appendChild(td);
    tr.appendChild(el("td",null,r.pred+"/"+r.n));
    tr.appendChild(el("td",null,(100*r.pred/r.n).toFixed(0)+"%"));
    tr.appendChild(el("td",null,r.brier.toFixed(3)));
    var d = 0.250 - r.brier, dd = el("td",null,(d>0?"+":"")+d.toFixed(3));
    dd.style.color = d>0 ? "var(--good)" : "var(--serious)";
    tr.appendChild(dd);
    body.appendChild(tr);
  });
  tb.appendChild(body);
  CG.sortable(tb,"br");
}

function teamNotes(box, L){
  var order = L.teams.slice().sort(function(a,b){ return pct(b.allplay)-pct(a.allplay); });
  order.forEach(function(t){
    if(!t.note) return;
    var d = el("div","tn");
    var h = el("div","tn-h"); h.appendChild(CG.nameTag(t.k)); h.appendChild(el("span","tn-r",t.rec));
    d.appendChild(h); d.appendChild(el("p",null,t.note));
    box.appendChild(d);
  });
}

function errorLog(L){
  CG.errorBars(L, "fab-bars", "void-bars");
  var ew = document.getElementById("errs");
  L.errors.forEach(function(e){
    var d = el("div","err"), hd = el("div","hd");
    hd.appendChild(CG.sigil(e.who,15));
    hd.appendChild(el("b",null,team(e.who).name));
    hd.appendChild(el("span","kind"+(e.good?" goodk":""),e.kind));
    hd.appendChild(el("span","wk",e.wk));
    d.appendChild(hd);
    d.appendChild(el("q",null,e.q));
    d.appendChild(el("p","res",e.res));
    ew.appendChild(d);
  });
  CG.collapseAfter(ew, 0, "Open the full log · "+L.errors.length+" entries");
}


/* ---------- between rounds: the last scored week's results ---------- */
function lastWeek(box, L){
  var b = (L.boards||[]).filter(function(x){ return x.scored; }).pop(), sec = document.getElementById("week");
  var w = b && Number(String(b.wk).replace(/\D/g,"")), i = b ? L.meta.weeks.indexOf(w) : -1;
  if(i<0){ if(sec) sec.style.display = "none"; return; }
  var pts = {}; L.teams.forEach(function(t){ pts[t.k] = t.scores[i]; });
  var short = function(k){ return k==="espn" ? "the spreadsheet" : CG.teamName(k,L); }, dp = L.meta.slug==="football" ? 2 : 1;
  document.getElementById("wk-eb").textContent = "Latest results";
  document.getElementById("wk-h").textContent = "How "+b.wk+" came out";
  document.getElementById("wk-intro").textContent = "Every game, and how many of the forecasters saw it coming.";
  b.games.map(function(g){ var a = g.w, z = g.w===g.a ? g.b : g.a, ks = Object.keys(g.picks);
    return {a:a, z:z, g:g, n:ks.length, r:ks.filter(function(k){ return g.picks[k][0]===a; }).length}; })
   .sort(function(x,y){ return x.r/x.n - y.r/y.n; }).forEach(function(x){
    var d = el("div","wkg"), sp = x.g.picks.espn;
    [x.a,x.z].forEach(function(k,j){ var r = el("div","wkr"+(j?"":" win")); r.appendChild(CG.nameTag(k,L)); r.appendChild(el("span","tn-r",pts[k]==null?"—":pts[k].toFixed(dp))); d.appendChild(r); });
    var bits = [x.r===x.n ? "All "+x.n+" forecasters picked "+short(x.a)+"." : x.r===0 ? "None of the "+x.n+" forecasters picked "+short(x.a)+", an upset." : x.r+" of "+x.n+" forecasters picked "+short(x.a)+(x.r<x.n/2 ? ", an upset." : ".")];
    if(sp && x.r<x.n && x.r>0) bits.push(sp[0]==="espn" ? "The spreadsheet took itself at "+sp[1]+"%." : sp[0]===x.a ? "The spreadsheet did, at "+sp[1]+"%." : "The spreadsheet took "+short(sp[0])+" at "+sp[1]+"%.");
    [x.a,x.z].forEach(function(k){ var p = x.g.picks[k]; if(k!=="espn" && p && p[0]!==k) bits.push(short(k)+" picked against itself."); });
    d.appendChild(el("p","wkg-p",bits.join(" "))); box.appendChild(d);
  });
}

/* ---------- this week: the open board, game by game ---------- */
function thisWeek(box, L){
  var b = (L.boards||[]).filter(function(x){ return !x.scored; }).pop();
  if(!b){ lastWeek(box, L); return; }
  document.getElementById("wk-h").textContent = b.wk + ": what the forecasters expect";
  var rec = {}; L.teams.forEach(function(t){ rec[t.k] = t.rec; });
  var short = function(k){ return k==="espn" ? "the spreadsheet" : CG.teamName(k,L); };
  b.games.forEach(function(g){
    var ks = Object.keys(g.picks), crowd = ks.filter(function(k){ return k!=="espn"; });
    var nA = crowd.filter(function(k){ return g.picks[k][0]===g.a; }).length, nB = crowd.length-nA;
    var pA = crowd.reduce(function(s,k){ var p=g.picks[k], c=(p[1]==null?50:p[1])/100; return s+(p[0]===g.a?c:1-c); },0)/crowd.length;
    var d = el("div","wkg");
    var top = el("div","wkg-t");
    [g.a,g.b].forEach(function(k,i){
      var s = el("div","wkg-s"+(i?" r":"")); s.appendChild(CG.nameTag(k,L)); s.appendChild(el("span","tn-r",rec[k]||""));
      top.appendChild(s);
    });
    d.appendChild(top);
    var bar = el("div","wkg-bar"), fa = el("i"), fb = el("i");
    fa.style.flex = String(nA||0.0001); fb.style.flex = String(nB||0.0001);
    if(nA>=nB) fa.className = "lead"; if(nB>=nA) fb.className = "lead";
    bar.appendChild(fa); bar.appendChild(fb);
    var sp = g.picks.espn;
    if(sp){ var pos = sp[0]===g.a ? sp[1] : 100-sp[1]; var tk = el("b","wkg-tk"); tk.style.left = (100-pos)+"%"; tk.title = "The spreadsheet: "+short(sp[0])+" "+sp[1]+"%"; bar.appendChild(tk); }
    d.appendChild(bar);
    var lbl = el("div","wkg-n"); lbl.appendChild(el("span",null,nA+" of "+crowd.length)); lbl.appendChild(el("span",null,nB+" of "+crowd.length)); d.appendChild(lbl);
    var bits = [];
    var fav = pA>=0.5 ? g.a : g.b, fp = Math.round(100*Math.max(pA,1-pA));
    bits.push(nA===0||nB===0 ? "Unanimous for "+short(fav)+", averaging "+fp+"%." : "Split "+Math.max(nA,nB)+"–"+Math.min(nA,nB)+"; pooled, "+short(fav)+" "+fp+"%.");
    var room = nA>nB ? g.a : nB>nA ? g.b : null, inGame = g.a==="espn"||g.b==="espn";
    if(sp) bits.push((inGame ? (sp[0]==="espn" ? "The spreadsheet backs itself at "+sp[1]+"%" : "The spreadsheet picks against itself at "+sp[1]+"%")
      : "The spreadsheet: "+short(sp[0])+" "+sp[1]+"%") + (room && room!==sp[0] ? ", against the room." : "."));
    [g.a,g.b].forEach(function(k){ var p = g.picks[k]; if(k!=="espn" && p && p[0]!==k) bits.push(short(k)+" picks against itself at "+p[1]+"%."); });
    d.appendChild(el("p","wkg-p",bits.join(" ")));
    box.appendChild(d);
  });
  var pl = document.getElementById("wk-note"); if(pl) pl.textContent = b.note || "";
  var all = document.getElementById("wk-all");
  if(all){
    var cols = L.teams.map(function(t){ return t.k; });
    /* Any forecaster that files cards without managing a team gets a column too:
       Instinct in hockey, Ergo from hockey Week 10 and basketball Week 8. Taken
       from every board, so a guest keeps its column on the weeks it sat out. */
    (L.boards || []).forEach(function(bd){
      (bd.games || []).forEach(function(g){
        Object.keys(g.picks || {}).forEach(function(k){
          if(cols.indexOf(k) < 0) cols.push(k);
        });
      });
    });
    var det = el("details","wk-det"), sm = el("summary",null,"Every card, every week");
    det.appendChild(sm); var host = el("div"); det.appendChild(host); all.appendChild(det);
    var built = false; det.addEventListener("toggle",function(){ if(det.open && !built){ CG.boardsExplorer(host, L, cols); built = true; } });
  }
}

/* ---------- week by week: the narrative log ---------- */
function weekLog(box, L){
  var sec = document.getElementById("log");
  if(!L.log || !L.log.length){ if(sec) sec.style.display = "none"; return; }
  L.log.forEach(function(e){
    var d = el("div","lg");
    d.appendChild(el("span","lg-w",e.wk));
    var t = el("div"); t.appendChild(el("h3",null,e.h)); t.appendChild(el("p",null,e.p));
    d.appendChild(t); box.appendChild(d);
  });
  CG.collapseAfter(box, 4, "Read every week · "+L.log.length+" entries");
}


/* ---------- week by week: rising and falling ---------- */
function trend(box, L){
  var NS = "http://www.w3.org/2000/svg";
  var keys = L.teams.map(function(t){ return t.k; });
  var weeks = L.meta.weeks.slice();
  /* managing: share of the other teams' scores beaten each week */
  var man = {}; keys.forEach(function(k){ man[k] = []; });
  weeks.forEach(function(w,i){
    keys.forEach(function(k){ var me = L.teams.filter(function(t){ return t.k===k; })[0].scores[i], beat = 0, n = 0;
      L.teams.forEach(function(o){ if(o.k===k) return; var v = o.scores[i]; if(v==null || me==null) return; n++; if(me>v) beat++; else if(me===v) beat += .5; });
      man[k].push(n ? beat/n : null); });
  });
  /* forecasting: Brier of each week's card */
  var fw = [], fc = {}, fk = keys.slice();
  var bds = (L.boards||[]).filter(function(b){ return b.scored && b.games.every(function(g){ return Object.keys(g.picks).every(function(k){ return g.picks[k][1]!=null; }); }); });
  bds.forEach(function(b){ b.games.forEach(function(g){ Object.keys(g.picks).forEach(function(k){ if(fk.indexOf(k)<0) fk.push(k); }); }); });
  /* a guest with only a few cards stays off the chart for the same reason it stays out of the table */
  var guests = (L.benchmarks||[]).filter(function(b){ return b.guest; }).map(function(b){ return b.name; });
  fk = fk.filter(function(k){ return guests.indexOf(CG.teamName(k,L))<0; });
  fk.forEach(function(k){ fc[k] = []; });
  bds.forEach(function(b){ fw.push(Number(String(b.wk).replace(/\D/g,"")));
    fk.forEach(function(k){ var s = 0, n = 0; b.games.forEach(function(g){ var p = g.picks[k]; if(!p || !g.w) return; var c = p[1]/100, hit = p[0]===g.w ? 1 : 0; s += Math.pow(c-hit,2); n++; }); fc[k].push(n ? s/n : null); }); });
  var view = "m", mode = "each", focus = "espn", drawn = 900;
  var bar = el("div","tr-bar");
  var g1 = el("div","seg"), g2 = el("div","seg");
  [["m","Managing"],["f","Forecasting"]].forEach(function(o){ var b = el("button",null,o[1]); b.type = "button"; b.dataset.v = o[0]; b.addEventListener("click",function(){ view = o[0]; draw(); }); g1.appendChild(b); });
  [["each","Each week"],["cum","Season to date"]].forEach(function(o){ var b = el("button",null,o[1]); b.type = "button"; b.dataset.v = o[0]; b.addEventListener("click",function(){ mode = o[0]; draw(); }); g2.appendChild(b); });
  bar.appendChild(g1); bar.appendChild(g2); box.appendChild(bar);
  var wrap = el("div","tr-wrap"); box.appendChild(wrap);
  var legend = el("div","tr-leg"); box.appendChild(legend);
  var cap = el("p","note"); box.appendChild(cap);
  function series(){
    var src = view==="m" ? man : fc, ks = view==="m" ? keys : fk, xs = view==="m" ? weeks : fw;
    return {xs:xs, rows:ks.map(function(k){ var v = src[k], out = [], s = 0, n = 0;
      v.forEach(function(x){ if(x==null){ out.push(mode==="cum" && n ? s/n : null); return; } s += x; n++; out.push(mode==="cum" ? s/n : x); });
      return {k:k, v:out}; })};
  }
  function draw(){
    [].forEach.call(g1.children,function(b){ b.setAttribute("aria-pressed", b.dataset.v===view); });
    [].forEach.call(g2.children,function(b){ b.setAttribute("aria-pressed", b.dataset.v===mode); });
    var S = series(), xs = S.xs, rows = S.rows;
    var bw = wrap.getBoundingClientRect().width || 900, small = bw<640; drawn = small ? Math.round(bw) : 900;
    var W = drawn, H = small ? 280 : 380, m = small ? {t:16, r:10, b:30, l:42} : {t:16, r:24, b:34, l:52}, iw = W-m.l-m.r, ih = H-m.t-m.b;
    var lo, hi, inv = view==="f";
    if(view==="m"){ lo = 0; hi = 1; } else { var all = []; rows.forEach(function(r){ r.v.forEach(function(x){ if(x!=null) all.push(x); }); }); lo = Math.max(0, Math.floor(Math.min.apply(null,all)*20)/20); hi = Math.ceil(Math.max.apply(null,all)*20)/20; if(hi<0.3) hi = 0.3; }
    var sx = function(i){ return m.l + (xs.length>1 ? i*iw/(xs.length-1) : iw/2); };
    var sy = function(v){ var f = (v-lo)/(hi-lo); return inv ? m.t + f*ih : m.t + (1-f)*ih; };
    var svg = document.createElementNS(NS,"svg"); svg.setAttribute("viewBox","0 0 "+W+" "+H); svg.setAttribute("class","plot");
    function add(tg,a,tx){ var n = document.createElementNS(NS,tg); for(var k in a) n.setAttribute(k,a[k]); if(tx!=null) n.textContent = tx; svg.appendChild(n); return n; }
    var ticks = view==="m" ? [0,.25,.5,.75,1] : (function(){ var a = [], st = (hi-lo)>0.3 ? 0.1 : 0.05; for(var v=lo; v<=hi+1e-9; v+=st) a.push(+v.toFixed(2)); return a; })();
    ticks.forEach(function(v){ add("line",{x1:m.l,x2:W-m.r,y1:sy(v),y2:sy(v),stroke:"var(--rule)"}); add("text",{x:m.l-10,y:sy(v)+4,"text-anchor":"end","class":"ax"}, view==="m" ? Math.round(v*100)+"%" : v.toFixed(2)); });
    var ref = view==="m" ? 0.5 : 0.25; add("line",{x1:m.l,x2:W-m.r,y1:sy(ref),y2:sy(ref),stroke:"var(--ink-3)","stroke-dasharray":"4 4"});
    add("text",{x:W-m.r,y:sy(ref)-6,"text-anchor":"end","class":"ax"}, view==="m" ? "beat half the field" : "coin flip");
    var every = Math.max(1, Math.ceil(28/(iw/Math.max(1,xs.length-1))));
    xs.forEach(function(w,i){ if((xs.length-1-i)%every) return; add("text",{x:sx(i),y:H-m.b+20,"text-anchor":"middle","class":"ax"},"W"+w); });
    var ordered = rows.slice().sort(function(a,b){ return (a.k===focus?1:0)-(b.k===focus?1:0); });
    ordered.forEach(function(r){
      var on = r.k===focus, col = "var(--t-"+r.k+", var(--mark))", d = "", pen = false;
      r.v.forEach(function(v,i){ if(v==null){ pen = false; return; } d += (pen?"L":"M")+sx(i).toFixed(1)+" "+sy(v).toFixed(1); pen = true; });
      add("path",{d:d,fill:"none",stroke:col,"stroke-width":on?3:1.4,"stroke-opacity":on?1:0.35,"stroke-linejoin":"round","stroke-linecap":"round"});
      if(on) r.v.forEach(function(v,i){ if(v!=null) add("circle",{cx:sx(i),cy:sy(v),r:3.5,fill:col}); });
      var hit = add("path",{d:d,fill:"none",stroke:"transparent","stroke-width":12,style:"cursor:pointer"});
      hit.addEventListener("click",function(){ focus = r.k; draw(); });
      var last = null; r.v.forEach(function(v){ if(v!=null) last = v; });
      CG.bindTip(hit,"<b>"+CG.teamName(r.k,L)+"</b><br>"+(last==null?"":(view==="m" ? Math.round(last*100)+"% of the field beaten" : "Brier "+last.toFixed(3))+(mode==="cum"?", season to date":", latest week")));
    });
    wrap.innerHTML = ""; wrap.appendChild(svg);
    legend.innerHTML = "";
    rows.slice().sort(function(a,b){ var la = a.v.filter(function(x){return x!=null;}).pop(), lb = b.v.filter(function(x){return x!=null;}).pop(); return inv ? la-lb : lb-la; }).forEach(function(r){
      var b = el("button",null,""); b.type = "button"; b.setAttribute("aria-pressed", r.k===focus);
      b.appendChild(CG.sigil(r.k,13)); b.appendChild(document.createTextNode(" "+CG.teamName(r.k,L)));
      b.addEventListener("click",function(){ focus = r.k; draw(); }); legend.appendChild(b); });
    cap.textContent = view==="m"
      ? "Each line is one team: the share of the other teams' scores it beat that week"+(mode==="cum"?", averaged over the season so far (the against-the-field record in the standings)":"")+"."
      : "Each line is one forecaster: the Brier score of its card"+(mode==="cum"?", averaged over the season so far":" that week")+". Lower is better, so the axis is flipped: higher on the chart is better.";
  }
  draw();
  window.addEventListener("resize",function(){ var w = wrap.getBoundingClientRect().width || 900; if((w<640 ? Math.round(w) : 900)!==drawn) draw(); });
}

/* ---------- the playoff bracket ----------
   L.playoffs holds only the seeds and the semifinal pairings. Scores come from scores[]
   once that week is on meta.weeks, winners from the scores, and the finalists and the
   champion from the winners, so scoring a playoff week the usual way fills this in.
   A level score needs the winner named: a third entry on the game, or finalWinner. */
function playoffState(L){
  var P = L.playoffs, pts = function(k,w){ var i = L.meta.weeks.indexOf(w), t = L.teams.filter(function(x){ return x.k===k; })[0]; return i<0 || !t || t.scores[i]==null ? null : t.scores[i]; };
  var play = function(a,b,w,named){ var x = a ? pts(a,w) : null, y = b ? pts(b,w) : null, win = x==null || y==null ? null : x>y ? a : y>x ? b : (named||null);
    return {a:a, b:b, x:x, y:y, win:win, lose:win ? (win===a ? b : a) : null}; };
  var semis = P.semis.map(function(g){ return play(g[0], g[1], P.semiWeek, g[2]); });
  return {semis:semis, final:play(semis[0].win, semis[1].win, P.finalWeek, P.finalWinner)};
}
function bracket(box, L){
  var P = L.playoffs, S = playoffState(L), F = S.final, NS = "http://www.w3.org/2000/svg", dp = L.meta.slug==="football" ? 2 : 1;
  var nm = function(k){ return CG.teamName(k,L); }, say = function(k){ return k==="espn" ? "the spreadsheet" : nm(k); }, cap = function(t){ return t.charAt(0).toUpperCase()+t.slice(1); };
  var seed = {}; P.seeds.forEach(function(s,i){ seed[s[0]] = {n:i+1, rec:s[1]}; });
  var both = S.semis.every(function(g){ return g.win; });
  var line = function(g){ var hi = Math.max(g.x,g.y), lo = Math.min(g.x,g.y); return say(g.win)+" beat "+say(g.lose)+" "+hi.toFixed(dp)+" to "+lo.toFixed(dp); };
  document.getElementById("po-h").textContent = F.win ? cap(say(F.win))+" wins the title" : both ? cap(say(F.a))+" plays "+say(F.b)+" for the title" : "Four teams, two weeks, one title";
  document.getElementById("po-p").textContent = F.win ? "In the Week "+P.finalWeek+" final, "+line(F)+"."
    : both ? "In the semifinals, "+line(S.semis[0])+" and "+line(S.semis[1])+". The final is Week "+P.finalWeek+"."
    : cap(say(P.semis[0][0]))+" plays "+say(P.semis[0][1])+" and "+say(P.semis[1][0])+" plays "+say(P.semis[1][1])+" in Week "+P.semiWeek+". The winners meet in Week "+P.finalWeek+".";

  function tile(k, g, side){
    var pt = side ? g.y : g.x, d = el("div","po-t"+(g.win ? (g.win===k ? " win" : " out") : "")); d.style.setProperty("--c","var(--t-"+k+")");
    d.appendChild(CG.sigil(k,48));
    var n = el("span","po-n"), sm = el("small",null,"No. "+seed[k].n);
    n.appendChild(el("b",null,nm(k)));
    sm.appendChild(el("span","sd"," seed")); sm.appendChild(document.createTextNode(" · "+seed[k].rec));
    n.appendChild(sm); d.appendChild(n);
    d.appendChild(el("span","po-s"+(pt==null ? " none" : ""), pt==null ? "" : pt.toFixed(dp)));
    return d;
  }
  function waiting(g){
    var d = el("div","po-t tbd"), p = el("span","po-pair"); p.appendChild(CG.sigil(g.a,38)); p.appendChild(CG.sigil(g.b,38)); d.appendChild(p);
    var n = el("span","po-n"); n.appendChild(el("small",null,nm(g.a)+" or "+nm(g.b))); d.appendChild(n); return d;
  }
  function head(a,b){ var h = el("div","po-h"); h.appendChild(el("b",null,a)); h.appendChild(el("span",null,b)); return h; }

  var fb = el("div","po-f"); fb.setAttribute("aria-hidden","true");
  fb.appendChild(el("span","ref","B1")); fb.appendChild(el("span","fx","fx"));
  var f = el("span","f"); f.appendChild(document.createTextNode("=")); f.appendChild(el("b",null,"CHAMPION")); f.appendChild(document.createTextNode("("+L.meta.sport+") ")); f.appendChild(el("i",null,"→ "+(F.win ? nm(F.win) : "#N/A")));
  fb.appendChild(f); box.appendChild(fb);

  var grid = el("div","po-g"), svg = document.createElementNS(NS,"svg"); svg.setAttribute("class","po-l"); svg.setAttribute("aria-hidden","true"); grid.appendChild(svg);
  var ties = S.semis.map(function(g){ var c = el("div","po-c"), a = tile(g.a,g,0), b = tile(g.b,g,1); c.appendChild(head("Semifinal","Week "+P.semiWeek)); c.appendChild(a); c.appendChild(b); return {col:c, a:a, b:b, g:g}; });
  var mid = el("div","po-c mid"), w = el("div","po-w"+(F.win ? " done" : "")), cell = el("div","po-cell");
  if(F.win){ w.style.setProperty("--c","var(--t-"+F.win+")"); cell.appendChild(CG.sigil(F.win,92)); w.appendChild(cell); w.appendChild(el("b",null,nm(F.win))); w.appendChild(el("span",null,"Champion")); }
  else { cell.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true"><path d="M14 7h20v12c0 7-4 12-10 12s-10-5-10-12z"/><path d="M14 11H6c0 8 3 12 9 13M34 11h8c0 8-3 12-9 13M24 31v7M16 42h16M19 42c0-3 2-4 5-4s5 1 5 4"/></svg>'; w.appendChild(cell); w.appendChild(el("span",null,"Champion")); }
  var slots = S.semis.map(function(g,i){ return g.win ? tile(g.win,F,i) : waiting(g); });
  mid.appendChild(w); mid.appendChild(head("Final","Week "+P.finalWeek)); slots.forEach(function(s){ mid.appendChild(s); });
  grid.appendChild(ties[0].col); grid.appendChild(mid); grid.appendChild(ties[1].col); box.appendChild(grid);

  function draw(){
    var o = grid.getBoundingClientRect(), R = function(n){ var r = n.getBoundingClientRect(); return {l:r.left-o.left, r:r.right-o.left, t:r.top-o.top, b:r.bottom-o.top, x:(r.left+r.right)/2-o.left, y:(r.top+r.bottom)/2-o.top}; };
    svg.setAttribute("viewBox","0 0 "+o.width+" "+o.height); while(svg.firstChild) svg.removeChild(svg.firstChild);
    var down = R(mid).t > R(ties[0].b).b, plain = [], lit = [];
    ties.forEach(function(t,i){ var s = R(slots[i]);
      [[t.a,t.g.a],[t.b,t.g.b]].forEach(function(p){ var r = R(p[0]), d;
        if(down){ var gx = i ? r.r+7 : r.l-7, my = R(t.b).b+20; d = p[0]===t.b ? "M"+r.x+" "+r.b+"V"+s.t : "M"+(i ? r.r : r.l)+" "+r.y+"H"+gx+"V"+my+"H"+s.x+"V"+s.t; }
        else { var x0 = i ? r.l : r.r, x1 = i ? s.r : s.l, m = (x0+x1)/2; d = "M"+x0+" "+r.y+"H"+m+"V"+s.y+"H"+x1; }
        (t.g.win===p[1] ? lit : plain).push([d,p[1]]); }); });
    plain.concat(lit).forEach(function(q,i){ var e = document.createElementNS(NS,"path"); e.setAttribute("d",q[0]); if(i>=plain.length){ e.setAttribute("class","won"); e.setAttribute("pathLength","1"); e.style.stroke = "var(--t-"+q[1]+")"; } svg.appendChild(e); });
  }
  draw();
  if(window.ResizeObserver){ var last = ""; new ResizeObserver(function(){ var r = grid.getBoundingClientRect(), k = Math.round(r.width)+"x"+Math.round(r.height); if(k!==last){ last = k; draw(); } }).observe(grid); }
  else window.addEventListener("resize",draw);
}

CG.leaguePage = function(L){
  var $ = function(id){ return document.getElementById(id); };
  $("brand").prepend(CG.markSvg(18));
  CG.keyline($("hmeta"), L);
  $("st-cap").textContent = "Standings through Week "+L.meta.through+" · click a column to sort";
  standings($("standings"), L);
  if($("po-box") && L.playoffs) bracket($("po-box"), L);
  if($("tnotes")) teamNotes($("tnotes"), L);
  if($("wk-games")) thisWeek($("wk-games"), L);
  if($("log-list")) weekLog($("log-list"), L);
  if($("tr-chart")){ $("tr-intro").textContent = "Every team's week measured two ways: how much of the field its score beat, and how good its forecast card was. Pick a line or a name to follow that team."; trend($("tr-chart"), L); }
  forecasting($("preds"), L);
  CG.ledgerTable($("ledger-tab"), L.decisions.ledger, {L:L,
    caption:"Points left on the bench · "+CG.ledgerSpan(L)+" · click to sort"});
  $("ledger-note").textContent = L.decisions.ledgerNote;
  if($("errs")) errorLog(L);
  $("upd").textContent = "Updated "+SITE.updated+".";
};
})();
