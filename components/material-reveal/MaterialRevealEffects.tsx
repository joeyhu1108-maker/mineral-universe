"use client";

import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import {
  type MutableRefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import {
  ClampToEdgeWrapping,
  Color,
  DodecahedronGeometry,
  DoubleSide,
  DynamicDrawUsage,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LinearFilter,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Object3D,
  OctahedronGeometry,
  PointLight,
  Shape,
  SRGBColorSpace,
  TetrahedronGeometry,
  Texture,
  Vector3,
} from "three";

import {
  MATERIAL_STUDIES,
  MATERIAL_STUDY_ORDER,
  type MaterialStudyId,
  resolveMaterialStudy,
} from "@/components/material-reveal/materialRevealManifest";

const OFFSCREEN_POINT = new Vector3(0, 0, -1);
const MATERIAL_STUDY_TEXTURE_PATHS = MATERIAL_STUDY_ORDER.map(
  (studyId) => MATERIAL_STUDIES[studyId].texture,
);

type SliceSpec = {
  distance: Vector3;
  prominence?: number;
  rotation: [number, number, number];
  scale: [number, number];
};

const SLICE_SPECS: SliceSpec[] = [
  {
    distance: new Vector3(-0.04, 0.045, 0.022),
    prominence: 1.18,
    rotation: [-0.2, 0.16, -0.31],
    scale: [0.047, 0.036],
  },
  {
    distance: new Vector3(0.028, 0.075, 0.031),
    rotation: [0.14, -0.25, 0.22],
    scale: [0.041, 0.054],
  },
  {
    distance: new Vector3(0.048, 0.038, 0.018),
    rotation: [-0.12, 0.2, -0.16],
    scale: [0.054, 0.035],
  },
  {
    distance: new Vector3(-0.022, 0.078, 0.027),
    rotation: [0.18, -0.12, 0.38],
    scale: [0.036, 0.043],
  },
];

const STUDY_SLICE_CROPS: Record<
  MaterialStudyId,
  [number, number, number, number][]
> = {
  quartz: [
    [0.22, 0.58, 0.26, 0.22],
    [0.45, 0.58, 0.28, 0.22],
    [0.22, 0.34, 0.28, 0.24],
    [0.55, 0.32, 0.28, 0.26],
  ],
  meteorite: [
    [0.06, 0.56, 0.28, 0.26],
    [0.38, 0.56, 0.24, 0.24],
    [0.18, 0.2, 0.28, 0.26],
    [0.6, 0.18, 0.25, 0.28],
  ],
  crystal: [
    [0.34, 0.68, 0.28, 0.28],
    [0.16, 0.54, 0.26, 0.26],
    [0.14, 0.22, 0.3, 0.3],
    [0.56, 0.22, 0.3, 0.32],
  ],
};

const STUDY_SLICE_ASPECTS: Record<
  MaterialStudyId,
  [number, number][]
> = {
  quartz: [
    [0.7, 1.42],
    [0.62, 1.52],
    [1.14, 0.78],
    [0.58, 1.34],
  ],
  meteorite: [
    [1.28, 0.76],
    [1.12, 0.86],
    [1.34, 0.72],
    [1.08, 0.82],
  ],
  crystal: [
    [0.62, 1.42],
    [0.7, 1.3],
    [0.58, 1.52],
    [0.66, 1.36],
  ],
};

const STUDY_SLICE_SURFACE: Record<
  MaterialStudyId,
  {
    clearcoat: number;
    clearcoatRoughness: number;
    color: string;
    envMapIntensity: number;
    metalness: number;
    roughness: number;
  }
> = {
  quartz: {
    clearcoat: 0.88,
    clearcoatRoughness: 0.1,
    color: "#ffffff",
    envMapIntensity: 0.58,
    metalness: 0.01,
    roughness: 0.18,
  },
  meteorite: {
    clearcoat: 0.18,
    clearcoatRoughness: 0.24,
    color: "#c9c5be",
    envMapIntensity: 0.62,
    metalness: 0.58,
    roughness: 0.4,
  },
  crystal: {
    clearcoat: 0.72,
    clearcoatRoughness: 0.13,
    color: "#ffffff",
    envMapIntensity: 0.82,
    metalness: 0.025,
    roughness: 0.26,
  },
};

const STUDY_SHARD_OUTLINES: Record<
  MaterialStudyId,
  [number, number][][]
> = {
  quartz: [
    [
      [-0.22, -0.54],
      [0.12, -0.48],
      [0.27, -0.12],
      [0.16, 0.38],
      [-0.02, 0.58],
      [-0.22, 0.32],
      [-0.3, -0.1],
    ],
    [
      [-0.3, -0.46],
      [0.02, -0.56],
      [0.22, -0.3],
      [0.28, 0.14],
      [0.08, 0.56],
      [-0.12, 0.42],
      [-0.25, 0.06],
    ],
    [
      [-0.58, -0.16],
      [-0.28, -0.42],
      [0.18, -0.34],
      [0.56, -0.08],
      [0.34, 0.18],
      [-0.04, 0.42],
      [-0.44, 0.26],
    ],
    [
      [-0.18, -0.56],
      [0.14, -0.46],
      [0.23, -0.06],
      [0.08, 0.58],
      [-0.1, 0.48],
      [-0.28, 0.08],
    ],
  ],
  meteorite: [
    [
      [-0.58, -0.18],
      [-0.38, -0.46],
      [-0.08, -0.52],
      [0.12, -0.38],
      [0.46, -0.42],
      [0.58, -0.08],
      [0.4, 0.16],
      [0.5, 0.34],
      [0.1, 0.48],
      [-0.18, 0.38],
      [-0.5, 0.22],
    ],
    [
      [-0.5, -0.34],
      [-0.12, -0.5],
      [0.16, -0.4],
      [0.46, -0.48],
      [0.56, -0.12],
      [0.36, 0.08],
      [0.5, 0.32],
      [0.14, 0.5],
      [-0.2, 0.42],
      [-0.42, 0.18],
    ],
    [
      [-0.6, -0.12],
      [-0.34, -0.42],
      [0.02, -0.5],
      [0.3, -0.34],
      [0.58, -0.18],
      [0.44, 0.12],
      [0.54, 0.34],
      [0.18, 0.5],
      [-0.16, 0.38],
      [-0.5, 0.24],
    ],
    [
      [-0.46, -0.4],
      [-0.08, -0.54],
      [0.22, -0.38],
      [0.5, -0.28],
      [0.56, 0.06],
      [0.32, 0.22],
      [0.38, 0.5],
      [-0.04, 0.42],
      [-0.34, 0.5],
      [-0.52, 0.12],
    ],
  ],
  crystal: [
    [
      [-0.24, -0.54],
      [0.14, -0.48],
      [0.27, -0.12],
      [0.18, 0.34],
      [0, 0.6],
      [-0.2, 0.34],
      [-0.3, -0.1],
    ],
    [
      [-0.3, -0.48],
      [0.04, -0.56],
      [0.24, -0.28],
      [0.28, 0.18],
      [0.04, 0.58],
      [-0.12, 0.42],
      [-0.28, 0.08],
    ],
    [
      [-0.38, -0.5],
      [0.08, -0.54],
      [0.34, -0.22],
      [0.28, 0.26],
      [0.02, 0.58],
      [-0.22, 0.32],
      [-0.34, 0.02],
    ],
    [
      [-0.2, -0.56],
      [0.18, -0.44],
      [0.26, -0.04],
      [0.08, 0.58],
      [-0.1, 0.46],
      [-0.28, 0.06],
    ],
  ],
};

const STUDY_SHARD_PROFILES: Record<
  MaterialStudyId,
  {
    bevelSegments: number;
    bevelSize: number;
    bevelThickness: number;
    depth: number;
  }
> = {
  quartz: {
    bevelSegments: 1,
    bevelSize: 0.018,
    bevelThickness: 0.012,
    depth: 0.052,
  },
  meteorite: {
    bevelSegments: 2,
    bevelSize: 0.042,
    bevelThickness: 0.036,
    depth: 0.22,
  },
  crystal: {
    bevelSegments: 1,
    bevelSize: 0.014,
    bevelThickness: 0.018,
    depth: 0.074,
  },
};

function createShardGeometry(studyId: MaterialStudyId, shardIndex: number) {
  const outline = STUDY_SHARD_OUTLINES[studyId][shardIndex];
  const profile = STUDY_SHARD_PROFILES[studyId];
  const shape = new Shape();
  shape.moveTo(outline[0][0], outline[0][1]);
  outline.slice(1).forEach(([x, y]) => shape.lineTo(x, y));
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, {
    bevelEnabled: true,
    bevelSegments: profile.bevelSegments,
    bevelSize: profile.bevelSize,
    bevelThickness: profile.bevelThickness,
    curveSegments: 1,
    depth: profile.depth,
    steps: 1,
  });
  geometry.translate(0, 0, -profile.depth / 2);
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox;
  const positions = geometry.attributes.position;
  const uvs = geometry.attributes.uv;

  if (bounds && uvs) {
    const width = bounds.max.x - bounds.min.x;
    const height = bounds.max.y - bounds.min.y;
    const crop = STUDY_SLICE_CROPS[studyId][shardIndex];
    for (let index = 0; index < positions.count; index += 1) {
      const normalizedU = (positions.getX(index) - bounds.min.x) / width;
      const normalizedV = (positions.getY(index) - bounds.min.y) / height;
      uvs.setXY(
        index,
        crop[0] + normalizedU * crop[2],
        crop[1] + normalizedV * crop[3],
      );
    }
    uvs.needsUpdate = true;
  }

  return geometry;
}

