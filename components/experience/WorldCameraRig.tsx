"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";

import { useExperienceStore } from "@/store/useExperienceStore";

const DESKTOP_START = new Vector3(0, 0.018, 0.56);
const DESKTOP_END = new Vector3(-0.045, 0.04, 0.48);
const MOBILE_START = new Vector3(0, 0.025, 0.67);
const MOBILE_END = new Vector3(-0.018, 0.035, 0.61);
const TARGET_START = new Vector3(0.025, -0.012, 0);
const TARGET_END = new Vector3(0.005, 0.01, -0.25);

export function WorldCameraRig() {
  const invalidate = useThree((state) => state.invalidate);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);
  const pointer = useRef({ x: 0, y: 0 });
  const scrollProgress = useRef(0);
  const currentTarget = useRef(TARGET_START.clone());
  const desiredPosition = useMemo(() => new Vector3(), []);
  const desiredTarget = useMemo(() => new Vector3(), []);

  useEffect(() => {
    const updateScroll = () => {
      const available = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1,
      );
      scrollProgress.current = MathUtils.clamp(window.scrollY / available, 0, 1);
      invalidate();
    };

    const finePointer = window.matchMedia("(pointer: fine)");
    const updatePointer = (event: PointerEvent) => {
      if (reducedMotion || !finePointer.matches) return;
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
      invalidate();
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
    window.addEventListener("pointermove", updatePointer, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
      window.removeEventListener("pointermove", updatePointer);
    };
  }, [invalidate, reducedMotion]);

  useFrame(({ camera, size }, delta) => {
    const frameDelta = Math.min(delta, 1 / 30);
    const mobile = size.width <= 820;
    const progress = reducedMotion
      ? 0
      : MathUtils.clamp(scrollProgress.current / 0.36, 0, 1);
    const start = mobile ? MOBILE_START : DESKTOP_START;
    const end = mobile ? MOBILE_END : DESKTOP_END;
    const pointerWeight = reducedMotion ? 0 : 1 - progress * 0.75;

    desiredPosition.lerpVectors(start, end, progress);
    desiredPosition.x += pointer.current.x * 0.012 * pointerWeight;
    desiredPosition.y -= pointer.current.y * 0.007 * pointerWeight;
    desiredTarget.lerpVectors(TARGET_START, TARGET_END, progress);

    camera.position.x = MathUtils.damp(
      camera.position.x,
      desiredPosition.x,
      6,
      frameDelta,
    );
    camera.position.y = MathUtils.damp(
      camera.position.y,
      desiredPosition.y,
      6,
      frameDelta,
    );
    camera.position.z = MathUtils.damp(
      camera.position.z,
      desiredPosition.z,
      6,
      frameDelta,
    );
    currentTarget.current.x = MathUtils.damp(
      currentTarget.current.x,
      desiredTarget.x,
      6,
      frameDelta,
    );
    currentTarget.current.y = MathUtils.damp(
      currentTarget.current.y,
      desiredTarget.y,
      6,
      frameDelta,
    );
    currentTarget.current.z = MathUtils.damp(
      currentTarget.current.z,
      desiredTarget.z,
      6,
      frameDelta,
    );
    camera.lookAt(currentTarget.current);

    if (camera instanceof PerspectiveCamera) {
      const targetFov = mobile ? 42 : 38;
      const nextFov = MathUtils.damp(camera.fov, targetFov, 8, frameDelta);
      if (Math.abs(nextFov - camera.fov) > 0.0001) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }

    const positionMoving = camera.position.distanceToSquared(desiredPosition) > 1e-8;
    const targetMoving = currentTarget.current.distanceToSquared(desiredTarget) > 1e-8;
    if (positionMoving || targetMoving) invalidate();
  });

  return null;
}
