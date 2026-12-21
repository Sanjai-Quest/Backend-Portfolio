# GET /portfolio HTTP/1.1

**Sanjai L — Backend Engineer.** A portfolio that behaves like a running system: every page is a downstream service, every route is a request, and five of the projects can be run right on the site. The newest, **REBOUND**, gets its own Formula 1 themed page where the project's real frozen model runs in your browser.

**Live:** [sanjai-portfolio-two.vercel.app](https://sanjai-portfolio-two.vercel.app/)

![Home — hero with the dotted globe and photos](docs/screenshots/home.webp)

> [!IMPORTANT]
> This is a frontend site (React, TypeScript, Vite) with one small serverless function, `api/activity.ts`, that feeds the live GitHub and LeetCode section. The DevSecWatch and TriNetra pipelines on this site are **client-side simulations** with illustrative timings and scores, built to explain each design. The real implementations live in the project repositories, [DevSecWatch](https://github.com/Sanjai-Quest/DevSecWatch) and [TriNetra AI](https://github.com/Sanjai-Quest/TriNetra-AI). Two demos are real: the PlanWizz solver is a backtracking search, and the REBOUND pit wall runs the project's frozen Huber ridge model (ported to TypeScript and checked against the project's own predictions on all 254 stops from 2026), both in the browser. The other real network calls are the contact form (EmailJS) and `/api/activity`.

---

## What's inside

| Route | Service | What it shows |
| :--- | :--- | :--- |
| `GET /` | gateway-service | Hero with a dotted globe arcing requests out of Chennai, proof metrics (10 ms cache hits and 68% fewer LLM calls in ChatBotV2, HackHustle 2.0, Drestein Best Event), flagship work, the Retech AI internship and ChatBotV2, skills linked to evidence, **live GitHub + LeetCode activity**, a trace-waterfall site map |
| `GET /about` | identity-service | A lanyard ID badge you can drag, fling and flip, bio (AI first, then Java from third year), education, the Retech AI internship (ChatBotV2), milestones with a scroll-driven flight path that holds at the latest milestone, toolbox, how this site is built |
| `GET /projects` | catalog-service | The REBOUND banner, then six case studies, each with an animated architecture diagram, highlights and runtime spec. Four have a **Run it** tab (DevSecWatch, Reel Agent, TriNetra, PlanWizz) |
| `GET /projects/rebound` | catalog-service | **REBOUND**, in full F1 livery: start lights and a split-flap title, a stint replay of real lap times, the nine models as a timing tower, the **pit wall** (run the frozen model on any real 2026 stop and change the tyre call), a race-control log of how the result was protected, and the stewards' notes on why the LSTM lost |
| `POST /contact` | messaging-service | A contact form with a live request inspector showing the payload and the measured response time |

Press <kbd>⌘</kbd>/<kbd>Ctrl</kbd> + <kbd>K</kbd> anywhere to open the command palette.

Each page also has its own full-page backdrop, drawn on two fixed canvases (a still layer and a motion layer): request packets streaming along fibre lanes on Home, a topographic map you fly over on About, a blueprint grid with circuit traces and a scan beam on Projects, radar rings with waveforms on Contact, and a night race circuit on REBOUND, where cars in team colours brake for the corners. Each scene paints its still layer only on scroll and redraws just the moving marks per frame. Static layers are pre-rendered, frames are capped at 30 fps, the loop stops in background tabs, and reduced motion gets a still frame.

### Run it — one simulation per project

Each simulation sits inside its own case study, next to the architecture diagram, so the flow and the system it belongs to are on one screen. `/projects?run=<id>#<id>` opens one directly. The old `/architecture` and `/lab` URLs redirect here.

- **DevSecWatch: scan pipeline.** The gateway answers `202 Accepted` and publishes to `scan.jobs`. The worker clones the repo and checks Redis before calling the OSV API; scanning the storefront fork after the storefront is a cache hit. Enrichment goes through `ai.enrich` to the FastAPI + Groq service, and the report lands in PostgreSQL and is pushed over STOMP. **Cancel scan** sends a message on `scan.cancel`, and the worker checks for it between steps.
- **TriNetra AI: claim stream.** A return claim is produced to a Redpanda topic and five detectors (image, receipt, carrier, behavioral, graph) consume it in parallel. The aggregator combines them into a 0–100 score, and any critical signal escalates the claim. High risk goes to manual review and is never denied automatically. The stats compare parallel and one-by-one wall-clock time.
- **Reel Agent: Telegram chat.** A replay of the private bot in a Telegram-style chat, in three scenarios: share a reel (live progress, then the result card, with the code checks that keep or drop each deadline, link and item), comment for a PDF (read, attach, three setup questions, a daily set with ✅ ⏭ 🤔), and company-wise LeetCode (470 folders, pick Zoho and a period, then a daily set). Messages and buttons follow the bot's code; the Zoho list and numbers are real. The buttons work after the run.
- **PlanWizz: CSP solver.** A real chronological-backtracking solver over five sample courses. Hard constraints ("no Friday", "no 09:00") prune sections first; step through try → clash → assign → backtrack on a weekly grid. With both constraints on, the solver proves that no timetable exists.

### Live practice feed

`GET /api/activity` is a Vercel serverless function that reads the public GitHub contribution calendar and the public LeetCode GraphQL profile, then returns one normalized JSON payload (contribution days, streaks, solved counts by difficulty, submissions, recent accepted problem). It needs no API keys. Responses are cached at Vercel's edge for 30 minutes and served stale for a day while refreshing, and each source fails on its own: if one is down, the other still renders, and if both are down the section falls back to profile links. During `npm run dev` and `npm run preview` a small Vite plugin serves the same file, so the section works locally.

![REBOUND — start lights, split-flap title and the night circuit](docs/screenshots/rebound.webp)

![REBOUND — the pit wall running the frozen model on a real 2026 stop](docs/screenshots/rebound-pitwall.webp)

![Home — live GitHub and LeetCode activity](docs/screenshots/activity.webp)

![About — the flight path holding at the latest milestone](docs/screenshots/flight.webp)

![Projects — DevSecWatch scan pipeline running](docs/screenshots/lab.webp)

![Projects — DevSecWatch case study with its architecture diagram](docs/screenshots/projects.webp)

![Contact — form with live request inspector](docs/screenshots/contact.webp)

---

## Projects featured

| Project | What it is | Stack |
| :--- | :--- | :--- |
| [REBOUND](https://github.com/Sanjai-Quest/Rebound_F1) | F1 post-pit-stop pace prediction: nine NumPy models, pre-registered and scored once on the unseen 2025 and 2026 seasons ([live app](https://reboundf1.streamlit.app/)) | Python, NumPy, pandas, Streamlit, pytest |
| [DevSecWatch](https://github.com/Sanjai-Quest/DevSecWatch) | AI-powered vulnerability analysis on Spring Boot microservices | Spring Boot, RabbitMQ, PostgreSQL, Redis, FastAPI, Groq LLM, WebSocket |
| [Reel Agent](https://github.com/Sanjai-Quest/Reel_Agent) | Telegram agent that turns saved Instagram reels into checked notes, plans them into free time, finds hackathons and builds LeetCode study plans; runs 24/7 on Azure ([bot](https://t.me/ReelAgentAI_bot), owner-only) | Python, python-telegram-bot, Groq (gpt-oss-120b, Whisper), RapidOCR, yt-dlp, Gemini |
| [TriNetra AI](https://github.com/Sanjai-Quest/TriNetra-AI) | Return-fraud detection, **2nd place at HackHustle 2.0** | Spring Boot, Kafka (Redpanda), FastAPI, NetworkX, Celery, D3.js |
| [PlanWizz](https://github.com/Sanjai-Quest/PlanWiz_TimeTable-SEC) | CSP-based clash-free timetable generator from enrollment PDFs ([live demo](https://planwizz-frontend-2x1o.onrender.com/)) | Spring Boot, Java, React, CSP |
| [DunesDay](https://github.com/Sanjai-Quest/DunesDay_Pred) | Explainable box-office prediction ([live demo](https://dunesday-frontend-sm6b.onrender.com/)) | XGBoost, SHAP, FastAPI, React |
| [CineScope](https://github.com/Sanjai-Quest/CineScope) | Relational ingestion and ORM foundations | Spring Boot, MySQL, JPA/Hibernate |
| [ChatBotV2](https://github.com/Sanjai-Quest/ChatBotV2) | Redis-cached customer-support chatbot, built during the Retech AI internship | FastAPI, Redis, scikit-learn, Groq LLM, pytest |

Render-hosted demos and the Streamlit app run on free tiers; the first request can take a while to wake up.

---

## Code structure

```
api/
  activity.ts          # Vercel function: live GitHub + LeetCode activity, edge-cached
src/
  data/content.ts      # every piece of portfolio content: profile, projects, timeline, routes
  data/landmask.ts     # 2° world land mask for the globe (Natural Earth, public domain)
  data/diagrams.ts     # architecture diagrams as data (nodes + orthogonal edges)
  data/rebound.ts      # REBOUND results, copy and colours (from the project's final report)
  components/
    ArchDiagram.tsx    # one SVG renderer for every diagram, with animated packets
    Backdrop.tsx       # full-page canvas backdrop, one scene per page (traffic, terrain, circuit, signal, track)
    rebound/           # REBOUND page: model.ts (frozen Huber ridge), StintTrace, TimingTower, PitWall, banner
    fx/                # ReactBits-inspired effects: SplitFlap, StartLights, Odometer, BlurText, DecryptedText,
                       #   ScrollVelocity, Magnet, ClickSpark
    Globe.tsx          # hero canvas: dotted globe with request arcs (pauses off-screen)
    FlightPath.tsx     # scroll-driven plane on the About milestones timeline
    IdBadge.tsx        # About header: lanyard ID badge with Verlet physics (drag, fling, flip)
    activity/          # GitHub + LeetCode cards and heatmaps
    InternshipCard.tsx # Retech AI internship and ChatBotV2
    lab/               # simulation kit: useSim, Stage, packets (WAAPI), LogStream
    sims/              # ScanPipelineSim, ReelChatSim, ClaimStreamSim, CspSim + csp.ts solver
    ui/primitives.tsx  # buttons, chips, headings, reveal-on-scroll
  layouts/Shell.tsx    # header, mobile menu, ⌘K palette, footer
  hooks/motion.ts      # reduced motion, in-view, shared reveal observer, spotlight
  hooks/useActivity.ts # one shared fetch of /api/activity
  pages/               # Home, About, Projects, Rebound, Contact, NotFound
public/data/rebound/   # model weights, 254 stops from 2026 and 8 replays, exported from the REBOUND repo
  styles/index.css     # design tokens (Tailwind v4 @theme) and signature utilities
```

To change content, edit `src/data/content.ts`; the pages don't hard-code any data. The REBOUND data files are rebuilt from a checkout of the REBOUND repo with `python scripts/export_rebound.py <path-to-Rebound_F1>`, which also re-checks the TypeScript port's arithmetic against the project's committed predictions.

## Tech stack

React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · React Router 7 · React Helmet Async · EmailJS

No animation library: motion is CSS transitions, the Web Animations API and canvas. Several effects are inspired by [ReactBits](https://reactbits.dev) (Split Flap Text, Blur Text, Decrypted Text, Shiny Text, Scroll Velocity, Scroll Reveal, Magnet, Click Spark, Star Border, Glare Hover, Counter) and rewritten here without dependencies; each one is off for reduced motion. Fonts (Clash Display, General Sans, JetBrains Mono) are self-hosted from `public/fonts`.

## Run locally

```bash
git clone https://github.com/Sanjai-Quest/Backend-Portfolio.git
cd Backend-Portfolio
npm install
cp .env.example .env.local   # add your EmailJS service, template and public key
npm run dev
```

`npm run build` type-checks and builds to `dist/`. Vercel deploys it as an SPA plus the `api/` function (see `vercel.json`; every path except `/api/*` falls back to `index.html`).

## Connect

[LinkedIn](https://www.linkedin.com/in/sanjai-l) · [GitHub](https://github.com/Sanjai-Quest) · [LeetCode](https://leetcode.com/u/Sanjai_Quest/) · [sanjaioff@gmail.com](mailto:sanjaioff@gmail.com)

> [!NOTE]
> No license file is included. Please reach out before copying or redistributing.