export function resolveBeadStudy(object: Object3D) {
  const names: string[] = [];
  let beadHit = false;
  let current: Object3D | null = object;

  while (current) {
    names.push(current.name);
    if (current.name.toLowerCase().includes("bead_")) beadHit = true;
    if (current instanceof Mesh) {
      const materials = Array.isArray(current.material)
        ? current.material
        : [current.material];
      names.push(...materials.map((material) => material.name));
    }
    current = current.parent;
  }

  return beadHit ? resolveMaterialStudy(names.join(" ")) : null;
}

function MaterialSlices({
  active,
  anchor,
  center,
  effectScale,
  sliceScale,
  sliceSpread,
  sourceTexture,
  studyId,
}: {
  active: boolean;
  anchor: MutableRefObject<Vector3>;
  center: MutableRefObject<Vector3>;
  effectScale: number;
  sliceScale: number;
  sliceSpread: number;
  sourceTexture: Texture;
  studyId: MaterialStudyId;
}) {
  const groupRef = useRef<Group>(null);
  const progress = useRef(0);
  const inward = useMemo(() => new Vector3(), []);
  const tangent = useMemo(() => new Vector3(), []);
  const invalidate = useThree((state) => state.invalidate);
  const geometries = useMemo(
    () =>
      STUDY_SHARD_OUTLINES[studyId].map((_, shardIndex) =>
        createShardGeometry(studyId, shardIndex),
      ),
    [studyId],
  );
  const surface = STUDY_SLICE_SURFACE[studyId];
  const materials = useMemo(
    () =>
      STUDY_SLICE_CROPS[studyId].map(() => {
        return new MeshBasicMaterial({
          color: surface.color,
          map: sourceTexture,
          opacity: 0,
          side: DoubleSide,
          toneMapped: false,
          transparent: true,
          depthWrite: false,
        });
      }),
    [sourceTexture, studyId, surface],
  );
  const backingMaterial = useMemo(
    () =>
      new MeshPhysicalMaterial({
        clearcoat: 0.22,
        color: new Color(MATERIAL_STUDIES[studyId].accent).multiplyScalar(0.48),
        depthWrite: false,
        metalness: 0.08,
        opacity: 0,
        roughness: 0.28,
        side: DoubleSide,
        transparent: true,
      }),
    [studyId],
  );
  const shellMaterial = useMemo(
    () =>
      new MeshPhysicalMaterial({
        clearcoat: surface.clearcoat,
        clearcoatRoughness: surface.clearcoatRoughness,
        color: surface.color,
        depthWrite: false,
        envMapIntensity: surface.envMapIntensity,
        metalness: surface.metalness,
        opacity: 0,
        roughness: surface.roughness,
        side: DoubleSide,
        thickness: 0.005,
        transparent: true,
      }),
    [surface],
  );

  useEffect(() => {
    invalidate();
  }, [active, invalidate]);

  useEffect(
    () => () => {
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => {
        material.dispose();
      });
      backingMaterial.dispose();
      shellMaterial.dispose();
    },
    [backingMaterial, geometries, materials, shellMaterial],
  );

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const target = active ? 1 : 0;
    const next = MathUtils.damp(progress.current, target, active ? 8 : 10, delta);
    if (!active && next < 0.004) {
      progress.current = 0;
      group.visible = false;
      materials.forEach((material) => {
        material.opacity = 0;
      });
      backingMaterial.opacity = 0;
      shellMaterial.opacity = 0;
      return;
    }

    progress.current = next;
    group.visible = true;
    group.position.copy(anchor.current);

    const eased = 1 - Math.pow(1 - next, 3);
    inward.copy(center.current).sub(anchor.current);
    inward.z = 0;
    if (inward.lengthSq() < 0.000001) inward.set(0, -1, 0);
    inward.normalize();
    tangent.set(-inward.y, inward.x, 0);
    group.children.forEach((child, index) => {
      const spec = SLICE_SPECS[index];
      const aspect = STUDY_SLICE_ASPECTS[studyId][index];
      const delay = index * 0.065;
      const revealProgress = MathUtils.clamp(
        (eased - delay) / (1 - delay),
        0,
        1,
      );
      const studyScale = studyId === "quartz" ? 1.08 : 1;
      child.position
        .copy(inward)
        .multiplyScalar(
          spec.distance.y * effectScale * sliceSpread * revealProgress,
        )
        .addScaledVector(
          tangent,
          spec.distance.x * effectScale * sliceSpread * revealProgress,
        );
      child.position.z =
        spec.distance.z * effectScale * sliceSpread * revealProgress;
      child.rotation.set(
        spec.rotation[0] * revealProgress,
        spec.rotation[1] * revealProgress,
        spec.rotation[2] * revealProgress,
      );
      const prominence = spec.prominence ?? 1;
      const scaleX =
        spec.scale[0] *
        aspect[0] *
        studyScale *
        effectScale *
        sliceScale *
        prominence *
        (0.14 + revealProgress * 0.86);
      const scaleY =
        spec.scale[1] *
        aspect[1] *
        studyScale *
        effectScale *
        sliceScale *
        prominence *
        (0.14 + revealProgress * 0.86);
      child.scale.set(scaleX, scaleY, Math.min(scaleX, scaleY));
    });
    const primaryOpacity =
      studyId === "meteorite" ? 0.98 : studyId === "quartz" ? 0.82 : 0.78;
    const satelliteOpacity =
      studyId === "meteorite" ? 0.82 : studyId === "quartz" ? 0.72 : 0.68;
    const backingOpacity =
      studyId === "meteorite" ? 0.36 : studyId === "crystal" ? 0.08 : 0.06;
    const shellOpacity =
      studyId === "meteorite" ? 0.11 : studyId === "crystal" ? 0.08 : 0.07;
    materials.forEach((material, index) => {
      const delay = index * 0.065;
      const revealProgress = MathUtils.clamp(
        (eased - delay) / (1 - delay),
        0,
        1,
      );
      material.opacity = Math.min(
        1,
        revealProgress * (index === 0 ? primaryOpacity : satelliteOpacity),
      );
    });
    backingMaterial.opacity = Math.min(backingOpacity, next * backingOpacity);
    shellMaterial.opacity = Math.min(shellOpacity, next * shellOpacity);

    if (Math.abs(target - next) > 0.001) invalidate();
  });

  return (
    <group ref={groupRef} visible={false}>
      {SLICE_SPECS.map((_, index) => (
        <group key={`${studyId}-${index}`}>
          <mesh
            geometry={geometries[index]}
            material={backingMaterial}
            position-z={-0.0012}
            raycast={() => null}
            renderOrder={4}
            scale={[1.035, 1.035, 1]}
          />
          <mesh
            geometry={geometries[index]}
            material={materials[index]}
            raycast={() => null}
            renderOrder={5}
          />
          <mesh
            geometry={geometries[index]}
            material={shellMaterial}
            raycast={() => null}
            renderOrder={6}
            scale={[1.018, 1.018, 1.018]}
          />
        </group>
      ))}
    </group>
  );
}

