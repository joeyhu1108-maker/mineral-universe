"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <main className="system-screen">
          <div className="system-screen__copy">
            <p className="system-screen__index">Mineral Universe / Recovery</p>
            <h1>Light has left the frame.</h1>
            <p>Reload the experience to restore the mineral field.</p>
            <button onClick={reset} type="button">
              Reload experience
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
