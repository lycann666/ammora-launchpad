"use client";

import { use, useState } from "react";
import Link from "next/link";
import { DEMO_ACTIVITY, DEMO_TOKENS } from "@/lib/demo-data";
import { CHAIN_ID, CHAIN_NAME, explorerAddress } from "@/lib/config";
import { shortAddress } from "@/lib/amounts";
import { EmptyState, PhaseBadge } from "@/components/ui";
import { TokenArt, tokenUrl } from "@/components/tokens";

// NOTE: this page is a client component, not a server component. The copy
// button and the report form both need browser interactivity, and a client
// sub-component cannot live in the same file as a server component in
// Next.js — the "use client" boundary is per file. Params are still a
// Promise in Next 15 and are unwrapped here with React.use().
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="btn btn-sm"
      type="button"
      onClick={() => {
        void navigator.clipboard
          .writeText(text)
          .then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          })
          .catch(() => {
            // Clipboard unavailable (e.g. permissions) — the address stays visible above.
          });
      }}
    >
      {copied ? "Copied" : "Copy address"}
    </button>
  );
}

function ReportForm() {
  const [category, setCategory] = useState("impersonation");
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  return (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
      }}
    >
      <label className="field" style={{ marginTop: 0 }} htmlFor="report-category">
        Category
      </label>
      <select
        id="report-category"
        className="select"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        <option value="impersonation">Impersonation</option>
        <option value="scam">Suspected scam</option>
        <option value="spam">Spam</option>
        <option value="other">Other</option>
      </select>
      <label className="field" htmlFor="report-reason">
        Reason
      </label>
      <textarea
        id="report-reason"
        className="textarea"
        rows={3}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="What is wrong with this profile?"
      />
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" type="submit">
          Submit report
        </button>
      </div>
      {submitted ? (
        <div className="notice notice-amber" style={{ marginTop: 12 }}>
          Report delivery is not configured yet — nothing was sent. Your report ({category}
          {reason ? `: ${reason}` : ""}) was not delivered anywhere.
        </div>
      ) : null}
    </form>
  );
}

export default function ProfilePage({
  params,
}: {
  params: Promise<{ chainId: string; address: string }>;
}) {
  const { chainId, address } = use(params);
  const chainIdNum = Number(chainId);
  const isKnownChain = chainIdNum === CHAIN_ID;

  const created = DEMO_TOKENS.filter(
    (t) => t.creator.toLowerCase() === address.toLowerCase(),
  );
  const creatorName = created.length > 0 ? created[0].creatorName : "Unknown creator";
  const activity = DEMO_ACTIVITY.filter((a) =>
    created.some((t) => t.symbol === a.token),
  );
  const socials = created.flatMap((t) => {
    const links: { label: string; href: string }[] = [];
    if (t.website) links.push({ label: `${t.name} — Website`, href: t.website });
    if (t.x) links.push({ label: `${t.name} — X`, href: t.x });
    if (t.telegram) links.push({ label: `${t.name} — Telegram`, href: t.telegram });
    return links;
  });

  return (
    <div className="container page">
      <h1>{creatorName}</h1>
      <p className="muted">
        Public profile · {CHAIN_NAME} (chain {CHAIN_ID}) · DEMO sample data
      </p>

      {!isKnownChain ? (
        <div className="notice notice-amber">
          <div className="strong">Unknown chain in the URL</div>
          <p className="small" style={{ margin: "6px 0 0" }}>
            This profile was requested for chain {chainId}, but this app only knows {CHAIN_NAME}{" "}
            (chain {CHAIN_ID}). Launches below are matched by creator address only and may not
            belong to chain {chainId}.
          </p>
        </div>
      ) : null}

      <div className="card" style={{ marginBottom: 16 }}>
        <dl className="kv">
          <dt>Address</dt>
          <dd className="mono" style={{ wordBreak: "break-all" }}>
            {address} <span className="muted">({shortAddress(address)})</span>
          </dd>
          <dt>Display name</dt>
          <dd>
            {creatorName}
            {created.length === 0 ? (
              <span className="muted"> — no launches by this address in the DEMO data</span>
            ) : null}
          </dd>
          <dt>Explorer</dt>
          <dd>
            <a href={explorerAddress(address)} target="_blank" rel="noreferrer">
              View on explorer
            </a>
          </dd>
        </dl>
        <div style={{ marginTop: 12 }}>
          <CopyButton text={address} />
        </div>
      </div>

      <h2>Created launches ({created.length})</h2>
      {created.length === 0 ? (
        <EmptyState
          title="No public launches"
          body="This address has not created any launches in the DEMO sample data."
          actionLabel="Browse launches"
          actionHref="/launches"
        />
      ) : (
        <div className="grid grid-3">
          {created.map((t) => (
            <div className="card" key={t.address}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <TokenArt token={t} size={48} />
                <div>
                  <div className="strong">{t.name}</div>
                  <div className="small muted">{t.symbol}</div>
                </div>
              </div>
              <p className="small muted">{t.description}</p>
              <div style={{ marginBottom: 10 }}>
                <PhaseBadge token={t} />
              </div>
              <Link className="btn btn-sm" href={tokenUrl(t)}>
                Open launch
              </Link>
            </div>
          ))}
        </div>
      )}

      {socials.length > 0 ? (
        <>
          <h2>Links</h2>
          <ul>
            {socials.map((s) => (
              <li key={s.href}>
                <a href={s.href} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <h2>Public activity</h2>
      {activity.length === 0 ? (
        <p className="muted small">
          No public activity recorded for this address in the DEMO sample data.
        </p>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Time</th>
                <th>Type</th>
                <th>Detail</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {activity.map((a) => (
                <tr key={a.id}>
                  <td className="small">{a.time}</td>
                  <td>{a.type}</td>
                  <td style={{ whiteSpace: "normal" }}>{a.detail}</td>
                  <td>
                    <span
                      className={`badge ${a.status === "verified" ? "badge-green" : a.status === "pending" ? "badge-amber" : ""}`}
                    >
                      {a.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="small muted">
        Only public launches, links and activity are shown here. Private drafts, settings and
        operator data are never shown on a public profile.
      </p>

      <h2>Report this profile</h2>
      <ReportForm />
    </div>
  );
}
