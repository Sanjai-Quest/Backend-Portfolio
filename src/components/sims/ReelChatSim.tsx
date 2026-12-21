import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Play, RotateCcw, X } from "lucide-react";
import { Button } from "../ui/primitives";
import { LogStream, Segmented, SimFrame, StatGrid } from "../lab/kit";
import { useSim } from "../lab/useSim";

/**
 * Reel Agent, replayed in a Telegram-style chat. The message formats, button
 * labels and setup questions are copied from the bot's code (worker.result_text,
 * bot.ask_setup, study.day_message, study.setup_questions). The reel and the PDF
 * are made-up samples; the company list is the real liquidslr repo (470 folders;
 * Zoho, all time: 140 questions, 47 easy / 79 medium / 14 hard) and its top three.
 */

type Scenario = "reel" | "pdf" | "repo";

interface Btn {
  label: string;
  /** What pressing it does once the run has finished. */
  act?: string;
}
interface Msg {
  id: number;
  from: "me" | "bot";
  text: string;
  buttons?: Btn[][];
  pressed?: string;
  file?: boolean;
}
interface Step {
  label: string;
  sub: string;
}
interface CheckRow {
  claim: string;
  verdict: string;
  ok: boolean;
}

const DAY = 86_400_000;
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const short = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const weekday = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

/** The next date (from tomorrow) that falls on one of `days` (0 = Sunday). */
function next(days: number[]) {
  const d = new Date(Date.now() + DAY);
  while (!days.includes(d.getDay())) d.setTime(d.getTime() + DAY);
  return d;
}

const STEPS: Record<Scenario, Step[]> = {
  reel: [
    { label: "Download", sub: "yt-dlp · spare account cookies" },
    { label: "Text on screen", sub: "ffmpeg frames → RapidOCR" },
    { label: "Audio", sub: "Whisper on Groq" },
    { label: "Notes", sub: "gpt-oss-120b on Groq" },
    { label: "Code checks", sub: "deadline · links · items · code" },
    { label: "Plan", sub: "deadline → urgency → oldest" },
  ],
  pdf: [
    { label: "Reel notes", sub: "spots “comment SHEET”" },
    { label: "Read the PDF", sub: "pypdf, up to ~25 pages" },
    { label: "Attach", sub: "to the reel that asked for it" },
    { label: "Set up", sub: "how many · order · days" },
    { label: "Daily set", sub: "✅ solved · ⏭ tomorrow · 🤔 hint" },
  ],
  repo: [
    { label: "Open the repo", sub: "GitHub tree: 470 folders" },
    { label: "Pick a company", sub: "popular names first" },
    { label: "Pick a period", sub: "one CSV per period" },
    { label: "Set up", sub: "most asked first" },
    { label: "Daily set", sub: "links from the CSV only" },
  ],
};

const HINTS: Record<string, string> = {
  "Two Sum":
    "🤔 Two Sum\n\nApproach: one pass with a hash map from value to index.\nKey idea: for each number, the partner you need is target − number; check whether you've already seen it.\nWatch out: look the partner up before storing the current number, so it never pairs with itself.",
  "Contains Duplicate":
    "🤔 Contains Duplicate\n\nApproach: walk the array once and keep a set of what you've seen.\nKey idea: a number already in the set is a duplicate, so you can stop early.\nWatch out: sorting also works, but it costs O(n log n) and changes the input.",
  "Valid Anagram":
    "🤔 Valid Anagram\n\nApproach: count each letter in the first string, then subtract for the second.\nKey idea: anagrams have identical letter counts, so every count must end at zero.\nWatch out: strings of different lengths can't be anagrams; check that first.",
  "Sort Even and Odd Indices Independently":
    "🤔 Sort Even and Odd Indices Independently\n\nApproach: pull out the values at even indices and at odd indices into two lists, sort them, then write them back alternately.\nKey idea: the two groups never mix; even ones go ascending, odd ones descending.\nWatch out: an odd-length array has one more even index than odd.",
  "Find Winner on a Tic Tac Toe Game":
    "🤔 Find Winner on a Tic Tac Toe Game\n\nApproach: replay the moves on a 3×3 grid, then check every row, column and both diagonals.\nKey idea: give A +1 and B −1 and keep a sum per line; ±3 means a win.\nWatch out: with no winner, it's \"Draw\" only after all 9 moves, otherwise \"Pending\".",
};

