"use client";

import Image from "next/image";
import { type CSSProperties, useEffect, useRef, useState } from "react";

import { assetPath } from "@/lib/assetPath";
import { useExperienceStore } from "@/store/useExperienceStore";

type ArchiveFrame = {
  alt: string;
  end: number;
  height: number;
  index: string;
  layout: "left" | "right";
  note: string;
  shape: "macro" | "portrait" | "square";
  src: string;
  start: number;
  title: string;
  width: number;
};

const archiveFrames: ArchiveFrame[] = [
  {
    alt: "A suspended composition of clear and colored mineral beads",
    end: 0.58,
    height: 1272,
    index: "I / SUSPENSION",
    layout: "right",
    note: "Before it becomes an object, matter waits in orbit.",
    shape: "portrait",
    src: assetPath("/images/specimens/01-suspension.jpg"),
    start: 0.37,
    title: "Matter in orbit.",
    width: 968,
  },
  {
    alt: "Clear mineral beads with dense natural needle inclusions",
    end: 0.72,
    height: 1005,
    index: "II / INCLUSION",
    layout: "left",
    note: "Lines, fractures and sediment preserve a private measure of time.",
    shape: "macro",
    src: assetPath("/images/specimens/02-inclusion.jpg"),
    start: 0.53,
    title: "Time held inside.",
    width: 640,
  },
  {
    alt: "A dark circular bracelet with sculpted gold spacers",
    end: 0.87,
    height: 1238,
    index: "III / CONTRAST",
    layout: "right",
    note: "A hard edge of light reveals grain, weight and the trace of touch.",
    shape: "square",
    src: assetPath("/images/specimens/03-contrast.jpg"),
    start: 0.68,
    title: "Darkness reveals surface.",
    width: 1290,
  },
  {
    alt: "A black and white mineral bracelet with translucent fragments",
    end: 1,
    height: 1286,
    index: "IV / SELECTION",
    layout: "left",
    note: "Earth materials become personal stories through human selection.",
    shape: "square",
    src: assetPath("/images/specimens/04-selection.jpg"),
    start: 0.83,
    title: "Earth, arranged by hand.",
    width: 1290,
  },
];

function clamp(value: number) {
  return Math.min(Math.max(value, 0), 1);
}

function smoothstep(from: number, to: number, value: number) {
  const progress = clamp((value - from) / Math.max(to - from, 0.0001));
  return progress * progress * (3 - 2 * progress);
}

function getFrameState(frame: ArchiveFrame, progress: number, reducedMotion: boolean) {
  const local = clamp((progress - frame.start) / (frame.end - frame.start));
  const reveal = smoothstep(frame.start, frame.start + 0.04, progress);
  const release = 1 - smoothstep(frame.end - 0.045, frame.end, progress);
  const opacity = reveal * release;
  const focus = Math.sin(Math.PI * local);
  const direction = frame.layout === "right" ? 1 : -1;
  const travel = reducedMotion ? 0 : direction * (1 - local) * 7;
  const lift = reducedMotion ? 0 : (0.5 - local) * 5;
  const scale = reducedMotion ? 1 : 0.91 + focus * 0.09;
  const rotation = reducedMotion ? 0 : direction * (0.5 - local) * 7;

  return {
    media: {
      clipPath: `inset(${reducedMotion ? 0 : (1 - focus) * 7}% round 2px)`,
      filter: `blur(${reducedMotion ? 0 : (1 - focus) * 5}px)`,
      opacity,
      transform: `translate3d(${travel}vw, calc(-50% + ${lift}vh), 0) rotateY(${rotation}deg) scale(${scale})`,
    } satisfies CSSProperties,
    text: {
      opacity,
      transform: `translate3d(0, ${reducedMotion ? 0 : (1 - focus) * 22}px, 0)`,
    } satisfies CSSProperties,
    shouldRender: progress >= frame.start - 0.12 && progress <= frame.end + 0.06,
  };
}

export function CinematicArchive() {
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);
  const stageRef = useRef<HTMLElement>(null);
  const frameRequest = useRef<number | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      frameRequest.current = null;
      const available = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1,
      );
      setProgress(clamp(window.scrollY / available));
    };

    const queueProgressUpdate = () => {
      if (frameRequest.current !== null) return;
      frameRequest.current = window.requestAnimationFrame(updateProgress);
    };

    const updatePointer = (event: PointerEvent) => {
      if (reducedMotion || !stageRef.current) return;
      const x = (event.clientX / window.innerWidth - 0.5) * 10;
      const y = (event.clientY / window.innerHeight - 0.5) * 7;
      stageRef.current.style.setProperty("--archive-pointer-x", `${x}px`);
      stageRef.current.style.setProperty("--archive-pointer-y", `${y}px`);
    };

    updateProgress();
    window.addEventListener("scroll", queueProgressUpdate, { passive: true });
    window.addEventListener("resize", queueProgressUpdate, { passive: true });
    window.addEventListener("pointermove", updatePointer, { passive: true });

    return () => {
      if (frameRequest.current !== null) {
        window.cancelAnimationFrame(frameRequest.current);
      }
      window.removeEventListener("scroll", queueProgressUpdate);
      window.removeEventListener("resize", queueProgressUpdate);
      window.removeEventListener("pointermove", updatePointer);
    };
  }, [reducedMotion]);

  const stageOpacity =
    smoothstep(0.32, 0.38, progress) * (1 - smoothstep(0.995, 1, progress));
  const archiveProgress = clamp((progress - 0.37) / 0.63);

  return (
    <section
      aria-label="Selected mineral objects"
      className="archive-stage"
      ref={stageRef}
      style={{ opacity: stageOpacity }}
    >
      <div className="archive-stage__veil" aria-hidden="true" />
      <div className="archive-stage__meta" aria-hidden="true">
        <span>MATERIAL ARCHIVE</span>
        <span>04 SELECTED SPECIMENS</span>
      </div>

      {archiveFrames.map((frame) => {
        const state = getFrameState(frame, progress, reducedMotion);
        if (!state.shouldRender) return null;

        return (
          <article
            className={`archive-frame archive-frame--${frame.layout}`}
            key={frame.src}
          >
            <div
              className={`archive-frame__media archive-frame__media--${frame.shape}`}
              style={state.media}
            >
              <div className="archive-frame__surface">
                <Image
                  alt={frame.alt}
                  height={frame.height}
                  loading="eager"
                  sizes={
                    frame.shape === "portrait" || frame.shape === "macro"
                      ? "(max-width: 820px) 72vw, 38vw"
                      : "(max-width: 820px) 82vw, 52vw"
                  }
                  src={frame.src}
                  width={frame.width}
                />
              </div>
            </div>

            <div className="archive-frame__copy" style={state.text}>
              <p>{frame.index}</p>
              <h2>{frame.title}</h2>
              <span>{frame.note}</span>
            </div>
          </article>
        );
      })}

      <div className="archive-stage__timeline" aria-hidden="true">
        <i style={{ transform: `scaleX(${archiveProgress})` }} />
      </div>
    </section>
  );
}
