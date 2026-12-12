import { useEffect } from "react";
import { profile } from "@/data/content";
import { scrollToTarget } from "@/lib/motion";
import spiderSrc from "@/assets/img/spiderman.png";
import "@/lib/spiderman-scroll.js";

type SM = {
  mount(): SM;
  show(): void;
  destroy(): void;
  bind(el: Element, o: Record<string, unknown>): SM;
};

/**
 * Web-slinging mascot. Hangs from the top-right, leaps wall to wall while scrolling,
 * and swings to whatever hero button / link is clicked. Runs after the intro hands over.
 */
export function SpiderMan({ ready }: { ready: boolean }) {
  useEffect(() => {
    if (!ready) return;
    const Ctor = (window as unknown as { SpiderManScrollAnimation: new (o: object) => SM }).SpiderManScrollAnimation;
    const sm = new Ctor({ src: spiderSrc, zIndex: 95 }).mount();
    sm.show();

    const q = (k: string) => document.querySelector(`[data-sm="${k}"]`);
    const external = (href: string) => () => window.open(href, "_blank", "noopener,noreferrer");

    const work = q("work");
    const contact = q("contact");
    const resume = q("resume");
    const github = q("github");
    const linkedin = q("linkedin");
    const mail = q("mail");

    if (work) sm.bind(work, { late: () => scrollToTarget("work") });
    if (contact) sm.bind(contact, { late: () => scrollToTarget("contact") });
    if (resume)
      sm.bind(resume, {
        carry: true,
        exit: "left",
        onExit: () => {
          const a = document.createElement("a");
          a.href = profile.links.resume;
          a.download = "Sharat_Acharja_Mugdho_Resume.pdf";
          document.body.appendChild(a);
          a.click();
          a.remove();
        },
      });
    if (github) sm.bind(github, { onArrive: external(profile.links.github) });
    if (linkedin) sm.bind(linkedin, { onArrive: external(profile.links.linkedin) });
    if (mail) sm.bind(mail, { onArrive: () => (window.location.href = `mailto:${profile.email}`) });

    // Every outbound link in the work and contact sections: he swings to it, then it opens.
    document.querySelectorAll<HTMLAnchorElement>('.projects a[target="_blank"], .contact-links a[target="_blank"]').forEach((a) => {
      sm.bind(a, { onArrive: () => window.open(a.href, "_blank", "noopener,noreferrer") });
    });

    return () => sm.destroy();
  }, [ready]);

  return null;
}
