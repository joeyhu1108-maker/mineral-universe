import Image from "next/image";

import { assetPath } from "@/lib/assetPath";

const materials = [
  {
    detail: "Chatoyant blue band",
    index: "01",
    name: "Blue tiger eye",
    src: assetPath("/images/lithos-material/detail-blue-tiger-eye.png"),
  },
  {
    detail: "Translucency and inclusion",
    index: "02",
    name: "Natural quartz",
    src: assetPath("/images/lithos-material/detail-natural-quartz.png"),
  },
  {
    detail: "Dense organic grain",
    index: "03",
    name: "Rosewood",
    src: assetPath("/images/lithos-material/detail-rosewood.png"),
  },
  {
    detail: "Polished metal join",
    index: "04",
    name: "S925 silver",
    src: assetPath("/images/lithos-material/detail-s925-silver.png"),
  },
] as const;

export function SiteCoda() {
  return (
    <footer
      aria-labelledby="material-archive-title"
      className="site-coda"
      id="material-archive"
    >
      <div className="site-coda__intro">
        <p className="site-coda__eyebrow">Material archive / Lithos 01</p>
        <h2 className="site-coda__title" id="material-archive-title">
          One orbit.
          <span>Four material memories.</span>
        </h2>
        <p className="site-coda__description">
          Blue tiger eye, natural quartz, rosewood and sterling silver close
          geological time into a single wearable rhythm.
        </p>
      </div>

      <div aria-label="Lithos material archive" className="site-coda__materials">
        {materials.map((material) => (
          <article className="site-coda__material" key={material.name}>
            <figure className="site-coda__figure">
              <Image
                alt={`${material.name} material detail`}
                fill
                sizes="(min-width: 901px) 25vw, 50vw"
                src={material.src}
              />
            </figure>
            <div className="site-coda__material-copy">
              <p>{material.index}</p>
              <h3>{material.name}</h3>
              <p>{material.detail}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="site-coda__closing">
        <div>
          <span className="site-coda__closing-mark" aria-hidden="true" />
          <span>Mineral Universe</span>
        </div>
        <p>From planetary matter to personal memory.</p>
        <a href="#experience">
          Return to the beginning
          <span aria-hidden="true"> ↑</span>
        </a>
      </div>
    </footer>
  );
}
