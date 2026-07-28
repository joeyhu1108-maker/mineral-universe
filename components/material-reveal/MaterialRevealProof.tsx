"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import {
  type CSSProperties,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  supportsWebGL2,
  WebGLErrorBoundary,
} from "@/components/experience/WebGLGuard";
import { assetPath } from "@/lib/assetPath";

import styles from "./MaterialRevealProof.module.css";

const CURSOR_LERP = 0.14;
const CURSOR_SETTLE_DISTANCE = 0.25;

type LithosMaterialId = "tiger-eye" | "quartz" | "rosewood" | "silver";

type LithosMaterial = {
  accent: string;
  code: string;
  detailImage: string;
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
    detailImage: assetPath(
      "/images/lithos-material/detail-blue-tiger-eye.png",
    ),
    formula: "SILICIFIED FIBRE · CHATOYANCY",
    id: "tiger-eye",
    name: "BLUE TIGER EYE",
    note: "光线沿纤维纹理收束，形成随视角移动的蓝色猫眼光带。",
    title: "蓝虎眼石",
  },
  {
    accent: "#dbe7ee",
    code: "02 / TRANSLUCENT FIELD",
    detailImage: assetPath(
      "/images/lithos-material/detail-natural-quartz.png",
    ),
    formula: "NATURAL QUARTZ · INCLUSION",
    id: "quartz",
    name: "NATURAL QUARTZ",
    note: "乳白、半透明与细微内含物，共同保留每颗珠子的自然差异。",
    title: "天然石英",
  },
  {
    accent: "#b98a58",
    code: "03 / ORGANIC GRAIN",
    detailImage: assetPath("/images/lithos-material/detail-rosewood.png"),
    formula: "DENSE GRAIN · WARM LUSTER",
    id: "rosewood",
    name: "ROSEWOOD",
    note: "深棕木纹在冷色矿物之间提供温度，也构成整圈手串的节奏停顿。",
    title: "紫檀木",
  },
  {
    accent: "#eef4f6",
    code: "04 / METAL JOIN",
    detailImage: assetPath(
      "/images/lithos-material/detail-s925-silver.png",
    ),
    formula: "STERLING SILVER · 92.5%",
    id: "silver",
    name: "S925 SILVER",
    note: "抛光银隔片捕捉高光，将不同矿物的明暗节奏收束为一个完整轨道。",
    title: "S925 银配件",
  },
] as const;

const LithosBraceletViewer = dynamic(
  () =>
    import("@/components/material-reveal/LithosBraceletViewer").then(
      (module) => module.LithosBraceletViewer,
    ),
  { ssr: false },
);

