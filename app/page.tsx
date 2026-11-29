"use client";

import { Suspense, useEffect, useState } from "react";
import { LiveSummary } from "@/components/ui";
import { DiscoveryFeed } from "@/components/tokens";
import { livePhase, type LiveToken } from "@/lib/live";

export default function HomePage() {
  const [summary, setSummary] = useState<{ count: number; graduated: number; near: number; headBlock: string } | null>(null);

  useEffect(() => {
    fetch("/api/tokens?window=10000")
      .then((r) => r.json())
      .then((j) => {
        if (Array.isArray(j.tokens)) {
          const tokens = j.tokens as LiveToken[];
          setSummary({
            count: tokens.length,
            graduated: tokens.filter((t) => livePhase(t) === "graduated").length,
            near: tokens.filter((t) => livePhase(t) === "near" || livePhase(t) === "target-reached").length,
            headBlock: String(j.scan?.headBlock ?? ""),
          });
        }
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="container page">
      <h1>Discover launches</h1>
      <p className="muted">Browse token launches on GIWA Sepolia. Every row below is read live from the chain — no invented prices, holders or volumes.</p>

      {summary ? (
        <LiveSummary count={summary.count} graduated={summary.graduated} near={summary.near} headBlock={summary.headBlock} />
      ) : null}

      <Suspense fallback={<div className="card">Loading launches…</div>}>
        <DiscoveryFeed />
      </Suspense>
    </div>
  );
}
