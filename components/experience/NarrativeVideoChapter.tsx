"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import type { NarrativeChapter } from "@/components/experience/narrativeManifest";
import { assetPath } from "@/lib/assetPath";

type MotionPreference = "unknown" | "allow" | "reduce";

function clamp(value: number) {
  return Math.min(Math.max(value, 0), 1);
}

function smoothstep(from: number, to: number, value: number) {
  const progress = clamp((value - from) / Math.max(to - from, 0.0001));
  return progress * progress * (3 - 2 * progress);
}

export function NarrativeVideoChapter({ chapter }: { chapter: NarrativeChapter }) {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const shouldPlayRef = useRef(false);
  const [motionPreference, setMotionPreference] = useState<MotionPreference>("unknown");
  const [posterFailed, setPosterFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const approvedMedia = chapter.media.status === "approved" ? chapter.media : null;

  const shouldMountVideo =
    approvedMedia !== null &&
    motionPreference === "allow" &&
    !videoFailed;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => {
      setMotionPreference(mediaQuery.matches ? "reduce" : "allow");
    };

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (chapter.id !== "origin") return;

    const hero = document.querySelector<HTMLElement>("#experience");
    if (!hero) return;

    let frame: number | null = null;
    let tracking = false;
    let lastOpacity: string | null = null;
    const writeBridgeFrame = () => {
      const bounds = hero.getBoundingClientRect();
      const progress = clamp(-bounds.top / Math.max(bounds.height, 1));
      const opacity = smoothstep(0.64, 0.94, progress).toFixed(4);
      if (opacity === lastOpacity) return;
      lastOpacity = opacity;
      hero.style.setProperty("--hero-end-frame-opacity", opacity);
    };
    const updateBridgeFrame = () => {
      frame = null;
      writeBridgeFrame();
    };
    const queueBridgeFrame = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(updateBridgeFrame);
    };
    const startTracking = () => {
      if (tracking) return;
      tracking = true;
      hero.dataset.bridgeTracking = "true";
      window.addEventListener("scroll", queueBridgeFrame, { passive: true });
      window.addEventListener("resize", queueBridgeFrame);
      queueBridgeFrame();
    };
    const stopTracking = () => {
      if (tracking) {
        tracking = false;
        hero.dataset.bridgeTracking = "false";
        window.removeEventListener("scroll", queueBridgeFrame);
        window.removeEventListener("resize", queueBridgeFrame);
      }
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
    };

    writeBridgeFrame();
    startTracking();

    let visibilityObserver: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      visibilityObserver = new IntersectionObserver(([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          startTracking();
          return;
        }

        stopTracking();
        writeBridgeFrame();
      });
      visibilityObserver.observe(hero);
    }

    return () => {
      visibilityObserver?.disconnect();
      stopTracking();
      delete hero.dataset.bridgeTracking;
      hero.style.removeProperty("--hero-end-frame-opacity");
    };
  }, [chapter.id]);

  useEffect(() => {
    if (!shouldMountVideo) return;

    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;

    const setPlayback = (active: boolean) => {
      shouldPlayRef.current = active;

      if (!active) {
        video.pause();
        if (video.readyState > 0) video.currentTime = 0;
        return;
      }

      if (video.ended) video.currentTime = 0;
      void video.play().catch(() => undefined);
    };

    if (!("IntersectionObserver" in window)) {
      setPlayback(true);
      return () => setPlayback(false);
    }

    const observer = new IntersectionObserver(
      ([entry]) => setPlayback(entry.isIntersecting && entry.intersectionRatio >= 0.28),
      { threshold: [0, 0.28, 0.72], rootMargin: "12% 0px" },
    );

    observer.observe(section);
    return () => {
      observer.disconnect();
      setPlayback(false);
    };
  }, [shouldMountVideo]);

  const handleCanPlay = () => {
    setVideoReady(true);
    if (shouldPlayRef.current && videoRef.current) {
      void videoRef.current.play().catch(() => undefined);
    }
  };

  return (
    <section
      aria-labelledby={`${chapter.id}-title`}
      className="narrative-video-chapter"
      data-media-status={chapter.media.status}
      data-phase={chapter.id}
      id={chapter.id}
      ref={sectionRef}
    >
      <div aria-hidden="true" className="narrative-video-chapter__media">
        <div className="narrative-video-chapter__base" />

        <Image
          alt=""
          className="narrative-video-chapter__still narrative-video-chapter__still--fallback"
          fill
          sizes="100vw"
          src={chapter.media.fallbackSrc}
          style={{ objectPosition: chapter.media.fallbackPosition ?? "center" }}
        />

        {approvedMedia && !posterFailed ? (
          <Image
            alt=""
            className="narrative-video-chapter__still narrative-video-chapter__still--poster"
            fill
            onError={() => setPosterFailed(true)}
            sizes="100vw"
            src={approvedMedia.posterSrc}
          />
        ) : null}

        {shouldMountVideo && approvedMedia ? (
          <video
            aria-hidden="true"
            className={`narrative-video-chapter__video${
              videoReady ? " narrative-video-chapter__video--ready" : ""
            }`}
            key={approvedMedia.videoSrc}
            muted
            onCanPlay={handleCanPlay}
            onError={() => {
              setVideoFailed(true);
              setVideoReady(false);
            }}
            playsInline
            preload="metadata"
            ref={videoRef}
            src={approvedMedia.videoSrc}
            tabIndex={-1}
          />
        ) : null}

        {chapter.id === "design" ? (
          <div
            aria-hidden="true"
            className="design-assembly"
            data-design-assembly
          >
            <div
              className="design-assembly__sweep"
              data-design-assembly-sweep
            >
              <Image
                alt=""
                className="design-assembly__image"
                fill
                sizes="100vw"
                src={assetPath(
                  "/images/lithos-material/lithos-orbit-light-fallback.png",
                )}
                unoptimized
              />
            </div>
          </div>
        ) : null}

        <div className="narrative-video-chapter__veil" />
      </div>

      <div className="narrative-video-chapter__copy">
        <p className="narrative-video-chapter__index">{chapter.index}</p>
        <p className="narrative-video-chapter__phase">{chapter.phase}</p>
        <h2 className="narrative-video-chapter__title" id={`${chapter.id}-title`}>
          {chapter.title}
        </h2>
        <p className="narrative-video-chapter__description">{chapter.description}</p>
      </div>

      <div aria-hidden="true" className="narrative-video-chapter__meta">
        <span>{chapter.time}</span>
        <span>MINERAL UNIVERSE / {chapter.index.slice(0, 2)}</span>
      </div>
    </section>
  );
}