const LIST: Record<"pdf" | "repo", { name: string; tag: string; link?: string }[]> = {
  pdf: [
    { name: "Two Sum", tag: "Arrays · Easy" },
    { name: "Contains Duplicate", tag: "Arrays · Easy" },
    { name: "Valid Anagram", tag: "Arrays · Easy" },
  ],
  repo: [
    { name: "Sort Even and Odd Indices Independently", tag: "Array · Easy", link: "https://leetcode.com/problems/sort-even-and-odd-indices-independently" },
    { name: "Find Winner on a Tic Tac Toe Game", tag: "Array · Easy", link: "https://leetcode.com/problems/find-winner-on-a-tic-tac-toe-game" },
  ],
};

const progressText = (step: number, bar: string, secs: number) => {
  const names = ["Reading the text on screen", "Listening to the audio", "Writing your notes"];
  const notes = ["9 frames", "38 s of audio", ""];
  return [
    `⏳ Working on the reel  ·  0:${pad(secs)}`,
    ...names.map((n, i) =>
      i < step ? `✅ ${i + 1}. ${n}${notes[i] ? ` (${notes[i]})` : ""}` : i === step ? `🔄 ${i + 1}. ${n}${bar ? `  ${bar}` : ""}` : `▫️ ${i + 1}. ${n}`,
    ),
  ].join("\n");
};

const dayText = (title: string, total: number, solved: number, items: { name: string; tag: string; link?: string }[]) =>
  [
    `📚 Day 1 · ${title} (${solved}/${total})`,
    ...items.map((it, k) => `\n${k + 1}. ${it.name}  (${it.tag})${it.link ? `\n   ${it.link}` : ""}`),
    "\n✅ solved · ⏭ tomorrow · 🤔 a hint (not the answer)",
  ].join("\n");

const dayButtons = (items: { name: string }[]): Btn[][] =>
  items.map((it, k) => [
    { label: `✅ ${k + 1}`, act: `solve:${it.name}` },
    { label: `⏭ ${k + 1}`, act: `later:${it.name}` },
    { label: `🤔 Stuck ${k + 1}`, act: `hint:${it.name}` },
  ]);

