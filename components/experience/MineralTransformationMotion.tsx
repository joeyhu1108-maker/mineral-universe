"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import styles from "./MineralTransformationPoster.module.css";

const motionQuery = "(min-width: 901px) and (pointer: fine)";

type MineralParticle = {
  alpha: number;
  color: string;
  depth: number;
  drift: number;
  flake: boolean;
  height: number;
  phase: number;
  speed: number;
  width: number;
  x: number;
  y: number;
};

const particleColors = ["#dde8ec", "#9fc6d2", "#9aa6aa", "#c8bfa8"];

function createMineralParticles() {
  let seed = 0x4d494e45;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const isInTextSafeZone = (x: number, y: number) =>
    y < 0.17 ||
    (x > 0.37 && x < 0.63 && y > 0.23 && y < 0.33) ||
    (x > 0.24 && x < 0.76 && y > 0.3 && y < 0.57) ||
    (x > 0.24 && x < 0.76 && y > 0.54 && y < 0.64) ||
    (x > 0.2 && x < 0.8 && y > 0.62 && y < 0.79) ||
    (x > 0.4 && x < 0.6 && y > 0.86);

  return Array.from({ length: 72 }, (_, index): MineralParticle => {
    const zone = index % 25;
    let x = 0.94;
    let y = 0.5;

    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (zone < 11) {
        x = 0.66 + random() * 0.3;
        y = 0.18 + random() * 0.64;
      } else if (zone < 19) {
        x = 0.04 + random() * 0.3;
        y = 0.18 + random() * 0.6;
      } else if (zone < 23) {
        x = 0.08 + random() * 0.84;
        y = 0.76 + random() * 0.17;
      } else {
        x = 0.28 + random() * 0.44;
        y = 0.18 + random() * 0.64;
      }

      if (!isInTextSafeZone(x, y)) break;
    }

    const flake = index >= 64;
    const middle = index >= 32 && !flake;
    const colorRoll = random();
    const colorIndex =
      colorRoll < 0.54 ? 0 : colorRoll < 0.8 ? 1 : colorRoll < 0.96 ? 2 : 3;

    return {
      alpha: flake
        ? 0.12 + random() * 0.16
        : middle
          ? 0.09 + random() * 0.13
          : 0.05 + random() * 0.07,
      color: particleColors[colorIndex],
      depth: flake ? 1 : middle ? 0.7 : 0.4,
      drift: flake ? 10 : middle ? 7 : 4,
      flake,
      height: flake ? 0.5 + random() * 0.7 : 0,
      phase: random() * Math.PI * 2,
      speed: 0.00014 + random() * 0.0001,
      width: flake
        ? 1.4 + random() * 1.8
        : middle
          ? 0.65 + random() * 0.7
          : 0.35 + random() * 0.4,
      x,
      y,
    };
  });
}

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
    const particleCanvas = root.querySelector<HTMLCanvasElement>(
      '[data-motion="mineral-particles"]',
    );
    const particleContext = particleCanvas?.getContext("2d") ?? null;
    const particleMotion = window.matchMedia(motionQuery);
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const supportsIntersectionObserver = "IntersectionObserver" in window;
    const supportsMotionPreferenceEvents =
      typeof reducedMotion.addEventListener === "function";
    const supportsParticleMotionEvents =
      typeof particleMotion.addEventListener === "function";
    const particles = createMineralParticles();
    let prologueVisible = false;
    let particleFrame = 0;
    let particleHeight = 0;
    let particlePointerStrength = 0;
    let particlePointerTargetStrength = 0;
    let particlePointerTargetX = 0.5;
    let particlePointerTargetY = 0.5;
    let particlePointerX = 0.5;
    let particlePointerY = 0.5;
    let particleRunning = false;
    let particleWidth = 0;

    const drawParticleField = (time: number) => {
      if (!particleCanvas || !particleContext || !particleWidth || !particleHeight) {
        return;
      }

      particlePointerX +=
        (particlePointerTargetX - particlePointerX) * 0.055;
      particlePointerY +=
        (particlePointerTargetY - particlePointerY) * 0.055;
      particlePointerStrength +=
        (particlePointerTargetStrength - particlePointerStrength) * 0.055;

      particleContext.clearRect(0, 0, particleWidth, particleHeight);
      particleContext.save();
      particleContext.globalCompositeOperation = "lighter";

      for (const particle of particles) {
        const wave = time * particle.speed + particle.phase;
        let x =
          particle.x * particleWidth +
          Math.sin(wave) * particle.drift +
          (particlePointerX - 0.5) * particle.drift * particle.depth;
        let y =
          particle.y * particleHeight +
          Math.cos(wave * 0.73) * particle.drift * 0.55 +
          (particlePointerY - 0.5) *
            particle.drift *
            particle.depth *
            0.7;
        const pointerX = particlePointerX * particleWidth;
        const pointerY = particlePointerY * particleHeight;
        const deltaX = x - pointerX;
        const deltaY = y - pointerY;
        const distance = Math.hypot(deltaX, deltaY);

        if (distance > 0 && distance < 135 && particlePointerStrength > 0.01) {
          const push =
            (1 - distance / 135) *
            18 *
            particle.depth *
            particlePointerStrength;
          x += (deltaX / distance) * push;
          y += (deltaY / distance) * push;
        }

        particleContext.fillStyle = particle.color;

        if (particle.flake) {
          particleContext.save();
          particleContext.globalAlpha = particle.alpha;
          particleContext.translate(x, y);
          particleContext.rotate(particle.phase + time * particle.speed * 0.12);
          particleContext.fillRect(
            -particle.width / 2,
            -particle.height / 2,
            particle.width,
            particle.height,
          );
          particleContext.restore();
          continue;
        }

        const radius = particle.width / 2;
        particleContext.globalAlpha = particle.alpha * 0.24;
        particleContext.beginPath();
        particleContext.arc(x, y, Math.min(radius * 2.4, 3), 0, Math.PI * 2);
        particleContext.fill();
        particleContext.globalAlpha = particle.alpha;
        particleContext.beginPath();
        particleContext.arc(x, y, radius, 0, Math.PI * 2);
        particleContext.fill();
      }

      particleContext.restore();
    };

    const resizeParticleField = () => {
      if (!prologue || !particleCanvas || !particleContext) return;
      if (!particleMotion.matches) {
        particleWidth = 0;
        particleHeight = 0;
        particleCanvas.width = 1;
        particleCanvas.height = 1;
        return;
      }

      particleWidth = prologue.clientWidth;
      particleHeight = prologue.clientHeight;
      const density = Math.min(window.devicePixelRatio || 1, 1.5);
      particleCanvas.width = Math.max(1, Math.round(particleWidth * density));
      particleCanvas.height = Math.max(1, Math.round(particleHeight * density));
      particleContext.setTransform(density, 0, 0, density, 0, 0);
      drawParticleField(0);
    };

    const renderParticleField = (time: number) => {
      if (!particleRunning) return;
      drawParticleField(time);
      particleFrame = window.requestAnimationFrame(renderParticleField);
    };

    const startParticleField = () => {
      if (!particleCanvas || !particleContext || particleRunning) return;
      particleRunning = true;
      particleCanvas.dataset.particleState = "running";
      particleFrame = window.requestAnimationFrame(renderParticleField);
    };

    const stopParticleField = (state: "disabled" | "paused" | "static") => {
      particleRunning = false;
      if (particleFrame) {
        window.cancelAnimationFrame(particleFrame);
        particleFrame = 0;
      }
      if (particleCanvas) particleCanvas.dataset.particleState = state;
    };

    const syncPrologueMedia = () => {
      const shouldPlay =
        prologueVisible && !document.hidden && !reducedMotion.matches;

      if (prologueFilm) {
        if (shouldPlay && prologueFilm.paused) {
          void prologueFilm.play().catch(() => undefined);
        } else if (!shouldPlay && !prologueFilm.paused) {
          prologueFilm.pause();
        }
      }

      const shouldAnimateParticles =
        shouldPlay &&
        particleMotion.matches &&
        supportsIntersectionObserver &&
        Boolean(particleContext);

      if (shouldAnimateParticles) {
        startParticleField();
      } else if (
        particleContext &&
        prologueVisible &&
        !document.hidden &&
        reducedMotion.matches
      ) {
        stopParticleField("static");
        drawParticleField(0);
      } else if (!particleMotion.matches) {
        stopParticleField("disabled");
        particleContext?.clearRect(0, 0, particleWidth, particleHeight);
      } else {
        stopParticleField("paused");
      }
    };

    const handleVisibilityChange = () => {
      syncPrologueMedia();
    };
    const handleMotionPreferenceChange = () => {
      syncPrologueMedia();
    };
    const handleParticleMotionChange = () => {
      resizeParticleField();
      syncPrologueMedia();
    };
    const handleParticlePointerMove = (event: PointerEvent) => {
      if (!prologue) return;
      const bounds = prologue.getBoundingClientRect();
      particlePointerTargetX = Math.min(
        1,
        Math.max(0, (event.clientX - bounds.left) / bounds.width),
      );
      particlePointerTargetY = Math.min(
        1,
        Math.max(0, (event.clientY - bounds.top) / bounds.height),
      );
      particlePointerTargetStrength = 1;
    };
    const handleParticlePointerLeave = () => {
      particlePointerTargetX = 0.5;
      particlePointerTargetY = 0.5;
      particlePointerTargetStrength = 0;
    };
    const prologueObserver =
      prologue && supportsIntersectionObserver
        ? new IntersectionObserver(
            ([entry]) => {
              prologueVisible = entry?.isIntersecting ?? false;
              if (!prologueVisible) handleParticlePointerLeave();
              syncPrologueMedia();
            },
            { threshold: 0.01 },
          )
        : null;
    const particleResizeObserver =
      prologue && particleCanvas && "ResizeObserver" in window
        ? new ResizeObserver(() => {
            resizeParticleField();
            syncPrologueMedia();
          })
        : null;

    if (prologue) {
      if (prologueObserver) {
        const bounds = prologue.getBoundingClientRect();
        prologueVisible = bounds.bottom > 0 && bounds.top < window.innerHeight;
        prologueObserver.observe(prologue);
      }
      if (particleCanvas && particleContext) {
        resizeParticleField();
        particleResizeObserver?.observe(prologue);
        prologue.addEventListener("pointermove", handleParticlePointerMove, {
          passive: true,
        });
        prologue.addEventListener("pointerleave", handleParticlePointerLeave);
      }
      document.addEventListener("visibilitychange", handleVisibilityChange);
      if (supportsMotionPreferenceEvents) {
        reducedMotion.addEventListener("change", handleMotionPreferenceChange);
      } else {
        reducedMotion.addListener(handleMotionPreferenceChange);
      }
      if (supportsParticleMotionEvents) {
        particleMotion.addEventListener("change", handleParticleMotionChange);
      } else {
        particleMotion.addListener(handleParticleMotionChange);
      }
      syncPrologueMedia();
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
      particleResizeObserver?.disconnect();
      prologue?.removeEventListener(
        "pointermove",
        handleParticlePointerMove,
      );
      prologue?.removeEventListener(
        "pointerleave",
        handleParticlePointerLeave,
      );
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (supportsMotionPreferenceEvents) {
        reducedMotion.removeEventListener(
          "change",
          handleMotionPreferenceChange,
        );
      } else {
        reducedMotion.removeListener(handleMotionPreferenceChange);
      }
      if (supportsParticleMotionEvents) {
        particleMotion.removeEventListener(
          "change",
          handleParticleMotionChange,
        );
      } else {
        particleMotion.removeListener(handleParticleMotionChange);
      }
      stopParticleField("disabled");
      particleContext?.clearRect(0, 0, particleWidth, particleHeight);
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
