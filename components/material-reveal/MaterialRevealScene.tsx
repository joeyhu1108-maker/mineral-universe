"use client";

import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { type MutableRefObject, useEffect, useMemo, useRef } from "react";
import { Group, MathUtils, Vector3 } from "three";

import { createCalibratedMineralScene } from "@/components/mineral/calibrateMineralScene";
import {
  MaterialRevealEffects,
  resolveBeadStudy,
} from "@/components/material-reveal/MaterialRevealEffects";
import type { MaterialStudyId } from "@/components/material-reveal/materialRevealManifest";
import { assetPath } from "@/lib/assetPath";

const MODEL_PATH = assetPath(
  "/models/mineral_universe_hero_bracelet_restored.glb",
);
const BRACELET_BASE_ROTATION_X = Math.PI / 2;

type MaterialRevealSceneProps = {
  activeStudy: MaterialStudyId | null;
  onActiveStudyChange: (study: MaterialStudyId | null) => void;
  onReady?: () => void;
};

function Bracelet({
  activeStudy,
  anchor,
  onActiveStudyChange,
}: MaterialRevealSceneProps & { anchor: MutableRefObject<Vector3> }) {
  const gltf = useGLTF(MODEL_PATH);
  const groupRef = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const pointer = useThree((state) => state.pointer);
  const calibrated = useMemo(() => {
    const result = createCalibratedMineralScene(gltf.scene, "high");
    result.scene.traverse((object) => {
      const study = resolveBeadStudy(object);
      if (study) object.userData.materialStudy = study;
    });
    return result;
  }, [gltf.scene]);

  useEffect(
    () => () => {
      calibrated.materials.forEach((material) => material.dispose());
    },
    [calibrated],
  );

  useEffect(() => {
    invalidate();
  }, [activeStudy, invalidate]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const targetX = activeStudy
      ? group.rotation.x
      : BRACELET_BASE_ROTATION_X - pointer.y * 0.055;
    const targetY = activeStudy ? group.rotation.y : pointer.x * 0.085;
    const nextX = MathUtils.damp(group.rotation.x, targetX, 5, delta);
    const nextY = MathUtils.damp(group.rotation.y, targetY, 5, delta);
    const moving =
      Math.abs(nextX - group.rotation.x) > 0.0001 ||
      Math.abs(nextY - group.rotation.y) > 0.0001;
    group.rotation.x = nextX;
    group.rotation.y = nextY;
    if (moving) invalidate();
  });

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    const study = resolveBeadStudy(event.object);
    if (!study) {
      if (activeStudy) onActiveStudyChange(null);
      return;
    }

    if (study !== activeStudy) {
      anchor.current.copy(event.point);
      onActiveStudyChange(study);
    }
    invalidate();
  };

  return (
    <group
      onPointerMove={handlePointerMove}
      position={[0.07, 0.002, 0]}
      ref={groupRef}
      rotation={[BRACELET_BASE_ROTATION_X, 0, -0.025]}
      scale={1.85}
    >
      <primitive object={calibrated.scene} />
    </group>
  );
}

export function MaterialRevealScene({
  activeStudy,
  onActiveStudyChange,
  onReady,
}: MaterialRevealSceneProps) {
  const anchor = useRef(new Vector3());
  const center = useRef(new Vector3(0.07, 0.002, 0));

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <>
      <color args={["#eaf0f1"]} attach="background" />
      <fog args={["#eaf0f1", 0.42, 1.05]} attach="fog" />

      <ambientLight color="#f4fbff" intensity={1.35} />
      <hemisphereLight args={["#ffffff", "#a7b2b6", 1.5]} />
      <spotLight
        angle={0.48}
        color="#ffffff"
        decay={2}
        distance={1.5}
        intensity={8}
        penumbra={0.92}
        position={[-0.28, 0.42, 0.52]}
      />
      <pointLight
        color="#b9d9e0"
        decay={2}
        distance={0.8}
        intensity={2.6}
        position={[0.34, -0.22, 0.3]}
      />
      <Environment resolution={128}>
        <Lightformer
          color="#ffffff"
          intensity={5}
          position={[-0.18, 0.28, 0.28]}
          scale={[0.3, 0.5, 1]}
        />
        <Lightformer
          color="#c8e2e7"
          intensity={2.4}
          position={[0.36, 0.02, 0.18]}
          rotation-y={-1.2}
          scale={[0.2, 0.45, 1]}
        />
        <Lightformer
          color="#f4d7c3"
          intensity={1.3}
          position={[-0.18, -0.3, 0.08]}
          rotation-x={Math.PI / 2}
          scale={[0.3, 0.3, 1]}
        />
      </Environment>

      <mesh
        onPointerMove={(event) => {
          event.stopPropagation();
          if (activeStudy) onActiveStudyChange(null);
        }}
        position={[0, 0, -0.18]}
      >
        <planeGeometry args={[1.6, 1.1]} />
        <meshBasicMaterial
          color="#eaf0f1"
          depthWrite={false}
          opacity={0}
          transparent
        />
      </mesh>

      <Bracelet
        activeStudy={activeStudy}
        anchor={anchor}
        onActiveStudyChange={onActiveStudyChange}
      />
      <MaterialRevealEffects
        activeStudy={activeStudy}
        anchor={anchor}
        center={center}
        effectScale={0.9}
      />
    </>
  );
}

useGLTF.preload(MODEL_PATH);
