/**
 * GET /api/activity — live GitHub + LeetCode practice data for the portfolio.
 *
 * Runs as a Vercel serverless function so the browser never talks to GitHub
 * or LeetCode directly (LeetCode blocks cross-origin requests). Responses are
 * cached at Vercel's edge for 30 minutes and served stale for up to a day while
 * refreshing, so the upstreams see only a few requests per hour. No API keys.
 */
import type { IncomingMessage, ServerResponse } from "node:http";

const GITHUB_USER = "Sanjai-Quest";
const LEETCODE_USER = "Sanjai_Quest";
const TIMEOUT_MS = 8000;

export interface Day {
  date: string; // YYYY-MM-DD (UTC)
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface GithubActivity {
  user: string;
  total: number;
  days: Day[];
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
}

export interface LeetcodeActivity {
  user: string;
  solved: { all: number; easy: number; medium: number; hard: number };
  totals: { all: number; easy: number; medium: number; hard: number };
  ranking: number | null;
  submissions: number;
  activeDays: number;
  maxStreak: number;
  currentStreak: number;
  days: Day[];
  recent: { title: string; slug: string; timestamp: number }[];
}

export interface ActivityPayload {
  github: GithubActivity | null;
  leetcode: LeetcodeActivity | null;
  errors: string[];
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${new URL(url).host} responded ${res.status}`);
  return (await res.json()) as T;
}

/** Streaks over a chronological day list; "current" may end today or yesterday. */
function streaks(days: Day[]) {
  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  let current = 0;
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--; // today may not have activity yet
  for (; i >= 0 && days[i].count > 0; i--) current++;
  return { current, longest };
}

/** Last 365 days (UTC) ending today, as empty buckets. */
function lastYear(): Day[] {
  const out: Day[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let i = 364; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    out.push({ date: isoDay(d), count: 0, level: 0 });
  }
  return out;
}

/** Quartile levels for sources that only give counts. */
function levelize(days: Day[]): Day[] {
  const counts = days.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b);
  if (!counts.length) return days;
  const q = (p: number) => counts[Math.min(counts.length - 1, Math.floor(p * counts.length))];
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  return days.map((d) => ({
    ...d,
    level: d.count === 0 ? 0 : d.count <= q1 ? 1 : d.count <= q2 ? 2 : d.count <= q3 ? 3 : 4,
  }));
}

/* -------------------------------------------------------------------------- */
/* GitHub                                                                      */
/* -------------------------------------------------------------------------- */

async function githubFromContributionsPage(): Promise<Day[]> {
  const res = await fetch(`https://github.com/users/${GITHUB_USER}/contributions`, {
    headers: { "user-agent": "portfolio-activity/1.0", accept: "text/html" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`github.com responded ${res.status}`);
  const html = await res.text();
  const counts = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = /^(\d+) contribution/.exec(m[2].trim());
    counts.set(m[1], n ? Number(n[1]) : 0);
  }
  const days: Day[] = [];
  for (const m of html.matchAll(/<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g)) {
    const tag = m[0];
    const id = /id="([^"]+)"/.exec(tag)?.[1] ?? "";
    const level = Number(/data-level="(\d)"/.exec(tag)?.[1] ?? 0) as Day["level"];
    days.push({ date: m[1], count: counts.get(id) ?? (level > 0 ? 1 : 0), level });
  }
  if (!days.length) throw new Error("github.com contributions page had no days");
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

async function githubFromPublicApi(): Promise<Day[]> {
  const data = await fetchJson<{ contributions: Day[] }>(`https://github-contributions-api.jogruber.de/v4/${GITHUB_USER}?y=last`);
  return data.contributions;
}

async function getGithub(): Promise<GithubActivity> {
  let days: Day[];
  try {
    days = await githubFromContributionsPage();
  } catch {
    days = await githubFromPublicApi();
  }
  const today = isoDay(new Date());
  days = days.filter((d) => d.date <= today).slice(-371);
  const { current, longest } = streaks(days);
  return {
    user: GITHUB_USER,
    total: days.slice(-365).reduce((a, d) => a + d.count, 0),
    days,
    currentStreak: current,
    longestStreak: longest,
    activeDays: days.filter((d) => d.count > 0).length,
  };
}

/* -------------------------------------------------------------------------- */
/* LeetCode                                                                    */
/* -------------------------------------------------------------------------- */

