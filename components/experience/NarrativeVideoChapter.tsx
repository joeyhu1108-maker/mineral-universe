"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import type { NarrativeChapter } from "@/components/experience/narrativeManifest";

type MotionPreference = "unknown" | "allow" | "reduce";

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
    if (!shouldMountVideo) return;

    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;

    const setPlayback = (active: boolean) => {
      shouldPlayRef.current = active;

      if (!active) {
        video.pause();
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
