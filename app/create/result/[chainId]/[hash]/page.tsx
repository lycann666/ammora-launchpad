import Link from "next/link";
import { CHAIN_NAME, explorerTx } from "@/lib/config";
import { DraftSummary } from "./DraftSummary";

export default async function CreateResultPage({
  params,
}: {
  params: Promise<{ chainId: string; hash: string }>;
}) {
  const { chainId, hash } = await params;
  const isTxHash = /^0x[0-9a-fA-F]{64}$/.test(hash);

  return (
    <div className="container page">
      <h1>Launch result</h1>
      <p className="muted">
        Chain {chainId} ({CHAIN_NAME}) · Transaction <span className="mono">{hash}</span>
      </p>

      {isTxHash ? (
        <>
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <h2 style={{ margin: 0 }}>Launch transaction sent</h2>
              <span className="badge badge-green">Submitted</span>
            </div>
            <p className="small muted" style={{ marginTop: 8 }}>
              The create transaction was sent from your wallet. Confirmation is on-chain — check the receipt on the
              explorer. Once confirmed, the new token appears in the discovery scan.
            </p>
            <p className="small">
              <a href={explorerTx(hash)} target="_blank" rel="noreferrer" className="mono">
                View transaction on the GIWA explorer →
              </a>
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
            Your draft stays saved in this browser until you change it. Do not submit the same launch twice.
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
          <dt>Submitted</dt>
          <dd>The transaction was sent. Confirmation is verified on the explorer, not by this page.</dd>
        </dl>
      </div>
    </div>
  );
}
