import type { Metadata } from "next";

import { ScrollWorldProof } from "@/components/scroll-world/ScrollWorldProof";

export const metadata: Metadata = {
  title: "From Earth to Wrist — MINERAL UNIVERSE",
  description:
    "A desktop scroll-film proof following mineral matter from geological time to the human wrist.",
};

export default function ScrollWorldProofPage() {
  return <ScrollWorldProof />;
}
