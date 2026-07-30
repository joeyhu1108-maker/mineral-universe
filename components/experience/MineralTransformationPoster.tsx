import Image from "next/image";

import { assetPath } from "@/lib/assetPath";

import { MineralTransformationMotion } from "./MineralTransformationMotion";
import styles from "./MineralTransformationPoster.module.css";

const specimenMetadata = [
  ["Sample", "GRO 17102,0"],
  ["Class", "IRON / IAB"],
  ["Origin", "UNKNOWN M-TYPE ASTEROID"],
  ["Record", "NASA ASTROMATERIALS 3D"],
] as const;

const materialStudies = [
  {
    code: "01",
    name: "BLUE TIGER EYE",
    src: "/images/lithos-material/detail-blue-tiger-eye.png",
  },
  {
    code: "02",
    name: "NATURAL QUARTZ",
    src: "/images/lithos-material/detail-natural-quartz.png",
  },
  {
    code: "03",
    name: "ROSEWOOD",
    src: "/images/lithos-material/detail-rosewood.png",
  },
  {
    code: "04",
    name: "S925 SILVER",
    src: "/images/lithos-material/detail-s925-silver.png",
  },
] as const;

export function MineralTransformationPoster() {
  return (
    <article
      aria-label="A mineral transformation study from planetary matter to a finished object"
      className={`${styles.poster} ${styles.cinematic}`}
      data-motion-root="mineral-transformation"
    >
      <MineralTransformationMotion />

      <section className={`${styles.panel} ${styles.prologue}`} id="experience">
        <div aria-hidden="true" className={styles.prologueMedia}>
          <Image
            alt=""
            className={styles.prologueDepth}
            fill
            priority
            sizes="100vw"
            src={assetPath("/media/narrative/k02-formation-nucleation.png")}
          />
          <Image
            alt=""
            className={styles.prologueCrystalFrame}
            fill
            priority
            sizes="100vw"
            src={assetPath("/media/mineral-hero-first-frame-restored.webp")}
          />
          <video
            className={styles.prologueFilm}
            data-motion="prologue-film"
            loop
            muted
            playsInline
            poster={assetPath("/media/mineral-hero-first-frame-restored.webp")}
            preload="metadata"
          >
            <source
              src={assetPath("/media/mineral-hero.webm")}
              type="video/webm"
            />
            <source
              src={assetPath("/media/mineral-hero.mp4")}
              type="video/mp4"
            />
          </video>
        </div>

        <canvas
          aria-hidden="true"
          className={styles.prologueParticles}
          data-motion="mineral-particles"
        />

        <header className={styles.posterMasthead}>
          <span aria-hidden="true">岩</span>
          <span>MINERAL UNIVERSE · TRANSFORMATION STUDY</span>
          <span aria-hidden="true">变</span>
        </header>

        <div className={styles.prologueCopy}>
          <p className={styles.prologueBadge}>
            <span>New study</span>
            Lithos 01 / Matter to memory
          </p>
          <h1>
            <span>Earth material</span>
            <span>becomes memory.</span>
          </h1>
          <p>
            Mineral matter, observed across four scales: planetary matter,
            archive specimen, polished unit and wearable orbit.
          </p>

          <dl
            aria-label="Mineral transformation coordinates"
            className={styles.prologueMetrics}
          >
            <div>
              <dd>4.54 BYA</dd>
              <dt>Planetary origin</dt>
            </div>
            <div>
              <dd>04</dd>
              <dt>Material sources</dt>
            </div>
            <div>
              <dd>01</dd>
              <dt>Wearable orbit</dt>
            </div>
          </dl>
        </div>

        <p aria-hidden="true" className={`${styles.verticalNote} ${styles.verticalNoteLeft}`}>
          地 · 质 · 时 · 间
        </p>
        <p aria-hidden="true" className={`${styles.verticalNote} ${styles.verticalNoteRight}`}>
          MATTER · FORM · MEMORY
        </p>

        <a className={styles.scrollCue} href="#origin">
          Scroll to transform <span aria-hidden="true">↓</span>
        </a>
      </section>

      <section className={`${styles.panel} ${styles.origin}`} id="origin">
        <header className={styles.phaseHeader}>
          <span>01 / PLANETARY MATTER</span>
          <span>4.54 BYA</span>
        </header>

        <figure className={styles.originBody}>
          <Image
            alt="A dark early planetary body suspended in a pale field"
            fill
            sizes="58vw"
            src={assetPath("/media/narrative/k01-origin-impact-restored.webp")}
          />
        </figure>

        <figure aria-hidden="true" className={styles.originCrop}>
          <Image
            alt=""
            fill
            sizes="24vw"
            src={assetPath("/media/narrative/k01-origin-impact-restored.webp")}
          />
        </figure>

        <p className={styles.originStatement}>
          Before oceans, continents or memory, dust and rock gathered under
          gravity.
        </p>

        <h2 className={styles.splitTitle}>
          <span>MATTER</span>
          <span>AS</span>
          <span>PLANET</span>
        </h2>

        <p className={styles.originFootnote}>
          Accretion / pressure / heat
          <br />
          A form begins without an author.
        </p>
      </section>

      <section className={`${styles.panel} ${styles.specimen}`} id="field-note">
        <header className={styles.phaseHeader}>
          <span>02 / ARCHIVE SPECIMEN</span>
          <span>GRO 17102,0</span>
        </header>

        <div className={styles.specimenIndex} aria-hidden="true">
          <span>17</span>
          <span>102</span>
        </div>

        <figure className={styles.specimenBody} data-motion="specimen-body">
          <Image
            alt="Weathered Antarctic meteorite GRO 17102,0 with a small sorrel plant"
            fill
            sizes="58vw"
            src={assetPath("/media/field-note-02-desktop-restored.webp")}
          />
        </figure>

        <figure
          aria-hidden="true"
          className={styles.specimenScan}
          data-motion="specimen-scan"
        >
          <Image
            alt=""
            fill
            sizes="20vw"
            src={assetPath("/images/material-reveal/meteorite-matrix.jpg")}
          />
        </figure>

        <div className={styles.specimenCopy}>
          <p>FIELD NOTE 01 / ANTARCTIC METEORITE</p>
          <h2>
            Matter arrived
            <span>before memory.</span>
          </h2>
          <p>
            A weathered surface carries matter from an unknown M-type asteroid
            into a human archive. The specimen is evidence; the composition is
            interpretation.
          </p>
        </div>

        <dl className={styles.specimenMetadata}>
          {specimenMetadata.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <a
          className={styles.sourceLink}
          href="https://ares.jsc.nasa.gov/astromaterials3d/sample-details.htm?sample=GRO17102-0"
        >
          Source record ↗
        </a>
      </section>

      <section className={`${styles.panel} ${styles.formation}`} id="light-note">
        <header className={styles.phaseHeader}>
          <span>03 / MATERIAL TRANSMISSION</span>
          <span>STONE → UNIT</span>
        </header>

        <div className={styles.formationCopy}>
          <p>LIGHT NOTE / ARTISTIC TRANSMISSION</p>
          <h2>
            Light enters.
            <span>Structure appears.</span>
          </h2>
          <p>
            Cut, drilled and polished, geological matter reaches human scale
            without losing the differences held inside it.
          </p>
        </div>

        <figure
          className={styles.crystalBody}
          data-motion="formation-crystal"
        >
          <Image
            alt="A project-authored transparent crystal cluster study"
            fill
            sizes="78vw"
            src={assetPath(
              "/images/material-reveal/crystal-owned-macro-restored.webp",
            )}
          />
        </figure>

        <figure className={styles.beadStudy} data-motion="formation-unit">
          <Image
            alt="Natural quartz material detail"
            fill
            sizes="24vw"
            src={assetPath("/images/material-reveal/quartz-owned-macro-restored.webp")}
          />
          <figcaption>UNIT / 02 · NATURAL QUARTZ</figcaption>
        </figure>

        <div
          aria-label="Four Lithos material studies"
          className={styles.materialStrip}
          data-motion="formation-materials"
        >
          {materialStudies.map((material) => (
            <figure key={material.code}>
              <div>
                <Image
                  alt={`${material.name} material detail`}
                  fill
                  sizes="12vw"
                  src={assetPath(material.src)}
                />
              </div>
              <figcaption>
                {material.code} / {material.name}
              </figcaption>
            </figure>
          ))}
        </div>

        <p className={styles.formationStatement}>
          STONE <span>AS</span> OBJECT
        </p>

        <p className={styles.formationCredit}>
          Crystal cluster field / MINERAL UNIVERSE / ORIGINAL BLENDER-CYCLES
          STUDY
          <br />
          Transparent volume shown as artistic material interpretation
        </p>
      </section>
    </article>
  );
}
