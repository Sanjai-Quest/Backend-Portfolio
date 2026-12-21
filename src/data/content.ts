/**
 * Single source of truth for every piece of portfolio content.
 * Pages and components only decide how this is presented.
 */

export const SITE_URL = "https://sanjai-portfolio-two.vercel.app";

export const profile = {
  name: "Sanjai L",
  initials: "SL",
  role: "Backend Engineer",
  email: "sanjaioff@gmail.com",
  github: "https://github.com/Sanjai-Quest",
  githubHandle: "github.com/Sanjai-Quest",
  linkedin: "https://www.linkedin.com/in/sanjai-l",
  linkedinHandle: "linkedin.com/in/sanjai-l",
  resume: "/resume.pdf",
  leetcode: "https://leetcode.com/u/Sanjai_Quest/",
  leetcodeHandle: "leetcode.com/u/Sanjai_Quest",
  location: "Chennai, India",
  summary:
    "Java backend developer passionate about building production-inspired backend systems — designing software that is simple for users but thoughtfully engineered behind the scenes.",
  bio: [
    "Hi, I'm Sanjai L, a Java Backend Developer passionate about building production-inspired backend systems.",
    "I enjoy designing software that is simple for users but thoughtfully engineered behind the scenes.",
    "I started out in AI: my internship at Retech Solutions was an AI internship, where I built ChatBotV2, an LLM-powered support chatbot. In third year I moved my focus to Java backend engineering, and every project since has been built on that stack.",
  ],
  belief:
    "I believe understanding a technology is valuable. Building with it proves understanding. I don't stop after understanding a concept — I build it.",
  mission:
    "Every technology I learn eventually becomes part of a real project. Because I believe understanding a technology is valuable. Building with it proves understanding.",
  status: "Actively interviewing for full-time backend engineering roles.",
};

export const education = {
  college: "Saveetha Engineering College",
  year: "Final year",
  cgpa: "8.16",
  degree: "B.Tech, Artificial Intelligence and Data Science",
  period: "Sep 2023 – May 2027",
};

/** Live practice feeds shown on the home page (served by /api/activity). */
export const activity = {
  github: "Sanjai-Quest",
  leetcode: "Sanjai_Quest",
};

/** Real photos used in the hero. */
export const heroPhotos = {
  team: {
    src: "/img/trinetra-hero.webp",
    width: 840,
    height: 630,
    alt: "Sanjai, third from left, with the TriNetra AI team holding their HackHustle 2.0 runners-up certificates",
  },
  award: {
    src: "/img/drestein-award.webp",
    width: 720,
    height: 1280,
    alt: "Sanjai holding the Best Event trophy for Drestein prompt.sprint.launch",
  },
};

export const experience = {
  company: "Retech Solutions Pvt. Ltd.",
  role: "AI Intern",
  period: "Dec 2024 – Jan 2025",
  location: "Remote, India",
  project: {
    name: "ChatBotV2",
    kicker: "Redis-cached customer-support chatbot",
    repo: "https://github.com/Sanjai-Quest/ChatBotV2",
    summary:
      "A customer-support chatbot service: a TF-IDF classifier routes each query to one of 27 intents, an LLM writes the answer, and Redis answers repeated questions without calling the LLM again.",
  },
  tech: ["Python", "FastAPI", "Redis", "scikit-learn", "Groq LLM", "pytest", "Docker"],
  bullets: [
    "Built the chatbot backend in FastAPI (POST /chat, GET /stats, admin flush): a word + character TF-IDF and Logistic Regression classifier routes each query to one of 27 support intents, and a Groq-hosted LLM writes the reply from that intent's reference responses.",
    "Put a Redis exact-match cache in front of the LLM, keyed on a SHA-256 of the normalized query with TTL expiry. Cache hits answer in about 10 ms (p50) against about 520 ms for an LLM call, and 68 of 100 LLM calls were avoided in a simulated Zipf workload.",
    "Kept cached answers safe: order-specific intents and low-confidence queries bypass the cache. After \"how do I track my order?\" was wrongly rejected, I recalibrated the confidence threshold from 0.50 to 0.35 using the validation split's confidence percentiles.",
    "Trained on the Bitext customer-support dataset (26,872 rows, 80/10/10 stratified split) to 0.999 test accuracy, and kept a separate messy-query set (11/20 correct) to measure real phrasing honestly.",
    "Made it deployable: per-visitor rate limiting that cannot be dodged with a spoofed X-Forwarded-For header, LLM timeouts with fallbacks, a global LLM call cap sized to Groq's token limit, a pytest suite (cache hits, TTL, flush, LLM failure), Docker Compose and a Render blueprint.",
  ],
  stats: [
    { value: "10 ms", label: "Cache-hit p50", note: "vs ~520 ms when the LLM is called" },
    { value: "68 / 100", label: "LLM calls avoided", note: "per run, simulated Zipf traffic" },
    { value: "0.999", label: "Intent test accuracy", note: "27 intents · Bitext dataset" },
  ],
};

