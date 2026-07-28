import { MaterialHumanSequence } from "@/components/experience/MaterialHumanSequence";
import { MineralTransformationPoster } from "@/components/experience/MineralTransformationPoster";
import { Header } from "@/components/ui/Header";
import { SiteCoda } from "@/components/ui/SiteCoda";

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#experience">
        Skip to the experience
      </a>
      <Header />

      <main id="story">
        <MineralTransformationPoster />
        <MaterialHumanSequence />
        <SiteCoda />
      </main>
    </>
  );
}
