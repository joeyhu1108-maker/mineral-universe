import Image from "next/image";

import { FieldNoteScreen } from "@/components/experience/FieldNoteScreen";
import { LightNoteScreen } from "@/components/experience/LightNoteScreen";
import { MaterialHumanSequence } from "@/components/experience/MaterialHumanSequence";
import { NarrativeContinuity } from "@/components/experience/NarrativeContinuity";
import { NarrativeVideoChapter } from "@/components/experience/NarrativeVideoChapter";
import { narrativeChapters } from "@/components/experience/narrativeManifest";
import { Header } from "@/components/ui/Header";
import { SiteCoda } from "@/components/ui/SiteCoda";
import { assetPath } from "@/lib/assetPath";

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#experience">
        Skip to the experience
      </a>
      <Header />

      <main id="story">
        <NarrativeContinuity />
        <section className="hero-proof hero-proof--animate" id="experience">
          <div className="hero-film" aria-hidden="true">
            <video
              autoPlay
              className="hero-film__video"
              muted
              playsInline
              poster={assetPath("/media/mineral-hero-first-frame-restored.webp")}
              preload="auto"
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
            <Image
              alt=""
              className="hero-film__end-frame"
              fill
              priority
              sizes="100vw"
              src={assetPath("/media/narrative/v00-hero-last-frame.png")}
            />
          </div>
          <div className="hero-proof__veil" aria-hidden="true" />

          <section className="hero-proof__copy" aria-labelledby="hero-title">
            <p className="hero-proof__eyebrow hero-proof__eyebrow--reveal">
              A CURATED MINERAL FIELD
            </p>
            <h1 className="hero-proof__title" id="hero-title">
              <span className="hero-proof__title-line hero-proof__title-line--a">
                Earth materials
              </span>
              <span className="hero-proof__title-line hero-proof__title-line--b">
                become personal stories.
              </span>
            </h1>
            <p className="hero-proof__introduction hero-proof__introduction--reveal">
              A cinematic study of transparent mineral matter, shaped by time,
              light and atmosphere.
            </p>
          </section>

          <div
            className="hero-proof__meta hero-proof__meta--reveal"
            aria-hidden="true"
          >
            <span>00 / PROLOGUE</span>
            <span>EARTH / 4.54 BYA</span>
          </div>

          <a className="hero-proof__scroll" href="#origin">
            <span>Scroll to trace</span>
            <span aria-hidden="true">01 / 07 ↓</span>
          </a>
        </section>

        <NarrativeVideoChapter chapter={narrativeChapters.origin} />
        <NarrativeVideoChapter chapter={narrativeChapters.arrival} />
        <FieldNoteScreen />

        <NarrativeVideoChapter chapter={narrativeChapters.formation} />
        <LightNoteScreen />

        <NarrativeVideoChapter chapter={narrativeChapters.craft} />
        <NarrativeVideoChapter chapter={narrativeChapters.design} />
        <MaterialHumanSequence human={narrativeChapters.human}>
          <section
            aria-labelledby="epilogue-title"
            className="narrative-epilogue"
            id="epilogue"
          >
            <div aria-hidden="true" className="narrative-epilogue__media">
              <Image
                alt=""
                className="narrative-epilogue__still"
                fill
                sizes="100vw"
                src={assetPath(
                  "/media/narrative/v11-epilogue-lightfield-combined-fallback.png",
                )}
              />
              <Image
                alt=""
                className="narrative-epilogue__bracelet-fallback"
                fill
                sizes="100vw"
                src={assetPath(
                  "/media/narrative/v07-bracelet-fallback-restored.webp",
                )}
              />
              <div className="narrative-epilogue__veil" />
            </div>

            <div className="narrative-epilogue__copy">
              <p className="narrative-epilogue__index">07 / EPILOGUE</p>
              <h2 className="narrative-epilogue__title" id="epilogue-title">
                Deep time, held close.
              </h2>
              <p className="narrative-epilogue__description">
                From cosmic matter to human memory.
              </p>
            </div>

            <div aria-hidden="true" className="narrative-epilogue__meta">
              <span>MINERAL UNIVERSE</span>
              <span>MATERIAL ARCHIVE / 2026</span>
            </div>
          </section>
        </MaterialHumanSequence>
        <SiteCoda />
      </main>
    </>
  );
}
