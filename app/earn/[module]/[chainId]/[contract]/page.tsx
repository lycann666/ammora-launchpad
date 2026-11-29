"use client";

import { use } from "react";
import Link from "next/link";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { capabilities } from "@/lib/sdk-adapters";
import { CapabilityState } from "@/components/ui";

const MODULE_TITLES: Record<string, string> = {
  vaults: "Vaults (Genesis / Yield)",
  staking: "Staking",
  "presale-merkle": "Presale & Merkle distributions",
  "fee-vault": "Creator / Partner FeeVault",
};

export default function EarnDetailPage({
  params,
}: {
  params: Promise<{ module: string; chainId: string; contract: string }>;
}) {
  const { module, chainId, contract } = use(params);
  const chainOk = Number(chainId) === CHAIN_ID;
  const title = MODULE_TITLES[module] ?? module;
  const cap = capabilities().find((c) => c.module === module);

  if (!chainOk) {
    return (
      <div className="container page">
        <h1>Program not found</h1>
        <p className="muted">No earn programs are shown for chain {chainId}. Programs in this profile live on {CHAIN_NAME} ({CHAIN_ID}).</p>
        <Link className="btn" href="/earn">Back to Earn</Link>
      </div>
    );
  }

  return (
    <div className="container page">
      <p className="small muted">
        <Link href="/earn">Earn</Link> · {CHAIN_NAME} ({CHAIN_ID})
      </p>
      <h1>{title}</h1>
      <p className="muted">
        Module <span className="mono">{module}</span> · contract{" "}
        <span className="mono small">{decodeURIComponent(contract)}</span>
      </p>

      {module === "fee-vault" ? (
        <>
          <div className="notice notice-green">
            Creator and partner fees from launched tokens are claimable through the Revenue page, which reads the live
            fee-claim state for your launches.
          </div>
          <Link className="btn btn-primary" href="/revenue">Open Revenue</Link>
        </>
      ) : (
        <CapabilityState
          title={cap?.status === "setup-required" ? "Setup required — deployment not verified" : "No verified deployment on GIWA Sepolia"}
          reason={
            cap?.reason ??
            `The ${title} module has no verified GIWA Sepolia deployment in the SDK catalog. Deposit, participate, withdraw and claim actions are not available until a deployment is verified.`
          }
          actionLabel="View operator capabilities"
          actionHref="/operator?tab=capabilities"
        />
      )}

      <div className="card" style={{ marginTop: 16 }}>
        <dl className="kv">
          <dt>Module</dt>
          <dd>{module}</dd>
          <dt>Status</dt>
          <dd>{cap?.status ?? "blocked-by-deployment"}</dd>
          <dt>Supported operations</dt>
          <dd>{cap?.supportedOperations.length ? cap.supportedOperations.join(", ") : "None verified"}</dd>
          <dt>Chain</dt>
          <dd>{CHAIN_NAME} ({CHAIN_ID})</dd>
        </dl>
        <p className="small muted" style={{ marginBottom: 0 }}>
          No APY or return is shown, because none is sourced or verified. Nothing here sends a transaction.
        </p>
      </div>

      <p style={{ marginTop: 16 }}>
        <Link href="/earn">Back to Earn</Link>
      </p>
    </div>
  );
}
