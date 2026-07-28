"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { MaterialHumanBridgeCanvasProps } from "@/components/experience/MaterialHumanBridgeCanvas";
import {
  supportsWebGL2,
  WebGLErrorBoundary,
} from "@/components/experience/WebGLGuard";
import {
  MaterialRevealChapter,
  type MaterialRevealRenderMode,
} from "@/components/material-reveal/MaterialRevealChapter";
import type { LithosMaterialId } from "@/components/material-reveal/lithosBraceletRuntime";

import styles from "./MaterialHumanSequence.module.css";

const MaterialHumanBridgeCanvas = dynamic<MaterialHumanBridgeCanvasProps>(
  () =>
    import("@/components/experience/MaterialHumanBridgeCanvas").then(
      (module) => module.MaterialHumanBridgeCanvas,
    ),
  { ssr: false },
);

export function MaterialHumanSequence() {
  const sequenceRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const epilogueProgressRef = useRef(0);
  const interactionEnabledRef = useRef(false);
  const [activeMaterialId, setActiveMaterialId] =
    useState<LithosMaterialId | null>(null);
  const [materialInteractionActive, setMaterialInteractionActive] =
    useState(false);
  const [materialAssetsReady, setMaterialAssetsReady] = useState(false);
  const [renderMode, setRenderMode] =
    useState<MaterialRevealRenderMode>("pending");
  const [sceneReady, setSceneReady] = useState(false);

  const resetInteraction = useCallback(() => {
    interactionEnabledRef.current = false;
    setMaterialInteractionActive(false);
    setActiveMaterialId(null);
    setMaterialAssetsReady(false);
    setSceneReady(false);
  }, []);

  const handleRendererUnavailable = useCallback(() => {
    const sequence = sequenceRef.current;
    resetInteraction();
    setRenderMode("static");
    if (!sequence) return;
    sequence.dataset.materialInteractive = "false";
    sequence.dataset.bridgeFallback = "webgl-unavailable";
    delete sequence.dataset.bridgeReady;
    delete sequence.dataset.materialAssets;
    delete sequence.dataset.braceletUuid;
  }, [resetInteraction]);

  useEffect(() => {
    const sequence = sequenceRef.current;
    if (!sequence) return;

    const capability = window.matchMedia(
      "(min-width: 901px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let observer: IntersectionObserver | null = null;

    const syncMode = () => {
      observer?.disconnect();
      observer = null;
      resetInteraction();
      delete sequence.dataset.bridgeFallback;
      delete sequence.dataset.bridgeReady;
      delete sequence.dataset.materialAssets;
      delete sequence.dataset.braceletUuid;

      if (!capability.matches) {
        setRenderMode("static");
        sequence.dataset.materialInteractive = "false";
        return;
      }

      if (!supportsWebGL2()) {
        handleRendererUnavailable();
        return;
      }

      const materialSection =
        sequence.querySelector<HTMLElement>("#material-reveal");
      if (!materialSection || !("IntersectionObserver" in window)) {
        sequence.dataset.materialAssets = "loading";
        setRenderMode("webgl");
        return;
      }

      setRenderMode("pending");
      sequence.dataset.materialAssets = "idle";
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          sequence.dataset.materialAssets = "loading";
          setRenderMode("webgl");
          observer?.disconnect();
          observer = null;
        },
        { rootMargin: "35% 0px", threshold: 0.01 },
      );
      observer.observe(materialSection);
    };

    syncMode();
    capability.addEventListener("change", syncMode);
    return () => {
      observer?.disconnect();
      capability.removeEventListener("change", syncMode);
    };
  }, [handleRendererUnavailable, resetInteraction]);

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
    if (sequence) {
      sequence.dataset.materialInteractive = enabled ? "true" : "false";
    }
    if (!enabled) setActiveMaterialId(null);
  }, []);

  const handleReady = useCallback((braceletUuid: string) => {
    const sequence = sequenceRef.current;
    if (sequence) {
      sequence.dataset.braceletUuid = braceletUuid;
      sequence.dataset.bridgeReady = "true";
    }
    setSceneReady(true);
  }, []);

  const handleMaterialAssetsReady = useCallback(() => {
    const sequence = sequenceRef.current;
    if (sequence) sequence.dataset.materialAssets = "ready";
    setMaterialAssetsReady(true);
  }, []);

  return (
    <div className={styles.sequence} ref={sequenceRef}>
      <div aria-hidden="true" className={styles.bridgeLayer}>
        <div className={styles.stage} data-bridge-stage>
          <div className={styles.canvas}>
            {renderMode === "webgl" ? (
              <WebGLErrorBoundary onError={handleRendererUnavailable}>
                <MaterialHumanBridgeCanvas
                  activeMaterialId={activeMaterialId}
                  epilogueAssetsEnabled={false}
                  epilogueProgress={epilogueProgressRef}
                  eventSource={sequenceRef}
                  interactionActive={materialInteractionActive}
                  interactionEnabled={interactionEnabledRef}
                  materialAssetsEnabled
                  onActiveMaterialChange={handleActiveMaterialChange}
                  onEpilogueAssetsReady={() => undefined}
                  onInvalidateReady={() => undefined}
                  onMaterialAssetsReady={handleMaterialAssetsReady}
                  onReady={handleReady}
                  onUnavailable={handleRendererUnavailable}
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
          sceneReady={sceneReady && materialAssetsReady}
        />
      </div>
    </div>
  );
}
