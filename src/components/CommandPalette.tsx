import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Code2, Copy, FileDown, FolderGit2, Search, CornerDownLeft } from "lucide-react";
import { experience, profile, projects, routes } from "../data/content";
import { GithubIcon, LinkedinIcon, MethodBadge } from "./ui/primitives";

interface Command {
  id: string;
  group: string;
  label: string;
  hint: string;
  method?: string;
  icon?: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const commands: Command[] = useMemo(
    () => [
      ...routes.map((r) => ({
        id: `route-${r.path}`,
        group: "Routes",
        label: r.label,
        hint: `${r.path} → ${r.service}`,
        method: r.method,
        run: () => navigate(r.path),
      })),
      {
        id: "project-rebound",
        group: "Projects",
        label: "REBOUND",
        hint: "F1 post-pit-stop pace prediction",
        icon: <FolderGit2 size={15} aria-hidden="true" />,
        run: () => navigate("/projects/rebound"),
      },
      ...projects.map((p) => ({
        id: `project-${p.id}`,
        group: "Projects",
        label: p.title,
        hint: p.kicker,
        icon: <FolderGit2 size={15} aria-hidden="true" />,
        run: () => navigate(`/projects#${p.id}`),
      })),
      {
        id: "sim-rebound",
        group: "Simulations",
        label: "Run REBOUND · pit wall model",
        hint: "/projects/rebound#pit-wall",
        method: "SIM",
        run: () => navigate("/projects/rebound#pit-wall"),
      },
      ...projects
        .filter((p) => p.sim)
        .map((p) => ({
          id: `sim-${p.id}`,
          group: "Simulations",
          label: `Run ${p.title} · ${p.sim}`,
          hint: `/projects?run=${p.id}`,
          method: "SIM",
          run: () => navigate(`/projects?run=${p.id}#${p.id}`),
        })),
      {
        id: "resume",
        group: "Actions",
        label: "Download résumé",
        hint: "GET /resume.pdf",
        icon: <FileDown size={15} aria-hidden="true" />,
        run: () => window.open(profile.resume, "_blank", "noopener,noreferrer"),
      },
      {
        id: "copy-email",
        group: "Actions",
        label: copied ? "Copied!" : "Copy email address",
        hint: profile.email,
        icon: <Copy size={15} aria-hidden="true" />,
        run: () => {
          void navigator.clipboard?.writeText(profile.email);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        },
      },
      {
        id: "github",
        group: "Actions",
        label: "Open GitHub",
        hint: profile.githubHandle,
        icon: <GithubIcon size={15} />,
        run: () => window.open(profile.github, "_blank", "noopener,noreferrer"),
      },
      {
        id: "linkedin",
        group: "Actions",
        label: "Open LinkedIn",
        hint: profile.linkedinHandle,
        icon: <LinkedinIcon size={15} />,
        run: () => window.open(profile.linkedin, "_blank", "noopener,noreferrer"),
      },
      {
        id: "leetcode",
        group: "Actions",
        label: "Open LeetCode",
        hint: profile.leetcodeHandle,
        icon: <Code2 size={15} aria-hidden="true" />,
        run: () => window.open(profile.leetcode, "_blank", "noopener,noreferrer"),
      },
      {
        id: "reel-agent-bot",
        group: "Actions",
        label: "Open Reel Agent in Telegram",
        hint: "t.me/ReelAgentAI_bot",
        icon: <FolderGit2 size={15} aria-hidden="true" />,
        run: () => window.open("https://t.me/ReelAgentAI_bot", "_blank", "noopener,noreferrer"),
      },
      {
        id: "rebound-app",
        group: "Actions",
        label: "Open the REBOUND app",
        hint: "reboundf1.streamlit.app",
        icon: <FolderGit2 size={15} aria-hidden="true" />,
        run: () => window.open("https://reboundf1.streamlit.app/", "_blank", "noopener,noreferrer"),
      },
      {
        id: "chatbotv2",
        group: "Actions",
        label: "Open ChatBotV2 repo",
        hint: "Redis-cached support chatbot · Retech AI internship",
        icon: <FolderGit2 size={15} aria-hidden="true" />,
        run: () => window.open(experience.project.repo, "_blank", "noopener,noreferrer"),
      },
    ],
    [navigate, copied],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => `${c.label} ${c.hint} ${c.group}`.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const execute = (cmd?: Command) => {
    if (!cmd) return;
    cmd.run();
    if (cmd.id !== "copy-email") onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      execute(filtered[active]);
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  let lastGroup = "";

  return (
    open && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center bg-bg/80 px-4 pt-[12vh]"
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="panel pop-in w-full max-w-xl overflow-hidden"
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search size={16} className="text-ink-3" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Route a request… (projects, résumé, contact)"
                aria-label="Search commands"
                aria-controls="cmd-list"
                aria-activedescendant={filtered[active] ? `cmd-${filtered[active].id}` : undefined}
                role="combobox"
                aria-expanded="true"
                className="h-14 w-full bg-transparent font-mono text-sm text-ink placeholder:text-ink-3 focus:outline-none"
              />
              <kbd className="rounded border border-line-strong px-1.5 py-0.5 font-mono text-[10px] text-ink-3">ESC</kbd>
            </div>
            <ul id="cmd-list" ref={listRef} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
              {filtered.length === 0 && (
                <li className="px-3 py-8 text-center font-mono text-sm text-ink-3">404 — no route matches “{query}”</li>
              )}
              {filtered.map((cmd, i) => {
                const header = cmd.group !== lastGroup ? cmd.group : null;
                lastGroup = cmd.group;
                const isActive = i === active;
                return (
                  <React.Fragment key={cmd.id}>
                    {header && (
                      <li role="presentation" className="px-3 pb-1 pt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-3">
                        {header}
                      </li>
                    )}
                    <li
                      id={`cmd-${cmd.id}`}
                      role="option"
                      aria-selected={isActive}
                      data-index={i}
                      onMouseMove={() => setActive(i)}
                      onClick={() => execute(cmd)}
                      className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${
                        isActive ? "bg-surface-4 text-ink" : "text-ink-2"
                      }`}
                    >
                      <span className="flex w-12 shrink-0 justify-start text-ink-3">
                        {cmd.method ? <MethodBadge method={cmd.method} /> : cmd.icon}
                      </span>
                      <span className="flex-1 truncate text-sm font-medium">{cmd.label}</span>
                      <span className="hidden truncate font-mono text-[11px] text-ink-3 sm:block">{cmd.hint}</span>
                      {isActive ? (
                        <CornerDownLeft size={14} className="text-accent" aria-hidden="true" />
                      ) : (
                        <ArrowRight size={14} className="opacity-0" aria-hidden="true" />
                      )}
                    </li>
                  </React.Fragment>
                );
              })}
            </ul>
          </div>
        </div>
      )
  );
};