const LEETCODE_QUERY = `
query portfolio($u: String!) {
  allQuestionsCount { difficulty count }
  matchedUser(username: $u) {
    profile { ranking }
    submitStatsGlobal { acSubmissionNum { difficulty count } }
    userCalendar { streak totalActiveDays submissionCalendar }
  }
  recentAcSubmissionList(username: $u, limit: 3) { title titleSlug timestamp }
}`;

interface LeetcodeResponse {
  data?: {
    allQuestionsCount: { difficulty: string; count: number }[];
    matchedUser: {
      profile: { ranking: number | null };
      submitStatsGlobal: { acSubmissionNum: { difficulty: string; count: number }[] };
      userCalendar: { streak: number; totalActiveDays: number; submissionCalendar: string };
    } | null;
    recentAcSubmissionList: { title: string; titleSlug: string; timestamp: string }[] | null;
  };
  errors?: { message: string }[];
}

async function getLeetcode(): Promise<LeetcodeActivity> {
  const json = await fetchJson<LeetcodeResponse>("https://leetcode.com/graphql", {
    method: "POST",
    headers: { "content-type": "application/json", referer: "https://leetcode.com", "user-agent": "portfolio-activity/1.0" },
    body: JSON.stringify({ query: LEETCODE_QUERY, variables: { u: LEETCODE_USER } }),
  });
  const u = json.data?.matchedUser;
  if (!u) throw new Error(json.errors?.[0]?.message ?? "LeetCode user not found");

  const pick = (list: { difficulty: string; count: number }[]) => {
    const get = (k: string) => list.find((x) => x.difficulty === k)?.count ?? 0;
    return { all: get("All"), easy: get("Easy"), medium: get("Medium"), hard: get("Hard") };
  };

  const calendar = JSON.parse(u.userCalendar.submissionCalendar || "{}") as Record<string, number>;
  const byDay = new Map<string, number>();
  for (const [ts, n] of Object.entries(calendar)) {
    const day = isoDay(new Date(Number(ts) * 1000));
    byDay.set(day, (byDay.get(day) ?? 0) + n);
  }
  const days = levelize(lastYear().map((d) => ({ ...d, count: byDay.get(d.date) ?? 0 })));
  const { current } = streaks(days);

  return {
    user: LEETCODE_USER,
    solved: pick(u.submitStatsGlobal.acSubmissionNum),
    totals: pick(json.data!.allQuestionsCount),
    ranking: u.profile.ranking ?? null,
    submissions: days.reduce((a, d) => a + d.count, 0),
    activeDays: u.userCalendar.totalActiveDays,
    maxStreak: u.userCalendar.streak,
    currentStreak: current,
    days,
    recent: (json.data!.recentAcSubmissionList ?? []).map((r) => ({ title: r.title, slug: r.titleSlug, timestamp: Number(r.timestamp) })),
  };
}

/* -------------------------------------------------------------------------- */
/* Handler                                                                     */
/* -------------------------------------------------------------------------- */

let memo: { at: number; payload: ActivityPayload } | null = null;

export async function getActivity(): Promise<ActivityPayload> {
  if (memo && Date.now() - memo.at < 10 * 60 * 1000) return memo.payload;
  const [gh, lc] = await Promise.allSettled([getGithub(), getLeetcode()]);
  const errors: string[] = [];
  if (gh.status === "rejected") errors.push(`github: ${String(gh.reason?.message ?? gh.reason)}`);
  if (lc.status === "rejected") errors.push(`leetcode: ${String(lc.reason?.message ?? lc.reason)}`);
  const payload: ActivityPayload = {
    github: gh.status === "fulfilled" ? gh.value : null,
    leetcode: lc.status === "fulfilled" ? lc.value : null,
    errors,
    updatedAt: new Date().toISOString(),
  };
  if (payload.github && payload.leetcode) memo = { at: Date.now(), payload };
  return payload;
}

export default async function handler(_req: IncomingMessage, res: ServerResponse) {
  try {
    const payload = await getActivity();
    const ok = payload.github || payload.leetcode;
    res.statusCode = ok ? 200 : 502;
    res.setHeader("content-type", "application/json; charset=utf-8");
    // Edge-cache good responses; retry failures soon.
    res.setHeader("cache-control", ok ? "public, s-maxage=1800, stale-while-revalidate=86400" : "public, s-maxage=60");
    res.end(JSON.stringify(payload));
  } catch (e) {
    res.statusCode = 500;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ github: null, leetcode: null, errors: [String(e)], updatedAt: new Date().toISOString() }));
  }
}
