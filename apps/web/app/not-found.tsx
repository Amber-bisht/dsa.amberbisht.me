import Link from "next/link";

export default function NotFound() {
  return (
    <section className="hero-panel">
      <div className="eyebrow">404</div>
      <h1>The problem you requested does not exist.</h1>
      <p>Head back to the catalog and pick another challenge.</p>
      <Link className="button" href="/">
        Back to problems
      </Link>
    </section>
  );
}

