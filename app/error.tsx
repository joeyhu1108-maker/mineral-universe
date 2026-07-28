"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="system-screen">
      <div className="system-screen__copy">
        <p className="system-screen__index">Mineral Universe / Interruption</p>
        <h1>The field went quiet.</h1>
        <p>The story remains intact. Re-enter the current chapter to continue.</p>
        <button onClick={reset} type="button">
          Try again
        </button>
      </div>
    </main>
  );
}