export interface Metric {
  value: number;
  prefix?: string;
  suffix?: string;
  display?: string;
  label: string;
  source: string;
  href: string;
}

export const metrics: Metric[] = [
  { value: 10, suffix: " ms", label: "Cache-hit latency (p50)", source: "vs ~520 ms LLM call · ChatBotV2, Retech AI internship", href: "/about#experience" },
  { value: 68, suffix: "%", label: "LLM calls avoided", source: "Redis cache in front of the LLM · ChatBotV2", href: "/about#experience" },
  { value: 2, suffix: "nd", label: "Place, HackHustle 2.0", source: "TriNetra AI · Saveetha Engineering College", href: "/projects#trinetra" },
  { value: 0, display: "Best", label: "Event award, Drestein 2026", source: "Led prompt.sprint.launch", href: "/about#timeline" },
];

export interface Capability {
  name: string;
  description: string;
  /** Where this skill is actually demonstrated. */
  proof: { label: string; href: string }[];
}

export const capabilities: Capability[] = [
  {
    name: "Java",
    description: "Building reliable backend services with strong typing and JVM performance in mind.",
    proof: [
      { label: "PlanWizz", href: "/projects#planwizz" },
      { label: "DevSecWatch", href: "/projects#devsecwatch" },
    ],
  },
  {
    name: "Spring Boot",
    description: "Production-grade REST APIs and layered service architecture across every real project in this portfolio.",
    proof: [
      { label: "DevSecWatch", href: "/projects#devsecwatch" },
      { label: "TriNetra", href: "/projects#trinetra" },
      { label: "PlanWizz", href: "/projects#planwizz" },
      { label: "CineScope", href: "/projects#cinescope" },
    ],
  },
  {
    name: "Caching",
    description: "Applying Redis to cut redundant reads and expensive calls, and deciding what is safe to cache.",
    proof: [
      { label: "ChatBotV2 · 10 ms hits", href: "/about#experience" },
      { label: "DevSecWatch", href: "/projects#devsecwatch" },
      { label: "Run the scan cache", href: "/projects?run=devsecwatch#devsecwatch" },
    ],
  },
  {
    name: "Messaging",
    description: "Using RabbitMQ and Kafka-compatible brokers to decouple producers from consumers and absorb load spikes.",
    proof: [
      { label: "DevSecWatch", href: "/projects#devsecwatch" },
      { label: "TriNetra", href: "/projects#trinetra" },
      { label: "Run the scan queue", href: "/projects?run=devsecwatch#devsecwatch" },
    ],
  },
  {
    name: "Event-Driven Architecture",
    description: "Modeling systems around events and asynchronous message flow rather than tight coupling.",
    proof: [
      { label: "TriNetra", href: "/projects#trinetra" },
      { label: "Run the claim stream", href: "/projects?run=trinetra#trinetra" },
    ],
  },
  {
    name: "Distributed Systems",
    description: "Designing services that communicate asynchronously across process boundaries instead of sharing memory.",
    proof: [
      { label: "DevSecWatch", href: "/projects#devsecwatch" },
      { label: "TriNetra", href: "/projects#trinetra" },
    ],
  },
  {
    name: "Microservices",
    description: "Splitting a system into independently deployable services connected through queues and APIs.",
    proof: [
      { label: "DevSecWatch", href: "/projects#devsecwatch" },
      { label: "TriNetra", href: "/projects#trinetra" },
    ],
  },
  {
    name: "System Design",
    description: "Breaking a single monolith's worth of responsibility into services that scale and fail independently.",
    proof: [
      { label: "Case studies", href: "/projects" },
      { label: "Run the CSP solver", href: "/projects?run=planwizz#planwizz" },
    ],
  },
];

