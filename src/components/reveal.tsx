"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Scroll reveal. Anything tagged [data-reveal] fades and rises once, when it
 * first enters view. [data-reveal-stagger] does the same for its direct
 * children, each offset by data-reveal-step milliseconds.
 *
 * Elements already in view on load are revealed immediately, so nothing above
 * the fold waits on a scroll that may never happen.
 */
export function RevealProvider() {
  const pathname = usePathname();

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Stagger children before observing, so the delay is set when they fire.
    document.querySelectorAll<HTMLElement>("[data-reveal-stagger]").forEach((group) => {
      const step = Number(group.dataset.revealStep ?? 70);
      const base = Number(group.dataset.revealDelay ?? 0);
      Array.from(group.children).forEach((child, i) => {
        (child as HTMLElement).style.setProperty(
          "--reveal-delay",
          reduced ? "0ms" : `${base + i * step}ms`,
        );
      });
    });

    const targets = document.querySelectorAll<HTMLElement>(
      "[data-reveal], [data-reveal-stagger]",
    );
    if (!targets.length) return;

    if (reduced || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );

    targets.forEach((el) => {
      const delay = (el as HTMLElement).dataset.revealDelay;
      if (delay) el.style.setProperty("--reveal-delay", `${delay}ms`);
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
