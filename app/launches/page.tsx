import { Suspense } from "react";
import { DiscoveryFeed } from "@/components/tokens";

export default async function LaunchesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; phase?: string }>;
}) {
  const params = await searchParams;
  const initialQ = params.q ?? "";
  const initialPhase = params.phase ?? "all";

  return (
    <div className="container page">
      <h1>Explore launches</h1>
      <p className="muted">Search and filter every launch on GIWA Sepolia. All figures shown are DEMO sample data, not live chain data.</p>

      <Suspense fallback={<div className="card">Loading launches…</div>}>
        <DiscoveryFeed initialQ={initialQ} initialPhase={initialPhase} />
      </Suspense>
    </div>
  );
}
