const ITEMS = ["Any problem.", "Any stack.", "I will do it.", "Hire me."];

/** Slow-scrolling statement band between the hero and the rest of the page. */
export function Marquee() {
  const row = (k: string) => (
    <ul className="marquee-row" aria-hidden={k === "b"} key={k}>
      {ITEMS.map((t) => (
        <li key={t}>
          <span>{t}</span>
          <i aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee" role="region" aria-label="Any problem. Any stack. I will do it. Hire me.">
      <div className="marquee-track">
        {row("a")}
        {row("b")}
      </div>
    </div>
  );
}
