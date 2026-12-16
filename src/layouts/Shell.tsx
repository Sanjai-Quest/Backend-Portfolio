import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Code2, Command, FileDown, Menu, X } from "lucide-react";
import { profile, routes } from "../data/content";
import { CommandPalette } from "../components/CommandPalette";
import { Container, GithubIcon, LinkedinIcon, MethodBadge, Monogram } from "../components/ui/primitives";
import { useSpotlight } from "../hooks/motion";
import { Backdrop, type BackdropScene } from "../components/Backdrop";
import { ClickSpark } from "../components/fx/ClickSpark";

/** Each page gets a backdrop that matches what it is about. */
const sceneFor = (path: string): BackdropScene =>
  path.startsWith("/projects/rebound")
    ? "track"
    : path.startsWith("/about")
      ? "terrain"
      : path.startsWith("/projects")
        ? "circuit"
        : path.startsWith("/contact")
          ? "signal"
          : "gateway";

/** Scroll to top on route change, or to the hash target if present. */
function useScrollManagement() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      let tries = 0;
      const attempt = () => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        else if (tries++ < 20) setTimeout(attempt, 50);
      };
      attempt();
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [pathname, hash]);
}

const Logo: React.FC = () => (
  <Link to="/" className="group flex items-center gap-3 rounded-lg" aria-label={`${profile.name} — home`}>
    <Monogram size={36} className="transition-transform duration-300 group-hover:-rotate-6" />
    <span className="leading-tight">
      <span className="block font-display text-[15px] font-semibold tracking-[-0.005em] text-ink">{profile.name}</span>
      <span className="block font-mono text-[10.5px] text-ink-3">backend.runtime · v3</span>
    </span>
  </Link>
);

