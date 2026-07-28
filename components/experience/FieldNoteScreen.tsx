const metadata = [
  ["Sample", "GRO 17102,0"],
  ["Class", "Iron, IAB"],
  ["Origin", "Unknown M-Type Asteroid"],
  ["Record", "NASA Astromaterials 3D"],
] as const;

export function FieldNoteScreen() {
  return (
    <section
      aria-labelledby="field-note-title"
      className="field-note-proof"
      id="field-note"
    >
      <div
        aria-label="Antarctic meteorite GRO 17102,0 with a small shrub sorrel plant in a near-white archive space."
        className="field-note-proof__render"
        role="img"
      />

      <header className="field-note-proof__masthead">
        <span>Mineral Universe</span>
        <span className="field-note-proof__index">Field — 02</span>
      </header>

      <div className="field-note-proof__copy">
        <p className="field-note-proof__eyebrow">
          Field Note 01 / Antarctic Meteorite
        </p>
        <h2 className="field-note-proof__title" id="field-note-title">
          Matter arrived<span>before memory.</span>
        </h2>
        <p className="field-note-proof__intro">
          GRO 17102,0 is an IAB iron meteorite catalogued by NASA Astromaterials 3D. Its
          weathered surface traces matter from an unknown M-type asteroid to Antarctica — and
          into a human archive.
        </p>

        <dl
          aria-label="Meteorite metadata"
          className="field-note-proof__metadata"
        >
          {metadata.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <a
          className="field-note-proof__source"
          href="https://ares.jsc.nasa.gov/astromaterials3d/sample-details.htm?sample=GRO17102-0"
        >
          Source record&nbsp; ↗
        </a>
      </div>

      <p className="field-note-proof__credit">
        NASA / Astromaterials 3D, Antarctic Meteorite Sample Laboratory Facility.
      </p>
    </section>
  );
}
