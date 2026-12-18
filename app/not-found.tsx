import Link from "next/link";

export default function NotFound() {
  return (
    <div className="atb-fade">
      <p className="font-sans text-kicker uppercase text-muted">Not found</p>
      <h1 className="mt-2 font-serif text-[28px] leading-tight text-ink">This page isn&rsquo;t on any shelf.</h1>
      <div className="rule mt-8" aria-hidden="true" />
      <p className="mt-8 font-serif italic text-[16px] leading-relaxed text-muted">
        Perhaps it was moved, or never written.
      </p>
      <Link href="/room" className="mt-6 inline-block font-sans text-[13px] text-forest underline decoration-forest/30 underline-offset-4 hover:decoration-forest">
        Back to the Reading Room
      </Link>
    </div>
  );
}
