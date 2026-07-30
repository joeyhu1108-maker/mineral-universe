"use client";

import {
  ContactShadows,
  Environment,
  Lightformer,
  useGLTF,
} from "@react-three/drei";
import {
  Canvas,
  type ThreeEvent,
  useFrame,
  useThree,
} from "@react-three/fiber";
import {
  Suspense,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AgXToneMapping,
  Group,
  MathUtils,
} from "three";

import {
  createCalibratedBracelet,
  type LithosMaterialId,
} from "./lithosBraceletRuntime";
import { assetPath } from "@/lib/assetPath";
import styles from "./LithosBraceletViewer.module.css";

export type { LithosMaterialId } from "./lithosBraceletRuntime";

const MODEL_PATH = assetPath(
  "/models/lithos_interactive_bracelet.glb?v=pbr-workbench-20260730",
);
const BASE_ROTATION_X = -0.18;
const BASE_ROTATION_Y = -0.22;
const HORIZONTAL_DRAG_SPEED = 0.006;
const VERTICAL_DRAG_SPEED = 0.0048;
const MAX_VERTICAL_ROTATION = 0.48;
const INERTIA_FRICTION = 6.4;

export type LithosBraceletViewerProps = {
  activeMaterialId: LithosMaterialId | null;
  inspectMode: boolean;
  interactionEnabled?: boolean;
  onDraggingChange?: (dragging: boolean) => void;
  onMaterialHover?: (materialId: LithosMaterialId | null) => void;
  onReady?: () => void;
};

type InteractionState = {
  currentX: number;
  currentY: number;
  dragging: boolean;
  lastPointerX: number;
  lastPointerY: number;
  lastTime: number;
  pointerId: number | null;
  targetX: number;
  targetY: number;
  velocityX: number;
  velocityY: number;
};

function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reducedMotion;
}

