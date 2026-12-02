"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ limitCallbacks: true, ignoreMobileResize: true });

export default function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const observeElements = () => {
      const targets = Array.from(document.querySelectorAll("[data-reveal]"));
      const heads = Array.from(document.querySelectorAll(".section-head"));
      const art = Array.from(document.querySelectorAll(".about-art"));

      const reduceMotion =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (reduceMotion || !("IntersectionObserver" in window)) {
        targets.forEach((t) => t.classList.add("in"));
        heads.forEach((h) => h.classList.add("lit"));
        art.forEach((a) => a.classList.add("in"));
        return;
      }

      // Generous rootMargin (800px ahead) so all elements and components are completely loaded and visible long before you reach them
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) {
              if (en.target.classList.contains("section-head")) {
                en.target.classList.add("lit");
              } else {
                en.target.classList.add("in");
              }
              io.unobserve(en.target);
            }
          });
        },
        { threshold: 0, rootMargin: "800px 0px 800px 0px" }
      );

      targets.forEach((t) => io.observe(t));
      heads.forEach((h) => io.observe(h));
      art.forEach((a) => io.observe(a));

      // Immediate reveal for elements anywhere near or within 800px of the viewport
      const currentScrollBottom = window.innerHeight + 800;
      targets.forEach((t) => {
        const rect = t.getBoundingClientRect();
        if (rect.top < currentScrollBottom) {
          t.classList.add("in");
        }
      });
      heads.forEach((h) => {
        const rect = h.getBoundingClientRect();
        if (rect.top < currentScrollBottom) {
          h.classList.add("lit");
        }
      });

      return () => io.disconnect();
    };

    observeElements();
    const timer = setTimeout(observeElements, 100);
    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}