type FragmentSeed = {
  along: number;
  delay: number;
  drop: number;
  lateral: number;
  lift: number;
  scale: number;
  spin: number;
  tiltX: number;
  tiltY: number;
  tone: number;
};

type FragmentFieldConfig = {
  aspect: [number, number, number];
  clearcoat: number;
  colors: [string, string];
  count: number;
  delay: number;
  distance: [number, number];
  fan: number;
  lift: [number, number];
  metalness: number;
  opacity: number;
  roughness: number;
  scale: [number, number];
  seedOffset: number;
  spin: number;
  transmission: number;
};

const STUDY_FRAGMENT_FIELDS: Record<
  MaterialStudyId,
  FragmentFieldConfig
> = {
  quartz: {
    aspect: [0.18, 5.2, 0.12],
    clearcoat: 0.58,
    colors: ["#8b5913", "#efc46c"],
    count: 32,
    delay: 0.22,
    distance: [0.018, 0.088],
    fan: 0.1,
    lift: [0.012, 0.038],
    metalness: 0.16,
    opacity: 0.82,
    roughness: 0.17,
    scale: [0.0012, 0.0034],
    seedOffset: 13,
    spin: 0.1,
    transmission: 0.12,
  },
  meteorite: {
    aspect: [1.32, 0.78, 0.68],
    clearcoat: 0.12,
    colors: ["#1f1d1a", "#746655"],
    count: 28,
    delay: 0.24,
    distance: [0.006, 0.045],
    fan: 0.84,
    lift: [0.012, 0.036],
    metalness: 0.34,
    opacity: 0.74,
    roughness: 0.56,
    scale: [0.0011, 0.0062],
    seedOffset: 79,
    spin: 1.15,
    transmission: 0.001,
  },
  crystal: {
    aspect: [0.38, 4.1, 0.28],
    clearcoat: 0.82,
    colors: ["#5b899a", "#cae4e9"],
    count: 24,
    delay: 0.25,
    distance: [0.018, 0.078],
    fan: 0.08,
    lift: [0.014, 0.042],
    metalness: 0.01,
    opacity: 0.78,
    roughness: 0.12,
    scale: [0.001, 0.004],
    seedOffset: 151,
    spin: 0.14,
    transmission: 0.24,
  },
};

