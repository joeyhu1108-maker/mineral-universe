"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { assetPath } from "@/lib/assetPath";

import styles from "./ScrollWorldProof.module.css";

type Act = {
  description: string;
  duration: string;
  index: string;
  phase: string;
  still: string;
  time: string;
  title: string;
  video: string | null;
};

const acts: Act[] = [
  {
    description:
      "Heat, pressure and mineral-rich fluids reorganize matter over immense spans of time. Order grows from the edge of a fissure.",
    duration: "01:00—03:10",
    index: "01 / EARTH BIRTH",
    phase: "CRUST / CRYSTALLIZATION",
    still: assetPath("/media/scroll-world-proof/earth-birth.webp"),
    time: "GEOLOGIC TIME",
    title: "The planet kept changing it.",
    video: null,
  },
  {
    description:
      "Judgment, water and pressure bring rough stone into human scale: selected, cut, drilled and polished without erasing its material history.",
    duration: "03:10—05:20",
    index: "02 / HUMAN HAND",
    phase: "STONE / HAND",
    still: assetPath("/media/scroll-world-proof/human-hand.webp"),
    time: "HUMAN WORKSHOP",
    title: "Stone learned the measure of the hand.",
    video: null,
  },
  {
    description:
      "On the body, mineral time becomes tactile and personal—a material chosen, touched, given and remembered.",
    duration: "05:20—NOW",
    index: "03 / FROM EARTH TO WRIST",
    phase: "TOUCH / IDENTITY / MEMORY / BELONGING",
    still: assetPath("/media/scroll-world-proof/from-earth-to-wrist.webp"),
    time: "NOW",
    title: "Deep time, held close.",
    video: null,
  },
];

const segmentEnds = [0.32, 0.65, 1];

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const amount = clamp((value - edge0) / (edge1 - edge0));
  return amount * amount * (3 - 2 * amount);
};