function BraceletModel({
  activeMaterialId,
  inspectMode,
  interaction,
  interactionEnabled,
  onHover,
  onReady,
  reducedMotion,
}: {
  activeMaterialId: LithosMaterialId | null;
  inspectMode: boolean;
  interaction: MutableRefObject<InteractionState>;
  interactionEnabled: boolean;
  onHover: (materialId: LithosMaterialId | null) => void;
  onReady: () => void;
  reducedMotion: boolean;
}) {
  const { scene } = useGLTF(MODEL_PATH);
  const calibrated = useMemo(
    () => createCalibratedBracelet(scene),
    [scene],
  );
  const groupRef = useRef<Group>(null);
  const hoverRef = useRef<LithosMaterialId | null>(null);
  const readyCalledRef = useRef(false);
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    if (readyCalledRef.current) return;
    readyCalledRef.current = true;
    onReady();
    invalidate();
  }, [invalidate, onReady]);

  useEffect(() => {
    invalidate();
  }, [activeMaterialId, inspectMode, invalidate, reducedMotion]);

  useEffect(
    () => () => {
      calibrated.materialRecords.forEach(({ material }) => material.dispose());
    },
    [calibrated],
  );

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const motion = interaction.current;
    let keepRendering = false;

    if (!reducedMotion && !motion.dragging) {
      motion.targetX = MathUtils.clamp(
        motion.targetX + motion.velocityX * delta,
        -MAX_VERTICAL_ROTATION,
        MAX_VERTICAL_ROTATION,
      );
      motion.targetY += motion.velocityY * delta;
      const friction = Math.exp(-INERTIA_FRICTION * delta);
      motion.velocityX *= friction;
      motion.velocityY *= friction;
      if (
        Math.abs(motion.velocityX) > 0.003 ||
        Math.abs(motion.velocityY) > 0.003
      ) {
        keepRendering = true;
      } else {
        motion.velocityX = 0;
        motion.velocityY = 0;
      }
    }

    if (reducedMotion) {
      motion.currentX = motion.targetX;
      motion.currentY = motion.targetY;
    } else {
      const nextX = MathUtils.damp(
        motion.currentX,
        motion.targetX,
        11,
        delta,
      );
      const nextY = MathUtils.damp(
        motion.currentY,
        motion.targetY,
        11,
        delta,
      );
      if (
        Math.abs(nextX - motion.currentX) > 0.0001 ||
        Math.abs(nextY - motion.currentY) > 0.0001
      ) {
        keepRendering = true;
      }
      motion.currentX = nextX;
      motion.currentY = nextY;
    }

    group.rotation.x = BASE_ROTATION_X + motion.currentX;
    group.rotation.y = BASE_ROTATION_Y + motion.currentY;

    const targetCameraZ = inspectMode ? 4.22 : 4.45;
    const nextCameraZ = reducedMotion
      ? targetCameraZ
      : MathUtils.damp(camera.position.z, targetCameraZ, 5.8, delta);
    if (Math.abs(nextCameraZ - camera.position.z) > 0.0001) {
      keepRendering = true;
    }
    camera.position.z = nextCameraZ;

    calibrated.materialRecords.forEach((record) => {
      const focused =
        activeMaterialId === null || record.id === activeMaterialId;
      const targetColor = focused ? record.baseColor : record.mutedColor;
      const targetRoughness = focused
        ? record.baseRoughness
        : Math.min(record.baseRoughness + 0.05, 0.72);
      const targetEnvMapIntensity = focused
        ? record.baseEnvMapIntensity
        : record.baseEnvMapIntensity * 0.88;

      if (reducedMotion) {
        record.material.color.copy(targetColor);
        record.material.roughness = targetRoughness;
        record.material.envMapIntensity = targetEnvMapIntensity;
        return;
      }

      record.material.color.lerp(targetColor, 1 - Math.exp(-8 * delta));
      record.material.roughness = MathUtils.damp(
        record.material.roughness,
        targetRoughness,
        8,
        delta,
      );
      record.material.envMapIntensity = MathUtils.damp(
        record.material.envMapIntensity,
        targetEnvMapIntensity,
        8,
        delta,
      );

      if (
        Math.abs(record.material.color.r - targetColor.r) +
          Math.abs(record.material.color.g - targetColor.g) +
          Math.abs(record.material.color.b - targetColor.b) >
          0.001 ||
        Math.abs(record.material.roughness - targetRoughness) > 0.001 ||
        Math.abs(
          record.material.envMapIntensity - targetEnvMapIntensity,
        ) > 0.001
      ) {
        keepRendering = true;
      }
    });

    calibrated.meshRecords.forEach((record) => {
      const offset =
        activeMaterialId !== null && record.id === activeMaterialId
          ? 0.00085
          : 0;
      const targetX = record.basePosition.x + record.direction.x * offset;
      const targetY = record.basePosition.y + record.direction.y * offset;
      const targetZ = record.basePosition.z + record.direction.z * offset;

      if (reducedMotion) {
        record.mesh.position.set(targetX, targetY, targetZ);
        return;
      }

      record.mesh.position.x = MathUtils.damp(
        record.mesh.position.x,
        targetX,
        9,
        delta,
      );
      record.mesh.position.y = MathUtils.damp(
        record.mesh.position.y,
        targetY,
        9,
        delta,
      );
      record.mesh.position.z = MathUtils.damp(
        record.mesh.position.z,
        targetZ,
        9,
        delta,
      );
      if (
        Math.abs(record.mesh.position.x - targetX) +
          Math.abs(record.mesh.position.y - targetY) +
          Math.abs(record.mesh.position.z - targetZ) >
        0.00001
      ) {
        keepRendering = true;
      }
    });

    if (keepRendering) invalidate();
  });

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!interactionEnabled) return;
    const materialId =
      (event.object.userData.lithosMaterialId as
        | LithosMaterialId
        | undefined) ?? null;
    if (materialId === hoverRef.current) return;
    hoverRef.current = materialId;
    onHover(materialId);
  };

  const clearHover = () => {
    if (hoverRef.current === null) return;
    hoverRef.current = null;
    onHover(null);
  };

  return (
    <group
      onPointerMove={handlePointerMove}
      onPointerOut={clearHover}
      position={[0.56, 0.02, 0]}
      ref={groupRef}
      rotation={[BASE_ROTATION_X, BASE_ROTATION_Y, -0.035]}
      scale={calibrated.scale * 0.8}
    >
      <primitive object={calibrated.model} />
    </group>
  );
}

