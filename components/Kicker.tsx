// Small-caps section label. The only "heading style" for sections —
// keeps every part of Home speaking the same quiet language.

export default function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-sans text-kicker uppercase text-muted">{children}</p>
  );
}
