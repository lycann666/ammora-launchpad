"use client";

import Link from "next/link";
import { CapabilityState, EmptyState } from "@/components/ui";

export default function RewardsPage() {
  return (
    <div className="container page">
      <h1>Rewards</h1>
      <p className="muted">Points and rewards for using My Launchpad.</p>

      <CapabilityState
        title="No rewards program is configured"
        reason="There is no points program, airdrop, or rewards scheme configured for this app yet. No points exist, no points have been earned, and there is nothing to claim. A program can only exist after the operator approves and configures one."
        actionLabel="Operator overview"
        actionHref="/operator?tab=overview"
      />

      <h2>Program rules</h2>
      <div className="card">
        <p>
          A rewards program needs operator approval and configuration before any points exist.
          Until that happens:
        </p>
        <ul>
          <li>No action in the app earns points — trading, launching, holding or referring earn nothing.</li>
          <li>There is no points balance, no leaderboard, and no reward catalogue.</li>
          <li>No airdrop is promised or scheduled.</li>
        </ul>
        <p className="muted">
          If a program is configured later, its rules — how points are earned, what they are worth,
          and how they are claimed — will be published on this page by the operator. Nothing here
          should be read as a promise of future rewards.
        </p>
      </div>

      <h2>Eligibility</h2>
      <EmptyState
        title="No eligibility criteria yet"
        body="Eligibility is empty until a rewards program is configured. There are no requirements to meet and no one is currently eligible for anything."
      />

      <h2>Your points history</h2>
      <EmptyState
        title="No points history"
        body="You have no points and no points history, because no rewards program is configured. When a program exists, your earned points and their history will appear here."
      />

      <h2>Claim a reward</h2>
      <div className="card">
        <p className="muted">
          Reward claims are disabled: there is no configured program, no claimable reward, and no
          claim contract to call.
        </p>
        <button type="button" className="btn btn-primary" disabled>
          Claim reward
        </button>
        <p className="field-hint">
          Disabled because no rewards program is configured. Claims open only after the operator
          approves and configures a program.
        </p>
      </div>

      <p className="muted small" style={{ marginTop: 24 }}>
        The operator manages rewards configuration from{" "}
        <Link href="/operator?tab=overview">Operator → Overview</Link>. No points, airdrops or
        APR figures are shown here, because none exist.
      </p>
    </div>
  );
}
