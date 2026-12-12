import { SplitText } from "./SplitText";

type Props = { index: string; label: string; title: string; id: string; lede?: string; align?: "left" | "right" | "center" };

/** Consistent editorial section heading: numbered eyebrow + masked title. */
export function SectionHead({ index, label, title, id, lede, align = "left" }: Props) {
  return (
    <header className={`section-head section-head--${align}`}>
      <p className="eyebrow reveal">
        <span className="eyebrow-index">{index}</span>
        <span className="eyebrow-rule" aria-hidden="true" />
        {label}
      </p>
      <SplitText as="h2" id={id} text={title} className="section-title reveal-split" />
      {lede ? <p className="section-lede reveal">{lede}</p> : null}
    </header>
  );
}
