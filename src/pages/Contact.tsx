import React, { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, Copy, Loader2, Mail, Send } from "lucide-react";
import { profile } from "../data/content";
import { sendContactEmail } from "../services/email";
import { Seo } from "../components/Seo";
import { Button, Container, GithubIcon, LinkedinIcon, PageHeader, Reveal } from "../components/ui/primitives";

type Phase =
  | { phase: "idle" }
  | { phase: "inflight" }
  | { phase: "success"; ms: number; to: string }
  | { phase: "error"; status: number | null; message: string };

interface Values {
  name: string;
  email: string;
  subject: string;
  message: string;
}
type Errors = Partial<Record<keyof Values, string>>;

const EMPTY: Values = { name: "", email: "", subject: "", message: "" };

/** Minimal email-shape check. */
function isValidEmailShape(value: string): boolean {
  const at = value.indexOf("@");
  if (at < 1) return false;
  const domain = value.slice(at + 1);
  return domain.includes(".") && domain.length > 2;
}

function validate(v: Values): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e.name = "Name is required.";
  if (!v.email.trim()) e.email = "Email is required.";
  else if (!isValidEmailShape(v.email.trim())) e.email = "Enter a valid email address.";
  if (!v.subject.trim()) e.subject = "Subject is required.";
  if (!v.message.trim()) e.message = "Message is required.";
  else if (v.message.trim().length < 10) e.message = "Message must be at least 10 characters.";
  return e;
}

const Field: React.FC<{
  id: keyof Values;
  label: string;
  hint?: string;
  error?: string;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string; className: string }) => React.ReactNode;
}> = ({ id, label, hint, error, children }) => {
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={`contact-${id}`} className="mb-2 flex items-baseline justify-between text-sm font-medium text-ink">
        <span>
          {label} <span className="text-err" aria-hidden="true">*</span>
        </span>
        <span className="font-mono text-[11px] font-normal text-ink-3">body.{id}</span>
      </label>
      {children({
        id: `contact-${id}`,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy,
        className: `w-full rounded-xl border bg-surface/80 px-4 py-3 text-[15px] text-ink placeholder:text-ink-3/70 transition-colors focus:outline-none focus:ring-2 disabled:opacity-60 ${
          error ? "border-err/70 focus:ring-err/30" : "border-line-strong focus:border-accent/60 focus:ring-accent/20"
        }`,
      })}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-ink-3">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="mt-1.5 flex items-center gap-1.5 text-[13px] text-err">
          <AlertCircle size={13} aria-hidden="true" /> {error}
        </p>
      )}
    </div>
  );
};

