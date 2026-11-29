"use client";

import { Suspense, useRef } from "react";
import { DEMO_TOKENS } from "@/lib/demo-data";
import { MarketSummary } from "@/components/ui";
import { DiscoveryFeed, TokenCard } from "@/components/tokens";

function FeaturedStrip() {
  const trackRef = useRef<HTMLDivElement>(null);
  const featured = DEMO_TOKENS.filter((t) => t.featured);

  const scroll = (dir: 1 | -1) => {
    trackRef.current?.scrollBy({ left: dir * 340, behavior: "smooth" });
  };

  if (featured.length === 0) return null;

  return (
    <section aria-label="Featured launches">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0 }}>Featured launches</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-sm" type="button" onClick={() => scroll(-1)} aria-label="Show previous featured launches">
            ← Previous
          </button>
          <button className="btn btn-sm" type="button" onClick={() => scroll(1)} aria-label="Show next featured launches">
            Next →
          </button>
        </div>
      </div>
      <div
        ref={trackRef}
        style={{
          display: "flex",
          gap: 16,
          overflowX: "auto",
          padding: "12px 2px 8px",
          scrollSnapType: "x mandatory",
        }}
      >
        {featured.map((token) => (
          <div key={token.address} style={{ flex: "0 0 320px", maxWidth: "85vw", scrollSnapAlign: "start" }}>
            <TokenCard token={token} />
          </div>
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="container page">
      <h1>Discover launches</h1>
      <p className="muted">Browse new tokens launching on GIWA Sepolia. All figures shown are DEMO sample data, not live chain data.</p>

      <FeaturedStrip />

      <MarketSummary tokens={DEMO_TOKENS} />

      <Suspense fallback={<div className="card">Loading launches…</div>}>
        <DiscoveryFeed />
      </Suspense>
    </div>
  );
}
