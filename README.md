# GET /portfolio HTTP/1.1

**Sanjai L — Backend Engineer.** A portfolio that behaves like a running system: every page is a downstream service, every route is a request, and the backend concepts I work with — caching, event streams, work queues — are interactive simulations you can drive yourself.

**Live:** [sanjai-portfolio-two.vercel.app](https://sanjai-portfolio-two.vercel.app/)

![Home — hero with a live curl request against the engineer API](docs/screenshots/home.webp)

> [!IMPORTANT]
> This is a **frontend-only** site (React, TypeScript, Vite). Redis, Kafka and RabbitMQ on this site are **client-side simulations** with simulated timings, built to explain the concepts. The real implementations live in the project repositories — [DevSecWatch](https://github.com/Sanjai-Quest/DevSecWatch) and [TriNetra AI](https://github.com/Sanjai-Quest/TriNetra-AI). The only real network call is the contact form (EmailJS).

---

## What's inside

| Route | Service | What it shows |
| :--- | :--- | :--- |
| `GET /` | gateway-service | Hero, proof metrics (−38% API latency, 85%+ coverage, HackHustle 2.0, Drestein Best Event), flagship work, experience, skills linked to evidence, a trace-waterfall site map |
| `GET /about` | identity-service | Bio, education, Retech internship, chronological milestones, toolbox, how this site is built |
| `GET /projects` | catalog-service | Five case studies, each with an animated architecture diagram, highlights and runtime spec |
| `GET /architecture` | topology-service | Systems Lab: a clickable reference topology plus three simulations |
| `POST /contact` | messaging-service | A contact form with a live request inspector showing the payload and the measured response time |

Press <kbd>⌘</kbd>/<kbd>Ctrl</kbd> + <kbd>K</kbd> anywhere to open the command palette.

### Systems Lab

- **Cache-aside (Redis)**: choose a key and send requests. A miss falls through to PostgreSQL and writes back with a TTL; repeats hit memory until the key expires. Tracks hit ratio and per-request latency.
- **Kafka partitions + DLT**: keys are hashed to partitions; a consumer group commits offsets. A malformed event retries 3× and is parked on a dead-letter topic without blocking its partition.
- **RabbitMQ fan-out + DLQ**: a fanout exchange copies each task to two queues; workers ack, and a `nack(requeue=false)` routes to the dead-letter queue.

![Systems Lab — Kafka partitions and dead-letter topic](docs/screenshots/lab.webp)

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
    lab/               # simulation kit (useSim, Stage, LogStream) + Cache/Kafka/Rabbit sims
    ui/primitives.tsx  # buttons, chips, headings, reveal-on-scroll
  layouts/Shell.tsx    # header, mobile menu, ⌘K palette, footer
  pages/               # Home, About, Projects, Architecture (Lab), Contact, NotFound
  styles/index.css     # design tokens (Tailwind v4 @theme) and signature utilities
```

To change content, edit `src/data/content.ts`; the pages don't hard-code any data.

## Tech stack

React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Framer Motion · React Router 7 · React Helmet Async · EmailJS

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
