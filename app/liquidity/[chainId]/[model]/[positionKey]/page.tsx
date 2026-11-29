"use client";

import { use } from "react";
import Link from "next/link";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { capabilities } from "@/lib/sdk-adapters";
import { CapabilityState } from "@/components/ui";

export default function PositionDetailPage({
  params,
}: {
  params: Promise<{ chainId: string; model: string; positionKey: string }>;
}) {
  const { chainId, model, positionKey } = use(params);
  const decodedModel = decodeURIComponent(model);
  const chainOk = Number(chainId) === CHAIN_ID;
  const module = decodedModel === "ARL v1" ? "liquidity-arl" : decodedModel === "ALMM" ? "liquidity-almm" : null;
  const cap = module ? capabilities().find((c) => c.module === module) : undefined;

  if (!chainOk) {
    return (
      <div className="container page">
        <h1>Position not found</h1>
        <p className="muted">No positions are shown for chain {chainId}. Positions in this profile live on {CHAIN_NAME} ({CHAIN_ID}).</p>
        <Link className="btn" href="/liquidity">Back to Liquidity</Link>
      </div>
    );
  }

  return (
    <div className="container page">
      <p className="small muted">
        <Link href="/liquidity">Liquidity</Link> · {CHAIN_NAME} ({CHAIN_ID})
      </p>
      <h1>
        Position <span className="mono small">{decodeURIComponent(positionKey)}</span>
      </h1>
      <p className="muted">
        Model <span className="badge badge-violet">{decodedModel}</span>
      </p>
      <CapabilityState
        title="No verified deployment on GIWA Sepolia"
        reason={
          cap?.reason ??
          `The ${decodedModel} model has no verified GIWA Sepolia deployment in the SDK catalog. Position details, ranges, principal and fees cannot be read, and add / remove / collect / close actions are not available until a deployment is verified.`
        }
        actionLabel="View graduated pools"
        actionHref="/liquidity"
      />
      <div className="card" style={{ marginTop: 16 }}>
        <dl className="kv">
          <dt>Model</dt>
          <dd>{decodedModel}</dd>
          <dt>Position key</dt>
          <dd className="mono small">{decodeURIComponent(positionKey)}</dd>
          <dt>Status</dt>
          <dd>{cap?.status ?? "blocked-by-deployment"}</dd>
          <dt>Supported operations</dt>
          <dd>{cap?.supportedOperations.length ? cap.supportedOperations.join(", ") : "None verified"}</dd>
          <dt>Chain</dt>
          <dd>{CHAIN_NAME} ({CHAIN_ID})</dd>
        </dl>
        <p className="small muted" style={{ marginBottom: 0 }}>
          Nothing here sends a transaction. Graduated launch pools — the only live liquidity in this profile — are
          listed on the Liquidity page.
        </p>
      </div>
      <p style={{ marginTop: 16 }}>
        <Link href="/liquidity">Back to Liquidity</Link>
      </p>
    </div>
  );
}
