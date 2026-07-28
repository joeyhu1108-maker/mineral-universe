"use client";

import { create } from "zustand";

export type QualityTier = "high" | "balanced" | "low";
export type RendererStatus = "pending" | "ready" | "unavailable" | "error";
export type AssetStatus = "pending" | "ready" | "error";

type ExperienceState = {
  rendererStatus: RendererStatus;
  assetStatus: AssetStatus;
  introComplete: boolean;
  qualityTier: QualityTier;
  reducedMotion: boolean;
  resetRuntime: () => void;
  setRendererReady: () => void;
  setRendererUnavailable: () => void;
  setAssetsReady: () => void;
  setExperienceError: () => void;
  setDeviceProfile: (profile: {
    qualityTier: QualityTier;
    reducedMotion: boolean;
  }) => void;
  downgradeQuality: () => void;
  completeIntro: () => void;
};

export const useExperienceStore = create<ExperienceState>((set) => ({
  rendererStatus: "pending",
  assetStatus: "pending",
  introComplete: false,
  qualityTier: "balanced",
  reducedMotion: false,
  resetRuntime: () =>
    set({
      rendererStatus: "pending",
      assetStatus: "pending",
      introComplete: false,
    }),
  setRendererUnavailable: () =>
    set({ rendererStatus: "unavailable", assetStatus: "error" }),
  setAssetsReady: () => set({ assetStatus: "ready" }),
  setExperienceError: () =>
    set({ rendererStatus: "error", assetStatus: "error" }),
  setDeviceProfile: ({ qualityTier, reducedMotion }) =>
    set({ qualityTier, reducedMotion }),
  downgradeQuality: () =>
    set((state) => ({
      qualityTier:
        state.qualityTier === "high"
          ? "balanced"
          : state.qualityTier,
    })),
  setRendererReady: () => set({ rendererStatus: "ready" }),
  completeIntro: () => set({ introComplete: true }),
}));
