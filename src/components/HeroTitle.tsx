/** The title with its optional gold words. Plain text only: React escapes it. */
export default function HeroTitle({ title, highlight }: { title: string; highlight: string }) {
  const at = highlight ? title.lastIndexOf(highlight) : -1;
  if (at < 0) return <>{title}</>;
  return (
    <>
      {title.slice(0, at)}
      <span className="text-brand-gold-200">{highlight}</span>
      {title.slice(at + highlight.length)}
    </>
  );
}