export const engineeringFocus = [
  "Distributed Systems",
  "Event-Driven Architecture",
  "Microservices",
  "Backend Performance",
  "Caching Strategies",
  "System Design",
  "Production-grade Spring Boot applications",
  "Building interactive products that explain backend engineering concepts",
];

export const toolbox: { group: string; items: string[] }[] = [
  { group: "Core", items: ["Java", "Spring Boot", "REST APIs"] },
  { group: "Data", items: ["PostgreSQL", "Redis"] },
  { group: "Python & ML", items: ["Python", "FastAPI", "scikit-learn", "LLM APIs"] },
  { group: "Messaging", items: ["RabbitMQ", "Kafka", "Messaging Systems"] },
  { group: "Architecture", items: ["Distributed Systems", "Event-Driven Architecture", "Microservices", "Caching"] },
];

/* -------------------------------------------------------------------------- */
/* Projects                                                                    */
/* -------------------------------------------------------------------------- */

export interface Project {
  id: string;
  title: string;
  kicker: string;
  description: string;
  tech: string[];
  highlights: string[];
  specs: { label: string; value: string }[];
  recognition?: string;
  link?: string;
  /** Text for the link button (default "Live demo"). */
  linkLabel?: string;
  repoLink: string;
  repoLabel?: string;
  warning?: string;
  diagramCaption: string;
  altText: string;
  featured?: boolean;
  /** Label of the in-page simulation, when the project has one. */
  sim?: string;
}

