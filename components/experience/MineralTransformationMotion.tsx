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

    gsap.registerPlugin(ScrollTrigger);

    const media = gsap.matchMedia();
    const context = gsap.context(() => {
      media.add(motionQuery, () => {
        const prologue = root.querySelector<HTMLElement>("#experience");
        const pixelSlice = root.querySelector<HTMLElement>(
          '[data-motion="pixel-slice"]',
        );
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

        if (prologue && pixelSlice) {
          gsap.fromTo(
            pixelSlice,
            { autoAlpha: 0.62, xPercent: 6 },
            {
              autoAlpha: 0.82,
              ease: "none",
              scrollTrigger: {
                end: "bottom 35%",
                id: "mineral-pixel-slice",
                scrub: 0.25,
                start: "top top",
                trigger: prologue,
              },
              xPercent: -4,
            },
          );
        }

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
