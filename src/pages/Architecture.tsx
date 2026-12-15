import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, MousePointerClick } from "lucide-react";
import { runtimeTopology, type DiagramNode } from "../data/diagrams";
import { ArchDiagram } from "../components/ArchDiagram";
import { Seo } from "../components/Seo";
import { CacheSim } from "../components/lab/CacheSim";
import { KafkaSim } from "../components/lab/KafkaSim";
import { RabbitSim } from "../components/lab/RabbitSim";
import { Container, PageHeader, Reveal } from "../components/ui/primitives";

const SIMS = [
  { id: "cache", label: "Cache-aside · Redis" },
  { id: "events", label: "Partitions · Kafka" },
  { id: "queue", label: "Fan-out · RabbitMQ" },
];

export const Architecture: React.FC = () => {
  const [selected, setSelected] = useState<DiagramNode | null>(runtimeTopology.nodes[1]);

  return (
    <>
      <Seo
        title="Systems Lab — Sanjai L"
        description="Interactive backend simulations by Sanjai L: Redis cache-aside hit/miss with TTLs, Kafka key-based partitioning with a dead-letter topic, and RabbitMQ fan-out with dead-lettering."
        path="/architecture"
      />
      <PageHeader
        path="/architecture"
        service="topology-service"
        title={
          <>
            Systems Lab. <span className="text-ink-3">Press the buttons, watch the packets.</span>
          </>
        }
        lede="The three patterns I reach for most — caching, partitioned event streams and work queues — rebuilt as small simulations. They run entirely in your browser with simulated timings; the real implementations live in the project repositories."
      >
        <nav aria-label="Simulations" className="mt-10 flex flex-wrap gap-3">
          {SIMS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong bg-surface-2/80 px-4 font-mono text-[13px] text-ink-2 transition-colors hover:border-accent/50 hover:text-accent"
            >
              {s.label} <ArrowDown size={14} aria-hidden="true" />
            </a>
          ))}
        </nav>
      </PageHeader>

      <Container>
        <section aria-labelledby="topo-title" className="py-20 md:py-28">
          <Reveal>
            <div className="mb-10 max-w-2xl">
              <h2 id="topo-title" className="font-display text-3xl font-semibold tracking-[-0.005em] text-ink md:text-[2.6rem]">
                Reference topology
              </h2>
              <p className="mt-4 text-[17px] leading-relaxed text-ink-2">
                The conceptual runtime this portfolio is modelled on. Select a node to see what it is and why it exists.
              </p>
            </div>
          </Reveal>
          <Reveal>
            <div className="panel corners grid grid-cols-1 gap-6 p-4 md:p-8 lg:grid-cols-[1.5fr_1fr] lg:gap-10">
              <div>
                <div className="mb-3 flex items-center gap-2 font-mono text-[11px] text-ink-3">
                  <MousePointerClick size={13} aria-hidden="true" /> click or tab to a node
                </div>
                <ArchDiagram
                  diagram={runtimeTopology}
                  label="Reference topology: client edge to API gateway, which talks to a Redis cache, a service catalog and PostgreSQL; the catalog publishes to RabbitMQ and Kafka."
                  selectedId={selected?.id}
                  onSelect={setSelected}
                />
              </div>
              <div className="rounded-xl border border-line bg-bg/60 p-5 md:p-6" aria-live="polite">
                <AnimatePresence mode="wait">
                  {selected?.details && (
                    <motion.div
                      key={selected.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                    >
                      <p className="font-mono text-[11px] text-ink-3">{selected.sub}</p>
                      <h3 className="mt-1 font-display text-2xl font-semibold tracking-[-0.005em] text-ink">
                        {selected.label.charAt(0) + selected.label.slice(1).toLowerCase()}
                      </h3>
                      <dl className="mt-5 space-y-4">
                        <div>
                          <dt className="font-mono text-[11px] uppercase tracking-wider text-accent">What it is</dt>
                          <dd className="mt-1 text-[15px] leading-relaxed text-ink-2">{selected.details.whatIs}</dd>
                        </div>
                        <div>
                          <dt className="font-mono text-[11px] uppercase tracking-wider text-accent">What it's for</dt>
                          <dd className="mt-1 text-[15px] leading-relaxed text-ink-2">{selected.details.whatFor}</dd>
                        </div>
                      </dl>
                      {selected.href && (
                        <a
                          href={selected.href}
                          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-strong"
                        >
                          Run this in the lab <ArrowDown size={15} aria-hidden="true" />
                        </a>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </Reveal>
        </section>

        <CacheSim />
        <KafkaSim />
        <RabbitSim />
      </Container>
    </>
  );
};