function ViewerScene({
  activeMaterialId,
  inspectMode,
  interaction,
  interactionEnabled,
  onHover,
  onReady,
  reducedMotion,
}: {
  activeMaterialId: LithosMaterialId | null;
  inspectMode: boolean;
  interaction: MutableRefObject<InteractionState>;
  interactionEnabled: boolean;
  onHover: (materialId: LithosMaterialId | null) => void;
  onReady: () => void;
  reducedMotion: boolean;
}) {
  return (
    <>
      <fog args={["#04080b", 5.8, 10]} attach="fog" />
      <ambientLight color="#b6c7cf" intensity={0.74} />
      <directionalLight
        castShadow
        color="#e7f3f7"
        intensity={2.2}
        position={[-3.2, 4.4, 4.8]}
      />
      <Environment frames={1} resolution={192}>
        <Lightformer
          color="#e3f2ff"
          intensity={4.8}
          position={[-2.6, 2.2, 3.4]}
          rotation-y={0.42}
          scale={[1.65, 3.4, 1]}
        />
        <Lightformer
          color="#7fc5e9"
          intensity={1.7}
          position={[3.2, 0.3, 1.6]}
          rotation-y={-1.12}
          scale={[0.52, 3.1, 1]}
        />
        <Lightformer
          color="#f2d2b4"
          intensity={0.3}
          position={[0, -2.5, 2]}
          rotation-x={Math.PI / 2}
          scale={[3.8, 3.8, 1]}
        />
        <Lightformer
          color="#8bb8ca"
          intensity={0.3}
          position={[0.4, 2.8, -1.4]}
          rotation-x={Math.PI / 2}
          scale={[4.2, 4.2, 1]}
        />
      </Environment>
      <mesh
        position={[0.56, -0.755, -0.08]}
        receiveShadow
        scale={[0.68, 0.05, 0.46]}
      >
        <cylinderGeometry args={[1, 1.04, 1, 96, 1]} />
        <meshPhysicalMaterial
          clearcoat={0.08}
          clearcoatRoughness={0.72}
          color="#0a1115"
          metalness={0.06}
          roughness={0.86}
        />
      </mesh>
      <ContactShadows
        blur={3.2}
        color="#000407"
        far={1.6}
        frames={Infinity}
        opacity={0.8}
        position={[0.56, -0.72, 0]}
        resolution={512}
        scale={2.05}
      />
      <BraceletModel
        activeMaterialId={activeMaterialId}
        inspectMode={inspectMode}
        interaction={interaction}
        interactionEnabled={interactionEnabled}
        onHover={onHover}
        onReady={onReady}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

export function LithosBraceletViewer({
  activeMaterialId,
  inspectMode,
  interactionEnabled = true,
  onDraggingChange,
  onMaterialHover,
  onReady,
}: LithosBraceletViewerProps) {
  const [dragging, setDragging] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [modelHovered, setModelHovered] = useState(false);
  const reducedMotion = useReducedMotion();
  const invalidateRef = useRef<(() => void) | null>(null);
  const onDraggingChangeRef = useRef(onDraggingChange);
  const onMaterialHoverRef = useRef(onMaterialHover);
  const onReadyRef = useRef(onReady);
  const interaction = useRef<InteractionState>({
    currentX: 0,
    currentY: 0,
    dragging: false,
    lastPointerX: 0,
    lastPointerY: 0,
    lastTime: 0,
    pointerId: null,
    targetX: 0,
    targetY: 0,
    velocityX: 0,
    velocityY: 0,
  });

  useEffect(() => {
    onDraggingChangeRef.current = onDraggingChange;
  }, [onDraggingChange]);

  useEffect(() => {
    onMaterialHoverRef.current = onMaterialHover;
  }, [onMaterialHover]);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    if (!reducedMotion) return;
    const motion = interaction.current;
    motion.dragging = false;
    motion.pointerId = null;
    motion.velocityX = 0;
    motion.velocityY = 0;
    setDragging(false);
    onDraggingChangeRef.current?.(false);
    invalidateRef.current?.();
  }, [reducedMotion]);

  useEffect(() => {
    if (interactionEnabled) return;
    const motion = interaction.current;
    motion.dragging = false;
    motion.pointerId = null;
    motion.velocityX = 0;
    motion.velocityY = 0;
    setDragging(false);
    setModelHovered(false);
    onDraggingChangeRef.current?.(false);
    onMaterialHoverRef.current?.(null);
    invalidateRef.current?.();
  }, [interactionEnabled]);

  const handleReady = useCallback(() => {
    setLoaded(true);
    onReadyRef.current?.();
  }, []);

  const handleHover = useCallback((materialId: LithosMaterialId | null) => {
    setModelHovered(materialId !== null);
    onMaterialHoverRef.current?.(materialId);
  }, []);

  const startDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (
      !interactionEnabled ||
      !modelHovered ||
      reducedMotion ||
      event.button !== 0
    ) {
      return;
    }
    const motion = interaction.current;
    motion.dragging = true;
    motion.pointerId = event.pointerId;
    motion.lastPointerX = event.clientX;
    motion.lastPointerY = event.clientY;
    motion.lastTime = event.timeStamp;
    motion.velocityX = 0;
    motion.velocityY = 0;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    onDraggingChangeRef.current?.(true);
    invalidateRef.current?.();
  };

  const updateDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    const motion = interaction.current;
    if (!motion.dragging || motion.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - motion.lastPointerX;
    const deltaY = event.clientY - motion.lastPointerY;
    const elapsed = Math.max((event.timeStamp - motion.lastTime) / 1000, 1 / 120);
    const rotationX = deltaY * VERTICAL_DRAG_SPEED;
    const rotationY = deltaX * HORIZONTAL_DRAG_SPEED;

    motion.targetX = MathUtils.clamp(
      motion.targetX + rotationX,
      -MAX_VERTICAL_ROTATION,
      MAX_VERTICAL_ROTATION,
    );
    motion.targetY += rotationY;
    motion.velocityX = MathUtils.clamp(rotationX / elapsed, -2.2, 2.2);
    motion.velocityY = MathUtils.clamp(rotationY / elapsed, -3.6, 3.6);
    motion.lastPointerX = event.clientX;
    motion.lastPointerY = event.clientY;
    motion.lastTime = event.timeStamp;
    setHasDragged(true);
    invalidateRef.current?.();
  };

  const stopDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    const motion = interaction.current;
    if (!motion.dragging || motion.pointerId !== event.pointerId) return;

    motion.dragging = false;
    motion.pointerId = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
    onDraggingChangeRef.current?.(false);
    invalidateRef.current?.();
  };

  return (
    <div
      aria-busy={!loaded}
      aria-label="Lithos 手串 360 度材质检查器"
      className={styles.root}
      data-dragging={dragging ? "true" : "false"}
      data-has-dragged={hasDragged ? "true" : "false"}
      data-hovered={modelHovered ? "true" : "false"}
      data-inspect={inspectMode ? "true" : "false"}
      data-interaction={interactionEnabled ? "true" : "false"}
      data-loaded={loaded ? "true" : "false"}
      data-lithos-bracelet-viewer=""
      onPointerCancel={stopDragging}
      onPointerDown={startDragging}
      onPointerLeave={() => handleHover(null)}
      onPointerMove={updateDragging}
      onPointerUp={stopDragging}
      role="img"
    >
      <Canvas
        camera={{ fov: 28, near: 0.1, far: 30, position: [0, 0.08, 4.45] }}
        className={styles.canvas}
        dpr={[1, 1.5]}
        frameloop="demand"
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        onCreated={(state) => {
          invalidateRef.current = state.invalidate;
          state.gl.toneMapping = AgXToneMapping;
          state.gl.toneMappingExposure = 1.6;
          state.gl.domElement.setAttribute("aria-hidden", "true");
        }}
      >
        <Suspense fallback={null}>
          <ViewerScene
            activeMaterialId={activeMaterialId}
            inspectMode={inspectMode}
            interaction={interaction}
            interactionEnabled={interactionEnabled}
            onHover={handleHover}
            onReady={handleReady}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      </Canvas>

      <div aria-hidden="true" className={styles.loading}>
        <span className={styles.loadingRule} />
        <span className={styles.loadingLabel}>CALIBRATING MATERIAL LIGHT</span>
        <span className={styles.loadingIndex}>LITHOS / 04</span>
      </div>

      <div aria-hidden="true" className={styles.stageMark}>
        <span>DRAG TO ORBIT</span>
        <span>HOVER TO INSPECT</span>
      </div>
    </div>
  );
}

useGLTF.preload(MODEL_PATH);
