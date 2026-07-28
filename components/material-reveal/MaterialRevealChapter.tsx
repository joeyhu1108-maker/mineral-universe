"use client";

import Image from "next/image";
import {
  type CSSProperties,
  useEffect,
  useRef,
  useState,
} from "react";

import type { LithosMaterialId } from "@/components/material-reveal/lithosBraceletRuntime";
import { assetPath } from "@/lib/assetPath";

import styles from "./MaterialRevealChapter.module.css";

const CURSOR_LERP = 0.14;
const INTERACTION_ROOT_MARGIN = "0px 0px 25% 0px";
const INTERACTION_THRESHOLD = 0.9;

type LithosMaterial = {
  accent: string;
  code: string;
  formula: string;
  id: LithosMaterialId;
  name: string;
  note: string;
  title: string;
};

const LITHOS_MATERIALS: readonly LithosMaterial[] = [
  {
    accent: "#62b8ff",
    code: "01 / OPTICAL FIBRE",
    formula: "SILICIFIED FIBRE · CHATOYANCY",
    id: "tiger-eye",
    name: "BLUE TIGER EYE",
    note:
      "Parallel fibres gather the light into a blue band that moves with the viewing angle.",
    title: "Blue tiger eye",
  },
  {
    accent: "#dbe7ee",
    code: "02 / TRANSLUCENT FIELD",
    formula: "NATURAL QUARTZ · INCLUSION",
    id: "quartz",
    name: "NATURAL QUARTZ",
    note:
      "Milky translucency and fine inclusions preserve the natural difference of every bead.",
    title: "Natural quartz",
  },
  {
    accent: "#b98a58",
    code: "03 / ORGANIC GRAIN",
    formula: "DENSE GRAIN · WARM LUSTER",
    id: "rosewood",
    name: "ROSEWOOD",
    note:
      "Dense brown grain introduces warmth and a measured pause between the cooler minerals.",
    title: "Rosewood",
  },
  {
    accent: "#eef4f6",
    code: "04 / METAL JOIN",
    formula: "STERLING SILVER · 92.5%",
    id: "silver",
    name: "S925 SILVER",
    note:
      "Polished silver catches the highlights and closes four materials into one orbit.",
    title: "S925 silver",
  },
];

export type MaterialRevealRenderMode = "pending" | "static" | "webgl";

type MaterialRevealChapterProps = {
  activeMaterialId: LithosMaterialId | null;
  onActiveMaterialChange: (materialId: LithosMaterialId | null) => void;
  onInteractionEnabledChange: (enabled: boolean) => void;
  renderMode: MaterialRevealRenderMode;
  sceneReady: boolean;
};

