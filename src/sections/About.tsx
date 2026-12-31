import { about, profile } from "@/data/content";
import { SectionHead } from "@/components/SectionHead";
import { Journey } from "@/sections/Experience";
import city640 from "@/assets/img/city-640.webp";
import city1100 from "@/assets/img/city-1100.webp";

export function About() {
  return (
    <section className="section about theme-paper" id="about" aria-labelledby="about-title">
      <div className="container">
        <SectionHead index="01" label="About" id="about-title" title={about.title} align="center" />

        <div className="about-grid">
          <figure className="about-portrait">
            <div className="reveal-img portrait-frame" data-cursor="Hello">
              <img
                src={city1100}
                srcSet={`${city640} 640w, ${city1100} 1100w`}
                sizes="(max-width: 760px) 90vw, 36vw"
                width={1100}
                height={1507}
                loading="lazy"
                decoding="async"
                alt="Sharat walking through Dhaka at night, seen from behind"
              />
            </div>
            <figcaption className="reveal">
              <span>{profile.name}</span>
              <span className="muted">{profile.title}</span>
            </figcaption>
          </figure>

          <div className="about-body">
            <p className="about-bio reveal">{about.bio}</p>
          </div>
        </div>

        <Journey />
      </div>
    </section>
  );
}
