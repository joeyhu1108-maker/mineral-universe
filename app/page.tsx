import { FieldNoteScreen } from "@/components/experience/FieldNoteScreen";
import { LightNoteScreen } from "@/components/experience/LightNoteScreen";
import { MaterialHumanSequence } from "@/components/experience/MaterialHumanSequence";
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
            <span aria-hidden="true">01 / 05 ↓</span>
          </a>
        </section>

        <NarrativeVideoChapter chapter={narrativeChapters.origin} />
        <FieldNoteScreen />

        <LightNoteScreen />

        <MaterialHumanSequence />
        <SiteCoda />
      </main>
    </>
  );
}
