import React from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

/* -------------------------------------------------------------------------- */
/* Brand icons (lucide ships no brand marks)                                   */
/* -------------------------------------------------------------------------- */

type SvgProps = React.SVGProps<SVGSVGElement> & { size?: number };

export const GithubIcon: React.FC<SvgProps> = ({ size = 16, ...props }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" {...props}>
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.5 11.5 0 0 0 12 .5Z" />
  </svg>
);

export const LinkedinIcon: React.FC<SvgProps> = ({ size = 16, ...props }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" {...props}>
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/* Method badge — GET / POST chips used in nav, headings and traces            */
/* -------------------------------------------------------------------------- */

export const MethodBadge: React.FC<{ method: string; className?: string }> = ({ method, className = "" }) => {
  const tone =
    method === "POST"
      ? "text-mutation bg-mutation/10 ring-mutation/25"
      : method === "SIM"
        ? "text-async bg-async/10 ring-async/25"
        : "text-ok bg-ok/10 ring-ok/25";
  return (
    <span
      className={`inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide ring-1 ring-inset ${tone} ${className}`}
    >
      {method}
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/* Section heading                                                             */
/* -------------------------------------------------------------------------- */

export const SectionHeading: React.FC<{
  method?: string;
  path: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  action?: React.ReactNode;
  id?: string;
}> = ({ method = "GET", path, title, lede, action, id }) => (
  <div className="mb-10 flex flex-col gap-6 md:mb-12 md:flex-row md:items-end md:justify-between">
    <div className="max-w-2xl">
      <div className="mb-4 flex items-center gap-2 font-mono text-xs text-ink-3">
        <MethodBadge method={method} />
        <span className="text-ink-2">{path}</span>
        <span aria-hidden="true" className="h-px w-10 bg-line-strong" />
      </div>
      <h2 id={id} className="font-display text-3xl font-semibold tracking-[-0.005em] text-ink md:text-[2.75rem] md:leading-[1.1]">
        {title}
      </h2>
      {lede && <p className="mt-4 text-base leading-relaxed text-ink-2 md:text-lg">{lede}</p>}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

/* -------------------------------------------------------------------------- */
/* Chips                                                                       */
/* -------------------------------------------------------------------------- */

export const Chip: React.FC<{ children: React.ReactNode; tone?: "default" | "accent" }> = ({ children, tone = "default" }) => (
  <span
    className={`inline-flex items-center rounded-full border px-2.5 py-1 font-mono text-[12px] leading-none ${
      tone === "accent" ? "border-accent/35 bg-accent/10 text-accent-strong" : "border-line-strong bg-surface-3/60 text-ink-2"
    }`}
  >
    {children}
  </span>
);

export const StatusPill: React.FC<{ children: React.ReactNode; tone?: "ok" | "warn" | "info" }> = ({ children, tone = "ok" }) => {
  const color = tone === "ok" ? "text-ok" : tone === "warn" ? "text-warn" : "text-info";
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface-2/80 px-3 py-1 font-mono text-xs ${color}`}>
      <span className="status-dot h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      <span className="text-ink-2">{children}</span>
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/* Buttons                                                                     */
/* -------------------------------------------------------------------------- */

type ButtonVariant = "primary" | "secondary" | "ghost";

const buttonClasses = (variant: ButtonVariant) =>
  [
    "group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-medium transition-all duration-200 ease-out",
    "disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
    variant === "primary" && "bg-accent text-on-accent hover:bg-accent-strong shadow-[0_8px_30px_-8px_rgb(183_209_141/0.5)]",
    variant === "secondary" && "border border-line-strong bg-surface-3/70 text-ink hover:border-accent/50 hover:bg-surface-4",
    variant === "ghost" && "text-ink-2 hover:text-ink hover:bg-surface-3/60",
  ]
    .filter(Boolean)
    .join(" ");

interface ButtonLinkProps {
  to: string;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  external?: boolean;
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
  download?: boolean;
}

export const ButtonLink: React.FC<ButtonLinkProps> = ({
  to,
  variant = "secondary",
  icon: Icon,
  iconRight: IconRight,
  external,
  children,
  className = "",
  ariaLabel,
  download,
}) => {
  const content = (
    <>
      {Icon && <Icon size={16} aria-hidden="true" />}
      <span>{children}</span>
      {IconRight && <IconRight size={16} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5" />}
    </>
  );
  const cls = `${buttonClasses(variant)} ${className}`;
  if (external || to.startsWith("http") || to.startsWith("mailto:") || to.endsWith(".pdf")) {
    return (
      <a
        href={to}
        className={cls}
        aria-label={ariaLabel}
        target={to.startsWith("mailto:") ? undefined : "_blank"}
        rel="noopener noreferrer"
        download={download || undefined}
      >
        {content}
      </a>
    );
  }
  return (
    <Link to={to} className={cls} aria-label={ariaLabel}>
      {content}
    </Link>
  );
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; icon?: LucideIcon }
> = ({ variant = "secondary", icon: Icon, children, className = "", ...rest }) => (
  <button className={`${buttonClasses(variant)} ${className}`} {...rest}>
    {Icon && <Icon size={16} aria-hidden="true" />}
    {children}
  </button>
);

/* -------------------------------------------------------------------------- */
/* Reveal on scroll                                                            */
/* -------------------------------------------------------------------------- */

export const Reveal: React.FC<{ children: React.ReactNode; delay?: number; className?: string; y?: number }> = ({
  children,
  delay = 0,
  className,
  y = 18,
}) => {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* Page container + page header                                               */
/* -------------------------------------------------------------------------- */

export const Container: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`mx-auto w-full max-w-[1200px] px-5 sm:px-8 ${className}`}>{children}</div>
);

export const PageHeader: React.FC<{
  method?: string;
  path: string;
  service: string;
  title: React.ReactNode;
  lede: React.ReactNode;
  children?: React.ReactNode;
}> = ({ method = "GET", path, service, title, lede, children }) => (
  <header className="relative overflow-hidden border-b border-line">
    <div className="blueprint blueprint-fade pointer-events-none absolute inset-0" aria-hidden="true" />
    <Container className="relative pb-14 pt-16 md:pb-20 md:pt-24">
      <Reveal>
        <div className="mb-6 flex flex-wrap items-center gap-2 font-mono text-xs text-ink-3">
          <span className="rounded-md bg-ok/10 px-1.5 py-0.5 font-semibold text-ok ring-1 ring-inset ring-ok/25">200 OK</span>
          <MethodBadge method={method} />
          <span className="text-ink-2">{path}</span>
          <span aria-hidden="true">→</span>
          <span>{service}</span>
        </div>
        <h1 className="max-w-4xl font-display text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.005em] text-ink sm:text-6xl">
          {title}
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-2">{lede}</p>
        {children}
      </Reveal>
    </Container>
  </header>
);