export function ScrollWorldProof() {
  const rootRef = useRef<HTMLElement>(null);
  const layerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const [activeAct, setActiveAct] = useState(0);
  const [readyCount, setReadyCount] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = window.matchMedia("(min-width: 901px)");

    if (!root || reducedMotion.matches || !desktop.matches) return;

    let disposed = false;
    let frame = 0;
    const objectUrls: string[] = [];

    const update = () => {
      frame = 0;
      if (disposed) return;

      const bounds = root.getBoundingClientRect();
      const scrollable = Math.max(1, bounds.height - window.innerHeight);
      const progress = clamp(-bounds.top / scrollable);
      const nextActive = progress < segmentEnds[0] ? 0 : progress < segmentEnds[1] ? 1 : 2;

      root.style.setProperty("--world-progress", progress.toFixed(4));
      root.dataset.active = String(nextActive);
      setActiveAct((current) => (current === nextActive ? current : nextActive));

      acts.forEach((_, index) => {
        const start = index === 0 ? 0 : segmentEnds[index - 1];
        const end = segmentEnds[index];
        const local = clamp((progress - start) / (end - start));
        const video = videoRefs.current[index];

        if (video?.duration && Number.isFinite(video.duration)) {
          const target = Math.min(video.duration - 0.03, local * video.duration);
          if (Math.abs(video.currentTime - target) > 0.035) video.currentTime = target;
        }
      });

      const seamOne = smoothstep(segmentEnds[0] - 0.012, segmentEnds[0] + 0.012, progress);
      const seamTwo = smoothstep(segmentEnds[1] - 0.012, segmentEnds[1] + 0.012, progress);
      const opacities = [1 - seamOne, seamOne * (1 - seamTwo), seamTwo];

      layerRefs.current.forEach((layer, index) => {
        if (layer) layer.style.opacity = String(opacities[index]);
      });
    };

    const requestUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    const loadVideos = async () => {
      const readiness = await Promise.all(
        acts.map(async (act, index) => {
          if (!act.video) return false;

          try {
            const response = await fetch(act.video);
            if (!response.ok) return false;
            const url = URL.createObjectURL(await response.blob());
            objectUrls.push(url);

            const video = videoRefs.current[index];
            if (!video || disposed) return false;

            await new Promise<void>((resolve, reject) => {
              video.addEventListener("loadedmetadata", () => resolve(), { once: true });
              video.addEventListener("error", () => reject(new Error("video decode failed")), {
                once: true,
              });
              video.src = url;
              video.load();
            });

            video.dataset.ready = "true";
            return true;
          } catch {
            return false;
          }
        }),
      );

      if (!disposed) {
        setReadyCount(readiness.filter(Boolean).length);
        requestUpdate();
      }
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    void loadVideos();
    requestUpdate();

    return () => {
      disposed = true;
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      if (frame) window.cancelAnimationFrame(frame);
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  return (
    <main
      className={styles.root}
      data-active={activeAct}
      data-video-ready={readyCount}
      ref={rootRef}
    >
      <div className={styles.desktopWorld}>
        <div aria-hidden="true" className={styles.mediaStack}>
          {acts.map((act, index) => (
            <div
              className={styles.mediaLayer}
              key={act.index}
              ref={(node) => {
                layerRefs.current[index] = node;
              }}
              style={{ opacity: index === 0 ? 1 : 0 }}
            >
              <Image
                alt=""
                className={styles.still}
                fill
                priority={index === 0}
                sizes="100vw"
                src={act.still}
              />
              <video
                className={styles.video}
                muted
                playsInline
                preload="auto"
                ref={(node) => {
                  videoRefs.current[index] = node;
                }}
              />
            </div>
          ))}
          <div className={styles.imageVeil} />
          <div className={styles.grain} />
        </div>

        <header className={styles.header}>
          <Link aria-label="Back to Mineral Universe" className={styles.brand} href="/">
            <span className={styles.brandMark} />
            MINERAL UNIVERSE
          </Link>
          <span className={styles.proofLabel}>CONTINUOUS CAMERA STUDY / 01</span>
          <span className={styles.scrollHint}>SCROLL TO ADVANCE</span>
        </header>

        <div className={styles.copyStack}>
          {acts.map((act, index) => (
            <article className={styles.copy} key={act.index}>
              <p className={styles.index}>{act.index}</p>
              <p className={styles.phase}>{act.phase}</p>
              <h1 className={styles.title}>{act.title}</h1>
              <p className={styles.description}>{act.description}</p>
              {index === 2 ? (
                <Link className={styles.cta} href="/material-reveal-proof">
                  <span>EXPLORE THE MATERIALS</span>
                  <span aria-hidden="true">↗</span>
                </Link>
              ) : null}
            </article>
          ))}
        </div>

        <aside aria-hidden="true" className={styles.archiveMeta}>
          <span>{acts[activeAct].time}</span>
          <span>{acts[activeAct].duration}</span>
        </aside>

        <nav aria-label="Story progress" className={styles.rail}>
          {acts.map((act, index) => (
            <button
              aria-label={`Go to ${act.index}`}
              className={styles.railItem}
              data-current={activeAct === index}
              key={act.index}
              onClick={() => {
                const root = rootRef.current;
                if (!root) return;
                const starts = [0, segmentEnds[0], segmentEnds[1]];
                const distance = root.offsetHeight - window.innerHeight;
                window.scrollTo({
                  behavior: "smooth",
                  top: root.offsetTop + starts[index] * distance,
                });
              }}
              type="button"
            >
              <span>0{index + 1}</span>
            </button>
          ))}
        </nav>

        <div aria-hidden="true" className={styles.progressTrack}>
          <span className={styles.progressFill} />
        </div>
      </div>

      <div className={styles.staticFallback}>
        <header className={styles.staticHeader}>
          <Link className={styles.brand} href="/">
            <span className={styles.brandMark} />
            MINERAL UNIVERSE
          </Link>
          <span>DESKTOP MOTION STUDY / STATIC VIEW</span>
        </header>
        {acts.map((act, index) => (
          <article className={styles.staticAct} key={act.index}>
            <Image
              alt=""
              className={styles.staticImage}
              height={1000}
              sizes="100vw"
              src={act.still}
              width={1600}
            />
            <div className={styles.staticCopy}>
              <p className={styles.index}>{act.index}</p>
              <p className={styles.phase}>{act.phase}</p>
              <h1 className={styles.title}>{act.title}</h1>
              <p className={styles.description}>{act.description}</p>
              {index === 2 ? (
                <Link className={styles.cta} href="/material-reveal-proof">
                  <span>EXPLORE THE MATERIALS</span>
                  <span aria-hidden="true">↗</span>
                </Link>
              ) : null}
            </div>
          </article>
        ))}
      </div>

      <div aria-hidden="true" className={styles.scrollTrack}>
        <span />
        <span />
        <span />
      </div>
    </main>
  );
}
