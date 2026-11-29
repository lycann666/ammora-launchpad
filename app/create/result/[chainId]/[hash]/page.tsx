import Link from "next/link";
import { CHAIN_NAME } from "@/lib/config";
import { DraftSummary } from "./DraftSummary";

export default async function CreateResultPage({
  params,
}: {
  params: Promise<{ chainId: string; hash: string }>;
}) {
  const { chainId, hash } = await params;
  const isDemo = hash.startsWith("demo-");

  return (
    <div className="container page">
      <h1>Launch result</h1>
      <p className="muted">
        Chain {chainId} ({CHAIN_NAME}) · Reference <span className="mono">{hash}</span>
      </p>

      {isDemo ? (
        <>
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <h2 style={{ margin: 0 }}>Token created — Verified (DEMO)</h2>
              <span className="badge badge-green">Verified (DEMO)</span>
              <span className="badge">DEMO</span>
            </div>
            <p className="small muted" style={{ marginTop: 8 }}>
              This is a DEMO verification only. No transaction was sent and no token was created on chain — the
              result records the preview you submitted from the Create wizard.
            </p>
            <DraftSummary />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
              <Link className="btn btn-primary" href="/creator">Go to Creator</Link>
              <Link className="btn" href="/launches">Browse tokens</Link>
              <Link className="btn" href="/create">Create another token</Link>
            </div>
          </div>

          <div className="notice notice-blue">
            <strong>Recovery:</strong> refresh this page to re-check the result — it will not create another token.
            Your draft stays saved in this browser until you change it.
          </div>
        </>
      ) : (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Result not found / unknown hash</h2>
          <p>
            No launch result matches the reference <span className="mono">{hash}</span> on chain {chainId}.
          </p>
          <p className="small muted">
            This can happen if the link was copied wrong, the result expired, or the launch never completed.
            Nothing was sent from this page — no transaction, fee or retry is implied by this result.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link className="btn btn-primary" href="/activity">Check Activity</Link>
            <Link className="btn" href="/create">Start a new launch</Link>
            <Link className="btn" href="/launches">Browse tokens</Link>
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>What the result states mean</h3>
        <dl className="kv">
          <dt>Pending</dt>
          <dd>The launch was submitted but has not been confirmed yet. Wait and refresh — do not submit it again.</dd>
          <dt>Reverted</dt>
          <dd>The launch failed on chain and no token was created. Check the reason, fix the problem, and start a new launch if you want to try again.</dd>
          <dt>Verified</dt>
          <dd>The launch was confirmed and the token exists. In DEMO, “Verified (DEMO)” means the preview flow completed — no on-chain token was created.</dd>
        </dl>
      </div>
    </div>
  );
}
