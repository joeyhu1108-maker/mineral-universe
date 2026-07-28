"use client";

import { useEffect, useState } from "react";

import { storyNavigation } from "@/components/experience/narrativeManifest";

type SectionId = (typeof storyNavigation)[number]["id"];

export function Header() {
  const [activeId, setActiveId] = useState<SectionId>("experience");
  const activeSection =
    storyNavigation.find((section) => section.id === activeId) ??
    storyNavigation[0];

  useEffect(() => {
    const sections = storyNavigation
      .map((section) => ({
        id: section.id,
        element: document.getElementById(section.id),
      }))
      .filter(
        (
          section,
        ): section is {
          id: SectionId;
          element: HTMLElement;
        } => section.element !== null,
      );

    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const active = entries.find((entry) => entry.isIntersecting);
        const id = active?.target.id as SectionId | undefined;
        if (id) setActiveId(id);
      },
      {
        rootMargin: "-46% 0px -46% 0px",
        threshold: 0,
      },
    );

    sections.forEach(({ element }) => observer.observe(element));
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <header className="site-header">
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
    </header>
  );
}