export const ReelChatSim: React.FC = () => {
  const { busy, logs, setLogs, log, sleep, run } = useSim();
  const [scenario, setScenario] = useState<Scenario>("reel");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [step, setStep] = useState(-1);
  const [checks, setChecks] = useState<CheckRow[]>([]);
  const [finished, setFinished] = useState(false);
  const [solved, setSolved] = useState(0);
  const chatRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);

  const dates = useMemo(() => {
    const deadline = new Date(Date.now() + 7 * DAY);
    return { deadline, slot: next([0, 6]), weekdaySlot: next([1, 2, 3, 4, 5]) };
  }, []);

  // Keep the chat scrolled to the newest message (the chat box only, never the page).
  useEffect(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  const say = (from: Msg["from"], text: string, extra: Partial<Msg> = {}) => {
    const id = ++idRef.current;
    setMsgs((m) => [...m, { id, from, text, ...extra }]);
    return id;
  };
  const edit = (id: number, patch: Partial<Msg>) => setMsgs((m) => m.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const reset = (s: Scenario = scenario) => {
    setScenario(s);
    setMsgs([]);
    setStep(-1);
    setChecks([]);
    setFinished(false);
    setSolved(0);
    setLogs([]);
  };

  /** A scripted button press: highlight the choice, then carry on. */
  const press = async (id: number, label: string) => {
    await sleep(650);
    edit(id, { pressed: label });
    await sleep(350);
  };

  const playReel = async () => {
    const d = dates.deadline;
    const source = `registrations close on ${short(d)}`;
    say("me", "instagram.com/reel/C7xAgentJam…");
    log("INFO", "bot     link from owner → appended to inbox.jsonl");
    await sleep(500);
    setStep(0);
    log("INFO", "worker  picked up the reel (main loop, every 5 s)");
    log("INFO", "worker  yt-dlp: 31 s video, 12.4 MB");
    const p = say("bot", progressText(0, "", 1));
    await sleep(700);
    setStep(1);
    for (let f = 3; f <= 9; f += 3) {
      edit(p, { text: progressText(0, `${"▓".repeat(Math.round((8 * f) / 9))}${"░".repeat(8 - Math.round((8 * f) / 9))} ${f}/9`, 1) });
      await sleep(260);
    }
    log("INFO", "ocr     RapidOCR on 9 frames → 118 words on screen");
    setStep(2);
    edit(p, { text: progressText(1, "", 2) });
    await sleep(650);
    log("INFO", "asr     Whisper on Groq → 38 s transcribed");
    setStep(3);
    edit(p, { text: progressText(2, "", 3) });
    await sleep(800);
    log("INFO", "llm     openai/gpt-oss-120b on Groq → notes JSON (2.6 s)");
    setStep(4);
    const found: CheckRow[] = [
      { claim: `Deadline ${iso(d)}, source “${source}”`, verdict: "those exact words are in the reel: kept", ok: true },
      { claim: "Link agentjam.example", verdict: "written on screen: kept", ok: true },
      { claim: "Link agentjam-official.example", verdict: "not in the reel: shown as [unverified link]", ok: false },
      { claim: "Items LangGraph, CrewAI, Vercel AI SDK", verdict: "names match the reel: kept", ok: true },
      { claim: "Item AutoGen Studio", verdict: "0 of 2 words in the reel (needs 60%): dropped", ok: false },
      { claim: "Urgency", verdict: "7 days to the deadline → MED, worked out, not guessed", ok: true },
    ];
    for (const c of found) {
      setChecks((cs) => [...cs, c]);
      log(c.ok ? "OK" : "WARN", `check   ${c.claim} → ${c.verdict}`);
      await sleep(330);
    }
    setStep(5);
    log("OK", `plan    deadline first → ${weekday(dates.slot)}, 5:00 pm (free slot)`);
    await sleep(400);
    edit(p, {
      text: [
        "[MED] AgentJam: online AI agents hackathon | hackathon or event",
        "💡 A 48-hour online hackathon for AI agent projects; teams of up to 4, free to enter.",
        "Do: Read the rules and shortlist two project ideas (~20 min)",
        `Deadline: ${iso(d)}  ("${source}")`,
        "Inside: lesson · 3 items · 4 steps · draft for you · quiz",
        `📅 Planned: ${weekday(dates.slot)}, 5:00 pm`,
        "⏱ 3 s (Groq)",
      ].join("\n"),
      buttons: [
        [{ label: "📖 Full notes", act: "notes" }],
        [
          { label: "✅ Done", act: "done" },
          { label: "⏭ Later", act: "later" },
          { label: "🗑 Skip", act: "skip" },
        ],
        [
          { label: "👍 Right kind", act: "ok" },
          { label: "👎 Wrong kind", act: "bad" },
        ],
      ],
    });
    log("OK", "bot     result card sent; reminder set for the start of that slot");
  };

  const setup = async (perDay: string, order: string, days: string, ordered: string[]) => {
    const q1 = say("bot", "How do you want to use it? How many questions a day?", {
      buttons: [[{ label: "1" }, { label: "2" }, { label: "3" }, { label: "5" }], [{ label: "Not now" }]],
    });
    await press(q1, perDay);
    const q2 = say("bot", "In which order?", { buttons: ordered.map((o) => [{ label: o }]) });
    await press(q2, order);
    const q3 = say("bot", "Which days?", { buttons: [[{ label: "Every day" }], [{ label: "Weekdays" }], [{ label: "Only my free slots" }]] });
    await press(q3, days);
    log("INFO", `study   answers: ${perDay} a day · ${order} · ${days.toLowerCase()}`);
  };

  const playPdf = async () => {
    setStep(0);
    say("me", "instagram.com/reel/C8dsaSheet…");
    log("INFO", "worker  notes for the reel; caption says “comment SHEET for the PDF”");
    await sleep(900);
    say(
      "bot",
      [
        "[LOW] 150 DSA questions sheet | course or resource",
        "💡 A creator's sheet of 150 interview questions, grouped by pattern, sent as a PDF.",
        "Do: Comment on the reel and get the sheet (~2 min)",
        '🔑 Comment "SHEET" on the reel to get it, then paste or send me what they DM you (PDF, GitHub or any link)',
        `📅 Planned: ${weekday(dates.weekdaySlot)}, 8:30 pm`,
        "⏱ 2 s (Groq)",
      ].join("\n"),
      { buttons: [[{ label: "💬 Open reel to comment" }], [{ label: "✅ Done" }, { label: "⏭ Later" }, { label: "🗑 Skip" }]] },
    );
    log("OK", "actions comment keyword detected → “Open reel to comment” button");
    await sleep(1200);
    setStep(1);
    say("me", "📄 dsa-sheet.pdf · 1.8 MB", { file: true });
    log("INFO", "bot     PDF from owner (under Telegram's 20 MB bot limit)");
    const r = say("bot", "📄 Reading it... (a long list can take a minute)");
    await sleep(900);
    log("INFO", "study   pypdf → 11 pages of text → 150 items in 14 patterns");
    edit(r, { text: "📄 DSA sheet: 150 questions in 14 patterns, from arrays and two pointers to graphs and DP. Every link is taken from the PDF itself." });
    setStep(2);
    await sleep(500);
    say("bot", "🔗 Attached to the reel: 150 DSA questions sheet. It's in that reel's 📖 Full notes now.");
    log("OK", "study   attached to the one reel still waiting for a resource");
    await sleep(500);
    setStep(3);
    await setup("3", "Topic by topic", "Every day", ["As listed", "Topic by topic", "Easy → Hard", "Mixed, like real interviews"]);
    say("bot", "📚 Plan ready: DSA sheet\n150 items, 3 a day, every day, sent at the start of your free time.\nTick them off with ✅, or 🤔 for a hint. All plans: /study\n\nHere's today's:");
    await sleep(500);
    setStep(4);
    say("bot", dayText("DSA sheet", 150, 0, LIST.pdf), { buttons: dayButtons(LIST.pdf) });
    log("OK", "study   day 1 sent: 3 questions; stuck gives a hint, never the answer");
  };

  const playRepo = async () => {
    setStep(0);
    say("me", "github.com/liquidslr/leetcode-company-wise-problems");
    const m = say("bot", "📂 Looking inside the repo...");
    await sleep(900);
    log("INFO", "study   GitHub tree: 470 company folders, 5 CSVs each");
    setStep(1);
    edit(m, {
      text: "📂 liquidslr/leetcode-company-wise-problems: 470 folders of interview questions (one per company), with how often each question is asked.\n\nWhich company are you preparing for?",
      buttons: [
        [{ label: "Google" }, { label: "Amazon" }],
        [{ label: "Microsoft" }, { label: "Meta" }],
        [{ label: "Apple" }, { label: "Zoho" }],
        [{ label: "tcs" }, { label: "Infosys" }],
        [{ label: "✍️ Type a company" }],
      ],
    });
    await press(m, "Zoho");
    setStep(2);
    const p = say("bot", "Zoho: which time period?", {
      buttons: [[{ label: "Thirty Days" }], [{ label: "Three Months" }], [{ label: "Six Months" }], [{ label: "More Than Six Months" }], [{ label: "All" }]],
    });
    await press(p, "All");
    log("INFO", "study   Zoho/5. All.csv → 140 questions (47 easy, 79 medium, 14 hard)");
    say("bot", "📄 Zoho · All: 140 questions (47 easy, 79 medium, 14 hard), ranked by how often they're asked.");
    await sleep(500);
    setStep(3);
    await setup("2", "Most asked first", "Weekdays", ["Most asked first", "Topic by topic", "Easy → Hard", "Mixed, like real interviews"]);
    say("bot", "📚 Plan ready: Zoho · All\n140 items, 2 a day, on weekdays, sent at the start of your free time.\nTick them off with ✅, or 🤔 for a hint. All plans: /study\n\nHere's today's:");
    await sleep(500);
    setStep(4);
    say("bot", dayText("Zoho · All", 140, 0, LIST.repo), { buttons: dayButtons(LIST.repo) });
    log("OK", "study   day 1 sent: the two most-asked Zoho questions, links straight from the CSV");
  };

  const start = () =>
    run(async () => {
      reset(scenario);
      await sleep(150);
      if (scenario === "reel") await playReel();
      else if (scenario === "pdf") await playPdf();
      else await playRepo();
      setFinished(true);
      log("INFO", "sim     done; the buttons in the chat work now");
    });

  /** Buttons stay live after the run, like the real bot. */
  const onButton = (msg: Msg, b: Btn) => {
    if (busy || !finished || !b.act) return;
    const [verb, name] = b.act.split(/:(.*)/s);
    if (verb === "notes") {
      say(
        "bot",
        "📖 AgentJam: online AI agents hackathon\n\nThe idea: build an AI agent in 48 hours, online, in a team of up to 4.\n\nFrom the reel:\n• Tools shown: LangGraph, CrewAI, Vercel AI SDK\n• Site: agentjam.example\n• Steps: register, form a team, pick a track, submit a demo video\n\nWhy it works (extra context, not from the reel): judges reward a working demo over slides.\n\nFor you: a good fit for your backend focus; pitch an agent with a real API behind it.\n\nDone for you: a registration kit (bio, why you want to join, 3 idea pitches).",
      );
    } else if (verb === "done") say("bot", "✅ Marked done. Nice.");
    else if (verb === "later" && name) say("bot", `⏭ ${name} moves to tomorrow.`);
    else if (verb === "later") say("bot", "⏭ Moved to your next free slot.");
    else if (verb === "skip") say("bot", "🗑 Skipped. It stays in your library.");
    else if (verb === "ok" || verb === "bad") say("bot", verb === "ok" ? "👍 Thanks, noted. /stats shows how often the kind is right." : "👎 Noted. Pick the right kind and it's saved for the accuracy report.");
    else if (verb === "hint") say("bot", HINTS[name] ?? `🤔 ${name}`);
    else if (verb === "solve") {
      const list = scenario === "repo" ? LIST.repo : LIST.pdf;
      const total = scenario === "repo" ? 140 : 150;
      const title = scenario === "repo" ? "Zoho · All" : "DSA sheet";
      const n = Math.min(list.length, solved + 1);
      setSolved(n);
      edit(msg.id, { text: dayText(title, total, n, list) });
      say("bot", `✅ ${name}: solved.${n === list.length ? " That's today done. 🔥 Streak started." : ""}`);
    }
    log("INFO", `bot     button: ${b.label}`);
  };

  const steps = STEPS[scenario];
  const stats =
    scenario === "reel"
      ? [
          { label: "Notes engine", value: "Groq" },
          { label: "Checks passed", value: checks.length ? `${checks.filter((c) => c.ok).length}/${checks.length}` : "–", tone: "text-ok" },
          { label: "Urgency", value: step >= 4 ? "MED" : "–", tone: "text-warn" },
          { label: "Planned", value: step >= 5 ? weekday(dates.slot) : "–" },
        ]
      : scenario === "pdf"
        ? [
            { label: "Items read", value: step >= 1 ? "150" : "–" },
            { label: "Pace", value: step >= 4 ? "3 a day" : "–" },
            { label: "Solved today", value: `${solved}/3`, tone: "text-ok" },
            { label: "Hints", value: "never answers" },
          ]
        : [
            { label: "Company folders", value: "470" },
            { label: "Zoho, all time", value: step >= 2 ? "140" : "–" },
            { label: "Easy · Med · Hard", value: step >= 2 ? "47 · 79 · 14" : "–" },
            { label: "Solved today", value: `${solved}/2`, tone: "text-ok" },
          ];

  return (
    <SimFrame
      controls={
        <>
          <Button variant="primary" icon={Play} onClick={start} disabled={busy}>
            {busy ? "Running…" : msgs.length ? "Run again" : "Run"}
          </Button>
          <Button icon={RotateCcw} onClick={() => reset()} disabled={busy}>
            Reset
          </Button>
          <Segmented<Scenario>
            label="Scenario"
            value={scenario}
            onChange={(s) => reset(s)}
            disabled={busy}
            options={[
              { value: "reel", label: "Share a reel" },
              { value: "pdf", label: "Comment for a PDF" },
              { value: "repo", label: "Company-wise LeetCode" },
            ]}
          />
        </>
      }
      stage={
        <div className="grid min-w-[620px] gap-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          {/* Telegram-style chat */}
          <div className="overflow-hidden rounded-2xl border border-line bg-[#0e1621]">
            <div className="flex items-center gap-3 border-b border-white/5 bg-[#17212b] px-4 py-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#2b5278] font-mono text-[11px] font-bold text-white" aria-hidden="true">
                RA
              </span>
              <span>
                <span className="block text-[13.5px] font-semibold text-white">Reel Agent</span>
                <span className="block font-mono text-[10.5px] text-[#6d8ca8]">bot · private to its owner</span>
              </span>
            </div>
            <div ref={chatRef} className="h-[420px] space-y-2.5 overflow-y-auto px-3 py-3" aria-live="polite" aria-label="Chat with the bot">
              {msgs.length === 0 && (
                <p className="mt-36 text-center font-mono text-[12px] text-[#6d8ca8]">Press Run to send the bot a {scenario === "repo" ? "GitHub link" : "reel"}.</p>
              )}
              {msgs.map((m) => (
                <div key={m.id} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
                  <div className="max-w-[88%]">
                    <div
                      className={`whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-[12.5px] leading-[1.45] text-[#e9eef3] ${
                        m.from === "me" ? "rounded-br-md bg-[#2b5278]" : "rounded-bl-md bg-[#182533]"
                      } ${m.file ? "font-mono" : ""}`}
                    >
                      {m.text}
                    </div>
                    {m.buttons && (
                      <div className="mt-1 space-y-1">
                        {m.buttons.map((row, ri) => (
                          <div key={ri} className="flex gap-1">
                            {row.map((b) => {
                              const live = finished && !!b.act;
                              const chosen = m.pressed === b.label;
                              return (
                                <button
                                  key={b.label}
                                  type="button"
                                  onClick={() => onButton(m, b)}
                                  disabled={!live}
                                  className={`min-h-8 flex-1 truncate rounded-lg px-2 text-[11.5px] transition-colors ${
                                    chosen
                                      ? "bg-[#3d6a99] text-white ring-1 ring-[#8fbfe8]"
                                      : live
                                        ? "bg-[#22303f] text-[#cfe0f1] hover:bg-[#2c3e52]"
                                        : "bg-[#1c2733] text-[#8ea6bd]"
                                  }`}
                                >
                                  {b.label}
                                </button>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Behind the scenes */}
          <div className="flex flex-col gap-3">
            <div className="rounded-2xl border border-line bg-bg/60 p-4">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-3">Behind the scenes</p>
              <ol className="mt-3 space-y-2">
                {steps.map((s, i) => (
                  <li key={s.label} className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border font-mono text-[10px] ${
                        i < step || (i === step && finished)
                          ? "border-ok/50 bg-ok/15 text-ok"
                          : i === step
                            ? "border-accent bg-accent/15 text-accent"
                            : "border-line-strong text-ink-3"
                      }`}
                      aria-hidden="true"
                    >
                      {i < step || (i === step && finished) ? <Check size={11} /> : i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-[13px] ${i <= step ? "text-ink" : "text-ink-3"}`}>{s.label}</span>
                      <span className="block font-mono text-[10.5px] text-ink-3">{s.sub}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            {scenario === "reel" && (
              <div className="rounded-2xl border border-line bg-bg/60 p-4">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-3">Code checks on the model's answer</p>
                {checks.length === 0 ? (
                  <p className="mt-3 text-[12.5px] leading-relaxed text-ink-3">
                    Every deadline, link, item and line of code the model returns is checked against the reel's own text before you see it.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {checks.map((c) => (
                      <li key={c.claim} className="flex gap-2 text-[12px] leading-snug">
                        {c.ok ? <Check size={14} className="mt-0.5 shrink-0 text-ok" aria-label="kept" /> : <X size={14} className="mt-0.5 shrink-0 text-err" aria-label="removed" />}
                        <span>
                          <span className="text-ink">{c.claim}</span>
                          <span className="block text-ink-3">{c.verdict}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      }
      stats={<StatGrid items={stats} />}
      logs={<LogStream logs={logs} empty="Press Run. The bot and worker log here." />}
      note="A replay in your browser. Messages, buttons and setup questions follow the bot's code; the reel, the PDF and the AgentJam site are made-up samples. The company list and the Zoho numbers are real (liquidslr/leetcode-company-wise-problems)."
    />
  );
};
