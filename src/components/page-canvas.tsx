"use client";

import { useEffect, useRef } from "react";

/**
 * Soft pink and blue glows drifting behind the whole page. It is what gives a
 * white ground depth without any section having to paint its own colour band.
 *
 * The parallax runs off a single rAF throttled scroll listener and is skipped
 * entirely when the visitor prefers reduced motion.
 */
export function PageCanvas() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const blobs = ref.current?.querySelectorAll<HTMLElement>(".page-bg__blob");
    if (!blobs?.length) return;

    let ticking = false;
    const apply = () => {
      const y = window.scrollY;
      blobs.forEach((b) => {
        const speed = Number(b.dataset.speed ?? 0);
        b.style.transform = `translate3d(0, ${y * speed}px, 0)`;
      });
      ticking = false;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div ref={ref} className="page-bg" aria-hidden>
      <div className="page-bg__blob page-bg__blob--1" data-speed="-0.28" />
      <div className="page-bg__blob page-bg__blob--2" data-speed="0.2" />
      <div className="page-bg__blob page-bg__blob--3" data-speed="-0.36" />
    </div>
  );
}
