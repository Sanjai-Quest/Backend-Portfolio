/**
 * A small, real constraint-satisfaction solver (chronological backtracking)
 * used by the PlanWizz demo. It records every step so the UI can replay it.
 */

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
export const SLOTS = ["09:00", "11:00", "14:00", "16:00"] as const;

/** [day index, slot index] */
export type Meeting = readonly [number, number];

export interface Section {
  id: string;
  meetings: readonly Meeting[];
}

export interface Course {
  code: string;
  name: string;
  sections: readonly Section[];
}

/** Sample enrollment data, the shape PlanWizz extracts from the PDFs. */
export const COURSES: readonly Course[] = [
  {
    code: "CS301",
    name: "Data Structures",
    sections: [
      { id: "A", meetings: [[1, 1], [0, 2]] },
      { id: "B", meetings: [[2, 3], [3, 0]] },
    ],
  },
  {
    code: "CS302",
    name: "Operating Systems",
    sections: [
      { id: "A", meetings: [[3, 3], [2, 2]] },
      { id: "B", meetings: [[4, 3], [0, 0]] },
      { id: "C", meetings: [[2, 1], [3, 2]] },
    ],
  },
  {
    code: "CS303",
    name: "DBMS",
    sections: [
      { id: "A", meetings: [[3, 1], [1, 3]] },
      { id: "B", meetings: [[1, 0], [4, 2]] },
    ],
  },
  {
    code: "CS304",
    name: "Computer Networks",
    sections: [
      { id: "A", meetings: [[2, 3], [1, 3]] },
      { id: "B", meetings: [[1, 2], [2, 0]] },
      { id: "C", meetings: [[4, 1], [0, 1]] },
    ],
  },
  {
    code: "CS305",
    name: "Machine Learning",
    sections: [
      { id: "A", meetings: [[2, 2], [3, 3]] },
      { id: "B", meetings: [[3, 1], [4, 1]] },
    ],
  },
];

export interface Constraints {
  noFriday: boolean;
  noEarly: boolean;
}

export type Step =
  | { kind: "prune"; course: number; section: number; reason: string }
  | { kind: "try"; course: number; section: number }
  | { kind: "conflict"; course: number; section: number; with: number; at: Meeting }
  | { kind: "assign"; course: number; section: number }
  | { kind: "backtrack"; course: number }
  | { kind: "solved"; assignment: number[] }
  | { kind: "unsat" };

const violates = (s: Section, c: Constraints): string | null => {
  if (c.noFriday && s.meetings.some(([d]) => d === 4)) return "meets on Friday";
  if (c.noEarly && s.meetings.some(([, t]) => t === 0)) return "meets at 09:00";
  return null;
};

export function solve(courses: readonly Course[], constraints: Constraints): Step[] {
  const steps: Step[] = [];

  // Node consistency: drop sections that break a hard constraint up-front.
  const domains = courses.map((course, ci) =>
    course.sections
      .map((s, si) => {
        const reason = violates(s, constraints);
        if (reason) steps.push({ kind: "prune", course: ci, section: si, reason });
        return reason ? -1 : si;
      })
      .filter((si) => si >= 0),
  );

  const assignment: number[] = [];

  const clash = (ci: number, si: number): { with: number; at: Meeting } | null => {
    for (let other = 0; other < assignment.length; other++) {
      const mine = courses[ci].sections[si].meetings;
      const theirs = courses[other].sections[assignment[other]].meetings;
      for (const m of mine) {
        if (theirs.some((t) => t[0] === m[0] && t[1] === m[1])) return { with: other, at: m };
      }
    }
    return null;
  };

  const backtrack = (ci: number): boolean => {
    if (ci === courses.length) return true;
    for (const si of domains[ci]) {
      steps.push({ kind: "try", course: ci, section: si });
      const c = clash(ci, si);
      if (c) {
        steps.push({ kind: "conflict", course: ci, section: si, with: c.with, at: c.at });
        continue;
      }
      assignment.push(si);
      steps.push({ kind: "assign", course: ci, section: si });
      if (backtrack(ci + 1)) return true;
      assignment.pop();
    }
    steps.push({ kind: "backtrack", course: ci });
    return false;
  };

  if (backtrack(0)) steps.push({ kind: "solved", assignment: [...assignment] });
  else steps.push({ kind: "unsat" });
  return steps;
}