export const projects: Project[] = [
  {
    id: "devsecwatch",
    title: "DevSecWatch",
    kicker: "Distributed vulnerability analyzer",
    description:
      "An AI-powered security vulnerability analysis platform built using a distributed microservices architecture.",
    tech: ["Spring Boot", "Semgrep", "RabbitMQ", "PostgreSQL", "Redis", "FastAPI", "Groq LLM", "WebSocket", "OAuth2"],
    highlights: [
      "Microservices architecture with API gateway proxy and background job delegation",
      "Scans code with Semgrep (run in a Docker sandbox) and suggests an LLM-written fix for each finding",
      "Asynchronous repository cloning and vulnerability scanning workflow",
      "RabbitMQ task coordination across scan, AI enrichment, and cancellation queues",
      "Python AI agent enricher powered by Groq's Llama-3.3-70b",
      "Upstash Redis caching layer preventing duplicate scanner API requests",
      "PostgreSQL Neon persistence of compiled scan reports",
      "RESTful API endpoints secured by JWT authentication",
      "WebSocket/STOMP gateway publishing live process updates to clients",
    ],
    specs: [
      { label: "Primary database", value: "PostgreSQL (Neon)" },
      { label: "Message queue", value: "RabbitMQ (CloudAMQP)" },
      { label: "Cache store", value: "Redis (Upstash)" },
      { label: "Architecture", value: "Spring microservices" },
      { label: "Deployment", value: "Docker containers" },
    ],
    repoLink: "https://github.com/Sanjai-Quest/DevSecWatch",
    diagramCaption:
      "Scan jobs are queued asynchronously in RabbitMQ; workers clone the repo, check Redis before calling scanners, persist reports to PostgreSQL and ask the AI service to explain the findings.",
    sim: "Scan pipeline",
    altText:
      "Architecture diagram of DevSecWatch. A Vite client talks to a Spring Boot gateway API, which reads from Redis and PostgreSQL and publishes scan jobs to RabbitMQ. A Spring Boot worker service consumes jobs, uses Redis and PostgreSQL, and calls a FastAPI AI service, which queries the Groq LLM or the OSV vulnerability API.",
    featured: true,
  },
  {
    id: "reelagent",
    title: "Reel Agent",
    kicker: "Telegram agent for saved reels",
    description:
      "A Telegram agent that turns saved Instagram reels into notes good enough to never rewatch them, plans them into your free time, finds hackathons that fit you, and turns creators' LeetCode PDFs into daily study plans. Runs 24/7 on a small Azure VM.",
    tech: ["Python", "python-telegram-bot", "Groq", "Whisper", "RapidOCR", "yt-dlp", "Gemini", "Azure"],
    highlights: [
      "Share a reel: yt-dlp downloads it, RapidOCR reads the screen, Whisper on Groq transcribes it, and gpt-oss-120b writes the notes",
      "The model's answer is checked in code: a deadline stays only if its exact words are in the reel, and invented links become [unverified link]",
      "Sorts each reel into one of 17 kinds with an urgency, then plans it into your free slots: deadline first, then urgency, then oldest",
      "Turns a creator's PDF, link or GitHub repo into a daily study plan; Stuck gives a hint, never the answer",
      "Company-wise LeetCode: pick a company and period from a 470-folder repo and it plans that list, most asked first",
      "Events radar: checks Devpost, Unstop, Devfolio and Luma every morning for events that fit you",
      "Reels run on their own loop and reminders on a separate thread, so a slow website never holds up a reel",
      "Found a silent reel-loss bug with a py-spy dump on the server: a U+2028 in a caption was splitting a queue line",
      "Never submits, registers or pays for you: it drafts, plans and reminds",
    ],
    specs: [
      { label: "Interface", value: "Telegram bot, single user" },
      { label: "Notes engine", value: "Groq gpt-oss-120b · Gemini" },
      { label: "Speech · OCR", value: "Whisper on Groq · RapidOCR" },
      { label: "Storage", value: "JSON files on disk" },
      { label: "Runtime", value: "Azure VM · systemd · 24/7" },
    ],
    link: "https://t.me/ReelAgentAI_bot",
    linkLabel: "Open in Telegram",
    repoLink: "https://github.com/Sanjai-Quest/Reel_Agent",
    warning: "The bot is private: it works only for its owner. Open it and it replies with a short note on what it is; the Run it tab shows the full flow.",
    diagramCaption:
      "The bot queues each shared reel; the worker downloads it, reads the screen and the audio, asks the LLM for notes, checks them against the reel's own text and sends the result card. A separate thread plans, reminds and scans event sites.",
    sim: "Telegram chat",
    altText:
      "Architecture diagram of Reel Agent. An Instagram reel is shared to a Telegram bot, which appends it to an inbox queue. A reel worker downloads it with yt-dlp, runs OCR and a Whisper transcript, asks an LLM on Groq or Gemini for notes, and passes them through code checks that store results as JSON and send the result card back through the bot. A housekeeping thread reads the same data, pulls hackathons from event sites and sends plans and reminders through the bot.",
    featured: true,
  },
  {
    id: "trinetra",
    title: "TriNetra AI",
    kicker: "Return-fraud detection · hackathon 2nd place",
    description:
      "A multilayered fraud detection system developed for retail environments to identify suspicious return and refund claims.",
    tech: ["Spring Boot", "Kafka (Redpanda)", "FastAPI", "NetworkX", "Celery", "D3.js", "DPDPA compliance"],
    highlights: [
      "Multilayered transaction analyzer identifying retail purchasing fraud",
      "State-machine return claims manager integrated with Spring Boot APIs",
      "Redpanda Kafka-API messaging broker broadcasting events to parallel subscribers",
      "AI fraud engine running parallel EXIF, ELA, pHash, CLIP, and OCR detectors",
      "Graph database engine mapping fraud-ring connections using NetworkX",
      "Asynchronous tasks worker pipeline using Celery and Python workers",
      "Tiered scoring engine outputting unified risk indicators (0–100)",
      "DPDPA compliance layer enforcing data retention and manual review rules",
    ],
    specs: [
      { label: "Primary database", value: "PostgreSQL" },
      { label: "Event backbone", value: "Redpanda (Kafka API)" },
      { label: "Architecture", value: "Event-driven services" },
      { label: "Recognition", value: "HackHustle 2.0 — 2nd prize" },
    ],
    recognition: "2nd place · HackHustle 2.0",
    repoLink: "https://github.com/Sanjai-Quest/TriNetra-AI",
    diagramCaption:
      "A return claim triggers five fraud checks running at the same time — on the photo, receipt, carrier record, customer history, and account links. Results combine into one risk score.",
    sim: "Claim stream",
    altText:
      "Architecture diagram of TriNetra AI. A customer portal and an admin dashboard go through a Traefik API gateway to a Spring Boot return API, a FastAPI fraud engine and a NetworkX graph service. Events flow into a Redpanda stream, fan out to five Celery fraud-detection workers, and are combined by a score aggregator that writes results to Redis and audit logs to PostgreSQL. Prometheus and Grafana observe the stream.",
    featured: true,
  },
  {
    id: "planwizz",
    title: "PlanWizz",
    kicker: "Constraint-satisfaction timetable engine",
    description:
      "An intelligent timetable generation platform that transforms raw university enrollment PDFs into optimized, clash-free academic schedules. 700+ students registered to use it, replacing manual timetable planning.",
    tech: ["Spring Boot", "Java", "React", "Tailwind CSS", "PDF Processing", "CSP Algorithms"],
    highlights: [
      "700+ students registered to use it, replacing manual timetable planning",
      "Constraint Satisfaction Problem (CSP) based scheduling engine",
      "Automatic PDF parsing for enrollment data",
      "Clash-free timetable generation",
      "Backtracking with early constraint checks: faculty preferences, free weekdays, time-slot clashes and course-load limits",
      "Searchable course selection",
      "Responsive React interface",
      "Production-ready Spring Boot backend architecture",
    ],
    specs: [
      { label: "Users", value: "700+ students registered" },
      { label: "Data store", value: "In-memory store" },
      { label: "Architecture", value: "Monolith" },
      { label: "Deployment", value: "Render PaaS" },
    ],
    link: "https://planwizz-frontend-2x1o.onrender.com/",
    repoLink: "https://github.com/Sanjai-Quest/PlanWiz_TimeTable-SEC",
    warning: "Hosted on a free-tier plan — the first request may take 20–50s while the instance wakes up.",
    diagramCaption: "PDF inputs run through the Spring API service, which parses them and hands the constraints to the CSP solver.",
    sim: "CSP solver",
    altText:
      "Architecture diagram of PlanWizz. A React frontend calls a Spring Boot API core, which parses raw documents with a PDF parser and routes scheduling constraints to a CSP engine.",
    featured: true,
  },
  {
    id: "dunesday",
    title: "DunesDay",
    kicker: "Explainable box-office prediction",
    description:
      "A full-stack AI application to predict movie box office performance (Opening Weekend and Total Gross) and compare two movies side by side.",
    tech: ["XGBoost", "FastAPI", "React", "SHAP", "Recharts"],
    highlights: [
      "Dual prediction: Opening Weekend and Total Revenue, using XGBoost",
      "Side-by-side comparison of two movies",
      "Explainable AI — surfaces the top 5 SHAP features driving each prediction",
      "Interactive \"tweak\" controls (budget, star power via crew) with instant re-prediction",
      "Dark-mode, glassmorphism UI",
    ],
    specs: [
      { label: "Model", value: "XGBoost (scikit-learn)" },
      { label: "Explainability", value: "SHAP feature analysis" },
      { label: "Architecture", value: "FastAPI + React SPA" },
      { label: "Deployment", value: "Render PaaS" },
    ],
    link: "https://dunesday-frontend-sm6b.onrender.com/",
    repoLink: "https://github.com/Sanjai-Quest/DunesDay_Pred",
    warning: "Frontend and FastAPI backend run on Render's free tier — the first request may take 20–50s to wake up.",
    diagramCaption: "The FastAPI prediction service queries the XGBoost model and returns SHAP explanations alongside every prediction.",
    altText:
      "Architecture diagram of DunesDay. A React SPA calls a FastAPI backend, which runs predictions through an XGBoost model and calculates SHAP explainability values.",
  },
  {
    id: "cinescope",
    title: "CineScope",
    kicker: "Relational data foundations",
    description:
      "A Spring Boot project demonstrating relational dataset ingestion and handling via MySQL — the simpler, foundational counterpart.",
    tech: ["Spring Boot", "MySQL", "JPA/Hibernate"],
    highlights: [
      "Ingestion framework parsing large relational media datasets",
      "Entity relationship design mapping movies, genres, and directors",
      "JPA / Hibernate object-relational mapping logic",
      "Foundational single-node architecture optimized for relational queries",
      "MySQL transactional persistence with optimized indexing",
    ],
    specs: [
      { label: "Primary database", value: "MySQL (Local/RDS)" },
      { label: "ORM", value: "Hibernate JPA" },
      { label: "Architecture", value: "Monolithic relational service" },
    ],
    repoLink: "https://github.com/Sanjai-Quest/CineScope",
    diagramCaption: "A single Spring Boot service maps movies, genres and directors through JPA/Hibernate onto an indexed MySQL schema.",
    altText:
      "Architecture diagram of CineScope. A dataset ingestion step feeds a Spring Boot service, which persists entities through JPA/Hibernate into MySQL.",
  },
];

