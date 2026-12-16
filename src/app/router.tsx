import React, { Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

const Home = React.lazy(() => import("../pages/Home").then((m) => ({ default: m.Home })));
const About = React.lazy(() => import("../pages/About").then((m) => ({ default: m.About })));
const Projects = React.lazy(() => import("../pages/Projects").then((m) => ({ default: m.Projects })));
const Rebound = React.lazy(() => import("../pages/Rebound").then((m) => ({ default: m.Rebound })));
const Contact = React.lazy(() => import("../pages/Contact").then((m) => ({ default: m.Contact })));
const NotFound = React.lazy(() => import("../pages/NotFound").then((m) => ({ default: m.NotFound })));

const Fallback: React.FC = () => (
  <div className="flex min-h-[60vh] items-center justify-center font-mono text-xs text-ink-3" role="status">
    <span className="caret mr-2 inline-block h-3 w-1.5 bg-accent" aria-hidden="true" />
    routing request…
  </div>
);

export const AppRouter: React.FC = () => (
  <Suspense fallback={<Fallback />}>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/projects" element={<Projects />} />
      <Route path="/projects/rebound" element={<Rebound />} />
      {/* The old Lab page now lives inside each case study's "Run it" tab. */}
      <Route path="/architecture" element={<Navigate to="/projects?run=devsecwatch#devsecwatch" replace />} />
      <Route path="/lab" element={<Navigate to="/projects?run=devsecwatch#devsecwatch" replace />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  </Suspense>
);
