"use client";

import { useEffect, useRef, useState } from "react";

import { storyNavigation } from "@/components/experience/narrativeManifest";

type SectionId = (typeof storyNavigation)[number]["id"];

export function Header() {
  const headerRef = useRef<HTMLElement>(null);
  const [activeId, setActiveId] = useState<SectionId>("experience");
  const activeSection =
    storyNavigation.find((section) => section.id === activeId) ??
    storyNavigation[0];

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    const setup = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (disposed) return;

      gsap.registerPlugin(ScrollTrigger);
      const progress = header.querySelector<HTMLElement>("[data-site-progress]");
      if (!progress) return;

      const chapterElements = storyNavigation
        .map((section) => ({
          ...section,
          element: document.getElementById(section.id),
        }))
        .filter(
          (
            section,
          ): section is (typeof storyNavigation)[number] & {
            element: HTMLElement;
          } =>
            section.element !== null,
        );

      const syncActiveSection = () => {
        const readingLine = window.scrollY + window.innerHeight * 0.48;
        let current: SectionId = "experience";

        chapterElements.forEach((section) => {
          const top =
            section.element.getBoundingClientRect().top + window.scrollY;
          if (top <= readingLine) current = section.id;
        });

        setActiveId((previous) => (previous === current ? previous : current));
      };

      const context = gsap.context(() => {
        gsap.set(progress, { scaleX: 0, transformOrigin: "left center" });
        ScrollTrigger.create({
          end: "max",
          id: "site-reading-progress",
          onRefresh: syncActiveSection,
          onUpdate: (self) => {
            gsap.set(progress, { scaleX: self.progress });
            syncActiveSection();
          },
          start: 0,
        });
      });

      cleanup = () => context.revert();
      syncActiveSection();
      await document.fonts.ready;
      if (!disposed) ScrollTrigger.refresh();
    };

    void setup();
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return (
    <header className="site-header" ref={headerRef}>
      <a
        aria-label="Mineral Universe, return to the prologue"
        className="site-header__brand"
        href="#experience"
      >
        <span className="site-header__mark" aria-hidden="true" />
        <span>Mineral Universe</span>
      </a>

      <nav className="site-header__nav" aria-label="Narrative chapters">
        {storyNavigation.map((section) => (
          <a
            aria-current={activeId === section.id ? "location" : undefined}
            className="site-header__nav-item"
            href={section.href}
            key={section.id}
          >
            <span aria-hidden="true">{section.index}</span>
            {section.label}
          </a>
        ))}
      </nav>

      <span aria-live="polite" className="site-header__index">
        {activeSection.index} / {activeSection.label}
      </span>

      <span aria-hidden="true" className="site-header__progress">
        <span data-site-progress />
      </span>
    </header>
  );
}
