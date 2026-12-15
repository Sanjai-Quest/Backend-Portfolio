/**
 * Architecture diagrams as data. Coordinates are in SVG user units; the
 * <ArchDiagram> component owns every colour, so diagrams stay on-theme.
 */

export type NodeTone =
  | "client"
  | "gateway"
  | "service"
  | "data"
  | "broker"
  | "worker"
  | "ai"
  | "external"
  | "observe";

export type EdgeKind = "sync" | "publish" | "consume" | "external" | "bus";

export interface DiagramNode {
  id: string;
  label: string;
  sub?: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  tone: NodeTone;
  /** Optional explanation shown when the node is selected. */
  details?: { whatIs: string; whatFor: string };
  /** Optional in-page anchor the node links to. */
  href?: string;
}

export interface DiagramEdge {
  d: string;
  kind: EdgeKind;
  /** Draw arrowhead at the end (default true). */
  arrow?: boolean;
  /** Animate a packet along this edge (default true for non-bus edges). */
  packet?: boolean;
}

export interface Diagram {
  width: number;
  height: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  legend: EdgeKind[];
}

const devsecwatch: Diagram = {
  width: 600,
  height: 315,
  legend: ["sync", "publish", "consume", "external"],
  nodes: [
    { id: "client", label: "VITE CLIENT", sub: "Browser UI", x: 240, y: 15, tone: "client" },
    { id: "gateway", label: "GATEWAY API", sub: "Spring Boot :8080", x: 240, y: 75, tone: "gateway" },
    { id: "redis", label: "REDIS 7", sub: "Cache :6379", x: 60, y: 135, tone: "data" },
    { id: "pg", label: "POSTGRESQL 15", sub: "Database :5433", x: 240, y: 135, tone: "data" },
    { id: "rabbit", label: "RABBITMQ 3", sub: "Broker :5672", x: 420, y: 135, tone: "broker" },
    { id: "worker", label: "WORKER SERVICE", sub: "Spring Boot :8081", x: 420, y: 205, tone: "worker" },
    { id: "ai", label: "AI SERVICE", sub: "FastAPI :8000", x: 240, y: 265, tone: "ai" },
    { id: "ext", label: "GROQ / OSV API", sub: "Third-party", x: 60, y: 265, tone: "external" },
  ],
  edges: [
    { d: "M 300 55 V 75", kind: "sync" },
    { d: "M 240 95 H 120 V 135", kind: "sync" },
    { d: "M 300 115 V 135", kind: "sync" },
    { d: "M 360 95 H 480 V 135", kind: "publish" },
    { d: "M 480 175 V 205", kind: "consume" },
    { d: "M 420 220 H 300 V 175", kind: "sync" },
    { d: "M 480 245 V 255 H 120 V 175", kind: "sync", packet: false },
    { d: "M 420 232 H 385 V 285 H 360", kind: "sync" },
    { d: "M 240 285 H 180", kind: "external" },
  ],
};

