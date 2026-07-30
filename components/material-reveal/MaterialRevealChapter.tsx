"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
} from "react";

import type { LithosMaterialId } from "@/components/material-reveal/lithosBraceletRuntime";
import { assetPath } from "@/lib/assetPath";

import styles from "./MaterialRevealChapter.module.css";

const INTERACTION_ROOT_MARGIN = "0px 0px 25% 0px";
const INTERACTION_THRESHOLD = 0.9;

type LithosMaterial = {
  code: string;
  formula: string;
  id: LithosMaterialId;
  image: string;
  name: string;
  note: string;
  title: string;
};

const LITHOS_MATERIALS: readonly LithosMaterial[] = [
  {
    code: "01 / OPTICAL FIBRE",
    formula: "SILICIFIED FIBRE · CHATOYANCY",
    id: "tiger-eye",
    image: "/images/lithos-material/detail-blue-tiger-eye.png",
    name: "BLUE TIGER EYE",
    note:
      "Parallel fibres gather the light into a blue band that moves with the viewing angle.",
    title: "Blue tiger eye",
  },
  {
    code: "02 / TRANSLUCENT FIELD",
    formula: "NATURAL QUARTZ · INCLUSION",
    id: "quartz",
    image: "/images/lithos-material/detail-natural-quartz.png",
    name: "NATURAL QUARTZ",
    note:
      "Milky translucency and fine inclusions preserve the natural difference of every bead.",
    title: "Natural quartz",
  },
  {
    code: "03 / ORGANIC GRAIN",
    formula: "DENSE GRAIN · WARM LUSTER",
    id: "rosewood",
    image: "/images/lithos-material/detail-rosewood.png",
    name: "ROSEWOOD",
    note:
      "Dense brown grain introduces warmth and a measured pause between the cooler minerals.",
    title: "Rosewood",
  },
  {
    code: "04 / METAL JOIN",
    formula: "STERLING SILVER · 92.5%",
    id: "silver",
    image: "/images/lithos-material/detail-s925-silver.png",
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
  const [interactionActive, setInteractionActive] = useState(false);
  const activeMaterial =
    LITHOS_MATERIALS.find((material) => material.id === activeMaterialId) ??
    null;
  const interactionAvailable = renderMode === "webgl" && sceneReady;
  const workbenchStatus =
    renderMode === "static"
      ? "STATIC MATERIAL STUDY"
      : sceneReady
        ? "DRAG TO ORBIT · HOVER A BEAD TO INSPECT"
        : "CALIBRATING MATERIAL LIGHT";

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const updateInteractionState = (enabled: boolean) => {
      const nextEnabled = enabled && interactionAvailable;
      setInteractionActive(nextEnabled);
      if (!nextEnabled) {
        onActiveMaterialChange(null);
      }
      onInteractionEnabledChange(nextEnabled);
    };

    if (!interactionAvailable) {
      updateInteractionState(false);
      return () => onInteractionEnabledChange(false);
    }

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
  }, [
    interactionAvailable,
    onActiveMaterialChange,
    onInteractionEnabledChange,
  ]);

  useEffect(() => {
    const clearScan = (event: KeyboardEvent) => {
      if (event.key === "Escape") onActiveMaterialChange(null);
    };
    document.addEventListener("keydown", clearScan);
    return () => document.removeEventListener("keydown", clearScan);
  }, [onActiveMaterialChange]);

  return (
    <section
      aria-labelledby="material-reveal-title"
      className={styles.root}
      data-active={activeMaterial ? "true" : "false"}
      data-interaction-active={interactionActive ? "true" : "false"}
      data-interactive="true"
      data-render-mode={renderMode}
      data-scene-ready={sceneReady ? "true" : "false"}
      data-study={activeMaterial?.id ?? "none"}
      id="material-reveal"
      ref={sectionRef}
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
            "/images/lithos-material/bracelet-orbit-base.png",
          )}
          unoptimized
        />
      </div>

      <Image
        alt="由蓝虎眼石、天然石英、紫檀木与 S925 银配件组成的 Lithos 手串"
        className={styles.semanticProductImage}
        height={1}
        src={assetPath(
          "/images/lithos-material/bracelet-orbit-base.png",
        )}
        unoptimized
        width={1}
      />

      <div className={styles.interface} data-material-reveal-interface>
        <div className={styles.copy}>
          <p className={styles.index}>04 / OBJECT</p>
          <p className={styles.phase}>REAL-TIME MINERAL WORKBENCH</p>
          <h2 className={styles.title} id="material-reveal-title">
            Matter closes
            <br />
            <em>into one orbit.</em>
          </h2>
          <p className={styles.cue}>{workbenchStatus}</p>
        </div>

        <aside
          aria-live="polite"
          className={`${styles.archive} ${
            activeMaterial ? styles.archiveActive : ""
          }`}
        >
          {activeMaterial ? (
            <Image
              alt=""
              className={styles.archiveImage}
              height={58}
              src={assetPath(activeMaterial.image)}
              unoptimized
              width={58}
            />
          ) : null}
          <div className={styles.archiveCopy}>
            <p className={styles.archiveCode}>
              {activeMaterial?.code ?? "MATERIAL / IDLE"}
            </p>
            <h3>{activeMaterial?.title ?? "Material focus"}</h3>
            <p className={styles.archiveName}>
              {activeMaterial?.name ?? "HOVER A BEAD"}
            </p>
            <p className={styles.archiveFormula}>
              {activeMaterial?.formula ?? "REAL-TIME INSPECTION"}
            </p>
            <p className={styles.archiveNote}>
              {activeMaterial?.note ?? ""}
            </p>
          </div>
        </aside>
      </div>

    </section>
  );
}
