import type { Metadata } from "next";

import { MaterialRevealProof } from "@/components/material-reveal/MaterialRevealProof";

export const metadata: Metadata = {
  title: "Lithos Material Orbit · Interaction Proof",
  description:
    "A desktop interaction proof for scanning the real materials inside a Lithos bracelet.",
};

export default function MaterialRevealProofPage() {
  return <MaterialRevealProof />;
}
