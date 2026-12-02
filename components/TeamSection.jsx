"use client";

import { useRef, useState, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger);

const POSTERS = [
  {
    id: "ceos",
    title: "Chief Executive Officers",
    badge: "01 / 03",
    src: "/section_ceos_clean.png",
    alt: "IEDC SIAS - Chief Executive Officers 2026-27 (Muhammed Shamil & Hazwa Sabjan)",
  },
  {
    id: "leads",
    title: "Nodal Officer & Student Leads",
    badge: "02 / 03",
    src: "/section_student_leads_clean.png",
    alt: "IEDC SIAS - Nodal Officer & Student Leads 2026-27",
  },
  {
    id: "assistants",
    title: "Assistants & Officers",
    badge: "03 / 03",
    src: "/section_assistants_clean.png",
    alt: "IEDC SIAS - Assistants & Officers 2026-27",
  },
];

export default function TeamSection({ currentYear = "2026–27" }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const teamSectionRef = useRef(null);
  const cardSheetRef = useRef(null);
  const posterSlideRef = useRef(null);

  // Preload poster images immediately on mount so switching or reaching the section is instantaneous
  useEffect(() => {
    POSTERS.forEach((poster) => {
      const img = new Image();
      img.src = poster.src;
    });
  }, []);

  useGSAP(
    () => {
      // Smooth bottom-to-top reveal animation: GPU-only transform (no borderRadius repaint)
      gsap.fromTo(
        cardSheetRef.current,
        {
          y: 90,
          opacity: 0.96,
        },
        {
          y: 0,
          opacity: 1,
          force3D: true,
          ease: "power2.out",
          scrollTrigger: {
            trigger: teamSectionRef.current,
            start: "top 95%",
            end: "top 45%",
            scrub: 0.35,
          },
        }
      );
    },
    { scope: teamSectionRef }
  );

  const handlePrev = () => {
    setActiveIndex((prev) => {
      const nextIdx = (prev - 1 + POSTERS.length) % POSTERS.length;
      animatePosterTransition();
      return nextIdx;
    });
  };

  const handleNext = () => {
    setActiveIndex((prev) => {
      const nextIdx = (prev + 1) % POSTERS.length;
      animatePosterTransition();
      return nextIdx;
    });
  };

  const handleSelect = (idx) => {
    if (idx === activeIndex) return;
    setActiveIndex(idx);
    animatePosterTransition();
  };

  const animatePosterTransition = () => {
    if (posterSlideRef.current) {
      gsap.fromTo(
        posterSlideRef.current,
        { opacity: 0.2, scale: 0.985, y: 15 },
        { opacity: 1, scale: 1, y: 0, duration: 0.45, ease: "power2.out" }
      );
    }
  };

  const activePoster = POSTERS[activeIndex];

  return (
    <section ref={teamSectionRef} className="team-sheet-wrap" id="team">
      {/* ── White Background Sheet Overlay ── */}
      <div ref={cardSheetRef} className="team-white-sheet">
        
        {/* Top Header Bar: DETAILS | LEADERSHIP 2026–27 | IEDC SIAS */}
        <div className="sheet-top-bar">
          <span className="sheet-bar-col bar-left">DETAILS</span>
          <span className="sheet-bar-col bar-center">LEADERSHIP {currentYear}</span>
          <span className="sheet-bar-col bar-right">IEDC SIAS</span>
        </div>

        {/* Big Editorial Statement with Functional Arrow Controls */}
        <div className="sheet-hero-header">
          <h2 className="sheet-hero-title">
            It&apos;s all about the details.<br />
            <span className="sheet-hero-sub">We&apos;re the ones who build them.</span>
          </h2>
        </div>

        {/* ── Category Pill Tabs ── */}
        <div className="poster-tabs-bar">
          {POSTERS.map((poster, idx) => (
            <button
              key={poster.id}
              onClick={() => handleSelect(idx)}
              className={`poster-tab-pill ${idx === activeIndex ? "active" : ""}`}
              suppressHydrationWarning
            >
              <span className="tab-pill-badge">{poster.badge}</span>
              <span className="tab-pill-title">{poster.title}</span>
            </button>
          ))}
        </div>

        {/* ── Editorial Showcase Card ── */}
        <div className="container sheet-team-container">
          <div className="poster-showcase-wrap">
            <div ref={posterSlideRef} className="poster-showcase-frame">
              <img
                src={activePoster.src}
                alt={activePoster.alt}
                className="poster-showcase-image"
                loading="eager"
                decoding="async"
              />
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
