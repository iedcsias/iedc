"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import SITE_DATA from "@/data/content-2026-27";
import DEFAULT_ACTIVITIES from "@/data/activities";
import LightRays from "./LightRays";
import { CardContainer, CardBody, CardItem } from "./ui/3d-card";
import { fetchSiteContent } from "@/lib/db";

export default function ProgrammesSection() {
  const progs = (SITE_DATA.programmes || []).slice();
  const initialCards = progs.length > 0 ? progs : DEFAULT_ACTIVITIES;
  const [cards, setCards] = useState(initialCards);
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  useEffect(() => {
    const syncActivities = () => {
      try {
        const stored = localStorage.getItem("iedc_activities_v1");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            const visible = parsed.filter((item) => item && item.active !== false);
            if (visible.length > 0) {
              setCards(visible);
              setActiveIndex((prev) => Math.min(prev, visible.length - 1));
              return;
            }
          }
        }
      } catch {
        // Fallback to default cards if localStorage is unavailable or malformed
      }
      setCards(initialCards);
    };

    syncActivities();

    let cancelled = false;
    fetchSiteContent("activities").then((remote) => {
      if (!cancelled && Array.isArray(remote)) {
        const visible = remote.filter((item) => item && item.active !== false);
        if (visible.length > 0) {
          setCards(visible);
          setActiveIndex((prev) => Math.min(prev, visible.length - 1));
        }
        try {
          localStorage.setItem("iedc_activities_v1", JSON.stringify(remote));
        } catch {}
      }
    });

    const onStorage = (e) => {
      if (!e || e.key === "iedc_activities_v1") syncActivities();
    };
    window.addEventListener("iedc_activities_updated", syncActivities);
    window.addEventListener("storage", onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("iedc_activities_updated", syncActivities);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const prevCard = () => {
    setActiveIndex((prev) => (prev > 0 ? prev - 1 : cards.length - 1));
  };

  const nextCard = () => {
    setActiveIndex((prev) => (prev < cards.length - 1 ? prev + 1 : 0));
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) > 40) {
      if (diff > 0) nextCard();
      else prevCard();
    }
  };

  // Preload activity card images on mount so they appear instantly without flashing or pop-in
  useEffect(() => {
    cards.forEach((card) => {
      if (card.image) {
        const img = new Image();
        img.src = card.image;
      }
    });
  }, [cards]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowLeft") prevCard();
      if (e.key === "ArrowRight") nextCard();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cards.length]);

  return (
    <section className="section programmes-activities-section" id="programmes">
      {/* ── Dynamic Light Rays WebGL Background with Angular Gradient Tube Light ── */}
      <div className="programmes-rays-canvas-wrap" aria-hidden="true">
        {/* Physical Tube Light Fixture UI (21st.dev / Tubelight Structure) */}
        <div className="tube-light-fixture">
          <div className="tube-light-bar" />
          <div className="tube-light-glow-layer-1" />
          <div className="tube-light-glow-layer-2" />
        </div>

        {/* Angular Gradient Beam: exactly matches tube width at top and fans out wide to the bottom */}
        <div className="tube-angular-beam" />
        <div className="tube-ambient-flood" />

        {/* Mobile-only Aceternity UI Lamp Effect (conic gradients + spotlight + glowing line) */}
        <div className="mobile-lamp-effect">
          <motion.div
            initial={{ opacity: 0.5, width: "10rem" }}
            whileInView={{ opacity: 1, width: "18rem" }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.2, duration: 0.8, ease: "easeInOut" }}
            className="mobile-lamp-conic-left"
          >
            <div className="mobile-lamp-mask-bottom" />
            <div className="mobile-lamp-mask-left" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0.5, width: "10rem" }}
            whileInView={{ opacity: 1, width: "18rem" }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.2, duration: 0.8, ease: "easeInOut" }}
            className="mobile-lamp-conic-right"
          >
            <div className="mobile-lamp-mask-right" />
            <div className="mobile-lamp-mask-bottom" />
          </motion.div>

          <div className="mobile-lamp-blur-backdrop" />
          <div className="mobile-lamp-glow-center" />
          <motion.div
            initial={{ width: "6rem" }}
            whileInView={{ width: "13rem" }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.2, duration: 0.8, ease: "easeInOut" }}
            className="mobile-lamp-spotlight"
          />
          <motion.div
            initial={{ width: "10rem" }}
            whileInView={{ width: "18rem" }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.2, duration: 0.8, ease: "easeInOut" }}
            className="mobile-lamp-line"
          />
          <div className="mobile-lamp-top-cap" />
        </div>

        <LightRays
          raysOrigin="top-center"
          raysColor="#ffffff"
          raysSpeed={0.9}
          lightSpread={0.4}
          rayLength={3.6}
          glow={1.0}
          haze={0.10}
          followMouse={true}
          mouseInfluence={0.05}
          rayDensity={1.2}
          tilt={0}
          raySharpness={0.42}
          atmosphere={1}
          intensity={1.5}
          fadeDistance={2.4}
          saturation={1}
          noiseAmount={0}
          distortion={0}
          pulsating={false}
          cursorShadow={true}
          clickPulse={true}
          intro={false}
          lightMode={false}
          opacity={0.8}
        />
      </div>

      <div className="container programmes-inner-container">
        {/* ── Section Header with Audiowide font ── */}
        <div className="section-head lit activities-section-head">
          <h2 className="activities-heading-audiowide">ACTIVITIES CONDUCTED</h2>
        </div>

        {/* ── Perspective 3D Carousel Stage ── */}
        <div
          className="deck-carousel-stage"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="deck-carousel-track">
            {cards.map((item, idx) => {
              const offset = idx - activeIndex;
              const isCenter = offset === 0;

              // Hide cards that are far away from viewport for performance & clean visuals
              if (Math.abs(offset) > 2) return null;

              return (
                <article
                  key={idx}
                  className={`deck-card-item ${isCenter ? "is-center" : offset < 0 ? "is-left" : "is-right"}`}
                  data-offset={offset}
                  onClick={() => setActiveIndex(idx)}
                  style={{
                    "--card-offset": offset,
                  }}
                >
                  <CardContainer className="deck-card-3d-container">
                    <CardBody
                      className="deck-card-white-surface"
                      style={item.bgColor ? { background: item.bgColor } : undefined}
                    >
                      {/* Headline: Heavy Condensed Impact Brutalist Typography */}
                      <CardItem
                        as="h3"
                        translateZ={45}
                        className="deck-card-headline"
                        style={item.textColor ? { color: item.textColor } : undefined}
                      >
                        {item.title}
                      </CardItem>

                      {/* Photo Section (strictly upright, razor-sharp) */}
                      <CardItem
                        translateZ={65}
                        rotateX={0}
                        rotateZ={0}
                        className="deck-card-photo-box"
                      >
                        <img
                          src={item.image || "/card_ref_0.jpg"}
                          alt={item.title}
                          className="deck-card-photo-img"
                        />
                      </CardItem>

                      {/* Blurb Text (Short Description) */}
                      <CardItem
                        as="p"
                        translateZ={30}
                        className="deck-card-blurb"
                        style={item.textColor ? { color: item.textColor, opacity: 0.9 } : undefined}
                      >
                        {item.blurb}
                      </CardItem>

                      {/* Hairline Divider Rule */}
                      <div
                        className="deck-card-hairline"
                        style={item.textColor ? { background: item.textColor, opacity: 0.16 } : undefined}
                      />

                      {/* Footer Row: Author Name & Company on left, IEDC Logo on right */}
                      <div className="deck-card-footer">
                        <CardItem translateZ={25} className="deck-card-speaker-meta">
                          <span
                            className="speaker-name"
                            style={item.textColor ? { color: item.textColor } : undefined}
                          >
                            {item.tag || "Team Lead"}
                          </span>
                          <span
                            className="speaker-role"
                            style={item.textColor ? { color: item.textColor, opacity: 0.72 } : undefined}
                          >
                            {item.company || "SIAS Innovation Core"}
                          </span>
                        </CardItem>

                        <CardItem
                          as="div"
                          translateZ={40}
                          className="deck-card-iedc-logo"
                          onClick={(e) => {
                            if (item.url) {
                              e.stopPropagation();
                              window.open(item.url, "_blank", "noopener,noreferrer");
                            }
                          }}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            background: "#0a0c0a",
                            padding: "5px 12px",
                            borderRadius: "999px",
                            border: "1.5px solid #000000",
                            cursor: item.url ? "pointer" : "default",
                          }}
                        >
                          <img
                            src="/assets/images/iedc-logo-new.png"
                            alt="IEDC SIAS"
                            style={{
                              height: "28px",
                              width: "auto",
                              objectFit: "contain",
                              display: "block",
                            }}
                          />
                        </CardItem>
                      </div>
                    </CardBody>
                  </CardContainer>
                </article>
              );
            })}
          </div>
        </div>

        {/* ── Exact Reference Controls: ← [01 / 07] → ── */}
        <div className="deck-carousel-controls">
          <button
            type="button"
            className="deck-circle-btn prev-btn"
            onClick={prevCard}
            aria-label="Previous card"
            suppressHydrationWarning
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
          </button>

          <div className="deck-pill-indicator">
            <span className="pill-active-index">{String(activeIndex + 1).padStart(2, "0")}</span>
            <span className="pill-slash">/</span>
            <span className="pill-total-count">{String(cards.length).padStart(2, "0")}</span>
          </div>

          <button
            type="button"
            className="deck-circle-btn next-btn"
            onClick={nextCard}
            aria-label="Next card"
            suppressHydrationWarning
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
        </div>

      </div>
    </section>
  );
}
