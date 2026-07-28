"use client";

import { Canvas, useThree } from "@react-three/fiber";
import Image from "next/image";
import {
  Component,
  type ReactNode,
  useEffect,
  useState,
} from "react";
import { AgXToneMapping, SRGBColorSpace } from "three";

import { SceneFoundation } from "@/components/experience/SceneFoundation";
import {
  type QualityTier,
  useExperienceStore,
} from "@/store/useExperienceStore";
import { assetPath } from "@/lib/assetPath";

type DeviceProfile = {
  mobile: boolean;
  qualityTier: QualityTier;
  reducedMotion: boolean;
};

function getDeviceProfile(): DeviceProfile {
  const mobile = window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 820;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  const constrained = memory <= 4 || cores <= 4;
  const qualityTier: QualityTier =
    constrained
      ? "low"
      : mobile
        ? "balanced"
      : window.innerWidth >= 1280 && memory >= 8 && cores >= 8
        ? "high"
        : "balanced";

  return { mobile, qualityTier, reducedMotion };
}

function supportsWebGL2() {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", {
      failIfMajorPerformanceCaveat: true,
      powerPreference: "high-performance",
    });
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

function StaticExperienceFallback({ label }: { label: string }) {
  return (
    <div className="canvas-layer static-experience" role="img" aria-label={label}>
      <Image
        alt=""
        aria-hidden="true"
        fill
        priority
        sizes="100vw"
        src={assetPath("/renders/phase2/mineral_hero_stone.png")}
      />
      <div className="static-experience__veil" aria-hidden="true" />
      <span className="static-experience__label">STATIC EXHIBITION VIEW</span>
    </div>
  );
}

class ExperienceErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.failed) {
      return <StaticExperienceFallback label="Static Mineral Universe exhibition" />;
    }
    return this.props.children;
  }
}

function ContextLifecycle() {
  const gl = useThree((state) => state.gl);
  const setRendererUnavailable = useExperienceStore(
    (state) => state.setRendererUnavailable,
  );

  useEffect(() => {
    const canvas = gl.domElement;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setRendererUnavailable();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);
    return () => canvas.removeEventListener("webglcontextlost", handleContextLost);
  }, [gl, setRendererUnavailable]);

  return null;
}

function RendererQualitySync() {
  const qualityTier = useExperienceStore((state) => state.qualityTier);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const setDpr = useThree((state) => state.setDpr);

  useEffect(() => {
    const maximumDpr = qualityTier === "high" ? 1.5 : qualityTier === "balanced" ? 1.25 : 1;
    setDpr(Math.min(window.devicePixelRatio, maximumDpr));
    gl.transmissionResolutionScale =
      qualityTier === "high" ? 0.75 : qualityTier === "balanced" ? 0.65 : 0.4;
    invalidate();
  }, [gl, invalidate, qualityTier, setDpr]);

  return null;
}

export function ExperienceCanvas() {
  const [profile, setProfile] = useState<DeviceProfile | null>(null);
  const [webGLAvailable, setWebGLAvailable] = useState<boolean | null>(null);
  const rendererStatus = useExperienceStore((state) => state.rendererStatus);
  const qualityTier = useExperienceStore((state) => state.qualityTier);
  const resetRuntime = useExperienceStore((state) => state.resetRuntime);
  const setDeviceProfile = useExperienceStore((state) => state.setDeviceProfile);
  const setExperienceError = useExperienceStore((state) => state.setExperienceError);
  const setRendererReady = useExperienceStore((state) => state.setRendererReady);
  const setRendererUnavailable = useExperienceStore(
    (state) => state.setRendererUnavailable,
  );

  useEffect(() => {
    const nextProfile = getDeviceProfile();
    const available = supportsWebGL2();
    resetRuntime();
    setDeviceProfile(nextProfile);
    setProfile(nextProfile);
    setWebGLAvailable(available);
    if (!available) setRendererUnavailable();
  }, [resetRuntime, setDeviceProfile, setRendererUnavailable]);

  if (webGLAvailable === false || rendererStatus === "unavailable" || rendererStatus === "error") {
    return <StaticExperienceFallback label="Static Mineral Universe exhibition" />;
  }

  if (!profile || webGLAvailable === null) {
    return <div className="canvas-layer" aria-hidden="true" />;
  }

  const dpr =
    qualityTier === "high"
      ? ([1, 1.5] as [number, number])
      : qualityTier === "balanced"
        ? ([1, 1.25] as [number, number])
        : 1;

  return (
    <ExperienceErrorBoundary onError={setExperienceError}>
      <div
        aria-label="Mineral Universe realtime exhibition"
        className="canvas-layer"
        role="img"
      >
        <Canvas
          camera={{
            position: profile.mobile ? [0, 0.025, 0.67] : [0, 0.018, 0.56],
            fov: profile.mobile ? 42 : 38,
            near: 0.005,
            far: 3,
          }}
          dpr={dpr}
          frameloop="demand"
          gl={{
            alpha: false,
            antialias: profile.qualityTier !== "low",
            outputColorSpace: SRGBColorSpace,
            powerPreference: "high-performance",
            toneMapping: AgXToneMapping,
          }}
          onCreated={({ gl }) => {
            gl.toneMappingExposure = 1.08;
            gl.transmissionResolutionScale =
              qualityTier === "high"
                ? 0.75
                : qualityTier === "balanced"
                  ? 0.65
                  : 0.4;
            setRendererReady();
          }}
        >
          <ContextLifecycle />
          <RendererQualitySync />
          <SceneFoundation />
        </Canvas>
      </div>
    </ExperienceErrorBoundary>
  );
}