const MAX_FRAGMENT_COUNT = Math.max(
  ...MATERIAL_STUDY_ORDER.map((studyId) => STUDY_FRAGMENT_FIELDS[studyId].count),
);

function seededValue(index: number, channel: number) {
  const value = Math.sin(index * 91.731 + channel * 37.129) * 43758.5453;
  return value - Math.floor(value);
}

function MineralFragments({
  activeStudy,
  anchor,
  center,
  effectScale,
  fragmentScale,
  fragmentSpread,
}: {
  activeStudy: MaterialStudyId | null;
  anchor: MutableRefObject<Vector3>;
  center: MutableRefObject<Vector3>;
  effectScale: number;
  fragmentScale: number;
  fragmentSpread: number;
}) {
  const meshRef = useRef<InstancedMesh>(null);
  const progress = useRef(0);
  const activeStudyRef = useRef<MaterialStudyId | null>(null);
  const lastStudy = useRef<MaterialStudyId>("crystal");
  const dummy = useMemo(() => new Object3D(), []);
  const inward = useMemo(() => new Vector3(), []);
  const tangent = useMemo(() => new Vector3(), []);
  const direction = useMemo(() => new Vector3(), []);
  const geometries = useMemo(
    () => ({
      crystal: new TetrahedronGeometry(1, 0),
      meteorite: new DodecahedronGeometry(1, 0),
      quartz: new OctahedronGeometry(1, 0),
    }),
    [],
  );
  const material = useMemo(
    () =>
      new MeshPhysicalMaterial({
        clearcoat: 0.32,
        metalness: 0.02,
        opacity: 0.78,
        roughness: 0.22,
        thickness: 0.004,
        transmission: 0.24,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  const fragmentFields = useMemo<Record<MaterialStudyId, FragmentSeed[]>>(
    () =>
      Object.fromEntries(
        MATERIAL_STUDY_ORDER.map((studyId) => {
          const config = STUDY_FRAGMENT_FIELDS[studyId];
          const field = Array.from({ length: config.count }, (_, index) => {
            const seedIndex = index + config.seedOffset;
            const distance =
              (config.distance[0] +
                seededValue(seedIndex, 0) *
                  (config.distance[1] - config.distance[0])) *
              effectScale *
              fragmentSpread;
            const branchAngle =
              studyId === "quartz"
                ? index < 14
                  ? -0.05
                  : index < 24
                    ? 0.34
                    : -0.31
                : studyId === "crystal"
                  ? [-0.78, -0.28, 0.3, 0.74][index % 4]
                  : 0;
            const angleJitter =
              (seededValue(seedIndex, 9) - 0.5) *
              (studyId === "meteorite" ? 0 : studyId === "quartz" ? 0.12 : 0.1);
            const angle = branchAngle + angleJitter;
            const along =
              studyId === "meteorite" ? distance : Math.cos(angle) * distance;
            const branchLateral =
              studyId === "meteorite" ? 0 : Math.sin(angle) * distance;
            const lateralJitter =
              (seededValue(seedIndex, 2) - 0.5) *
              2 *
              distance *
              config.fan;
            const baseScale =
              studyId === "meteorite"
                ? index < 6
                  ? 0.0042 + seededValue(seedIndex, 4) * 0.002
                  : index < 20
                    ? 0.0023 + seededValue(seedIndex, 4) * 0.0017
                    : 0.0011 + seededValue(seedIndex, 4) * 0.0011
                : studyId === "crystal"
                  ? index < 6
                    ? 0.007 + seededValue(seedIndex, 4) * 0.003
                    : index < 18
                      ? 0.0042 + seededValue(seedIndex, 4) * 0.0023
                      : 0.0022 + seededValue(seedIndex, 4) * 0.0014
                  : config.scale[0] +
                    seededValue(seedIndex, 4) *
                      (config.scale[1] - config.scale[0]);
            return {
              along,
              delay:
                seededValue(seedIndex, 1) * config.delay +
                (studyId === "crystal" ? Math.floor(index / 8) * 0.04 : 0),
              drop:
                studyId === "meteorite"
                  ? (0.016 + seededValue(seedIndex, 10) * 0.06) *
                    effectScale *
                    fragmentSpread
                  : 0,
              lateral: branchLateral + lateralJitter,
              lift:
                (config.lift[0] +
                  seededValue(seedIndex, 3) *
                    (config.lift[1] - config.lift[0])) *
                effectScale *
                fragmentSpread,
              scale:
                baseScale * effectScale * fragmentScale,
              spin:
                (seededValue(seedIndex, 5) - 0.5) * 2 * config.spin,
              tiltX: (seededValue(seedIndex, 6) - 0.5) * Math.PI,
              tiltY: (seededValue(seedIndex, 7) - 0.5) * Math.PI,
              tone:
                seededValue(seedIndex, 8) *
                (studyId === "meteorite" ? 0.55 : studyId === "crystal" ? 0.78 : 1),
            };
          });
          return [studyId, field];
        }),
      ) as Record<MaterialStudyId, FragmentSeed[]>,
    [effectScale, fragmentScale, fragmentSpread],
  );
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || !activeStudy) {
      activeStudyRef.current = activeStudy;
      return;
    }
    if (activeStudyRef.current !== activeStudy) progress.current = 0;
    activeStudyRef.current = activeStudy;
    lastStudy.current = activeStudy;
    const config = STUDY_FRAGMENT_FIELDS[activeStudy];
    const field = fragmentFields[activeStudy];
    mesh.geometry = geometries[activeStudy];
    mesh.count = config.count;
    material.clearcoat = config.clearcoat;
    material.metalness = config.metalness;
    material.roughness = config.roughness;
    material.transmission = config.transmission;

    const dark = new Color(config.colors[0]);
    const light = new Color(config.colors[1]);
    field.forEach((fragment, index) => {
      const color = dark.clone().lerp(light, fragment.tone);
      mesh.setColorAt(index, color);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    invalidate();
  }, [activeStudy, fragmentFields, geometries, invalidate, material]);

  useEffect(() => {
    meshRef.current?.instanceMatrix.setUsage(DynamicDrawUsage);
  }, []);

  useEffect(() => {
    invalidate();
  }, [activeStudy, invalidate]);

  useEffect(
    () => () => {
      Object.values(geometries).forEach((geometry) => geometry.dispose());
      material.dispose();
    },
    [geometries, material],
  );

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const target = activeStudy ? 1 : 0;
    const next = MathUtils.damp(progress.current, target, activeStudy ? 7 : 11, delta);
    if (!activeStudy && next < 0.004) {
      progress.current = 0;
      mesh.visible = false;
      material.opacity = 0;
      return;
    }

    progress.current = next;
    mesh.visible = true;
    const eased = 1 - Math.pow(1 - next, 3);
    const studyId = lastStudy.current;
    const config = STUDY_FRAGMENT_FIELDS[studyId];
    const field = fragmentFields[studyId];
    inward.copy(center.current).sub(anchor.current);
    inward.z = 0;
    if (inward.lengthSq() < 0.000001) inward.set(0, -1, 0);
    inward.normalize();
    tangent.set(-inward.y, inward.x, 0);

    field.forEach((fragment, index) => {
      const revealProgress = MathUtils.clamp(
        (eased - fragment.delay) / (1 - fragment.delay),
        0,
        1,
      );
      const travel = 1 - Math.pow(1 - revealProgress, 2);
      dummy.position
        .copy(anchor.current)
        .addScaledVector(inward, fragment.along * travel)
        .addScaledVector(tangent, fragment.lateral * travel);
      dummy.position.y -= fragment.drop * travel;
      dummy.position.z +=
        0.055 * effectScale * fragmentSpread + fragment.lift * travel;
      if (studyId === "meteorite") {
        dummy.position.z +=
          Math.sin(revealProgress * Math.PI) * 0.004 * effectScale;
        dummy.rotation.set(
          fragment.tiltX * travel,
          fragment.tiltY * travel,
          fragment.spin * travel,
        );
      } else {
        direction
          .copy(inward)
          .multiplyScalar(fragment.along)
          .addScaledVector(tangent, fragment.lateral);
        dummy.rotation.set(
          fragment.tiltX * 0.18 * travel,
          fragment.tiltY * 0.18 * travel,
          Math.atan2(direction.y, direction.x) - Math.PI / 2 + fragment.spin,
        );
      }
      const scale =
        fragment.scale * revealProgress * (0.28 + travel * 0.72);
      dummy.scale.set(
        Math.max(0.00001, scale * config.aspect[0]),
        Math.max(0.00001, scale * config.aspect[1]),
        Math.max(0.00001, scale * config.aspect[2]),
      );
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    material.opacity = Math.min(config.opacity, next * config.opacity);

    if (Math.abs(target - next) > 0.001) invalidate();
  });

  return (
    <instancedMesh
      args={[geometries.crystal, material, MAX_FRAGMENT_COUNT]}
      frustumCulled={false}
      raycast={() => null}
      ref={meshRef}
      renderOrder={7}
      visible={false}
    />
  );
}

function RevealLight({
  active,
  anchor,
  effectScale,
}: {
  active: MaterialStudyId | null;
  anchor: MutableRefObject<Vector3>;
  effectScale: number;
}) {
  const lightRef = useRef<PointLight>(null);
  const intensity = useRef(0);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    invalidate();
  }, [active, invalidate]);

  useFrame((_, delta) => {
    const light = lightRef.current;
    if (!light) return;

    const target = active ? 1.4 : 0;
    intensity.current = MathUtils.damp(intensity.current, target, 8, delta);
    if (!active && intensity.current < 0.01) {
      intensity.current = 0;
      light.intensity = 0;
      light.position.copy(OFFSCREEN_POINT);
      return;
    }

    light.intensity = intensity.current;
    light.position.copy(active ? anchor.current : OFFSCREEN_POINT);
    if (active) {
      light.position.z += 0.025;
      light.color.set(MATERIAL_STUDIES[active].accent);
    }

    if (Math.abs(target - intensity.current) > 0.01) invalidate();
  });

  return (
    <pointLight
      decay={2}
      distance={0.28 * effectScale}
      ref={lightRef}
    />
  );
}

