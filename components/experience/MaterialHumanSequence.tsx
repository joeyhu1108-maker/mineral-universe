"use client";

import dynamic from "next/dynamic";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { MaterialHumanBridgeCanvasProps } from "@/components/experience/MaterialHumanBridgeCanvas";
import { NarrativeVideoChapter } from "@/components/experience/NarrativeVideoChapter";
import type { NarrativeChapter } from "@/components/experience/narrativeManifest";
import {
  supportsWebGL2,
  WebGLErrorBoundary,
} from "@/components/experience/WebGLGuard";
import {
  MaterialRevealChapter,
  type MaterialRevealRenderMode,
} from "@/components/material-reveal/MaterialRevealChapter";
import {
  MATERIAL_INTERACTION_EXIT_PROGRESS,
  type LithosMaterialId,
} from "@/components/material-reveal/lithosBraceletRuntime";

import styles from "./MaterialHumanSequence.module.css";

const MaterialHumanBridgeCanvas = dynamic<MaterialHumanBridgeCanvasProps>(
  () =>
    import("@/components/experience/MaterialHumanBridgeCanvas").then(
      (module) => module.MaterialHumanBridgeCanvas,
    ),
  { ssr: false },
);

export function MaterialHumanSequence({
  children,
  human,
}: {
  children: ReactNode;
  human: NarrativeChapter;
}) {
  const sequenceRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const epilogueProgressRef = useRef(0);
  const invalidateRef = useRef<() => void>(() => undefined);
  const interactionEnabledRef = useRef(false);
  const [activeMaterialId, setActiveMaterialId] =
    useState<LithosMaterialId | null>(null);
  const [materialInteractionActive, setMaterialInteractionActive] =
    useState(false);
  const [bridgeReady, setBridgeReady] = useState(false);
  const [epilogueAssetsEnabled, setEpilogueAssetsEnabled] = useState(false);
  const [materialAssetsEnabled, setMaterialAssetsEnabled] = useState(false);
  const [materialAssetsReady, setMaterialAssetsReady] = useState(false);
  const [renderMode, setRenderMode] =
    useState<MaterialRevealRenderMode>("pending");

  const handleActiveMaterialChange = useCallback(
    (nextMaterialId: LithosMaterialId | null) => {
      if (nextMaterialId === null || interactionEnabledRef.current) {
        setActiveMaterialId(nextMaterialId);
      }
    },
    [],
  );
  const handleInteractionEnabledChange = useCallback((enabled: boolean) => {
    interactionEnabledRef.current = enabled;
    setMaterialInteractionActive(enabled);
    const sequence = sequenceRef.current;
    if (sequence) sequence.dataset.materialInteractive = enabled ? "true" : "false";
    if (!enabled) setActiveMaterialId(null);
  }, []);
  const handleInvalidateReady = useCallback((invalidate: () => void) => {
    invalidateRef.current = invalidate;
  }, []);
  const handleReady = useCallback((braceletUuid: string) => {
    const sequence = sequenceRef.current;
    if (sequence) {
      sequence.dataset.braceletUuid = braceletUuid;
    }
    setBridgeReady(true);
  }, []);
  const handleMaterialAssetsReady = useCallback(() => {
    const sequence = sequenceRef.current;
    if (sequence) sequence.dataset.materialAssets = "ready";
    setMaterialAssetsReady(true);
  }, []);
  const handleEpilogueAssetsReady = useCallback(() => {
    const sequence = sequenceRef.current;
    if (!sequence) return;
    sequence.dataset.epilogueAssets = "ready";
    sequence.dataset.v07Ready = "true";
  }, []);
  const handleRendererUnavailable = useCallback(() => {
    const sequence = sequenceRef.current;
    interactionEnabledRef.current = false;
    setMaterialInteractionActive(false);
    setActiveMaterialId(null);
    setBridgeReady(false);
    setEpilogueAssetsEnabled(false);
    setMaterialAssetsEnabled(false);
    setMaterialAssetsReady(false);
    setRenderMode("static");
    if (!sequence) return;
    sequence.dataset.materialInteractive = "false";
    sequence.dataset.bridgeFallback = "webgl-unavailable";
    delete sequence.dataset.bridgeReady;
    delete sequence.dataset.bridgeProgress;
    delete sequence.dataset.epilogueAssets;
    delete sequence.dataset.epilogueProgress;
    delete sequence.dataset.materialAssets;
    delete sequence.dataset.braceletUuid;
    delete sequence.dataset.v07Ready;
  }, []);

  useEffect(() => {
    const sequence = sequenceRef.current;
    if (!sequence) return;

    const capability = window.matchMedia(
      "(min-width: 901px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let bridgeObserver: IntersectionObserver | null = null;
    let epilogueAssetsObserver: IntersectionObserver | null = null;
    let materialAssetsObserver: IntersectionObserver | null = null;

    const syncMode = () => {
      bridgeObserver?.disconnect();
      epilogueAssetsObserver?.disconnect();
      materialAssetsObserver?.disconnect();
      bridgeObserver = null;
      epilogueAssetsObserver = null;
      materialAssetsObserver = null;

      if (!capability.matches) {
        interactionEnabledRef.current = false;
        setMaterialInteractionActive(false);
        setActiveMaterialId(null);
        setBridgeReady(false);
        setEpilogueAssetsEnabled(false);
        setMaterialAssetsEnabled(false);
        setMaterialAssetsReady(false);
        setRenderMode("static");
        sequence.dataset.materialInteractive = "false";
        delete sequence.dataset.bridgeReady;
        delete sequence.dataset.bridgeProgress;
        delete sequence.dataset.epilogueAssets;
        delete sequence.dataset.epilogueProgress;
        delete sequence.dataset.materialAssets;
        delete sequence.dataset.braceletUuid;
        delete sequence.dataset.v07Ready;
        return;
      }

      if (!supportsWebGL2()) {
        handleRendererUnavailable();
        return;
      }

      delete sequence.dataset.bridgeFallback;
      delete sequence.dataset.v07Ready;
      sequence.dataset.epilogueAssets = "idle";
      sequence.dataset.materialAssets = "idle";
      setEpilogueAssetsEnabled(false);
      setMaterialAssetsEnabled(false);
      setMaterialAssetsReady(false);
      setRenderMode("pending");
      if (!("IntersectionObserver" in window)) {
        sequence.dataset.epilogueAssets = "loading";
        sequence.dataset.materialAssets = "loading";
        setEpilogueAssetsEnabled(true);
        setMaterialAssetsEnabled(true);
        setRenderMode("webgl");
        return;
      }

      bridgeObserver = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          setRenderMode("webgl");
          bridgeObserver?.disconnect();
          bridgeObserver = null;
        },
        { rootMargin: "140% 0px", threshold: 0.01 },
      );
      bridgeObserver.observe(sequence);

      const materialSection = sequence.querySelector<HTMLElement>(
        "#material-reveal",
      );
      if (materialSection) {
        materialAssetsObserver = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            sequence.dataset.materialAssets = "loading";
            setMaterialAssetsEnabled(true);
            materialAssetsObserver?.disconnect();
            materialAssetsObserver = null;
          },
          { rootMargin: "0px 0px 100% 0px", threshold: 0.01 },
        );
        materialAssetsObserver.observe(materialSection);
      }

      const epilogueSection = sequence.querySelector<HTMLElement>("#epilogue");
      if (epilogueSection) {
        epilogueAssetsObserver = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            sequence.dataset.epilogueAssets = "loading";
            setEpilogueAssetsEnabled(true);
            epilogueAssetsObserver?.disconnect();
            epilogueAssetsObserver = null;
          },
          { rootMargin: "0px 0px 100% 0px", threshold: 0.01 },
        );
        epilogueAssetsObserver.observe(epilogueSection);
      }
    };

    syncMode();
    capability.addEventListener("change", syncMode);
    return () => {
      bridgeObserver?.disconnect();
      epilogueAssetsObserver?.disconnect();
      materialAssetsObserver?.disconnect();
      capability.removeEventListener("change", syncMode);
    };
  }, [handleRendererUnavailable]);

  useEffect(() => {
    const sequence = sequenceRef.current;
    if (!sequence || !bridgeReady || renderMode !== "webgl") return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    const setup = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (disposed) return;

      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();

      media.add(
      "(min-width: 901px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      () => {
        const stage = sequence.querySelector<HTMLElement>("[data-bridge-stage]");
        const legacyInterface = sequence.querySelector<HTMLElement>(
          "#material-reveal [data-material-reveal-interface]",
        );
        const legacyCursor = sequence.querySelector<HTMLElement>(
          "#material-reveal [data-material-reveal-cursor]",
        );
        const materialSection =
          sequence.querySelector<HTMLElement>("#material-reveal");
        const humanCopy = sequence.querySelector<HTMLElement>(
          "#human .narrative-video-chapter__copy",
        );
        const humanMeta = sequence.querySelector<HTMLElement>(
          "#human .narrative-video-chapter__meta",
        );
        const epilogueSection = sequence.querySelector<HTMLElement>("#epilogue");
        const epilogueCopy = epilogueSection?.querySelector<HTMLElement>(
          ".narrative-epilogue__copy",
        );
        const epilogueMeta = epilogueSection?.querySelector<HTMLElement>(
          ".narrative-epilogue__meta",
        );
        if (
          !stage ||
          !legacyInterface ||
          !materialSection ||
          !humanCopy ||
          !humanMeta ||
          !epilogueSection ||
          !epilogueCopy ||
          !epilogueMeta
        ) {
          return;
        }

        const bridgeProgress = { value: 0 };
        const epilogueProgress = { value: 0 };
        let studyClearedForScroll = false;
        const context = gsap.context(() => {
          gsap.set(legacyInterface, { autoAlpha: 1 });
          gsap.set(humanCopy, { autoAlpha: 1 });
          gsap.set(humanMeta, { autoAlpha: 1 });
          gsap.set(epilogueCopy, {
            autoAlpha: 0,
            y: () => -window.innerHeight,
          });
          gsap.set(epilogueMeta, {
            autoAlpha: 0,
            y: () => -window.innerHeight,
          });
          if (legacyCursor) gsap.set(legacyCursor, { autoAlpha: 1 });

          const timeline = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              end: "top top",
              endTrigger: epilogueSection,
              id: "material-human-continuity",
              invalidateOnRefresh: true,
              scrub: 0.42,
              start: "top top",
              trigger: sequence,
            },
          });

          timeline
            .to(
              bridgeProgress,
              {
                duration: 1,
                onUpdate: () => {
                  progressRef.current = bridgeProgress.value;
                  sequence.dataset.bridgeProgress = bridgeProgress.value.toFixed(3);
                  if (
                    bridgeProgress.value >
                      MATERIAL_INTERACTION_EXIT_PROGRESS &&
                    !studyClearedForScroll
                  ) {
                    studyClearedForScroll = true;
                    setActiveMaterialId(null);
                  } else if (
                    bridgeProgress.value <=
                    MATERIAL_INTERACTION_EXIT_PROGRESS
                  ) {
                    studyClearedForScroll = false;
                  }
                  invalidateRef.current();
                },
                value: 1,
              },
              0,
            )
            .to(
              materialSection,
              {
                "--material-human-grain-opacity": 0,
                "--material-human-overlay-opacity": 0,
                duration: 0.1,
              },
              0.025,
            )
            .to(legacyInterface, { autoAlpha: 0, duration: 0.26 }, 0.12);

          if (legacyCursor) {
            timeline.to(
              legacyCursor,
              { autoAlpha: 0, duration: 0.04 },
              0.06,
            );
          }

          timeline
            .to(
              epilogueProgress,
              {
                duration: 1,
                onUpdate: () => {
                  epilogueProgressRef.current = epilogueProgress.value;
                  sequence.dataset.epilogueProgress =
                    epilogueProgress.value.toFixed(3);
                  invalidateRef.current();
                },
                value: 1,
              },
              1,
            )
            .to(humanCopy, { duration: 1, y: () => window.innerHeight }, 1)
            .to(humanMeta, { duration: 1, y: () => window.innerHeight }, 1)
            .to(epilogueCopy, { duration: 1, y: 0 }, 1)
            .to(epilogueMeta, { duration: 1, y: 0 }, 1)
            .to(humanCopy, { autoAlpha: 0, duration: 0.12 }, 1.54)
            .to(humanMeta, { autoAlpha: 0, duration: 0.1 }, 1.52)
            .to(epilogueCopy, { autoAlpha: 1, duration: 0.12 }, 1.66)
            .to(epilogueMeta, { autoAlpha: 1, duration: 0.14 }, 1.78);

          const syncTimelineToScroll = () => {
            const sequenceTop =
              window.scrollY + sequence.getBoundingClientRect().top;
            const epilogueTop =
              window.scrollY + epilogueSection.getBoundingClientRect().top;
            const distance = Math.max(1, epilogueTop - sequenceTop);
            const scrollProgress = Math.min(
              1,
              Math.max(0, (window.scrollY - sequenceTop) / distance),
            );
            timeline.progress(scrollProgress, false);
            const initialBridgeProgress = Math.min(1, scrollProgress * 2);
            const initialEpilogueProgress = Math.max(
              0,
              Math.min(1, scrollProgress * 2 - 1),
            );
            progressRef.current = initialBridgeProgress;
            epilogueProgressRef.current = initialEpilogueProgress;
            sequence.dataset.bridgeProgress = initialBridgeProgress.toFixed(3);
            sequence.dataset.epilogueProgress =
              initialEpilogueProgress.toFixed(3);
            if (
              initialBridgeProgress > MATERIAL_INTERACTION_EXIT_PROGRESS
            ) {
              studyClearedForScroll = true;
              setActiveMaterialId(null);
            }
            invalidateRef.current();
          };
          syncTimelineToScroll();

          let cancelled = false;
          let refreshFrame: number | null = null;
          let refreshInnerFrame: number | null = null;
          let revealFrame = requestAnimationFrame(() => {
            invalidateRef.current();
            revealFrame = requestAnimationFrame(() => {
              if (cancelled) return;
              sequence.dataset.bridgeReady = "true";
              gsap.set(stage, { autoAlpha: 1 });
            });
          });
          const refreshWhenReady = async () => {
            await document.fonts.ready;
            const humanImage = sequence.querySelector<HTMLImageElement>("#human img");
            if (humanImage) {
              if (!humanImage.complete) {
                await new Promise<void>((resolve) => {
                  humanImage.addEventListener("load", () => resolve(), { once: true });
                  humanImage.addEventListener("error", () => resolve(), { once: true });
                });
              }
              await humanImage.decode().catch(() => undefined);
            }
            if (cancelled) return;
            refreshFrame = requestAnimationFrame(() => {
              if (cancelled) return;
              refreshInnerFrame = requestAnimationFrame(() => {
                if (cancelled) return;
                ScrollTrigger.refresh();
                syncTimelineToScroll();
              });
            });
          };
          void refreshWhenReady();

          return () => {
            cancelled = true;
            cancelAnimationFrame(revealFrame);
            if (refreshFrame !== null) cancelAnimationFrame(refreshFrame);
            if (refreshInnerFrame !== null) cancelAnimationFrame(refreshInnerFrame);
            timeline.scrollTrigger?.kill();
            timeline.kill();
          };
        }, sequence);

        return () => {
          context.revert();
          delete sequence.dataset.bridgeReady;
          delete sequence.dataset.bridgeProgress;
          delete sequence.dataset.epilogueProgress;
          progressRef.current = 0;
          epilogueProgressRef.current = 0;
          setActiveMaterialId(null);
          invalidateRef.current();
        };
      },
      );

      cleanup = () => media.revert();
    };

    void setup();
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [bridgeReady, renderMode]);

  return (
    <div className={styles.sequence} ref={sequenceRef}>
      <div aria-hidden="true" className={styles.bridgeLayer}>
        <div className={styles.stage} data-bridge-stage>
          <div className={styles.canvas}>
            {renderMode === "webgl" ? (
              <WebGLErrorBoundary onError={handleRendererUnavailable}>
                <MaterialHumanBridgeCanvas
                  activeMaterialId={activeMaterialId}
                  epilogueAssetsEnabled={epilogueAssetsEnabled}
                  eventSource={sequenceRef}
                  interactionActive={materialInteractionActive}
                  interactionEnabled={interactionEnabledRef}
                  materialAssetsEnabled={materialAssetsEnabled}
                  onActiveMaterialChange={handleActiveMaterialChange}
                  onEpilogueAssetsReady={handleEpilogueAssetsReady}
                  onInvalidateReady={handleInvalidateReady}
                  onMaterialAssetsReady={handleMaterialAssetsReady}
                  onReady={handleReady}
                  onUnavailable={handleRendererUnavailable}
                  epilogueProgress={epilogueProgressRef}
                  progress={progressRef}
                />
              </WebGLErrorBoundary>
            ) : null}
          </div>
        </div>
      </div>

      <div className={styles.panels}>
        <MaterialRevealChapter
          activeMaterialId={activeMaterialId}
          onActiveMaterialChange={handleActiveMaterialChange}
          onInteractionEnabledChange={handleInteractionEnabledChange}
          renderMode={renderMode}
          sceneReady={bridgeReady && materialAssetsReady}
        />
        <NarrativeVideoChapter chapter={human} />
        {children}
      </div>
    </div>
  );
}
