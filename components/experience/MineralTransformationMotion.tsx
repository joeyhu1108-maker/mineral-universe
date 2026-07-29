"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import styles from "./MineralTransformationPoster.module.css";

const motionQuery =
  "(min-width: 901px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

export function MineralTransformationMotion() {
  const spineRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const spine = spineRef.current;
    const root = spine?.closest("[data-motion-root]") as HTMLElement | null;
    if (!spine || !root) return;

    const prologue = root.querySelector<HTMLElement>("#experience");
    const prologueFilm = root.querySelector<HTMLVideoElement>(
      '[data-motion="prologue-film"]',
    );
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const supportsMotionPreferenceEvents =
      typeof reducedMotion.addEventListener === "function";
    let prologueVisible = false;

    const syncPrologueFilm = () => {
      if (!prologueFilm) return;

      const shouldPlay =
        prologueVisible && !document.hidden && !reducedMotion.matches;

      if (shouldPlay && prologueFilm.paused) {
        void prologueFilm.play().catch(() => undefined);
      } else if (!shouldPlay && !prologueFilm.paused) {
        prologueFilm.pause();
      }
    };

    const handleVisibilityChange = () => {
      syncPrologueFilm();
    };
    const handleMotionPreferenceChange = () => {
      syncPrologueFilm();
    };
    const prologueObserver =
      prologue && prologueFilm && "IntersectionObserver" in window
        ? new IntersectionObserver(
            ([entry]) => {
              prologueVisible = entry?.isIntersecting ?? false;
              syncPrologueFilm();
            },
            { threshold: 0.01 },
          )
        : null;

    if (prologue && prologueFilm) {
      if (prologueObserver) {
        const bounds = prologue.getBoundingClientRect();
        prologueVisible = bounds.bottom > 0 && bounds.top < window.innerHeight;
        prologueObserver.observe(prologue);
      }
      document.addEventListener("visibilitychange", handleVisibilityChange);
      if (supportsMotionPreferenceEvents) {
        reducedMotion.addEventListener("change", handleMotionPreferenceChange);
      } else {
        reducedMotion.addListener(handleMotionPreferenceChange);
      }
      syncPrologueFilm();
    }

    gsap.registerPlugin(ScrollTrigger);

    const media = gsap.matchMedia();
    const context = gsap.context(() => {
      media.add(motionQuery, () => {
        const specimen = root.querySelector<HTMLElement>("#field-note");
        const specimenBody = root.querySelector<HTMLElement>(
          '[data-motion="specimen-body"]',
        );
        const specimenScan = root.querySelector<HTMLElement>(
          '[data-motion="specimen-scan"]',
        );
        const formation = root.querySelector<HTMLElement>("#light-note");
        const formationCrystal = root.querySelector<HTMLElement>(
          '[data-motion="formation-crystal"]',
        );
        const formationUnit = root.querySelector<HTMLElement>(
          '[data-motion="formation-unit"]',
        );
        const formationMaterials = root.querySelector<HTMLElement>(
          '[data-motion="formation-materials"]',
        );

        gsap.fromTo(
          spine,
          { scaleY: 0.035 },
          {
            ease: "none",
            scaleY: 1,
            scrollTrigger: {
              end: "bottom bottom",
              id: "mineral-spine",
              scrub: 0.25,
              start: "top top",
              trigger: root,
            },
          },
        );

        if (specimen && specimenBody && specimenScan) {
          const specimenTargets = [specimenBody, specimenScan];
          gsap.fromTo(
            specimenTargets,
            {
              autoAlpha: (index) => (index === 0 ? 0.46 : 0),
              xPercent: (index) => (index === 0 ? 5 : -10),
              y: (index) => (index === 0 ? 24 : 0),
            },
            {
              autoAlpha: 1,
              duration: 0.78,
              ease: "power2.out",
              onComplete: () => {
                gsap.set(specimenTargets, {
                  clearProps: "transform,opacity,visibility,willChange",
                });
              },
              scrollTrigger: {
                id: "mineral-specimen-enter",
                once: true,
                start: "top 72%",
                trigger: specimen,
              },
              stagger: 0.12,
              xPercent: 0,
              y: 0,
            },
          );
        }

        if (
          formation &&
          formationCrystal &&
          formationUnit &&
          formationMaterials
        ) {
          const handoffTargets = [
            formationCrystal,
            formationMaterials,
            formationUnit,
          ];
          gsap.to(handoffTargets, {
            autoAlpha: (index) => [0.24, 0.38, 0.18][index],
            ease: "none",
            scale: (index) => [0.96, 1, 0.52][index],
            scrollTrigger: {
              end: "bottom top",
              id: "mineral-formation-handoff",
              invalidateOnRefresh: true,
              scrub: 0.35,
              start: "55% 55%",
              trigger: formation,
            },
            x: (index) => (index === 2 ? window.innerWidth * 0.22 : 0),
            yPercent: (index) => [-6, -5, -8][index],
          });
        }
      });
    }, root);

    return () => {
      prologueObserver?.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (supportsMotionPreferenceEvents) {
        reducedMotion.removeEventListener(
          "change",
          handleMotionPreferenceChange,
        );
      } else {
        reducedMotion.removeListener(handleMotionPreferenceChange);
      }
      prologueFilm?.pause();
      media.revert();
      context.revert();
    };
  }, []);

  return (
    <span
      aria-hidden="true"
      className={styles.motionSpine}
      data-motion="spine"
      ref={spineRef}
    />
  );
}