/* -------------------------------------------------------------------------- */
/* Timeline                                                                    */
/* -------------------------------------------------------------------------- */

export interface Milestone {
  date: string;
  title: string;
  subtitle: string;
  description: string;
  tech?: string[];
  image?: { src: string; alt: string; portrait?: boolean };
  award?: { title: string; org: string; event: string };
  href?: string;
  current?: boolean;
}

export const milestones: Milestone[] = [
  {
    date: "Dec 2024",
    title: "AI Internship · ChatBotV2",
    subtitle: "Retech Solutions · AI Intern",
    description:
      "Started in AI. Built ChatBotV2, a customer-support chatbot: a TF-IDF classifier routes each query to one of 27 intents, a Groq-hosted LLM writes the reply, and a Redis cache answers repeated questions in about 10 ms instead of calling the LLM again.",
    tech: ["Python", "FastAPI", "scikit-learn", "Groq LLM", "Redis"],
    href: "/about#experience",
  },
  {
    date: "2025",
    title: "Switched to Java Backend",
    subtitle: "Third year · new focus",
    description:
      "Moved my focus from AI to Java backend engineering: Spring Boot, REST APIs, relational databases, messaging and caching. Every project from here on is built on that stack.",
    tech: ["Java", "Spring Boot", "PostgreSQL", "REST APIs"],
  },
  {
    date: "2025",
    title: "No Code Rush · 2nd Prize",
    subtitle: "Hackathon · six hours",
    description:
      "Developed backend components and student-profile data structures for a career-guidance platform, built in a six-hour hackathon. Won 2nd prize.",
    tech: ["Backend", "Data Structures", "Hackathon"],
  },
  {
    date: "Dec 2025",
    title: "PlanWizz Engine Design",
    subtitle: "Constraint Satisfaction Problem",
    description:
      "Engineered a constraint-based scheduling processor that parses complex raw enrollment PDFs and automatically compiles conflict-free course combinations. 700+ students registered to use it, replacing manual timetable planning.",
    tech: ["Spring Boot", "CSP Algorithms", "PDF Parsing", "React"],
    href: "/projects#planwizz",
  },
  {
    date: "Jan – Oct 2026",
    title: "DevSecWatch Integration",
    subtitle: "Distributed Vulnerability Analyzer",
    description:
      "Built a vulnerability scanning pipeline using microservices and background job brokers: Semgrep scans each repository and an LLM explains every finding and suggests a fix, stored with the report in PostgreSQL.",
    tech: ["RabbitMQ", "Semgrep", "Redis Caching", "Spring Security", "Docker"],
    href: "/projects#devsecwatch",
  },
  {
    date: "Mar 2026",
    title: "TriNetra AI",
    subtitle: "Hackathon 2nd Place — Return-Fraud Detection",
    description:
      "Built a multi-signal fraud detection platform for return/refund claims — a six-detector fraud engine (image forensics + behavioral signals), graph-based ring detection with NetworkX, and a DPDPA-compliant consent/audit layer, all fed through a Kafka event backbone. Won 2nd place at Saveetha Engineering College's HackHustle 2.0.",
    tech: ["Kafka", "FastAPI", "NetworkX", "Celery", "DPDPA Compliance"],
    image: {
      src: "/img/trinetra-winner.webp",
      alt: "Sanjai holding the 2nd place runner-up certificate at Saveetha Engineering College's HackHustle 2.0 Hackathon",
    },
    href: "/projects#trinetra",
  },
  {
    date: "Sep 2026",
    title: "Drestein prompt.sprint.launch",
    subtitle: "Drestein 2026 · Best Event",
    description:
      "Organized and led an AI-assisted product-building event where participants transformed a problem statement into a working web/app solution within a 4-hour sprint. Coordinated PRD, TRD, BRD, UI/UX, and customer-document workflows while managing the event execution and participant experience.",
    tech: ["AI-Assisted Development", "Product Design", "Event Coordination", "PRD/TRD/BRD", "UI/UX"],
    image: {
      src: "/img/drestein-award.webp",
      alt: "Sanjai holding the Best Event Trophy for Drestein prompt.sprint.launch",
      portrait: true,
    },
    award: { title: "Best Event — prompt.sprint.launch", org: "Saveetha Engineering College", event: "Drestein 2026" },
  },
  {
    date: "Dec 2026",
    title: "REBOUND · F1 Pace Prediction",
    subtitle: "Machine learning · Formula 1",
    description:
      "Predicted how much faster a driver goes after a pit stop. Nine NumPy models, each frozen and pre-registered before scoring; the Huber ridge headline model beat the median baseline on two unseen seasons, including 2026 under new car and tyre rules.",
    tech: ["Python", "NumPy", "pandas", "Streamlit", "pytest"],
    href: "/projects/rebound",
  },
  {
    date: "Dec 2026",
    title: "Reel Agent",
    subtitle: "Telegram agent · runs 24/7 on Azure",
    description:
      "Built a Telegram agent that turns saved Instagram reels into checked notes, plans them into my free time with reminders, finds hackathons that fit me, and turns creators' LeetCode PDFs and repos into daily study plans.",
    tech: ["Python", "Groq", "Whisper", "Telegram", "Azure"],
    href: "/projects#reelagent",
  },
  {
    date: "2026",
    title: "Full-Time Placement",
    subtitle: "In progress",
    description: "Actively interviewing for full-time backend engineering roles. Outcome pending — nothing confirmed yet.",
    current: true,
  },
];

export const glossary = [
  {
    term: "CSP",
    text: "Constraint Satisfaction Problem. A mathematical puzzle where variables must follow strict rules (e.g. generating schedules with zero overlaps).",
  },
  {
    term: "Asynchronous processing",
    text: "Running tasks in the background so the system responds immediately, without making users wait for completion.",
  },
  {
    term: "Distributed systems",
    text: "Multiple backend nodes communicating over networking calls to operate as a single, coordinated system.",
  },
];

/* -------------------------------------------------------------------------- */
/* Routes                                                                      */
/* -------------------------------------------------------------------------- */

export interface RouteDef {
  path: string;
  method: "GET" | "POST";
  label: string;
  service: string;
}

export const routes: RouteDef[] = [
  { path: "/", method: "GET", label: "Home", service: "gateway-service" },
  { path: "/about", method: "GET", label: "About", service: "identity-service" },
  { path: "/projects", method: "GET", label: "Work", service: "catalog-service" },
  { path: "/contact", method: "POST", label: "Contact", service: "messaging-service" },
];
