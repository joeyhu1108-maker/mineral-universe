import {
  Box3,
  Color,
  LinearSRGBColorSpace,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from "three";

export type LithosMaterialId =
  | "tiger-eye"
  | "quartz"
  | "rosewood"
  | "silver";

export const MATERIAL_INTERACTION_EXIT_PROGRESS = 0.1;

export type MaterialRecord = {
  baseColor: Color;
  baseEnvMapIntensity: number;
  baseRoughness: number;
  id: LithosMaterialId | null;
  material: MeshStandardMaterial;
  mutedColor: Color;
};

export type MeshRecord = {
  basePosition: Vector3;
  direction: Vector3;
  id: LithosMaterialId | null;
  mesh: Mesh;
};

export type CalibratedBracelet = {
  materialRecords: MaterialRecord[];
  meshRecords: MeshRecord[];
  model: Object3D;
  scale: number;
};

const MATERIAL_NAME_MAP: Readonly<Record<string, LithosMaterialId>> = {
  LITHOS_BLUE_TIGER_EYE: "tiger-eye",
  LITHOS_NATURAL_QUARTZ: "quartz",
  LITHOS_NATURAL_QUARTZ_CLEAR: "quartz",
  LITHOS_NATURAL_QUARTZ_VEINED: "quartz",
  LITHOS_ROSEWOOD: "rosewood",
  LITHOS_S925: "silver",
};

const MATERIAL_NODE_PREFIXES: readonly [
  string,
  LithosMaterialId,
][] = [
  ["bead_tiger_eye_", "tiger-eye"],
  ["bead_quartz_", "quartz"],
  ["bead_rosewood_", "rosewood"],
  ["spacer_s925_", "silver"],
];

export function resolveMaterialId(
  objectName: string,
  materialName = "",
): LithosMaterialId | null {
  const exactMaterial = MATERIAL_NAME_MAP[materialName.toUpperCase()];
  if (exactMaterial) return exactMaterial;

  const normalizedObjectName = objectName.toLowerCase();
  return (
    MATERIAL_NODE_PREFIXES.find(([prefix]) =>
      normalizedObjectName.startsWith(prefix),
    )?.[1] ?? null
  );
}

export function calibrateMaterial(
  material: MeshStandardMaterial,
  id: LithosMaterialId | null,
) {
  const quartzVeined =
    id === "quartz" && material.name.toUpperCase().includes("_VEINED");

  if (id !== "silver" && material.map) {
    material.map.colorSpace = LinearSRGBColorSpace;
    material.map.needsUpdate = true;
  }

  material.envMapIntensity = 1.2;

  if (id === "tiger-eye") {
    material.color.set("#718caa");
    material.emissive.set("#000000");
    material.emissiveIntensity = 0;
    material.metalness = 0;
    material.roughness = 0.22;
    material.envMapIntensity = 0.8;
  } else if (id === "quartz") {
    material.color.set(quartzVeined ? "#dddcd6" : "#eee9df");
    material.emissive.set("#000000");
    material.emissiveIntensity = 0;
    material.metalness = 0;
    material.roughness = quartzVeined ? 0.32 : 0.25;
    material.envMapIntensity = quartzVeined ? 0.8 : 0.9;
  } else if (id === "rosewood") {
    material.color.set("#d6a17b");
    material.emissive.set("#000000");
    material.emissiveIntensity = 0;
    material.metalness = 0;
    material.roughness = 0.34;
    material.envMapIntensity = 0.85;
  } else if (id === "silver") {
    material.color.set("#d6dbdd");
    material.emissive.set("#000000");
    material.emissiveIntensity = 0;
    material.metalness = 1;
    material.roughness = 0.17;
    material.envMapIntensity = 1.35;
  }

  if (material instanceof MeshPhysicalMaterial) {
    if (id === "tiger-eye") {
      material.anisotropy = 0.45;
      material.clearcoat = 0.32;
      material.clearcoatRoughness = 0.12;
      material.iridescence = 0;
    } else if (id === "quartz") {
      material.clearcoat = quartzVeined ? 0.16 : 0.25;
      material.clearcoatRoughness = quartzVeined ? 0.2 : 0.16;
      material.transmission = quartzVeined ? 0.05 : 0.28;
      material.thickness = quartzVeined ? 0.04 : 0.09;
      material.attenuationColor.set(quartzVeined ? "#d2d1cc" : "#e6dfd3");
      material.attenuationDistance = quartzVeined ? 0.28 : 0.45;
      material.dispersion = 0;
      material.ior = 1.46;
    } else if (id === "rosewood") {
      material.clearcoat = 0.22;
      material.clearcoatRoughness = 0.16;
    } else if (id === "silver") {
      material.clearcoat = 0;
      material.clearcoatRoughness = 0.2;
    }
  }

  material.needsUpdate = true;
}

export function createCalibratedBracelet(
  source: Object3D,
): CalibratedBracelet {
  const model = source.clone(true);
  const materialCopies = new Map<
    MeshStandardMaterial,
    MeshStandardMaterial
  >();
  const materialRecords: MaterialRecord[] = [];
  const meshRecords: MeshRecord[] = [];

  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;

    const sourceMaterials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    const objectMaterialId = resolveMaterialId(object.name);
    const nextMaterials = sourceMaterials.map((sourceMaterial) => {
      if (!(sourceMaterial instanceof MeshStandardMaterial)) {
        return sourceMaterial;
      }

      let material = materialCopies.get(sourceMaterial);
      if (!material) {
        material = sourceMaterial.clone();
        const id =
          resolveMaterialId(object.name, sourceMaterial.name) ??
          objectMaterialId;
        calibrateMaterial(material, id);
        const baseColor = material.color.clone();
        materialCopies.set(sourceMaterial, material);
        materialRecords.push({
          baseColor,
          baseEnvMapIntensity: material.envMapIntensity,
          baseRoughness: material.roughness,
          id,
          material,
          mutedColor: baseColor.clone().lerp(new Color("#758084"), 0.16),
        });
      }
      return material;
    });

    object.material = Array.isArray(object.material)
      ? nextMaterials
      : nextMaterials[0];
    const materialId =
      objectMaterialId ??
      resolveMaterialId(object.name, nextMaterials[0]?.name);
    object.userData.lithosMaterialId = materialId;
    meshRecords.push({
      basePosition: object.position.clone(),
      direction: object.position.clone().normalize(),
      id: materialId,
      mesh: object,
    });
  });

  const bounds = new Box3().setFromObject(model);
  const size = bounds.getSize(new Vector3());
  const center = bounds.getCenter(new Vector3());
  model.position.sub(center);

  return {
    materialRecords,
    meshRecords,
    model,
    scale: 1.72 / Math.max(size.x, size.y, size.z, 0.001),
  };
}
