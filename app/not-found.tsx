import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container page">
      <h1>This page does not exist</h1>
      <p className="muted">
        The page you were looking for is not here — it may have moved, or the address may have a
        typo. Nothing was changed or charged.
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
        <Link className="btn btn-primary" href="/">
          Discover
        </Link>
        <Link className="btn" href="/terminal">
          Terminal
        </Link>
        <Link className="btn" href="/help">
          Help
        </Link>
      </div>
    </div>
  );
}
