import { useEffect, useState } from "react";

/** Shape returned by /api/activity (see api/activity.ts). */
export interface Day {
  date: string;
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

export type ActivityState =
  | { status: "loading" }
  | { status: "ready"; data: ActivityPayload }
  | { status: "error" };

/** One request per page load, shared by every component that asks. */
let pending: Promise<ActivityPayload> | null = null;

function load(): Promise<ActivityPayload> {
  pending ??= fetch("/api/activity", { headers: { accept: "application/json" } })
    .then((r) => {
      if (!r.ok && r.status !== 502) throw new Error(String(r.status));
      return r.json() as Promise<ActivityPayload>;
    })
    .catch((e) => {
      pending = null; // allow a retry on the next mount
      throw e;
    });
  return pending;
}

/** Starts fetching once `enabled` turns true (e.g. when the section nears the viewport). */
export function useActivity(enabled = true): ActivityState {
  const [state, setState] = useState<ActivityState>({ status: "loading" });
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    load().then(
      (data) => alive && setState(data.github || data.leetcode ? { status: "ready", data } : { status: "error" }),
      () => alive && setState({ status: "error" }),
    );
    return () => {
      alive = false;
    };
  }, [enabled]);
  return state;
}