export function MaterialRevealEffects({
  activeStudy,
  anchor,
  center,
  effectScale = 1,
  fragmentScale = 1,
  fragmentSpread = 1,
  onReady,
  sliceScale = 1,
  sliceSpread = 1,
}: {
  activeStudy: MaterialStudyId | null;
  anchor: MutableRefObject<Vector3>;
  center: MutableRefObject<Vector3>;
  effectScale?: number;
  fragmentScale?: number;
  fragmentSpread?: number;
  onReady?: () => void;
  sliceScale?: number;
  sliceSpread?: number;
}) {
  const [quartzTexture, meteoriteTexture, crystalTexture] = useTexture(
    MATERIAL_STUDY_TEXTURE_PATHS,
  );
  const sourceTextures = useMemo(
    () => [quartzTexture, meteoriteTexture, crystalTexture],
    [crystalTexture, meteoriteTexture, quartzTexture],
  );
  const invalidate = useThree((state) => state.invalidate);
  const maxAnisotropy = useThree((state) =>
    Math.min(2, state.gl.capabilities.getMaxAnisotropy()),
  );
  useLayoutEffect(() => {
    sourceTextures.forEach((sourceTexture) => {
      sourceTexture.anisotropy = maxAnisotropy;
      sourceTexture.colorSpace = SRGBColorSpace;
      sourceTexture.wrapS = ClampToEdgeWrapping;
      sourceTexture.wrapT = ClampToEdgeWrapping;
      sourceTexture.generateMipmaps = false;
      sourceTexture.minFilter = LinearFilter;
      sourceTexture.magFilter = LinearFilter;
      sourceTexture.needsUpdate = true;
    });
    invalidate();
    onReady?.();
  }, [invalidate, maxAnisotropy, onReady, sourceTextures]);

  return (
    <>
      {MATERIAL_STUDY_ORDER.map((studyId, index) => (
        <MaterialSlices
          active={activeStudy === studyId}
          anchor={anchor}
          center={center}
          effectScale={effectScale}
          key={studyId}
          sliceScale={sliceScale}
          sliceSpread={sliceSpread}
          sourceTexture={sourceTextures[index]}
          studyId={studyId}
        />
      ))}
      <MineralFragments
        activeStudy={activeStudy}
        anchor={anchor}
        center={center}
        effectScale={effectScale}
        fragmentScale={fragmentScale}
        fragmentSpread={fragmentSpread}
      />
      <RevealLight
        active={activeStudy}
        anchor={anchor}
        effectScale={effectScale}
      />
    </>
  );
}
