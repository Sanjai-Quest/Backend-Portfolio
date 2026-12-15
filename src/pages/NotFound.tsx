import React from "react";
import { useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ArrowLeft } from "lucide-react";
import { routes } from "../data/content";
import { ButtonLink, Container, MethodBadge } from "../components/ui/primitives";

export const NotFound: React.FC = () => {
  const { pathname } = useLocation();
  return (
    <Container className="py-24 md:py-36">
      <Helmet>
        <title>404 — Route not found · Sanjai L</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div className="mx-auto max-w-2xl">
        <p className="font-mono text-sm text-err">HTTP/1.1 404 Not Found</p>
        <h1 className="mt-4 font-display text-5xl font-semibold tracking-[-0.005em] text-ink md:text-6xl">No service is registered on this route.</h1>
        <pre className="panel mt-8 overflow-x-auto p-5 font-mono text-[13px] leading-relaxed text-ink-2">
          <code>
            <span className="text-ink-3">[gateway]</span> GET {pathname}
            {"\n"}
            <span className="text-ink-3">[gateway]</span> <span className="text-err">no upstream matched — returning 404</span>
          </code>
        </pre>
        <p className="mt-8 text-ink-2">Registered routes:</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {routes.map((r) => (
            <li key={r.path}>
              <a href={r.path} className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-4 text-sm text-ink-2 hover:border-accent/50 hover:text-ink">
                <MethodBadge method={r.method} />
                <span className="font-mono">{r.path}</span>
                <span className="ml-auto text-ink-3">{r.label}</span>
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-10">
          <ButtonLink to="/" variant="primary" icon={ArrowLeft}>
            Back to the gateway
          </ButtonLink>
        </div>
      </div>
    </Container>
  );
};