const trinetra: Diagram = {
  width: 600,
  height: 490,
  legend: ["sync", "publish", "consume", "external"],
  nodes: [
    { id: "portal", label: "CUSTOMER PORTAL", sub: "Claims intake UI", x: 50, y: 15, w: 130, tone: "client" },
    { id: "admin", label: "ADMIN DASHBOARD", sub: "D3.js risk console", x: 420, y: 15, w: 130, tone: "client" },
    { id: "gw", label: "API GATEWAY", sub: "Traefik edge proxy", x: 230, y: 75, w: 140, tone: "gateway" },
    { id: "ret", label: "RETURN API", sub: "Spring Boot state machine", x: 40, y: 135, w: 140, tone: "service" },
    { id: "fraud", label: "FRAUD ENGINE", sub: "FastAPI · 6 detectors", x: 230, y: 135, w: 140, tone: "ai" },
    { id: "graph", label: "GRAPH SERVICE", sub: "NetworkX ring check", x: 420, y: 135, w: 140, tone: "worker" },
    { id: "stream", label: "EVENT STREAM", sub: "Redpanda · Kafka API", x: 220, y: 215, w: 160, tone: "broker" },
    { id: "obs", label: "PROMETHEUS + GRAFANA", sub: "Observability", x: 420, y: 215, w: 140, tone: "observe" },
    {
      id: "workers",
      label: "5 FRAUD-DETECTION WORKERS · CELERY",
      sub: "Image · Receipt · Carrier · Behavioral · Graph",
      x: 150,
      y: 295,
      w: 300,
      h: 46,
      tone: "worker",
    },
    { id: "agg", label: "SCORE AGGREGATOR", sub: "0–100 risk engine", x: 230, y: 375, w: 140, tone: "gateway" },
    { id: "redis", label: "REDIS (RESULTS)", sub: "Temporary cache :6379", x: 110, y: 440, w: 160, tone: "data" },
    { id: "pg", label: "POSTGRESQL", sub: "Immutable audit logs", x: 330, y: 440, w: 160, tone: "data" },
  ],
  edges: [
    { d: "M 115 55 V 65 H 300 V 75", kind: "sync" },
    { d: "M 485 55 V 65 H 300 V 75", kind: "sync" },
    { d: "M 300 115 V 125 H 110 V 135", kind: "sync" },
    { d: "M 300 115 V 135", kind: "sync" },
    { d: "M 300 115 V 125 H 490 V 135", kind: "sync" },
    { d: "M 110 175 V 195 H 300", kind: "publish", arrow: false },
    { d: "M 490 175 V 195 H 300", kind: "publish", arrow: false },
    { d: "M 300 175 V 215", kind: "publish" },
    { d: "M 300 255 V 295", kind: "consume" },
    { d: "M 300 341 V 375", kind: "consume" },
    { d: "M 300 415 V 428 H 190 V 440", kind: "sync" },
    { d: "M 300 415 V 428 H 410 V 440", kind: "sync" },
    { d: "M 420 235 H 380", kind: "external", arrow: false, packet: false },
  ],
};

const planwizz: Diagram = {
  width: 600,
  height: 205,
  legend: ["sync", "publish"],
  nodes: [
    { id: "fe", label: "REACT FRONTEND", sub: "Schedule planner UI", x: 240, y: 15, tone: "client" },
    { id: "api", label: "SPRING BOOT API", sub: "planwizz-core", x: 240, y: 85, tone: "gateway" },
    { id: "pdf", label: "PDF PARSER", sub: "Data ingest node", x: 100, y: 155, tone: "worker" },
    { id: "csp", label: "CSP ENGINE", sub: "Constraint solver", x: 380, y: 155, tone: "ai" },
  ],
  edges: [
    { d: "M 300 55 V 85", kind: "sync" },
    { d: "M 240 105 H 160 V 155", kind: "publish" },
    { d: "M 360 105 H 440 V 155", kind: "publish" },
  ],
};

const dunesday: Diagram = {
  width: 600,
  height: 205,
  legend: ["sync", "publish"],
  nodes: [
    { id: "spa", label: "REACT SPA", sub: "Tweaks & predictor UI", x: 240, y: 15, tone: "client" },
    { id: "api", label: "FASTAPI API", sub: "dunesday-service", x: 240, y: 85, tone: "gateway" },
    { id: "model", label: "XGBOOST MODEL", sub: "SHAP explainable AI", x: 240, y: 155, tone: "ai" },
  ],
  edges: [
    { d: "M 300 55 V 85", kind: "sync" },
    { d: "M 300 125 V 155", kind: "publish" },
  ],
};