export const Contact: React.FC = () => {
  const reduce = useReducedMotion();
  const [values, setValues] = useState<Values>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<keyof Values, boolean>>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<Phase>({ phase: "idle" });
  const [copied, setCopied] = useState(false);
  const honeypot = useRef<HTMLInputElement>(null);

  const visibleErrors: Errors = Object.fromEntries(
    Object.entries(errors).filter(([k]) => touched[k as keyof Values]),
  ) as Errors;

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const next = { ...values, [name]: value };
    setValues(next);
    if (touched[name as keyof Values]) setErrors(validate(next));
  };

  const onBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setTouched((t) => ({ ...t, [e.target.name]: true }));
    setErrors(validate(values));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = validate(values);
    setErrors(v);
    setTouched({ name: true, email: true, subject: true, message: true });
    if (Object.keys(v).length) {
      document.getElementById(`contact-${Object.keys(v)[0]}`)?.focus();
      return;
    }

    setState({ phase: "inflight" });
    const started = performance.now();
    const minFlight = new Promise((r) => setTimeout(r, reduce ? 0 : 900));

    // Honeypot: bots fill hidden fields. Pretend success, send nothing.
    if (honeypot.current?.value.trim()) {
      await minFlight;
      setState({ phase: "success", ms: Math.round(performance.now() - started), to: values.email });
      setValues(EMPTY);
      return;
    }

    try {
      await sendContactEmail({
        name: values.name.trim(),
        email: values.email.trim(),
        subject: values.subject.trim(),
        message: values.message.trim(),
      });
      const ms = Math.round(performance.now() - started);
      await minFlight;
      setState({ phase: "success", ms, to: values.email.trim() });
      setValues(EMPTY);
      setTouched({});
      setErrors({});
    } catch (err: unknown) {
      await minFlight;
      const status = typeof err === "object" && err && "status" in err ? Number((err as { status: unknown }).status) || null : null;
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err && "text" in err
            ? String((err as { text: unknown }).text)
            : "The email service did not accept the request.";
      setState({ phase: "error", status, message });
    }
  };

  const inflight = state.phase === "inflight";
  const locked = inflight || state.phase === "success";

  const copyEmail = () => {
    void navigator.clipboard?.writeText(profile.email);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const body = JSON.stringify(
    {
      name: values.name || null,
      email: values.email || null,
      subject: values.subject || null,
      message: values.message ? (values.message.length > 60 ? `${values.message.slice(0, 60)}…` : values.message) : null,
    },
    null,
    2,
  );

  return (
    <>
      <Seo
        title="Contact — Sanjai L"
        description="Get in touch with Sanjai L — backend engineer open to full-time roles. Send a message or email sanjaioff@gmail.com."
        path="/contact"
      />
      <PageHeader
        method="POST"
        path="/contact"
        service="messaging-service"
        title={
          <>
            Let's open a connection.
          </>
        }
        lede={`${profile.status} Recruiters, engineers, collaborators — this form sends a real request straight to my inbox. No simulation on this page.`}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href={`mailto:${profile.email}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong bg-surface-2/80 px-4 text-sm text-ink hover:border-accent/50"
          >
            <Mail size={16} aria-hidden="true" /> {profile.email}
          </a>
          <button
            type="button"
            onClick={copyEmail}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm text-ink-3 hover:bg-surface-3 hover:text-ink"
            aria-live="polite"
          >
            <Copy size={15} aria-hidden="true" /> {copied ? "Copied" : "Copy"}
          </button>
          <a
            href={profile.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="grid h-11 w-11 place-items-center rounded-xl text-ink-3 hover:bg-surface-3 hover:text-ink"
          >
            <GithubIcon size={18} />
          </a>
          <a
            href={profile.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="grid h-11 w-11 place-items-center rounded-xl text-ink-3 hover:bg-surface-3 hover:text-ink"
          >
            <LinkedinIcon size={18} />
          </a>
        </div>
      </PageHeader>

      <Container className="grid gap-10 py-16 md:py-24 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
        <Reveal>
          <form onSubmit={onSubmit} noValidate aria-label="Contact form" className="panel space-y-6 p-6 md:p-8">
            {/* Honeypot — off-screen, not display:none */}
            <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] top-0 opacity-0">
              <label htmlFor="contact_url">Website</label>
              <input ref={honeypot} id="contact_url" name="_hp" type="text" autoComplete="off" tabIndex={-1} />
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field id="name" label="Name" error={visibleErrors.name}>
                {(p) => (
                  <input {...p} name="name" type="text" autoComplete="name" value={values.name} onChange={onChange} onBlur={onBlur} disabled={locked} placeholder="Your name" />
                )}
              </Field>
              <Field id="email" label="Email" error={visibleErrors.email}>
                {(p) => (
                  <input
                    {...p}
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={values.email}
                    onChange={onChange}
                    onBlur={onBlur}
                    disabled={locked}
                    placeholder="you@company.com"
                  />
                )}
              </Field>
            </div>
            <Field id="subject" label="Subject" error={visibleErrors.subject}>
              {(p) => (
                <input {...p} name="subject" type="text" value={values.subject} onChange={onChange} onBlur={onBlur} disabled={locked} placeholder="Backend role / collaboration" />
              )}
            </Field>
            <Field id="message" label="Message" hint="At least 10 characters." error={visibleErrors.message}>
              {(p) => (
                <textarea
                  {...p}
                  name="message"
                  rows={6}
                  value={values.message}
                  onChange={onChange}
                  onBlur={onBlur}
                  disabled={locked}
                  placeholder="What are you building, and where could I help?"
                  className={`${p.className} resize-y`}
                />
              )}
            </Field>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button type="submit" variant="primary" disabled={locked} icon={inflight ? undefined : Send} className="min-w-44">
                {inflight && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                {inflight ? "Sending…" : "Send message"}
              </Button>
              <a href={`mailto:${profile.email}`} className="text-sm text-ink-3 underline underline-offset-4 hover:text-accent">
                or email directly
              </a>
            </div>

            <div aria-live="polite">
              {state.phase === "success" && (
                <div role="status" className="flex items-start gap-3 rounded-xl border border-ok/30 bg-ok/[0.07] p-4">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-ink">Message delivered.</p>
                    <p className="mt-0.5 text-sm text-ink-2">
                      Thanks — I'll reply to <span className="text-ink">{state.to || "your email"}</span> as soon as I can.
                    </p>
                    <button type="button" onClick={() => setState({ phase: "idle" })} className="mt-2 text-sm text-accent hover:underline">
                      Send another message
                    </button>
                  </div>
                </div>
              )}
              {state.phase === "error" && (
                <div role="alert" className="flex items-start gap-3 rounded-xl border border-err/30 bg-err/[0.07] p-4">
                  <AlertCircle size={18} className="mt-0.5 shrink-0 text-err" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-ink">Message not delivered{state.status ? ` (${state.status})` : ""}.</p>
                    <p className="mt-0.5 text-sm text-ink-2">{state.message}</p>
                    <p className="mt-1 text-sm text-ink-3">
                      Please try again, or email{" "}
                      <a href={`mailto:${profile.email}`} className="text-accent hover:underline">
                        {profile.email}
                      </a>
                      .
                    </p>
                  </div>
                </div>
              )}
            </div>
          </form>
        </Reveal>

        {/* Live request inspector */}
        <Reveal delay={0.08}>
          <aside aria-label="Request inspector" className="panel corners sticky top-24 overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3 font-mono text-[11px] text-ink-3">
              <span>request inspector</span>
              <span className={state.phase === "error" ? "text-err" : state.phase === "success" ? "text-ok" : inflight ? "text-warn" : ""}>
                {state.phase === "idle" && "● idle"}
                {inflight && "● in flight"}
                {state.phase === "success" && "● 200 OK"}
                {state.phase === "error" && "● failed"}
              </span>
            </div>

            {/* Track */}
            <div className="relative border-b border-line px-5 py-6">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="rounded-lg border border-line-strong bg-surface-3 px-2.5 py-1.5 text-ink-2">browser</span>
                <span className="rounded-lg border border-line-strong bg-surface-3 px-2.5 py-1.5 text-ink-2">emailjs → inbox</span>
              </div>
              <div className="absolute left-[92px] right-[132px] top-1/2 h-px bg-line-strong" aria-hidden="true">
                {inflight && !reduce && (
                  <motion.span
                    className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-mutation shadow-[0_0_12px_var(--color-mutation)]"
                    initial={{ left: "0%" }}
                    animate={{ left: ["0%", "100%"] }}
                    transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
                  />
                )}
                {state.phase === "success" && <span className="absolute inset-0 bg-ok" />}
                {state.phase === "error" && <span className="absolute inset-0 bg-err" />}
              </div>
            </div>

            <pre className="m-0 overflow-x-auto p-5 font-mono text-[12.5px] leading-relaxed">
              <code>
                <span className="text-mutation">POST</span> <span className="text-ink">/contact</span> <span className="text-ink-3">HTTP/1.1</span>
                {"\n"}
                <span className="text-info">content-type</span>
                <span className="text-ink-3">: application/json</span>
                {"\n"}
                <span className="text-info">x-transport</span>
                <span className="text-ink-3">: EmailJS browser SDK</span>
                {"\n"}
                <span className="text-info">x-spam-guard</span>
                <span className="text-ink-3">: honeypot</span>
                {"\n\n"}
                <span className="text-ink-2">{body}</span>
                {state.phase === "success" && (
                  <>
                    {"\n\n"}
                    <span className="text-ok">HTTP/1.1 200 OK</span>
                    <span className="text-ink-3"> · {state.ms} ms (measured)</span>
                  </>
                )}
                {state.phase === "error" && (
                  <>
                    {"\n\n"}
                    <span className="text-err">HTTP/1.1 {state.status ?? "ERR"}</span>
                    <span className="text-ink-3"> · request rejected</span>
                  </>
                )}
              </code>
            </pre>
            <p className="border-t border-line px-5 py-4 text-[13px] leading-relaxed text-ink-3">
              This is the only real network call on the site. The latency shown after sending is measured in your browser, not simulated.
            </p>
          </aside>
        </Reveal>
      </Container>
    </>
  );
};
