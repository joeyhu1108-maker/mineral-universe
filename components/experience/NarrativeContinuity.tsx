"use client";

import { useEffect } from "react";

const CONTINUITY_ORDER = [
  "#origin",
  "#arrival",
  "#field-note",
  "#formation",
  "#light-note",
  "#craft",
  "#design",
  "#material-reveal",
] as const;

const OUTGOING_COPY_SELECTOR = [
  ".narrative-video-chapter__copy",
  ".narrative-video-chapter__meta",
  ".field-note-proof__masthead",
  ".field-note-proof__copy",
  ".field-note-proof__credit",
  ".light-note-proof__index",
  ".light-note-proof__heading",
  ".light-note-proof__observation",
  ".light-note-proof__metadata",
  ".light-note-proof__credit",
].join(",");

export function NarrativeContinuity() {
  useEffect(() => {
    let disposed = false;
    let refreshFrame: number | null = null;
    let cleanup: (() => void) | undefined;

    const setup = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (disposed) return;

      const story = document.querySelector<HTMLElement>("#story");
      if (!story) return;

      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();

      media.add(
        {
          desktopMotion:
            "(min-width: 901px) and (prefers-reduced-motion: no-preference)",
          desktopReduced:
            "(min-width: 901px) and (prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { desktopMotion, desktopReduced } = context.conditions ?? {};

          CONTINUITY_ORDER.slice(1).forEach((incomingSelector, index) => {
            const outgoingSelector = CONTINUITY_ORDER[index];
            const outgoing = story.querySelector<HTMLElement>(outgoingSelector);
            const incoming = story.querySelector<HTMLElement>(incomingSelector);
            if (!outgoing || !incoming) return;

            const outgoingCopy = outgoing.querySelectorAll<HTMLElement>(
              OUTGOING_COPY_SELECTOR,
            );
            if (outgoingCopy.length === 0) return;

            if (desktopMotion) {
              gsap.to(outgoingCopy, {
                autoAlpha: 0,
                ease: "none",
                scrollTrigger: {
                  end: "top 34%",
                  id: `story-exit-${outgoing.id}`,
                  invalidateOnRefresh: true,
                  scrub: true,
                  start: "top 62%",
                  trigger: incoming,
                },
              });
              return;
            }

            if (desktopReduced) {
              ScrollTrigger.create({
                end: "max",
                id: `story-exit-${outgoing.id}-reduced`,
                invalidateOnRefresh: true,
                onEnter: () => gsap.set(outgoingCopy, { autoAlpha: 0 }),
                onEnterBack: () => gsap.set(outgoingCopy, { autoAlpha: 0 }),
                onLeaveBack: () => gsap.set(outgoingCopy, { autoAlpha: 1 }),
                onRefresh: (self) =>
                  gsap.set(outgoingCopy, {
                    autoAlpha: self.progress > 0 ? 0 : 1,
                  }),
                start: "top 48%",
                trigger: incoming,
              });
            }
          });

          if (!desktopMotion) return;

          const design = story.querySelector<HTMLElement>("#design");
          const assembly =
            design?.querySelector<HTMLElement>("[data-design-assembly]");
          const sweep =
            assembly?.querySelector<HTMLElement>("[data-design-assembly-sweep]");
          if (!design || !assembly || !sweep) return;

          gsap
            .timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                end: "bottom 24%",
                id: "design-orbit-closure",
                invalidateOnRefresh: true,
                scrub: 0.42,
                start: "top 78%",
                trigger: design,
              },
            })
            .fromTo(
              assembly,
              { autoAlpha: 0.18, scale: 1.035 },
              { autoAlpha: 1, duration: 0.42, scale: 1 },
              0,
            )
            .fromTo(
              sweep,
              { "--design-closure": "8deg" },
              { "--design-closure": "360deg", duration: 1 },
              0,
            );
        },
        story,
      );

      void document.fonts.ready.then(() => {
        if (disposed) return;
        refreshFrame = window.requestAnimationFrame(() => {
          if (!disposed) ScrollTrigger.refresh();
        });
      });

      cleanup = () => {
        if (refreshFrame !== null) window.cancelAnimationFrame(refreshFrame);
        media.revert();
      };
    };

    void setup();
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return null;
}
