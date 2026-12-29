/* Shared renderer for the three league pages. Each page supplies its own prose; every number in a table comes from data.js. */
(function(){
var el = CG.el, team = CG.team, pct = CG.pct;

function wins(rec){ var p = rec.split("-").map(Number); return {w:p[0], l:p[1], t:p[2]||0, g:p[0]+p[1]+(p[2]||0)}; }

function standings(tb, L){
  var head = el("thead"), hr = el("tr");
  [["",""],["Team",""],[CG.inPlayoffs(L) ? "Regular season" : "Record","wins"],["Against the field","ap"],["Luck, in wins","luck"],["Points","pf"],["Lineup efficiency","eff"]].forEach(function(h){
    var th = el("th",null,h[0]); if(h[1]) th.dataset.key = h[1]; if(h[0]==="Team") th.className = "name"; hr.appendChild(th);
  });
  head.appendChild(hr); tb.appendChild(head);
  var body = el("tbody");
  L.teams.forEach(function(t){
    var r = wins(t.rec), field = pct(t.allplay)/100, luck = (r.w + r.t/2) - CG.regularField(L,t)*r.g;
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
/* Colours are each logo's own, lifted enough to glow on the dark band. */
var POC = {espn:"#CDFB1F",fable:"#F08A63",sonnet:"#F08A63",meta:"#3D97FF",qwen:"#8E70FF",grok:"#E9E5DB",kimi:"#E9E5DB",chatgpt:"#E9E5DB",deepseek:"#6C86FF",gemini:"#6FA3FF",mistral:"#FF8A2A",instinct:"#E9E5DB"};
function bracket(box, L){
  var P = L.playoffs, S = playoffState(L), F = S.final, dp = L.meta.slug==="football" ? 2 : 1, GOLD = "#F2C14E", IDLE = "#5A5448";
  var nm = function(k){ return CG.teamName(k,L); }, say = function(k){ return k==="espn" ? "the spreadsheet" : nm(k); }, cap = function(t){ return t.charAt(0).toUpperCase()+t.slice(1); };
  var seed = {}; P.seeds.forEach(function(s,i){ seed[s[0]] = {n:i+1, rec:s[1]}; });
  var both = S.semis.every(function(g){ return g.win; });
  var line = function(g){ var hi = Math.max(g.x,g.y), lo = Math.min(g.x,g.y); return say(g.win)+" beat "+say(g.lose)+" "+hi.toFixed(dp)+" to "+lo.toFixed(dp); };
  document.getElementById("po-h").textContent = F.win ? cap(say(F.win))+" wins the title" : both ? cap(say(F.a))+" plays "+say(F.b)+" for the title" : "Four teams, two weeks, one title";
  document.getElementById("po-p").textContent = F.win ? "In the Week "+P.finalWeek+" final, "+line(F)+"."
    : both ? "In the semifinals, "+line(S.semis[0])+" and "+line(S.semis[1])+". The final is Week "+P.finalWeek+"."
    : cap(say(P.semis[0][0]))+" plays "+say(P.semis[0][1])+" and "+say(P.semis[1][0])+" plays "+say(P.semis[1][1])+" in Week\u00a0"+P.semiWeek+". The winners meet in Week\u00a0"+P.finalWeek+".";

  function sheet(id, W, H, cls){
    var defs = [], back = [], mid = [], top = [];
    defs.push('<filter id="'+id+'gl" x="-40%" y="-40%" width="180%" height="180%" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="9"/></filter>',
      '<filter id="'+id+'gr"><feColorMatrix type="saturate" values="0"/></filter>',
      '<linearGradient id="'+id+'au" x1="0" x2="1"><stop offset="0" stop-color="#8F5E12"/><stop offset=".22" stop-color="#F0BE4A"/><stop offset=".38" stop-color="#FFF0B8"/><stop offset=".56" stop-color="#E9AF35"/><stop offset=".82" stop-color="#A66E17"/><stop offset="1" stop-color="#D79B2C"/></linearGradient>',
      '<radialGradient id="'+id+'halo"><stop offset="0" stop-color="'+(F.win ? POC[F.win] : GOLD)+'" stop-opacity=".34"/><stop offset="1" stop-color="'+(F.win ? POC[F.win] : GOLD)+'" stop-opacity="0"/></radialGradient>');
    var o = {
      text:function(x,y,t,c,size,anchor,fill){ top.push('<text x="'+x+'" y="'+y+'" class="'+c+'" font-size="'+size+'" text-anchor="'+(anchor||"start")+'"'+(fill ? ' style="fill:'+fill+'"' : "")+'>'+t+'</text>'); },
      node:function(k,x,y,s,out){
        var c = id+"c"+defs.length, r = s*.24;
        defs.push('<clipPath id="'+c+'"><rect x="'+(x-s/2)+'" y="'+(y-s/2)+'" width="'+s+'" height="'+s+'" rx="'+r+'"/></clipPath>');
        if(!out) back.push('<rect x="'+(x-s/2)+'" y="'+(y-s/2)+'" width="'+s+'" height="'+s+'" rx="'+r+'" fill="'+POC[k]+'" opacity=".55" filter="url(#'+id+'gl)"/>');
        top.push('<rect x="'+(x-s/2-4)+'" y="'+(y-s/2-4)+'" width="'+(s+8)+'" height="'+(s+8)+'" rx="'+(r+4)+'" fill="#100F0D"/><g'+(out ? ' class="dim"' : "")+'><image href="'+CG.sigil(k,20).getAttribute("src")+'" x="'+(x-s/2)+'" y="'+(y-s/2)+'" width="'+s+'" height="'+s+'" clip-path="url(#'+c+')"'+(out ? ' filter="url(#'+id+'gr)"' : "")+'/></g>');
      },
      slot:function(x,y,s){ top.push('<rect x="'+(x-s/2)+'" y="'+(y-s/2)+'" width="'+s+'" height="'+s+'" rx="'+s*.24+'" fill="#1A1815" stroke="'+IDLE+'" stroke-width="2" stroke-dasharray="6 6"/><text x="'+x+'" y="'+(y+s*.17)+'" class="nm" font-size="'+s*.48+'" text-anchor="middle" style="fill:#7C7466">?</text>'); },
      /* state: "won" (bright, glowing), "lost" (faint), "open" (team colour, no result yet), "idle" (nobody yet) */
      path:function(d,k,state,w){
        var c = k ? POC[k] : IDLE;
        if(state==="won") back.push('<path class="ln" d="'+d+'" stroke="'+c+'" stroke-width="'+w*1.7+'" opacity=".5" filter="url(#'+id+'gl)"/>');
        (state==="won" ? mid : back).push('<path class="ln" d="'+d+'" stroke="'+(state==="lost" ? "#48433A" : c)+'" stroke-width="'+(state==="won" ? w : w*.62)+'"'+(state==="idle" ? ' stroke-dasharray="5 7"' : "")+'/>');
        if(state==="won" || state==="open") mid.push('<path class="run" d="'+d+'" pathLength="1" stroke-width="'+w*.55+'"/>');
      },
      trophy:function(x,y,h){
        var s = h/200, rays = ""; for(var i=0;i<18;i++){ var a = i*20*Math.PI/180, b = a+.13, R = h*1.55; rays += "M0 0L"+(Math.cos(a)*R).toFixed(1)+" "+(Math.sin(a)*R).toFixed(1)+"L"+(Math.cos(b)*R).toFixed(1)+" "+(Math.sin(b)*R).toFixed(1)+"Z"; }
        back.unshift('<circle cx="'+x+'" cy="'+(y+h*.42)+'" r="'+h*1.35+'" fill="url(#'+id+'halo)"/><path transform="translate('+x+' '+(y+h*.42)+')" d="'+rays+'" fill="url(#'+id+'halo)" opacity=".5"/>');
        top.push('<g transform="translate('+(x-80*s)+' '+y+') scale('+s+')"><g fill="none" stroke="url(#'+id+'au)" stroke-width="9"><path d="M37 30C2 22 4 80 52 90"/><path d="M123 30C158 22 156 80 108 90"/></g>'
          +'<path d="M32 14H128C128 72 114 108 80 114C46 108 32 72 32 14Z" fill="url(#'+id+'au)"/><path d="M46 22C48 62 56 90 72 102C62 80 58 52 58 22Z" fill="#fff" opacity=".42"/><ellipse cx="80" cy="14" rx="48" ry="7.5" fill="#6E470C"/><ellipse cx="80" cy="14" rx="48" ry="7.5" fill="none" stroke="#FFE39A" stroke-width="2.5"/>'
          +'<path d="M72 112H88L93 146H67Z" fill="url(#'+id+'au)"/><ellipse cx="80" cy="121" rx="15" ry="6" fill="url(#'+id+'au)"/><path d="M54 146H106L112 160H48Z" fill="url(#'+id+'au)"/><rect x="40" y="160" width="80" height="30" rx="3" fill="#2A2620" stroke="#4B4438"/><rect x="58" y="168" width="44" height="14" rx="1.5" fill="url(#'+id+'au)"/></g>');
      },
      out:function(){ return '<svg class="'+cls+'" viewBox="0 0 '+W+" "+H+'" aria-hidden="true"><defs>'+defs.join("")+'</defs>'+back.join("")+mid.join("")+top.join("")+'</svg>'; }
    };
    return o;
  }
  var st = function(g,k){ return g.win ? (g.win===k ? "won" : "lost") : "open"; };
  var pt = function(g,k){ var v = g.a===k ? g.x : g.y; return v==null ? null : v.toFixed(dp); };

  /* wide: a semifinal down each side, the final and the trophy between them */
  function wide(){
    var s = sheet("w",1200,500,"wide"), Y = [130,430], M = 280, N = 96, fx = [470,730];
    S.semis.forEach(function(g,i){
      var f = i ? -1 : 1, X = function(x){ return i ? 1200-x : x; }, end = i ? "end" : "start", opp = i ? "start" : "end";
      [g.a,g.b].forEach(function(k,j){
        var y = Y[j], d = j ? -1 : 1, state = st(g,k), out = state==="lost", c = out ? "#7C7466" : null;
        s.path("M"+X(100)+" "+y+"H"+X(352)+"Q"+X(372)+" "+y+" "+X(372)+" "+(y+20*d)+"V"+(g.win ? (M-20*d)+"Q"+X(372)+" "+M+" "+X(392)+" "+M+"H"+(fx[i]-f*N/2) : M), k, state, 7);
        s.node(k,X(56),y,N,out);
        s.text(X(124),y-16,nm(k),"nm",42,end,c);
        s.text(X(124),y+30,"No. "+seed[k].n+" · "+seed[k].rec,"sm",13.5,end,out ? "#7C7466" : null);
        if(pt(g,k)) s.text(X(346),y+42,pt(g,k),"sc",36,opp,out ? "#7C7466" : POC[k]);
      });
      if(!g.win) s.path("M"+X(372)+" "+M+"H"+(fx[i]-f*N/2), null, "idle", 7);
      s.text(X(350),M-5,"Semifinal","sm",13,opp,"#F2C14E"); s.text(X(350),M+15,"Week "+P.semiWeek,"sm",13,opp);
      var k = g.win, state = k ? (F.win ? (F.win===k ? "won" : "lost") : "open") : "idle";
      s.path("M"+(fx[i]+f*N/2)+" "+M+"H"+(600-f*20)+"Q600 "+M+" 600 "+(M-20)+"V214", k, state, 7);
      if(k){ s.node(k,fx[i],M,N,state==="lost"); s.text(fx[i],M+84,nm(k),"nm",30,"middle",state==="lost" ? "#7C7466" : null); if(pt(F,k)) s.text(fx[i],M+122,pt(F,k),"sc",38,"middle",state==="lost" ? "#7C7466" : POC[k]); if(state==="won") s.text(fx[i],M+148,"Champion","sm",15,"middle","#F2C14E"); }
      else s.slot(fx[i],M,N);
    });
    s.trophy(600,18,200);
    s.text(600,M+36,"The final","sm",13,"middle","#F2C14E"); s.text(600,M+56,"Week "+P.finalWeek,"sm",13,"middle");
    return s.out();
  }
  /* tall: the same bracket reading left to right */
  function tall(){
    var s = sheet("t",390,530,"tall"), Y = [[56,176],[366,486]], N = 54, fx = 264, tx = 343, C = 271;
    S.semis.forEach(function(g,i){
      var M = (Y[i][0]+Y[i][1])/2;
      [g.a,g.b].forEach(function(k,j){
        var y = Y[i][j], d = j ? -1 : 1, state = st(g,k), out = state==="lost", c = out ? "#7C7466" : null;
        s.path("M54 "+y+"H200Q214 "+y+" 214 "+(y+14*d)+"V"+(g.win ? (M-14*d)+"Q214 "+M+" 228 "+M+"H"+(fx-N/2) : M), k, state, 5.5);
        s.node(k,29,y,N,out);
        s.text(68,y-10,nm(k),"nm",24,"start",c);
        s.text(68,y+20,"#"+seed[k].n+" · "+seed[k].rec,"sm",11,"start",out ? "#7C7466" : null);
        if(pt(g,k)) s.text(203,y+25,pt(g,k),"sc",21,"end",out ? "#7C7466" : POC[k]);
      });
      if(!g.win) s.path("M214 "+M+"H"+(fx-N/2), null, "idle", 5.5);
      s.text(68,M+6,"Semi · Week "+P.semiWeek,"sm",11,"start","#F2C14E");
      var k = g.win, state = k ? (F.win ? (F.win===k ? "won" : "lost") : "open") : "idle", v = i ? -1 : 1;
      s.path("M"+(fx+N/2)+" "+M+"H"+(tx-14)+"Q"+tx+" "+M+" "+tx+" "+(M+14*v)+"V"+(C-v*62), k, state, 5.5);
      if(k){ s.node(k,fx,M,N,state==="lost"); if(pt(F,k)) s.text(fx,M+51,pt(F,k),"sc",24,"middle",state==="lost" ? "#7C7466" : POC[k]); if(state==="won") s.text(fx,M+68,"Champion","sm",11.5,"middle","#F2C14E"); }
      else s.slot(fx,M,N);
    });
    s.trophy(tx,C-56,112);
    s.text(272,C-2,"Final","sm",11,"end","#F2C14E"); s.text(272,C+14,"Week "+P.finalWeek,"sm",11,"end");
    return s.out();
  }
  box.innerHTML = wide()+tall();
  /* the drawing is hidden from screen readers; this says the same thing in words */
  var sr = "Semifinals, Week "+P.semiWeek+": "+S.semis.map(function(g){ return [g.a,g.b].map(function(k){ return nm(k)+" (No. "+seed[k].n+" seed, "+seed[k].rec+")"+(pt(g,k) ? " "+pt(g,k) : ""); }).join(" against "); }).join("; ")+". Final, Week "+P.finalWeek+(both ? ": "+nm(F.a)+" against "+nm(F.b) : "")+(F.win ? ". Champion: "+nm(F.win) : "")+".";
  box.setAttribute("role","img"); box.setAttribute("aria-label",sr);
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