export function MaterialRevealChapter({
  activeMaterialId,
  onActiveMaterialChange,
  onInteractionEnabledChange,
  renderMode,
  sceneReady,
}: MaterialRevealChapterProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const pointerFrameRef = useRef<number | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const [interactionActive, setInteractionActive] = useState(false);
  const [pointerVisible, setPointerVisible] = useState(false);
  const activeMaterial =
    LITHOS_MATERIALS.find((material) => material.id === activeMaterialId) ??
    null;
  const materialFieldState =
    renderMode === "static"
      ? {
          code: "STATIC / MATERIAL FIELD",
          description:
            "The handless orbit remains visible when real-time rendering is unavailable. Four source materials are preserved in the closing archive.",
          formula: "COMPOSITION PRESERVED",
          name: "FOUR REAL MATERIAL SOURCES",
          note: "Continue through the story to inspect each material in the closing archive.",
          title: "Material study preserved",
        }
      : sceneReady
        ? {
            code: "CURSOR / BEAD FIELD",
            description:
              "Move across the finished orbit. Geological source studies unfold from individual beads, then return to the design.",
            formula: "THE OBJECT REMAINS WHOLE",
            name: "FOUR REAL MATERIAL SOURCES",
            note: "Drag to rotate. Move across a bead to reveal its material.",
            title: "Move across the bracelet",
          }
        : {
            code: "FIELD / PREPARING",
            description:
              "The finished orbit is entering the light. Its four material sources will become explorable when the scene is ready.",
            formula: "REAL-TIME FIELD LOADING",
            name: "LITHOS 01",
            note: "The static composition remains visible while the interactive field prepares.",
            title: "Preparing the material field",
          };

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const updateInteractionState = (enabled: boolean) => {
      if (!enabled && pointerFrameRef.current !== null) {
        window.cancelAnimationFrame(pointerFrameRef.current);
        pointerFrameRef.current = null;
      }
      setInteractionActive(enabled);
      if (!enabled) {
        onActiveMaterialChange(null);
        setPointerVisible(false);
      }
      onInteractionEnabledChange(enabled);
    };

    if (!("IntersectionObserver" in window)) {
      updateInteractionState(true);
      return () => onInteractionEnabledChange(false);
    }

    const observer = new IntersectionObserver(
      ([entry]) => updateInteractionState(entry.intersectionRatio >= INTERACTION_THRESHOLD),
      {
        rootMargin: INTERACTION_ROOT_MARGIN,
        threshold: [0, INTERACTION_THRESHOLD, 1],
      },
    );
    observer.observe(section);
    return () => {
      observer.disconnect();
      onInteractionEnabledChange(false);
    };
  }, [onActiveMaterialChange, onInteractionEnabledChange]);

  useEffect(() => {
    const clearScan = (event: KeyboardEvent) => {
      if (event.key === "Escape") onActiveMaterialChange(null);
    };
    document.addEventListener("keydown", clearScan);
    return () => document.removeEventListener("keydown", clearScan);
  }, [onActiveMaterialChange]);

  useEffect(
    () => () => {
      if (pointerFrameRef.current !== null) {
        window.cancelAnimationFrame(pointerFrameRef.current);
      }
    },
    [],
  );

  return (
    <section
      aria-labelledby="material-reveal-title"
      className={styles.root}
      data-active={activeMaterial ? "true" : "false"}
      data-interaction-active={interactionActive ? "true" : "false"}
      data-interactive="true"
      data-pointer-visible={pointerVisible ? "true" : "false"}
      data-render-mode={renderMode}
      data-scene-ready={sceneReady ? "true" : "false"}
      data-study={activeMaterial?.id ?? "none"}
      id="material-reveal"
      onPointerLeave={() => {
        onActiveMaterialChange(null);
        setPointerVisible(false);
        if (pointerFrameRef.current !== null) {
          window.cancelAnimationFrame(pointerFrameRef.current);
          pointerFrameRef.current = null;
        }
      }}
      onPointerMove={(event) => {
        if (!interactionActive) return;
        setPointerVisible(true);
        const section = sectionRef.current;
        if (!section) return;
        pointerTargetRef.current.x = event.clientX;
        pointerTargetRef.current.y = event.clientY;
        if (pointerFrameRef.current !== null) return;
        if (pointerSmoothRef.current.x === 0 && pointerSmoothRef.current.y === 0) {
          pointerSmoothRef.current = { ...pointerTargetRef.current };
          section.style.setProperty("--pointer-x", `${pointerTargetRef.current.x}px`);
          section.style.setProperty("--pointer-y", `${pointerTargetRef.current.y}px`);
        }

        const updatePointer = () => {
          const next = pointerSmoothRef.current;
          const target = pointerTargetRef.current;

          next.x += (target.x - next.x) * CURSOR_LERP;
          next.y += (target.y - next.y) * CURSOR_LERP;

          section.style.setProperty("--pointer-x", `${next.x}px`);
          section.style.setProperty("--pointer-y", `${next.y}px`);

          if (
            Math.abs(target.x - next.x) > 0.25 ||
            Math.abs(target.y - next.y) > 0.25
          ) {
            pointerFrameRef.current = window.requestAnimationFrame(updatePointer);
            return;
          }

          section.style.setProperty("--pointer-x", `${target.x}px`);
          section.style.setProperty("--pointer-y", `${target.y}px`);
          pointerFrameRef.current = null;
        };

        pointerFrameRef.current = window.requestAnimationFrame(updatePointer);
      }}
      ref={sectionRef}
      style={
        {
          "--active-accent": activeMaterial?.accent ?? "#62b8ff",
        } as CSSProperties
      }
    >
      <div
        aria-hidden="true"
        className={styles.atmosphere}
        data-material-reveal-atmosphere
      />

      <div className={styles.scene} data-material-reveal-fallback>
        <Image
          alt=""
          className={`${styles.sceneImage} ${styles.baseLayer}`}
          fill
          priority={false}
          sizes="100vw"
          src={assetPath(
            "/images/lithos-material/lithos-orbit-light-fallback.png",
          )}
          unoptimized
        />
      </div>

      <Image
        alt="由蓝虎眼石、天然石英、紫檀木与 S925 银配件组成的 Lithos 手串"
        className={styles.semanticProductImage}
        height={1}
        src={assetPath(
          "/images/lithos-material/lithos-orbit-light-fallback.png",
        )}
        unoptimized
        width={1}
      />

      <div className={styles.interface} data-material-reveal-interface>
        <div className={styles.copy}>
          <p className={styles.index}>05A / MATERIAL REVEAL</p>
          <p className={styles.phase}>RHYTHM / SELECTION / SOURCE</p>
          <h2 className={styles.title} id="material-reveal-title">
            Every bead carries
            <br />
            <em>another scale of time.</em>
          </h2>
          <p className={styles.description}>{materialFieldState.description}</p>
        </div>

        <aside
          aria-live="polite"
          className={`${styles.archive} ${
            activeMaterial ? styles.archiveActive : ""
          }`}
        >
          <div className={styles.archiveCopy}>
            <p className={styles.archiveCode}>
              {activeMaterial?.code ?? materialFieldState.code}
            </p>
            <h3>{activeMaterial?.title ?? materialFieldState.title}</h3>
            <p className={styles.archiveName}>
              {activeMaterial?.name ?? materialFieldState.name}
            </p>
            <p className={styles.archiveFormula}>
              {activeMaterial?.formula ?? materialFieldState.formula}
            </p>
            <p className={styles.archiveNote}>
              {activeMaterial?.note ?? materialFieldState.note}
            </p>
          </div>
        </aside>

        <div aria-hidden="true" className={styles.meta}>
          <span>MATERIAL MEMORY / INTERACTIVE</span>
          <span>NEXT / 06 HUMAN</span>
        </div>
      </div>

      <div
        aria-hidden="true"
        className={styles.cursorTrack}
        data-material-reveal-cursor
      >
        <div className={styles.cursor}>
          <span />
        </div>
      </div>
    </section>
  );
}