const cinescope: Diagram = {
  width: 600,
  height: 90,
  legend: ["sync"],
  nodes: [
    { id: "ds", label: "DATASET INGEST", sub: "Relational media data", x: 10, y: 25, tone: "external" },
    { id: "api", label: "SPRING BOOT", sub: "cinescope-service", x: 165, y: 25, tone: "gateway" },
    { id: "orm", label: "JPA / HIBERNATE", sub: "ORM layer", x: 320, y: 25, tone: "service" },
    { id: "db", label: "MYSQL", sub: "Indexed schema", x: 470, y: 25, tone: "data" },
  ],
  edges: [
    { d: "M 130 45 H 165", kind: "sync" },
    { d: "M 285 45 H 320", kind: "sync" },
    { d: "M 440 45 H 470", kind: "sync" },
  ],
};

/** Conceptual runtime this portfolio is modelled on (rendered in the Lab). */
export const runtimeTopology: Diagram = {
  width: 600,
  height: 300,
  legend: ["sync", "publish"],
  nodes: [
    {
      id: "client",
      label: "CLIENT EDGE",
      sub: "Web browser",
      x: 240,
      y: 10,
      tone: "client",
      details: {
        whatIs: "React and TypeScript single-page application executing inside the browser environment.",
        whatFor: "Serves as the frontend edge, parsing URL paths, managing local UI states, and rendering visual telemetry components.",
      },
    },
    {
      id: "gateway",
      label: "API GATEWAY",
      sub: "gateway.internal",
      x: 240,
      y: 85,
      tone: "gateway",
      details: {
        whatIs: "An edge proxy routing controller handling incoming client requests.",
        whatFor: "Acts as the unified point of entry, proxying page requests and telemetry payloads downstream to backend hosts.",
      },
    },
    {
      id: "cache",
      label: "DISTRIBUTED CACHE",
      sub: "redis.internal",
      x: 40,
      y: 165,
      tone: "data",
      href: "#cache",
      details: {
        whatIs: "An in-memory key-value database buffer powered by Redis.",
        whatFor: "Caches service records and static inventory payloads to bypass PostgreSQL queries and minimize response latency.",
      },
    },
    {
      id: "catalog",
      label: "SERVICE CATALOG",
      sub: "catalog.internal",
      x: 240,
      y: 165,
      tone: "service",
      details: {
        whatIs: "An administrative service controller managing project configuration metadata.",
        whatFor: "Decouples query routes, keeps registry configurations synced, and triggers message buffers when status changes occur.",
      },
    },
    {
      id: "db",
      label: "POSTGRESQL",
      sub: "postgres.internal",
      x: 440,
      y: 165,
      tone: "data",
      details: {
        whatIs: "A relational database management storage system.",
        whatFor: "Maintains structured repository records, logs persistent deployment stats, and tracks static metadata records.",
      },
    },
    {
      id: "queue",
      label: "MESSAGE QUEUE",
      sub: "rabbitmq.internal",
      x: 140,
      y: 250,
      tone: "broker",
      href: "#queue",
      details: {
        whatIs: "A reliable message broker exchange utilizing RabbitMQ.",
        whatFor: "Decouples task scheduling by holding heavy catalog scan jobs until background processing instances can consume them.",
      },
    },
    {
      id: "events",
      label: "EVENT PIPELINE",
      sub: "kafka.internal",
      x: 340,
      y: 250,
      tone: "broker",
      href: "#events",
      details: {
        whatIs: "An event broker log distributor powered by Kafka.",
        whatFor: "Publishes high-frequency transaction updates, pipeline telemetry packets, and log streams for the admin views.",
      },
    },
  ],
  edges: [
    { d: "M 300 50 V 85", kind: "sync" },
    { d: "M 240 105 H 100 V 165", kind: "sync" },
    { d: "M 300 125 V 165", kind: "sync" },
    { d: "M 360 105 H 500 V 165", kind: "sync" },
    { d: "M 300 205 V 228 H 200 V 250", kind: "publish" },
    { d: "M 300 205 V 228 H 400 V 250", kind: "publish" },
  ],
};

export const projectDiagrams: Record<string, Diagram> = {
  devsecwatch,
  trinetra,
  planwizz,
  dunesday,
  cinescope,
};
