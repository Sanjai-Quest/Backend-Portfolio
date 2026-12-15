# GET /portfolio HTTP/1.1

**Sanjai L — Backend Engineer.** A portfolio that behaves like a running system: every page is a downstream service, every route is a request, and three of the projects come with a **Run it** tab where you can drive the flow yourself.

**Live:** [sanjai-portfolio-two.vercel.app](https://sanjai-portfolio-two.vercel.app/)

![Home — hero with a live request graph and photos](docs/screenshots/home.webp)

> [!IMPORTANT]
> This is a **frontend-only** site (React, TypeScript, Vite). The DevSecWatch and TriNetra pipelines on this site are **client-side simulations** with illustrative timings and scores, built to explain each design. The real implementations live in the project repositories, [DevSecWatch](https://github.com/Sanjai-Quest/DevSecWatch) and [TriNetra AI](https://github.com/Sanjai-Quest/TriNetra-AI). The PlanWizz solver demo is a real backtracking search that runs in the browser. The only real network call is the contact form (EmailJS).

---

## What's inside

| Route | Service | What it shows |
| :--- | :--- | :--- |
| `GET /` | gateway-service | Hero, proof metrics (−38% API latency, 85%+ coverage, HackHustle 2.0, Drestein Best Event), flagship work, experience, skills linked to evidence, a trace-waterfall site map |
| `GET /about` | identity-service | Bio, education, Retech internship, chronological milestones, toolbox, how this site is built |
| `GET /projects` | catalog-service | Five case studies, each with an animated architecture diagram, highlights and runtime spec. Three have a **Run it** tab |
| `POST /contact` | messaging-service | A contact form with a live request inspector showing the payload and the measured response time |

Press <kbd>⌘</kbd>/<kbd>Ctrl</kbd> + <kbd>K</kbd> anywhere to open the command palette.

### Run it — one simulation per project

Each simulation sits inside its own case study, next to the architecture diagram, so the flow and the system it belongs to are on one screen. `/projects?run=<id>#<id>` opens one directly. The old `/architecture` and `/lab` URLs redirect here.

- **DevSecWatch: scan pipeline.** The gateway answers `202 Accepted` and publishes to `scan.jobs`. The worker clones the repo and checks Redis before calling the OSV API; scanning the storefront fork after the storefront is a cache hit. Enrichment goes through `ai.enrich` to the FastAPI + Groq service, and the report lands in PostgreSQL and is pushed over STOMP. **Cancel scan** sends a message on `scan.cancel`, and the worker checks for it between steps.
- **TriNetra AI: claim stream.** A return claim is produced to a Redpanda topic and five detectors (image, receipt, carrier, behavioral, graph) consume it in parallel. The aggregator combines them into a 0–100 score, and any critical signal escalates the claim. High risk goes to manual review and is never denied automatically. The stats compare parallel and one-by-one wall-clock time.
- **PlanWizz: CSP solver.** A real chronological-backtracking solver over five sample courses. Hard constraints ("no Friday", "no 09:00") prune sections first; step through try → clash → assign → backtrack on a weekly grid. With both constraints on, the solver proves that no timetable exists.

![Projects — DevSecWatch scan pipeline running](docs/screenshots/lab.webp)

![Projects — DevSecWatch case study with its architecture diagram](docs/screenshots/projects.webp)

![Contact — form with live request inspector](docs/screenshots/contact.webp)

---

## Projects featured

| Project | What it is | Stack |
| :--- | :--- | :--- |
| [DevSecWatch](https://github.com/Sanjai-Quest/DevSecWatch) | AI-powered vulnerability analysis on Spring Boot microservices | Spring Boot, RabbitMQ, PostgreSQL, Redis, FastAPI, Groq LLM, WebSocket |
| [TriNetra AI](https://github.com/Sanjai-Quest/TriNetra-AI) | Return-fraud detection, **2nd place at HackHustle 2.0** | Spring Boot, Kafka (Redpanda), FastAPI, NetworkX, Celery, D3.js |
| [PlanWizz](https://github.com/Sanjai-Quest/PlanWiz_TimeTable-SEC) | CSP-based clash-free timetable generator from enrollment PDFs ([live demo](https://planwizz-frontend-2x1o.onrender.com/)) | Spring Boot, Java, React, CSP |
| [DunesDay](https://github.com/Sanjai-Quest/DunesDay_Pred) | Explainable box-office prediction ([live demo](https://dunesday-frontend-sm6b.onrender.com/)) | XGBoost, SHAP, FastAPI, React |
| [CineScope](https://github.com/Sanjai-Quest/CineScope) | Relational ingestion and ORM foundations | Spring Boot, MySQL, JPA/Hibernate |

Render-hosted demos run on a free tier; the first request can take 20–50s to wake up.

---

## Code structure

```
src/
  data/content.ts      # every piece of portfolio content: profile, projects, timeline, routes
  data/diagrams.ts     # architecture diagrams as data (nodes + orthogonal edges)
  components/
    ArchDiagram.tsx    # one SVG renderer for every diagram, with animated packets
    SignalField.tsx    # hero canvas: a live request graph (pauses off-screen)
    lab/               # simulation kit: useSim, Stage, packets (WAAPI), LogStream
    sims/              # ScanPipelineSim, ClaimStreamSim, CspSim + csp.ts solver
    ui/primitives.tsx  # buttons, chips, headings, reveal-on-scroll
  layouts/Shell.tsx    # header, mobile menu, ⌘K palette, footer
  hooks/motion.ts      # reduced motion, in-view, shared reveal observer, spotlight
  pages/               # Home, About, Projects, Contact, NotFound
  styles/index.css     # design tokens (Tailwind v4 @theme) and signature utilities
```

To change content, edit `src/data/content.ts`; the pages don't hard-code any data.

## Tech stack

React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · React Router 7 · React Helmet Async · EmailJS

No animation library: motion is CSS transitions, the Web Animations API and one canvas. Fonts (Clash Display, General Sans, JetBrains Mono) are self-hosted from `public/fonts`.

## Run locally

```bash
git clone https://github.com/Sanjai-Quest/Backend-Portfolio.git
cd Backend-Portfolio
npm install
cp .env.example .env.local   # add your EmailJS service, template and public key
npm run dev
```

`npm run build` type-checks and builds to `dist/`. Vercel deploys it as an SPA (see `vercel.json`).

## Connect

[LinkedIn](https://www.linkedin.com/in/sanjai-l) · [GitHub](https://github.com/Sanjai-Quest) · [sanjaioff@gmail.com](mailto:sanjaioff@gmail.com)

> [!NOTE]
> No license file is included. Please reach out before copying or redistributing.
