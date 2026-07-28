import Link from "next/link";

export default function NotFound() {
  return (
    <main className="system-screen">
      <div className="system-screen__copy">
        <p className="system-screen__index">Mineral Universe / 404</p>
        <h1>This orbit is unrecorded.</h1>
        <p>Return to the beginning of the material journey.</p>
        <Link href="/">Return home</Link>
      </div>
    </main>
  );
}
