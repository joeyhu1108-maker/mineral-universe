"use client";

import {
  Environment,
  Lightformer,
  PerformanceMonitor,
  useGLTF,
} from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useState } from "react";

import { WorldCameraRig } from "@/components/experience/WorldCameraRig";
import { createCalibratedMineralScene } from "@/components/mineral/calibrateMineralScene";
import { useExperienceStore } from "@/store/useExperienceStore";

const BEAUTY_REVISION = "phase3-beauty-20260713";
const OPENING_MODEL = `/models/mineral_hero_stone.glb?v=${BEAUTY_REVISION}`;
const FIELD_MODEL = `/models/mineral_collection.glb?v=${BEAUTY_REVISION}`;

function OpeningSpecimen() {
  const { scene } = useGLTF(OPENING_MODEL, false, true);
  const mobile = useThree((state) => state.size.width <= 820);
  const qualityTier = useExperienceStore((state) => state.qualityTier);
  const calibratedSpecimen = useMemo(
    () => createCalibratedMineralScene(scene, qualityTier),
    [qualityTier, scene],
  );

  useEffect(
    () => () => calibratedSpecimen.materials.forEach((material) => material.dispose()),
    [calibratedSpecimen],
  );

  return (
    <group
      position={mobile ? [0, 0.13, 0.02] : [0.145, 0.01, 0.025]}
      rotation={[0.18, -0.42, -0.18]}
      scale={mobile ? 1.18 : 1.55}
    >
      <primitive object={calibratedSpecimen.scene} />
    </group>
  );
}

function GeologicalField() {
  const { scene } = useGLTF(FIELD_MODEL, false, true);
  const mobile = useThree((state) => state.size.width <= 820);
  const qualityTier = useExperienceStore((state) => state.qualityTier);
  const calibratedField = useMemo(
    () => createCalibratedMineralScene(scene, qualityTier),
    [qualityTier, scene],
  );

  useEffect(
    () => () => calibratedField.materials.forEach((material) => material.dispose()),
    [calibratedField],
  );

  return (
    <group
      position={mobile ? [0, 0.12, -0.58] : [-0.005, 0.005, -0.52]}
      rotation={[0.3, 0.12, -0.04]}
      scale={mobile ? 0.64 : 0.95}
    >
      <primitive object={calibratedField.scene} />
    </group>
  );
}

function MineralDust() {
  const qualityTier = useExperienceStore((state) => state.qualityTier);
  const count = qualityTier === "high" ? 96 : qualityTier === "balanced" ? 48 : 0;
  const positions = useMemo(() => {
    const values = new Float32Array(count * 3);
    let seed = 0x5f3759df;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let index = 0; index < count; index += 1) {
      values[index * 3] = (random() - 0.5) * 1.05;
      values[index * 3 + 1] = (random() - 0.5) * 0.62;
      values[index * 3 + 2] = -0.52 + random() * 0.72;
    }
    return values;
  }, [count]);

  if (count === 0) return null;

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#c9c5b6"
        depthWrite={false}
        opacity={0.24}
        size={0.0021}
        sizeAttenuation
        transparent
      />
    </points>
  );
}

function MuseumLighting() {
  const qualityTier = useExperienceStore((state) => state.qualityTier);
  const resolution = qualityTier === "high" ? 512 : qualityTier === "balanced" ? 256 : 64;

  return (
    <>
      <ambientLight color="#9b9a8c" intensity={0.035} />
      <directionalLight color="#f0dfbf" intensity={0.72} position={[-0.4, 0.55, 0.65]} />
      <spotLight
        angle={0.44}
        color="#f0d8b8"
        distance={1.8}
        intensity={1.35}
        penumbra={1}
        position={[0.36, 0.3, 0.46]}
      />
      <spotLight
        angle={0.36}
        color="#9fb1b4"
        distance={1.6}
        intensity={1.25}
        penumbra={0.82}
        position={[-0.18, 0.22, -0.48]}
      />

      <Environment frames={1} resolution={resolution}>
        <Lightformer
          color="#f2dec0"
          intensity={4.2}
          position={[-4, 2, -3]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[4.5, 1.25, 1]}
        />
        <Lightformer
          color="#aebdb8"
          intensity={4}
          position={[4, 0, -2]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[6, 1.1, 1]}
        />
        <Lightformer
          color="#d8d7cf"
          intensity={2.2}
          position={[0.6, 0.5, 4]}
          rotation={[0, Math.PI, 0]}
          scale={[0.45, 3, 1]}
        />
        {qualityTier !== "low" ? (
          <Lightformer
            color="#d8d3c6"
            intensity={1.1}
            position={[0, 4, -1]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[3.2, 3.2, 1]}
          />
        ) : null}
      </Environment>
    </>
  );
}

function PrimarySpecimenReadyGate() {
  const invalidate = useThree((state) => state.invalidate);
  const setAssetsReady = useExperienceStore((state) => state.setAssetsReady);

  useEffect(() => {
    setAssetsReady();
    invalidate();
  }, [invalidate, setAssetsReady]);

  return null;
}

function SecondaryArtifacts() {
  const introComplete = useExperienceStore((state) => state.introComplete);
  const qualityTier = useExperienceStore((state) => state.qualityTier);
  const invalidate = useThree((state) => state.invalidate);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!introComplete) return;

    const timer = window.setTimeout(() => {
      setVisible(true);
      invalidate();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [introComplete, invalidate]);

  return (
    <group visible={visible}>
      <Suspense fallback={null}>
        {qualityTier === "low" ? null : <GeologicalField />}
      </Suspense>
    </group>
  );
}

function PerformanceController() {
  const invalidate = useThree((state) => state.invalidate);
  const downgradeQuality = useExperienceStore((state) => state.downgradeQuality);

  useEffect(() => {
    let frame = 0;
    const stopAt = performance.now() + 1000;
    const sample = (now: number) => {
      invalidate();
      if (now < stopAt) frame = window.requestAnimationFrame(sample);
    };

    frame = window.requestAnimationFrame(sample);
    return () => window.cancelAnimationFrame(frame);
  }, [invalidate]);

  return (
    <PerformanceMonitor
      flipflops={2}
      iterations={4}
      ms={200}
      onDecline={downgradeQuality}
      onFallback={downgradeQuality}
    />
  );
}

export function MineralWorld() {
  return (
    <>
      <MuseumLighting />
      <OpeningSpecimen />
      <PrimarySpecimenReadyGate />
      <SecondaryArtifacts />
      <MineralDust />
      <WorldCameraRig />
      <PerformanceController />
    </>
  );
}