export const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useScrollManagement();
  useSpotlight();

  useEffect(() => setMenuOpen(false), [location.pathname, location.hash]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
  }, [menuOpen]);

  const current =
    routes.find((r) => r.path === location.pathname) ?? routes.find((r) => r.path !== "/" && location.pathname.startsWith(`${r.path}/`));
  const scene = sceneFor(location.pathname);

  return (
    <div className="relative isolate min-h-screen">
      <div className="site-backdrop" data-scene={scene} aria-hidden="true">
        <div className="site-wash" />
        <Backdrop scene={scene} />
        <div className="site-veil" />
      </div>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-surface-3 focus:px-4 focus:py-2 focus:text-sm focus:text-ink"
      >
        Skip to content
      </a>

      {/* Request-in-flight bar on every navigation */}
      <div key={location.pathname} aria-hidden="true" className="route-progress fixed inset-x-0 top-0 z-[65] h-[2px] bg-accent" />

      <header
        className={`sticky top-0 z-50 transition-colors duration-300 ${
          scrolled || menuOpen ? "border-b border-line bg-bg/85 backdrop-blur-md" : "border-b border-transparent"
        }`}
      >
        <Container className="flex h-[68px] items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <Logo />
            {current && (
              <span className="hidden items-center gap-2 border-l border-line pl-5 font-mono text-[11px] text-ink-3 xl:flex" aria-hidden="true">
                <span className="h-1.5 w-1.5 rounded-full bg-ok" />
                {current.service}
              </span>
            )}
          </div>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {routes.map((r) => (
              <NavLink
                key={r.path}
                to={r.path}
                end={r.path === "/"}
                className={({ isActive }) =>
                  `relative flex min-h-10 items-center gap-2 rounded-lg px-3 font-mono text-[13px] transition-colors ${
                    isActive ? "text-ink" : "text-ink-3 hover:text-ink hover:bg-surface-3/60"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`text-[10.5px] font-semibold ${r.method === "POST" ? "text-mutation" : "text-ok"} ${isActive ? "" : "opacity-70"}`}>
                      {r.method}
                    </span>
                    <span>{r.label.toLowerCase()}</span>
                    {isActive && <span className="absolute inset-x-3 -bottom-[13px] h-[2px] rounded-full bg-accent" />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden min-h-10 items-center gap-2 rounded-lg border border-line-strong bg-surface-2/70 px-3 font-mono text-[12px] text-ink-3 transition-colors hover:border-accent/40 hover:text-ink sm:flex"
              aria-label="Open command palette"
            >
              <Command size={13} aria-hidden="true" />
              <span>K</span>
            </button>
            <a
              href={profile.resume}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden min-h-10 items-center gap-2 rounded-lg bg-accent px-3.5 text-[13px] font-medium text-on-accent transition-colors hover:bg-accent-strong sm:flex"
            >
              <FileDown size={15} aria-hidden="true" />
              Résumé
            </a>
            <button
              type="button"
              className="grid h-11 w-11 place-items-center rounded-lg text-ink-2 hover:bg-surface-3 lg:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </Container>

        {menuOpen && (
            <nav
              id="mobile-menu"
              aria-label="Mobile"
              className="pop-in h-[calc(100dvh-68px)] overflow-y-auto border-t border-line bg-bg lg:hidden"
            >
              <Container className="py-6">
                <ul className="space-y-1">
                  {routes.map((r) => (
                    <li key={r.path}>
                      <NavLink
                        to={r.path}
                        end={r.path === "/"}
                        className={({ isActive }) =>
                          `flex min-h-14 items-center justify-between rounded-xl px-4 ${isActive ? "bg-surface-3 text-ink" : "text-ink-2"}`
                        }
                      >
                        <span className="flex items-center gap-3">
                          <MethodBadge method={r.method} />
                          <span className="font-display text-xl font-medium">{r.label}</span>
                        </span>
                        <span className="font-mono text-xs text-ink-3">{r.path}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <a
                    href={profile.resume}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent text-sm font-medium text-on-accent"
                  >
                    <FileDown size={16} aria-hidden="true" /> Résumé
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setPaletteOpen(true);
                    }}
                    className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line-strong text-sm text-ink-2"
                  >
                    <Command size={15} aria-hidden="true" /> Search
                  </button>
                </div>
              </Container>
            </nav>
          )}
      </header>

      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>

      <Footer />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <ClickSpark />
    </div>
  );
};

const Footer: React.FC = () => (
  <footer className="relative mt-28 overflow-hidden border-t border-line bg-surface/60">
    <Container className="grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
      <div>
        <Logo />
        <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-3">
          This frontend is the only real runtime here: React, TypeScript, Vite and Tailwind. The pipelines in the Run it tabs are
          client-side simulations, except the PlanWizz solver and the REBOUND pit-wall model, which really run. The real services live in the linked repositories.
        </p>
      </div>
      <div>
        <h2 className="mb-4 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-3">Routes</h2>
        <ul className="space-y-2 text-sm">
          {routes.map((r) => (
            <li key={r.path}>
              <Link to={r.path} className="inline-flex min-h-8 items-center gap-2 text-ink-2 hover:text-accent">
                <span className="font-mono text-[11px] text-ink-3">{r.method}</span> {r.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="mb-4 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-3">Connect</h2>
        <ul className="space-y-2 text-sm">
          <li>
            <a href={`mailto:${profile.email}`} className="inline-flex min-h-8 items-center text-ink-2 hover:text-accent">
              {profile.email}
            </a>
          </li>
          <li>
            <a href={profile.github} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-2 text-ink-2 hover:text-accent">
              <GithubIcon size={14} /> GitHub
            </a>
          </li>
          <li>
            <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-2 text-ink-2 hover:text-accent">
              <LinkedinIcon size={14} /> LinkedIn
            </a>
          </li>
          <li>
            <a href={profile.leetcode} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-2 text-ink-2 hover:text-accent">
              <Code2 size={14} aria-hidden="true" /> LeetCode
            </a>
          </li>
          <li>
            <a href={profile.resume} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-2 text-ink-2 hover:text-accent">
              <FileDown size={14} aria-hidden="true" /> Résumé (PDF)
            </a>
          </li>
        </ul>
      </div>
    </Container>
    <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden">
      <Container>
        <div className="text-outline -mb-[0.18em] whitespace-nowrap font-display text-[19vw] font-semibold leading-none tracking-[-0.04em] lg:text-[15rem]">
          {profile.name}
        </div>
      </Container>
    </div>
    <div className="border-t border-line">
      <Container className="flex flex-col gap-2 py-5 font-mono text-[11px] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="inline-flex items-center gap-2">
          <span className="status-dot h-1.5 w-1.5 rounded-full bg-ok text-ok" aria-hidden="true" />
          All systems operational
        </span>
        <span>© {new Date().getFullYear()} {profile.name}</span>
      </Container>
    </div>
  </footer>
);
