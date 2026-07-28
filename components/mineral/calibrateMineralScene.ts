import {
  DoubleSide,
  type Material,
  Mesh,
  MeshPhysicalMaterial,
  type Object3D,
} from "three";

import type { QualityTier } from "@/store/useExperienceStore";

type CalibratedMineralScene = {
  materials: Set<Material>;
  scene: Object3D;
};

function calibratePhysicalMaterial(
  material: MeshPhysicalMaterial,
  qualityTier: QualityTier,
) {
  const name = material.name.toLowerCase();
  const lowQuality = qualityTier === "low";
  const highQuality = qualityTier === "high";

  if (name.includes("hero_crystal_quartz")) {
    material.transmission = lowQuality ? 0.58 : 0.7;
    material.thickness = lowQuality ? 0.012 : 0.018;
    material.attenuationColor.set("#c5d8dc");
    material.attenuationDistance = 0.15;
    material.clearcoat = lowQuality ? 0.04 : 0.07;
    material.envMapIntensity = 1.35;
    material.dispersion = lowQuality ? 0 : highQuality ? 0.055 : 0.03;
    material.iridescence = lowQuality ? 0 : 0.02;
    material.iridescenceIOR = 1.3;
    material.iridescenceThicknessRange = [120, 250];
  } else if (name.includes("white_jade")) {
    material.transmission = lowQuality ? 0.14 : 0.3;
    material.thickness = lowQuality ? 0.007 : 0.011;
    material.attenuationColor.set("#ece7d7");
    material.attenuationDistance = 0.045;
    material.clearcoat = lowQuality ? 0.07 : 0.12;
    material.envMapIntensity = 1;
  } else if (name.includes("crystal_quartz")) {
    material.transmission = lowQuality ? 0.58 : 0.82;
    material.thickness = lowQuality ? 0.009 : 0.013;
    material.attenuationColor.set("#eef4f2");
    material.attenuationDistance = 0.24;
    material.clearcoat = lowQuality ? 0.05 : 0.06;
    material.envMapIntensity = 1.18;
    material.dispersion = lowQuality ? 0 : highQuality ? 0.05 : 0.025;
    material.iridescence = lowQuality ? 0 : highQuality ? 0.04 : 0.02;
    material.iridescenceIOR = 1.3;
    material.iridescenceThicknessRange = [120, 280];
  } else if (name.includes("amber")) {
    material.transmission = lowQuality ? 0.3 : 0.54;
    material.thickness = lowQuality ? 0.007 : 0.012;
    material.attenuationColor.set("#c2641e");
    material.attenuationDistance = 0.036;
    material.clearcoat = lowQuality ? 0.07 : 0.14;
    material.envMapIntensity = 1.05;
  } else if (name.includes("agate")) {
    material.transmission = lowQuality ? 0.08 : 0.16;
    material.thickness = lowQuality ? 0.005 : 0.009;
    material.attenuationColor.set("#9a5546");
    material.attenuationDistance = 0.042;
    material.clearcoat = lowQuality ? 0.05 : 0.07;
    material.envMapIntensity = 0.88;
  } else if (name.includes("hero_obsidian_raw")) {
    material.transmission = 0;
    material.thickness = 0;
    material.clearcoat = lowQuality ? 0.03 : 0.055;
    material.envMapIntensity = 0.95;
  } else if (name.includes("obsidian_raw")) {
    material.transmission = 0;
    material.thickness = 0;
    material.clearcoat = lowQuality ? 0.015 : 0.045;
    material.envMapIntensity = 0.72;
  } else if (name.includes("obsidian")) {
    material.transmission = 0;
    material.thickness = 0;
    material.clearcoat = lowQuality ? 0.18 : 0.28;
    material.envMapIntensity = 1.25;
  } else if (name.includes("turquoise")) {
    material.transmission = 0;
    material.thickness = 0;
    material.clearcoat = lowQuality ? 0.025 : 0.04;
    material.normalScale.multiplyScalar(0.55);
    material.envMapIntensity = 0.78;
  } else if (name.includes("mineral_fissure")) {
    material.transmission = lowQuality ? 0 : 0.45;
    material.thickness = 0;
    material.clearcoat = 0;
    material.opacity = lowQuality ? 0.05 : 0.08;
    material.transparent = true;
    material.depthWrite = false;
    material.side = DoubleSide;
    material.envMapIntensity = 0.25;
  }

  material.needsUpdate = true;
}

export function createCalibratedMineralScene(
  source: Object3D,
  qualityTier: QualityTier,
): CalibratedMineralScene {
  const scene = source.clone(true);
  const materials = new Set<Material>();
  const materialCopies = new Map<Material, Material>();

  const calibrateMaterial = (sourceMaterial: Material) => {
    const existing = materialCopies.get(sourceMaterial);
    if (existing) return existing;

    const material = sourceMaterial.clone();
    if (material instanceof MeshPhysicalMaterial) {
      calibratePhysicalMaterial(material, qualityTier);
    }
    materialCopies.set(sourceMaterial, material);
    materials.add(material);
    return material;
  };

  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.material = Array.isArray(object.material)
      ? object.material.map(calibrateMaterial)
      : calibrateMaterial(object.material);
  });

  return { materials, scene };
}
