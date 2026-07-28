import { Suspense } from "react";

import { MineralWorld } from "@/components/experience/MineralWorld";

export function SceneFoundation() {
  return (
    <>
      <color attach="background" args={["#060604"]} />
      <fog attach="fog" args={["#060604", 0.62, 1.45]} />
      <Suspense fallback={null}>
        <MineralWorld />
      </Suspense>
    </>
  );
}
