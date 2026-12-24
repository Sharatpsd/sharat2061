import { journey } from "@/data/content";
import climb from "@/assets/img/career-climb.gif";

/** Career journey: animated climb (looping GIF) with the dated steps underneath. Rendered inside About. */
export function Journey() {
  return (
    <div className="journey" aria-labelledby="journey-title">
      <h3 className="journey-title" id="journey-title">
        My career journey.
      </h3>
      <figure className="journey-fig reveal">
        <img
          src={climb}
          width={499}
          height={331}
          loading="lazy"
          decoding="async"
          alt="Animated illustration of a developer in a navy suit with a laptop climbing four steps: Backend Developer, Full Stack Developer, ERP Developer, then Junior Software Engineer, ending in a victory pose"
        />
      </figure>
      <ol className="journey-dates">
        {journey.map((j) => (
          <li key={j.when}>
            <span className="path-when">{j.when}</span>
            <strong>{j.role}</strong>
          </li>
        ))}
      </ol>
    </div>
  );
}
