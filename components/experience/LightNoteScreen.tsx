const metadata = [
  ["Specimen", "NHMW-MIN-Ad43"],
  ["Study", "Artistic transmission"],
  ["Capture", "Surface scan"],
] as const;

export function LightNoteScreen() {
  return (
    <section aria-labelledby="light-note-title" className="light-note-proof" id="light-note">
      <div className="light-note-proof__stage">
        <div
          aria-label="An artistic transparent-volume interpretation of the surface scan of Pyromorphite specimen NHMW-MIN-Ad43."
          className="light-note-proof__render"
          role="img"
        />

        <p className="light-note-proof__index">Light — 03</p>

        <header className="light-note-proof__heading">
          <p className="light-note-proof__eyebrow">
            Light Note 01 / Artistic Transmission
          </p>
          <h2 className="light-note-proof__title" id="light-note-title">
            Light entered the crystal.
          </h2>
        </header>

        <p className="light-note-proof__observation">
          A structured-light surface scan is re-authored here as a transparent volume.
          Refraction, absorption and the warm core are an artistic interpretation—not
          scientific evidence of the specimen’s interior.
        </p>

        <dl aria-label="Crystal study metadata" className="light-note-proof__metadata">
          {metadata.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <p className="light-note-proof__credit">
          Pyromorphite / Caroline Drury / Natural History Museum Vienna / CC BY-NC 4.0
          <br />
          Local non-commercial prototype / DOI 10.57756/ygpp3b
        </p>
      </div>
    </section>
  );
}
