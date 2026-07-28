import { assetPath } from "@/lib/assetPath";

export type NarrativeMediaStatus = "static" | "approved";

type NarrativeMedia =
  | {
      fallbackPosition?: string;
      fallbackSrc: string;
      posterSrc: string;
      status: "approved";
      videoSrc: string;
    }
  | {
      fallbackPosition?: string;
      fallbackSrc: string;
      status: "static";
    };

export type NarrativeChapter = {
  description: string;
  id: "origin" | "arrival" | "formation" | "craft" | "design" | "human";
  index: string;
  media: NarrativeMedia;
  phase: string;
  time: string;
  title: string;
};

export type NarrativeChapterKey = NarrativeChapter["id"];

export const storyNavigation = [
  { href: "#experience", id: "experience", index: "00", label: "Prologue" },
  { href: "#origin", id: "origin", index: "01", label: "Origin" },
  { href: "#arrival", id: "arrival", index: "02", label: "Arrival" },
  { href: "#formation", id: "formation", index: "03", label: "Formation" },
  { href: "#craft", id: "craft", index: "04", label: "Craft" },
  { href: "#design", id: "design", index: "05", label: "Design" },
  { href: "#human", id: "human", index: "06", label: "Human" },
  { href: "#epilogue", id: "epilogue", index: "07", label: "Epilogue" },
] as const;

export const narrativeChapters = {
  origin: {
    description:
      "Dust, rock and molten matter gather slowly under gravity. A young planet takes shape before oceans, continents or memory.",
    id: "origin",
    index: "01 / ORIGIN",
    media: {
      fallbackPosition: "center",
      fallbackSrc: assetPath("/media/narrative/v00-hero-last-frame.png"),
      posterSrc: assetPath("/media/narrative/v01-earth-birth-first-frame.png"),
      status: "approved",
      videoSrc: assetPath("/media/narrative/v01-earth-birth.mp4"),
    },
    phase: "GRAVITY / ACCRETION",
    time: "4.54 BYA",
    title: "Before form, there was gravity.",
  },
  arrival: {
    description:
      "An unnamed early solar-system body opens a passage into geological time. The archive specimen shown next is a witness, not the body depicted here.",
    id: "arrival",
    index: "02 / ARRIVAL",
    media: {
      fallbackPosition: "center",
      fallbackSrc: assetPath(
        "/media/narrative/k01-origin-impact-restored.webp",
      ),
      status: "static",
    },
    phase: "IMPACT / PASSAGE",
    time: "EARLY EARTH",
    title: "Matter arrived before memory.",
  },
  formation: {
    description:
      "Heat, pressure and mineral-rich fluids reorganize matter over immense spans of time. Order grows from the edge of a fissure.",
    id: "formation",
    index: "03 / FORMATION",
    media: {
      fallbackPosition: "center",
      fallbackSrc: assetPath("/media/narrative/k02-formation-nucleation.png"),
      status: "static",
    },
    phase: "CRUST / CRYSTALLIZATION",
    time: "GEOLOGIC TIME",
    title: "The planet kept changing it.",
  },
  craft: {
    description:
      "Judgment, water and pressure bring a rough stone into human scale: cut, drilled, shaped and polished without erasing its material history.",
    id: "craft",
    index: "04 / CRAFT",
    media: {
      fallbackPosition: "center",
      fallbackSrc: assetPath("/media/narrative/v04-craft-keyframe.png"),
      status: "static",
    },
    phase: "STONE / HAND",
    time: "HUMAN WORKSHOP",
    title: "Stone learned the measure of the hand.",
  },
  design: {
    description:
      "Repetition becomes rhythm through spacing, contrast, weight and touch. Individual mineral units close into one continuous orbit.",
    id: "design",
    index: "05 / DESIGN",
    media: {
      fallbackPosition: "center",
      fallbackSrc: assetPath(
        "/media/narrative/h00-design-orbit-restored.webp",
      ),
      status: "static",
    },
    phase: "RHYTHM / SELECTION",
    time: "DESIGN",
    title: "Matter became rhythm.",
  },
  human: {
    description:
      "At human scale, mineral time becomes tactile and personal: a material chosen, touched, given and remembered.",
    id: "human",
    index: "06 / HUMAN",
    media: {
      fallbackPosition: "center",
      fallbackSrc: assetPath(
        "/images/lithos-material/lithos-orbit-light-fallback.png",
      ),
      status: "static",
    },
    phase: "TOUCH / IDENTITY / MEMORY / BELONGING",
    time: "NOW",
    title: "We wear what we want to remember.",
  },
} satisfies Record<NarrativeChapterKey, NarrativeChapter>;
