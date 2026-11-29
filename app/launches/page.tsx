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
      <p className="muted">Search and filter launches on GIWA Sepolia, read live from the chain via a bounded scan of the launch factory.</p>

      <Suspense fallback={<div className="card">Loading launches…</div>}>
        <DiscoveryFeed initialQ={initialQ} initialPhase={initialPhase} />
      </Suspense>
    </div>
  );
}
