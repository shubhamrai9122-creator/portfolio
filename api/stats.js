// Coding stats for the portfolio. LeetCode and CodeChef do not allow browser
// requests from other sites, so this function fetches both profiles on the
// server and Vercel's CDN caches the answer for six hours.
// The usernames are fixed here: the function takes no input.

const LEETCODE_USER = "shubham_kumar_2029";
const CODECHEF_USER = "pure_frost_82";

const LC_QUERY = `query ($u: String!) {
  allQuestionsCount { difficulty count }
  matchedUser(username: $u) {
    profile { ranking }
    submitStatsGlobal { acSubmissionNum { difficulty count } }
    languageProblemCount { languageName problemsSolved }
    userCalendar { streak totalActiveDays submissionCalendar }
  }
  userContestRanking(username: $u) { rating attendedContestsCount topPercentage globalRanking }
  userContestRankingHistory(username: $u) { attended rating contest { title startTime } }
}`;

async function get(url, init = {}) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(url + " answered " + r.status);
  return r;
}

async function leetcode() {
  const r = await get("https://leetcode.com/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json", Referer: `https://leetcode.com/u/${LEETCODE_USER}/` },
    body: JSON.stringify({ query: LC_QUERY, variables: { u: LEETCODE_USER } }),
  });
  const { data } = await r.json();
  const u = data && data.matchedUser;
  if (!u) throw new Error("LeetCode user not found");
  const by = list => Object.fromEntries(list.map(x => [x.difficulty.toLowerCase(), x.count]));
  const cal = JSON.parse(u.userCalendar.submissionCalendar || "{}");
  const cutoff = Date.now() / 1000 - 371 * 86400;
  const c = data.userContestRanking;
  return {
    user: LEETCODE_USER,
    solved: by(u.submitStatsGlobal.acSubmissionNum),
    total: by(data.allQuestionsCount),
    ranking: u.profile.ranking,
    langs: u.languageProblemCount.map(l => ({ name: l.languageName, n: l.problemsSolved })).sort((a, b) => b.n - a.n),
    streak: u.userCalendar.streak,
    activeDays: u.userCalendar.totalActiveDays,
    calendar: Object.fromEntries(Object.entries(cal).filter(([t]) => +t >= cutoff)),
    contest: c ? { rating: Math.round(c.rating), attended: c.attendedContestsCount, top: c.topPercentage, global: c.globalRanking } : null,
    history: (data.userContestRankingHistory || []).filter(h => h.attended).map(h => ({ t: h.contest.startTime, r: Math.round(h.rating), name: h.contest.title })),
  };
}

async function codechef() {
  const html = await (await get(`https://www.codechef.com/users/${CODECHEF_USER}`, { headers: { "User-Agent": "Mozilla/5.0 (portfolio stats)" } })).text();
  const num = re => { const m = html.match(re); return m ? Number(m[1]) : null; };
  const starBox = (html.match(/rating-star">([\s\S]*?)<\/div>/) || [])[1] || "";
  let history = [];
  const all = html.match(/var all_rating = (\[[\s\S]*?\]);/);
  if (all) {
    try { history = JSON.parse(all[1]).map(x => ({ d: x.end_date.slice(0, 10), r: Number(x.rating), name: x.name })); } catch (e) { history = []; }
  }
  // Daily submissions for the past year, as { "YYYY-MM-DD": count }.
  const calendar = {};
  const daily = html.match(/var userDailySubmissionsStats = (\[[\s\S]*?\]);/);
  if (daily) {
    const cutoff = new Date(Date.now() - 371 * 86400000).toISOString().slice(0, 10);
    try {
      for (const { date, value } of JSON.parse(daily[1])) {
        const [y, m, d] = String(date).split("-");
        const key = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
        if (key >= cutoff) calendar[key] = (calendar[key] || 0) + Number(value || 0);
      }
    } catch (e) { /* keep what was read */ }
  }
  const rating = num(/rating-number">\s*(\d+)/);
  if (rating == null) throw new Error("CodeChef rating not found");
  return {
    user: CODECHEF_USER,
    rating,
    stars: (starBox.match(/&#9733;|★/g) || []).length,
    highest: num(/Highest Rating\s*(\d+)/),
    contests: num(/Contests Participated:\s*<b>(\d+)/) ?? history.length,
    solved: num(/Total Problems Solved:\s*(\d+)/),
    history,
    calendar,
  };
}

module.exports = async (req, res) => {
  const [lc, cc] = await Promise.allSettled([leetcode(), codechef()]);
  const body = {
    fetchedAt: new Date().toISOString(),
    leetcode: lc.status === "fulfilled" ? lc.value : null,
    codechef: cc.status === "fulfilled" ? cc.value : null,
  };
  const ok = body.leetcode && body.codechef;
  // Cache good answers for 6 hours; if a site failed, try again sooner.
  res.setHeader("Cache-Control", ok ? "public, s-maxage=21600, stale-while-revalidate=86400" : "public, s-maxage=600");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.statusCode = body.leetcode || body.codechef ? 200 : 502;
  res.end(JSON.stringify(body));
};