export function MaterialRevealProof() {
  const rootRef = useRef<HTMLElement>(null);
  const pointerFrameRef = useRef<number | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const [activeMaterialId, setActiveMaterialId] =
    useState<LithosMaterialId | null>(null);
  const [dragging, setDragging] = useState(false);
  const [inspectMode, setInspectMode] = useState(false);
  const [pointerVisible, setPointerVisible] = useState(false);
  const [viewerReady, setViewerReady] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState<boolean | null>(null);
  const activeMaterial =
    LITHOS_MATERIALS.find((material) => material.id === activeMaterialId) ?? null;

  useEffect(() => {
    setWebglAvailable(supportsWebGL2());
  }, []);

  useEffect(
    () => () => {
      if (pointerFrameRef.current !== null) {
        window.cancelAnimationFrame(pointerFrameRef.current);
      }
    },
    [],
  );

  const activateMaterial = (materialId: LithosMaterialId) => {
    setActiveMaterialId(materialId);
  };

  return (
    <main
      className={styles.root}
      data-active={activeMaterial ? "true" : "false"}
      data-dragging={dragging ? "true" : "false"}
      data-inspect={inspectMode ? "true" : "false"}
      data-material={activeMaterial?.id ?? "none"}
      data-pointer-visible={pointerVisible ? "true" : "false"}
      data-viewer-ready={viewerReady ? "true" : "false"}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        if (inspectMode) {
          setInspectMode(false);
          return;
        }
        setActiveMaterialId(null);
      }}
      onPointerEnter={() => setPointerVisible(true)}
      onPointerLeave={() => {
        setPointerVisible(false);
        setDragging(false);
        if (pointerFrameRef.current !== null) {
          window.cancelAnimationFrame(pointerFrameRef.current);
          pointerFrameRef.current = null;
        }
      }}
      onPointerMove={(event) => {
        const root = rootRef.current;
        if (!root) return;
        pointerTargetRef.current.x = event.clientX;
        pointerTargetRef.current.y = event.clientY;
        if (pointerFrameRef.current !== null) return;

        if (pointerSmoothRef.current.x === 0 && pointerSmoothRef.current.y === 0) {
          pointerSmoothRef.current = { ...pointerTargetRef.current };
        }

        const updatePointer = () => {
          const next = pointerSmoothRef.current;
          const target = pointerTargetRef.current;

          next.x += (target.x - next.x) * CURSOR_LERP;
          next.y += (target.y - next.y) * CURSOR_LERP;

          root.style.setProperty("--pointer-x", `${next.x}px`);
          root.style.setProperty("--pointer-y", `${next.y}px`);

          if (
            Math.abs(target.x - next.x) > CURSOR_SETTLE_DISTANCE ||
            Math.abs(target.y - next.y) > CURSOR_SETTLE_DISTANCE
          ) {
            pointerFrameRef.current = window.requestAnimationFrame(updatePointer);
            return;
          }

          root.style.setProperty("--pointer-x", `${target.x}px`);
          root.style.setProperty("--pointer-y", `${target.y}px`);
          pointerFrameRef.current = null;
        };

        pointerFrameRef.current = window.requestAnimationFrame(updatePointer);
      }}
      ref={rootRef}
      style={
        {
          "--active-accent": activeMaterial?.accent ?? "#62b8ff",
        } as CSSProperties
      }
    >
      <div className={styles.scenePlane}>
        <Image
          alt="由蓝虎眼石、天然石英、紫檀木与 S925 银配件组成的 Lithos 手串"
          className={`${styles.sceneImage} ${styles.baseLayer}`}
          fill
          priority
          sizes="100vw"
          src={assetPath(
            "/images/lithos-material/bracelet-orbit-base.png",
          )}
          unoptimized
        />
        <Image
          alt=""
          aria-hidden="true"
          className={`${styles.sceneImage} ${styles.activeLayer}`}
          fill
          priority
          sizes="100vw"
          src={assetPath(
            "/images/lithos-material/bracelet-orbit-active.png",
          )}
          unoptimized
        />

      </div>

      <div className={styles.viewerStage}>
        {webglAvailable ? (
          <WebGLErrorBoundary
            onError={() => {
              setViewerReady(false);
              setWebglAvailable(false);
            }}
          >
            <LithosBraceletViewer
              activeMaterialId={activeMaterialId}
              inspectMode={inspectMode}
              onDraggingChange={setDragging}
              onMaterialHover={(materialId) => {
                if (materialId) setActiveMaterialId(materialId);
              }}
              onReady={() => setViewerReady(true)}
            />
          </WebGLErrorBoundary>
        ) : null}
        <p aria-live="polite" className={styles.viewerStatus}>
          {webglAvailable === null
            ? "CHECKING WEBGL"
            : webglAvailable && !viewerReady
              ? "LOADING LIVE OBJECT"
              : !webglAvailable
                ? "STATIC OBJECT FALLBACK"
                : "LIVE OBJECT READY"}
        </p>
      </div>

      <header className={styles.header}>
        <span className={styles.brand}>LITHOS</span>
        <span>LIVE MATERIAL OBJECT</span>
        <span>DRAG / ROTATE / INSPECT</span>
      </header>

      <section className={styles.intro} aria-labelledby="material-proof-title">
        <p className={styles.eyebrow}>MATERIAL ANALYSIS / 光与物质</p>
        <h1 id="material-proof-title">
          Touch the
          <br />
          <em>material orbit.</em>
        </h1>
        <p className={styles.deck}>
          拖动手串观察光线，再选择材质，检查每一种真实纹理。
        </p>
      </section>

      <aside
        aria-live="polite"
        className={`${styles.archive} ${activeMaterial ? styles.archiveActive : ""}`}
      >
        <div className={styles.archiveMedia}>
          {activeMaterial ? (
            <Image
              alt={`${activeMaterial.title}真实材质微距`}
              fill
              sizes="160px"
              src={activeMaterial.detailImage}
              unoptimized
            />
          ) : (
            <span className={styles.scanGlyph} aria-hidden="true" />
          )}
        </div>
        <div className={styles.archiveCopy}>
          <p className={styles.archiveCode}>
            {activeMaterial?.code ?? "CURSOR / MATERIAL FIELD"}
          </p>
          <h2>{activeMaterial?.title ?? "扫描手串轨道"}</h2>
          <p className={styles.archiveName}>
            {activeMaterial?.name ?? "FOUR REAL MATERIAL SOURCES"}
          </p>
          <p className={styles.archiveFormula}>
            {activeMaterial?.formula ?? "DRAG / FOCUS / INSPECT"}
          </p>
          <p className={styles.archiveNote}>
            {activeMaterial?.note ??
              "拖动模型旋转，或从下方选择一种材质进入近距离观察。"}
          </p>
        </div>
      </aside>

      <nav aria-label="Lithos 真实材质" className={styles.materialRail}>
        {LITHOS_MATERIALS.map((material) => (
          <button
            aria-pressed={activeMaterialId === material.id}
            className={styles.materialOption}
            data-active={activeMaterialId === material.id ? "true" : "false"}
            key={material.id}
            onClick={() => activateMaterial(material.id)}
            onFocus={() => activateMaterial(material.id)}
            onPointerEnter={() => activateMaterial(material.id)}
            style={
              {
                "--option-accent": material.accent,
              } as CSSProperties
            }
            type="button"
          >
            <span>{material.title}</span>
            <small>{material.name}</small>
          </button>
        ))}
      </nav>

      <button
        aria-label={inspectMode ? "退出全屏近检" : "进入全屏近检"}
        aria-pressed={inspectMode}
        className={styles.inspectToggle}
        onClick={() => setInspectMode((active) => !active)}
        type="button"
      >
        <span>{inspectMode ? "退出近检" : "近距离检查"}</span>
        <small>{inspectMode ? "ESC / CLOSE" : "FULL OBJECT / OPEN"}</small>
      </button>

      <footer className={styles.footer}>
        <span>BLUE TIGER EYE / QUARTZ / ROSEWOOD / S925</span>
        <span>THREE.JS LIVE OBJECT</span>
      </footer>

      <div className={styles.cursor} aria-hidden="true">
        <span />
      </div>
    </main>
  );
}
