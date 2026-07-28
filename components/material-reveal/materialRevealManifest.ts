import { assetPath } from "@/lib/assetPath";

export type MaterialStudyId = "quartz" | "meteorite" | "crystal";

export type MaterialStudy = {
  accent: string;
  code: string;
  formula: string;
  id: MaterialStudyId;
  note: string;
  source: string;
  texture: string;
  title: string;
};

export const MATERIAL_STUDIES: Record<MaterialStudyId, MaterialStudy> = {
  quartz: {
    accent: "#d5e6e8",
    code: "SOURCE / 01",
    formula: "SiO₂ / procedural rutile field",
    id: "quartz",
    note: "Project-authored inclusion field",
    source: "MINERAL UNIVERSE · original Blender/Cycles study",
    texture: assetPath(
      "/images/material-reveal/quartz-owned-macro-restored.webp",
    ),
    title: "Rutilated quartz",
  },
  meteorite: {
    accent: "#766b5d",
    code: "SOURCE / 02",
    formula: "GRO 17102,0 / iron matrix",
    id: "meteorite",
    note: "Meteorite surface scan",
    source: "NASA Astromaterials 3D · public domain",
    texture: assetPath("/images/material-reveal/meteorite-matrix.jpg"),
    title: "Meteorite matrix",
  },
  crystal: {
    accent: "#a8774e",
    code: "SOURCE / 03",
    formula: "SiO₂ / hexagonal crystal cluster",
    id: "crystal",
    note: "Project-authored crystal field",
    source: "MINERAL UNIVERSE · original Blender/Cycles study",
    texture: assetPath(
      "/images/material-reveal/crystal-owned-macro-restored.webp",
    ),
    title: "Crystal cluster",
  },
};

export const MATERIAL_STUDY_ORDER = [
  "quartz",
  "meteorite",
  "crystal",
] as const satisfies readonly MaterialStudyId[];

export function resolveMaterialStudy(name: string): MaterialStudyId | null {
  const normalized = name.toLowerCase();

  if (normalized.includes("quartz") || normalized.includes("white_jade")) {
    return "quartz";
  }

  if (normalized.includes("obsidian") || normalized.includes("agate")) {
    return "meteorite";
  }

  if (normalized.includes("amber") || normalized.includes("turquoise")) {
    return "crystal";
  }

  return null;
}
