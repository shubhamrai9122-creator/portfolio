// Competitive-programming stats. Codeforces is read live from its public API;
// LeetCode and CodeChef come from this site's /api/stats function (cached for
// six hours). If a source is unreachable, the snapshot below is shown instead.
(() => {
  const SNAPSHOT_DATE = "19 Dec 2026";
  const snap = {
    lc: { solved: { all: 458, easy: 249, medium: 198, hard: 11 }, total: { all: 4143, easy: 980, medium: 2162, hard: 1001 }, streak: 38, activeDays: 149, contest: { rating: 1341, attended: 12 }, history: [], calendar: {}, langs: [{ name: "C++", n: 433 }, { name: "Python3", n: 17 }, { name: "JavaScript", n: 9 }, { name: "Pandas", n: 9 }] },
    cc: { rating: 1401, stars: 2, highest: 1423, contests: 32, solved: 112, history: [] },
    cf: { rating: 891, max: 1033, rank: "newbie", maxRank: "newbie", contests: 36, solved: 288, history: [] },
  };
  const data = { lc: snap.lc, cc: snap.cc, cf: snap.cf };
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = v => v == null ? "–" : Number(v).toLocaleString("en-IN");
  const set = (id, v) => { const el = $(id); if (el) el.textContent = num(v); };
  const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 2 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago"; };
  const sync = (id, text, live) => { const el = $(id); if (el) { el.textContent = text; el.classList.toggle("is-live", !!live); } };

  // Area chart in an SVG with a stretched viewBox; min and max are HTML labels.
  function chart(id, values) {
    const box = $(id); if (!box) return;
    const svg = box.querySelector("svg");
    if (values.length < 2) { box.classList.add("empty"); return; }
    box.classList.remove("empty");
    const lo = Math.min(...values), hi = Math.max(...values), pad = (hi - lo) * .12 || 10;
    const pts = values.map((v, i) => [i / (values.length - 1) * 300, 100 - (v - lo + pad) / (hi - lo + 2 * pad) * 100]);
    const line = pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" ");
    svg.innerHTML = `<polygon points="0,100 ${line} 300,100" class="area"/><polyline points="${line}" class="ln" vector-effect="non-scaling-stroke"/>`;
    box.querySelector(".hi").textContent = num(hi);
    box.querySelector(".lo").textContent = num(lo);
  }

  function summary() {
    const { lc, cc, cf } = data;
    const total = (lc.solved.all || 0) + (cf.solved || 0) + (cc.solved || 0);
    const contests = ((lc.contest && lc.contest.attended) || 0) + (cf.contests || 0) + (cc.contests || 0);
    const lcPeak = lc.history.length ? Math.max(...lc.history.map(h => h.r)) : 1450;
    document.querySelectorAll('[data-live="total"]').forEach(e => e.textContent = num(total));
    document.querySelectorAll('[data-live="contests"]').forEach(e => e.textContent = num(contests));
    document.querySelectorAll('[data-live="cc-high"]').forEach(e => e.textContent = num(cc.highest));
    document.querySelectorAll('[data-live="cc-contests"]').forEach(e => e.textContent = num(cc.contests));
    set("pk-lc", lcPeak); set("pk-cc", cc.highest); set("pk-cf", cf.max);
  }

  function leetcode() {
    const l = data.lc;
    set("lc-all", l.solved.all); set("lc-streak", l.streak); set("lc-active", l.activeDays);
    set("lc-rating", l.contest && l.contest.rating); set("lc-att", l.contest && l.contest.attended);
    // donut: how the solved problems split by difficulty
    const D = [["easy", "Easy", "#4fc3a1"], ["medium", "Medium", "#f0b43a"], ["hard", "Hard", "#ef6b6b"]];
    const C = 2 * Math.PI * 50, gap = 3;
    let off = 0;
    $("lc-donut").innerHTML = `<circle cx="60" cy="60" r="50" class="track"/>` + D.map(([k, , c]) => {
      const len = Math.max(0, l.solved[k] / l.solved.all * C - gap);
      const s = `<circle cx="60" cy="60" r="50" stroke="${c}" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}"/>`;
      off += len + gap; return s;
    }).join("");
    $("lc-diff").innerHTML = D.map(([k, name, c]) => `<div class="drow"><div class="dtop"><span style="color:${c}">${name}</span><span><b>${num(l.solved[k])}</b> / ${num(l.total[k])}</span></div><div class="dbar"><i style="width:${(l.solved[k] / l.total[k] * 100).toFixed(1)}%;background:${c}"></i></div></div>`).join("") +
      `<p class="cap">bar = solved out of all LeetCode problems of that difficulty</p>`;
    $("lc-langs").innerHTML = l.langs.map(g => `<span>${String(g.name).replace(/[<>&]/g, "")} <b>${num(g.n)}</b></span>`).join("");
    chart("lc-chart", l.history.map(h => h.r));
    const byDay = {};
    for (const [t, n] of Object.entries(l.calendar || {})) byDay[new Date(t * 1000).toISOString().slice(0, 10)] = n;
    heatmap("lc", byDay);
  }

  // Submission heatmap: one column per week, as many weeks as fit (18 to 52).
  function heatmap(id, byDay) {
    const heat = $(id + "-heat"), wrap = heat.parentElement;
    if (!Object.keys(byDay).length) { wrap.classList.add("empty"); return; }
    wrap.classList.remove("empty");
    const end = new Date(); end.setUTCHours(0, 0, 0, 0);
    const start = new Date(end), weeks = clamp(Math.floor((heat.clientWidth || 420) / 14), 18, 52);
    start.setUTCDate(start.getUTCDate() - start.getUTCDay() - (weeks - 1) * 7);
    let cells = "", months = "", subs = 0, days = 0, col = 0, lastMonth = -1;
    for (const d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
      if (d.getUTCDay() === 0) {
        col++;
        if (d.getUTCMonth() !== lastMonth && col < weeks - 1) { lastMonth = d.getUTCMonth(); months += `<span style="grid-column:${col}">${d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}</span>`; }
      }
      const k = d.toISOString().slice(0, 10), n = byDay[k] || 0;
      subs += n; days += n ? 1 : 0;
      const lv = n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 10 ? 3 : 4;
      cells += `<i data-l="${lv}" style="grid-column:${col};grid-row:${d.getUTCDay() + 1}" title="${k}: ${n} submission${n === 1 ? "" : "s"}"></i>`;
    }
    heat.innerHTML = `<div class="months" style="grid-template-columns:repeat(${col},11px)">${months}</div><div class="cells" style="grid-template-columns:repeat(${col},11px)">${cells}</div>`;
    heat.scrollLeft = heat.scrollWidth;
    $(id + "-heat-cap").textContent = `${num(subs)} submissions · ${days} active days · last ${weeks} weeks`;
  }

  function codechef() {
    const c = data.cc;
    set("cc-rating", c.rating); set("cc-high", c.highest); set("cc-contests", c.contests); set("cc-solved", c.solved);
    $("cc-stars").textContent = "★".repeat(c.stars || 0) || "unrated";
    chart("cc-chart", c.history.map(h => h.r));
    heatmap("cc", c.calendar || {});
  }

  function codeforces() {
    const f = data.cf;
    set("cf-rating", f.rating); set("cf-max", f.max); set("cf-contests", f.contests); set("cf-solved", f.solved);
    $("cf-rank").textContent = f.rank || "unrated"; $("cf-maxrank").textContent = f.maxRank || "";
    chart("cf-chart", f.history);
    heatmap("cf", f.calendar || {});
  }

  function all() { leetcode(); codechef(); codeforces(); summary(); }
  all();
  let resizeTimer, lastW = innerWidth;
  addEventListener("resize", () => { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(resizeTimer); resizeTimer = setTimeout(all, 200); });
  sync("lc-sync", "snapshot · " + SNAPSHOT_DATE); sync("cc-sync", "snapshot · " + SNAPSHOT_DATE); sync("cf-sync", "connecting…");

  fetch("/api/stats").then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => {
    const when = "synced · " + ago(Date.parse(d.fetchedAt));
    if (d.leetcode) { data.lc = d.leetcode; sync("lc-sync", when, true); }
    if (d.codechef) { data.cc = d.codechef; sync("cc-sync", when, true); }
    all();
  }).catch(() => {});

  const H = "shubhamrai9122", base = "https://codeforces.com/api/";
  Promise.all(["user.info?handles=" + H, "user.rating?handle=" + H, "user.status?handle=" + H].map(q => fetch(base + q).then(r => r.json())))
    .then(([info, rating, st]) => {
      if (info.status !== "OK") throw new Error("codeforces");
      const u = info.result[0];
      data.cf = {
        rating: u.rating, max: u.maxRating, rank: u.rank, maxRank: u.maxRank,
        contests: rating.result.length, history: rating.result.map(r => r.newRating),
        solved: new Set(st.result.filter(s => s.verdict === "OK").map(s => s.problem.contestId + s.problem.index)).size,
        calendar: {},
      };
      const cutoff = Date.now() / 1000 - 371 * 86400;
      for (const sub of st.result) {
        if (sub.creationTimeSeconds < cutoff) continue;
        const k = new Date(sub.creationTimeSeconds * 1000).toISOString().slice(0, 10);
        data.cf.calendar[k] = (data.cf.calendar[k] || 0) + 1;
      }
      sync("cf-sync", "live · just now", true); all();
    })
    .catch(() => sync("cf-sync", "snapshot · " + SNAPSHOT_DATE));
})();
