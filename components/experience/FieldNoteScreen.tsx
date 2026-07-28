"use client";

import { useEffect, useRef } from "react";

const metadata = [
  ["Sample", "GRO 17102,0"],
  ["Class", "Iron, IAB"],
  ["Origin", "Unknown M-Type Asteroid"],
  ["Record", "NASA Astromaterials 3D"],
] as const;

export function FieldNoteScreen() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const items = Array.from(
      section.querySelectorAll<HTMLElement>("[data-field-note-copy]"),
    );
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      section.dataset.reveal = "done";
      return;
    }

    section.dataset.reveal = "scroll";
    section.dataset.revealActive = "true";
    let active = true;
    let frame: number | null = null;
    let lastProgress: number | null = null;
    const updateReveal = () => {
      frame = null;
      const bounds = section.getBoundingClientRect();
      const progress = Math.min(
        Math.max(
          (window.innerHeight * 0.86 - bounds.top) /
            Math.max(window.innerHeight * 0.72, 1),
          0,
        ),
        1,
      );
      if (progress === lastProgress) return;
      lastProgress = progress;

      items.forEach((item, index) => {
        const start = 0.05 + index * 0.065;
        const end = start + 0.3;
        const linear = Math.min(Math.max((progress - start) / (end - start), 0), 1);
        const eased = linear * linear * (3 - 2 * linear);
        item.style.opacity = eased.toFixed(4);
        item.style.transform = `translate3d(0, ${(1 - eased) * 10}px, 0)`;
      });
    };
    const queueReveal = () => {
      if (!active || frame !== null) return;
      frame = window.requestAnimationFrame(updateReveal);
    };

    updateReveal();
    let visibilityObserver: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      visibilityObserver = new IntersectionObserver(
        ([entry]) => {
          if (!entry) return;
          active = entry.isIntersecting;
          section.dataset.revealActive = active ? "true" : "false";

          if (active) {
            queueReveal();
          } else if (frame !== null) {
            window.cancelAnimationFrame(frame);
            frame = null;
          }
        },
        { rootMargin: "100% 0px 100% 0px" },
      );
      visibilityObserver.observe(section);
    }
    window.addEventListener("scroll", queueReveal, { passive: true });
    window.addEventListener("resize", queueReveal, { passive: true });
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      visibilityObserver?.disconnect();
      delete section.dataset.revealActive;
      items.forEach((item) => {
        item.style.removeProperty("opacity");
        item.style.removeProperty("transform");
      });
      window.removeEventListener("scroll", queueReveal);
      window.removeEventListener("resize", queueReveal);
    };
  }, []);

  return (
    <section
      aria-labelledby="field-note-title"
      className="field-note-proof"
      id="field-note"
      ref={sectionRef}
    >
      <div
        aria-label="Antarctic meteorite GRO 17102,0 with a small shrub sorrel plant in a near-white archive space."
        className="field-note-proof__render"
        role="img"
      />

      <header className="field-note-proof__masthead">
        <span>Mineral Universe</span>
        <span className="field-note-proof__index">Field — 02</span>
      </header>

      <div className="field-note-proof__copy">
        <p className="field-note-proof__eyebrow" data-field-note-copy>
          Field Note 01 / Antarctic Meteorite
        </p>
        <h2 className="field-note-proof__title" data-field-note-copy id="field-note-title">
          Matter arrived<span>before memory.</span>
        </h2>
        <p className="field-note-proof__intro" data-field-note-copy>
          GRO 17102,0 is an IAB iron meteorite catalogued by NASA Astromaterials 3D. Its
          weathered surface traces matter from an unknown M-type asteroid to Antarctica — and
          into a human archive.
        </p>

        <dl
          aria-label="Meteorite metadata"
          className="field-note-proof__metadata"
          data-field-note-copy
        >
          {metadata.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <a
          className="field-note-proof__source"
          data-field-note-copy
          href="https://ares.jsc.nasa.gov/astromaterials3d/sample-details.htm?sample=GRO17102-0"
        >
          Source record&nbsp; ↗
        </a>
      </div>

      <p className="field-note-proof__credit" data-field-note-copy>
        NASA / Astromaterials 3D, Antarctic Meteorite Sample Laboratory Facility.
      </p>
    </section>
  );
}
