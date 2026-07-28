"use client";

import { useProgress } from "@react-three/drei";
import { useEffect } from "react";

import { useExperienceStore } from "@/store/useExperienceStore";

export function LoadingScreen() {
  const { progress } = useProgress();
  const rendererStatus = useExperienceStore((state) => state.rendererStatus);
  const assetStatus = useExperienceStore((state) => state.assetStatus);
  const introComplete = useExperienceStore((state) => state.introComplete);
  const completeIntro = useExperienceStore((state) => state.completeIntro);
  const setExperienceError = useExperienceStore((state) => state.setExperienceError);
  const ready = rendererStatus === "ready" && assetStatus === "ready";
  const degraded =
    rendererStatus === "unavailable" ||
    rendererStatus === "error" ||
    assetStatus === "error";

  useEffect(() => {
    if (!ready && !degraded) return;

    const timer = window.setTimeout(completeIntro, ready ? 650 : 350);
    return () => window.clearTimeout(timer);
  }, [completeIntro, degraded, ready]);

  useEffect(() => {
    if (ready || degraded) return;

    const timer = window.setTimeout(setExperienceError, 15000);
    return () => window.clearTimeout(timer);
  }, [degraded, ready, setExperienceError]);

  const status = degraded
    ? "STATIC EXHIBITION READY"
    : ready
      ? "MINERAL SPECIMEN READY"
      : rendererStatus === "ready"
        ? `LOADING PRIMARY SPECIMEN ${Math.round(progress)}%`
        : "PREPARING PRIMARY SPECIMEN";
  const visibleProgress = degraded || ready ? 100 : Math.max(progress, 8);

  return (
    <div
      aria-live="polite"
      className={`loading-screen${introComplete ? " loading-screen--complete" : ""}`}
    >
      <div className="loading-screen__brand">MINERAL UNIVERSE</div>
      <div className="loading-screen__status">
        <span>{status}</span>
        <span className="loading-screen__line" aria-hidden="true">
          <span style={{ transform: `scaleX(${visibleProgress / 100})` }} />
        </span>
      </div>
    </div>
  );
}
