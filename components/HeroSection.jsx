
"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { motion } from "framer-motion";
import ANNOUNCEMENTS from "@/data/announcements";
import ShaderButton from "@/components/ShaderButton";
import { CountingNumber } from "@/components/ui/counting-number";
import { fetchSiteContent } from "@/lib/db";

gsap.registerPlugin(ScrollTrigger);

export default function HeroSection() {
  const [loaded, setLoaded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolledPast, setIsScrolledPast] = useState(false);
  const [tickerIdx, setTickerIdx] = useState(0);
  const menuTimeoutRef = useRef(null);
  const heroContainerRef = useRef(null);

  // GSAP ScrollTrigger Text & UI Animation
  useGSAP(
    () => {
      // 1. Initial Page Entrance: 3D Perspective Roll & Unmask
      const introTl = gsap.timeline({ defaults: { ease: "power4.out" } });

      introTl.fromTo(
        ".hero-char-inner",
        {
          yPercent: 120,
          rotateX: -75,
          opacity: 0,
        },
        {
          yPercent: 0,
          rotateX: 0,
          opacity: 1,
          duration: 1.0,
          stagger: 0.02,
          delay: 0.1,
        }
      );

      // 2. Scroll Animation: Kinetic 3D Letter Dispersion Exit (scrubbed timeline)
      const mm = gsap.matchMedia();

      mm.add("(min-width: 561px)", () => {
        const scrollTl = gsap.timeline({
          scrollTrigger: {
            trigger: heroContainerRef.current,
            start: "top top",
            end: "bottom 15%",
            scrub: 0.25,
            invalidateOnRefresh: true,
            onEnter: () => {
              if (introTl.isActive()) introTl.progress(1);
            },
            onLeaveBack: () => {
              gsap.set(".hero-char-inner", { yPercent: 0, rotateX: 0, opacity: 1 });
              gsap.set(".hero-uc-bottom-right", { y: 0, opacity: 1 });
            },
          },
        });

        scrollTl
          .fromTo(
            ".hero-char-inner",
            {
              yPercent: 0,
              opacity: 1,
              rotateX: 0,
            },
            {
              yPercent: -130,
              opacity: 0,
              rotateX: -40,
              force3D: true,
              immediateRender: false,
              stagger: {
                amount: 0.25,
                from: "start",
              },
              ease: "power2.inOut",
            },
            0
          )
          .fromTo(
            ".hero-uc-bottom-right",
            { y: 0, opacity: 1 },
            { y: -24, opacity: 0, duration: 0.75, force3D: true, ease: "power2.inOut" },
            0
          );
      });

      mm.add("(max-width: 560px)", () => {
        const mobileScrollTl = gsap.timeline({
          scrollTrigger: {
            trigger: heroContainerRef.current,
            start: "top top",
            end: "bottom 15%",
            scrub: 0.25,
            invalidateOnRefresh: true,
            onEnter: () => {
              if (introTl.isActive()) introTl.progress(1);
            },
            onLeaveBack: () => {
              gsap.set(".hero-char-inner", { yPercent: 0, rotateX: 0, opacity: 1 });
              gsap.set(".hero-uc-bottom-right", { y: 0, opacity: 1 });
            },
          },
        });

        // Mobile: 1) Completely fade out main heading first
        mobileScrollTl
          .fromTo(
            ".hero-char-inner",
            {
              yPercent: 0,
              opacity: 1,
              rotateX: 0,
            },
            {
              yPercent: -110,
              opacity: 0,
              rotateX: -35,
              duration: 0.45,
              force3D: true,
              immediateRender: false,
              stagger: {
                amount: 0.2,
                from: "start",
              },
              ease: "power2.inOut",
            },
            0
          )
          // Mobile: 2) Then fade out SUBMIT YOUR IDEA & Explore Programmes
          .fromTo(
            ".hero-uc-bottom-right",
            { y: 0, opacity: 1 },
            { y: -16, opacity: 0, duration: 0.35, force3D: true, immediateRender: false, ease: "power2.out" },
            ">"
          );
      });

      // 3. Stats drift on scroll
      gsap.to(".hero-uc-left-stats", {
        scrollTrigger: {
          trigger: heroContainerRef.current,
          start: "top top",
          end: "bottom 30%",
          scrub: 0.5,
        },
        x: -50,
        opacity: 0,
        ease: "power2.out",
      });

      // 4. Mission & KSUM tag drift
      gsap.to(".hero-uc-top-right", {
        scrollTrigger: {
          trigger: heroContainerRef.current,
          start: "top top",
          end: "bottom 30%",
          scrub: 0.5,
        },
        x: 50,
        opacity: 0,
        ease: "power2.out",
      });
    },
    { scope: heroContainerRef }
  );

  const handleMenuEnter = () => {
    // Only trigger hover open on devices with a true pointer (mouse / desktop)
    if (typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      if (menuTimeoutRef.current) clearTimeout(menuTimeoutRef.current);
      setMenuOpen(true);
    }
  };

  const handleMenuLeave = () => {
    if (typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      menuTimeoutRef.current = setTimeout(() => {
        setMenuOpen(false);
      }, 200);
    }
  };

  // Page-in & Scroll detection for travel transition
  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 80);

    const handleScroll = () => {
      // Only transition when scrolling leaves the hero section and reaches the upcoming section (#events)
      const eventsSection = document.getElementById("events");
      if (eventsSection) {
        const rect = eventsSection.getBoundingClientRect();
        // Trigger as the upcoming section reaches within 120px of the viewport top
        setIsScrolledPast(rect.top <= 120);
      } else {
        setIsScrolledPast(window.scrollY > window.innerHeight * 0.85);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      clearTimeout(t);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Cycle news ticker (reads from Admin-managed localStorage with ANNOUNCEMENTS fallback)
  const [activeAnn, setActiveAnn] = useState(() => ANNOUNCEMENTS.filter((a) => a.active));

  useEffect(() => {
    const loadNews = () => {
      try {
        const stored = localStorage.getItem("iedc_hero_news_v1");
        if (stored) {
          const parsed = JSON.parse(stored).filter((n) => n && n.active !== false && n.title);
          setActiveAnn(parsed);
          setTickerIdx(0);
          return;
        }
      } catch {
        // fallback to default
      }
      setActiveAnn(ANNOUNCEMENTS.filter((a) => a.active));
    };

    loadNews();

    let cancelled = false;
    fetchSiteContent("hero_news").then((remote) => {
      if (!cancelled && Array.isArray(remote)) {
        setActiveAnn(remote.filter((n) => n && n.active !== false && n.title));
        setTickerIdx(0);
        try {
          localStorage.setItem("iedc_hero_news_v1", JSON.stringify(remote));
        } catch {}
      }
    });

    window.addEventListener("iedc_news_updated", loadNews);
    return () => {
      cancelled = true;
      window.removeEventListener("iedc_news_updated", loadNews);
    };
  }, []);

  useEffect(() => {
    if (activeAnn.length < 2) return;
    const id = setInterval(() => {
      setTickerIdx((i) => (i + 1) % activeAnn.length);
    }, 4000);
    return () => clearInterval(id);
  }, [activeAnn.length]);

  const currentNews = activeAnn[tickerIdx] ?? activeAnn[0];

  return (
    <section ref={heroContainerRef} className="hero-uc" id="home" aria-label="Hero Section">

      {/* ── Hero Campus Background Image ────────────────────── */}
      <img
        className="hero-uc-bg-img"
        src="/assets/safi-wide.jpg"
        alt="SAFI Campus Background"
        aria-hidden="true"
        fetchPriority="high"
        decoding="async"
      />

      {/* ── Overlays ──────────────────────────────────────────── */}
      <div className="hero-uc-overlay"        aria-hidden="true" />
      <div className="hero-uc-overlay-bottom" aria-hidden="true" />
      <div className="hero-uc-overlay-left"   aria-hidden="true" />

      {/* ═══════════════════════════════════════════════════════
          TOP HEADER — LAYER 1: News ticker strip
      ═══════════════════════════════════════════════════════ */}
      <div className={`uc-news-strip ${loaded ? "uc-visible" : ""}`}>
        {/* Left: rotating news (desktop) + seamless continuous marquee (mobile) */}
        <div className="uc-news-left">
          <span className="uc-news-label">NEWS</span>
          <span className="uc-news-sep" aria-hidden="true">·</span>
          <span className="uc-news-text uc-news-desktop-only" key={tickerIdx}>
            {currentNews?.title ?? "IEDC SIAS 2026–27 Programmes Now Open"}
          </span>
          <span className="uc-news-marquee-wrap uc-news-mobile-only" aria-hidden="true">
            <span className="uc-news-marquee-track">
              <span className="uc-news-marquee-item">
                {(activeAnn.length ? activeAnn.map((a) => a.title).join("   ·   ") : "IEDC SIAS 2026–27 Programmes Now Open") + "   ·   "}
              </span>
              <span className="uc-news-marquee-item">
                {(activeAnn.length ? activeAnn.map((a) => a.title).join("   ·   ") : "IEDC SIAS 2026–27 Programmes Now Open") + "   ·   "}
              </span>
            </span>
          </span>
        </div>

        {/* Right: portal links */}
        <div className="uc-news-right">
          <a
            href="https://startupmission.kerala.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="uc-portal-link"
            id="ksumPortalLink"
          >
            KSUM PORTAL
          </a>
          <span className="uc-portal-divider" aria-hidden="true">|</span>
          <a
            href="https://iedcsias.github.io/"
            target="_blank"
            rel="noopener noreferrer"
            className="uc-portal-link"
            id="oldWebsiteLink"
          >
            IEDC 2025 WEBSITE
          </a>
        </div>
      </div>

      {/* ══ NAV BAR — Logo + Menu left | IEDCSIAS centred ══ */}
      <div className={`uc-nav-bar ${loaded ? "uc-visible" : ""}`}>

        {/* Left: IEDC logo & Menu button */}
        <div className="uc-nav-left">
          <Link href="/" className="uc-logo-link" aria-label="IEDC SIAS Home">
            <img
              src="/assets/images/iedc-logo-new.png"
              alt="IEDC SIAS Logo"
              className="uc-logo-img"
            />
          </Link>

          <div 
            id="heroMenuWrapper" 
            className={`uc-menu-wrapper ${isScrolledPast ? "floating-top-right" : ""}`}
            onMouseEnter={handleMenuEnter}
            onMouseLeave={handleMenuLeave}
          >
            <button
              className={`uc-menu-btn ${menuOpen ? "open" : ""}`}
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation"
              id="heroMenuBtn"
              suppressHydrationWarning
            >
              <span className="uc-menu-dots" aria-hidden="true">••••</span>
              {!isScrolledPast && <span className="uc-menu-label">MENU</span>}
            </button>

            {/* ── Dropdown Menu (Anchored to button) ── */}
            {menuOpen && (
              <nav 
                className={`uc-dropdown-menu ${isScrolledPast ? "dropdown-open-left" : ""}`} 
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  className="uc-dropdown-close"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="2" fill="currentColor"/>
                    <circle cx="12" cy="5" r="2" fill="currentColor"/>
                    <circle cx="12" cy="19" r="2" fill="currentColor"/>
                    <circle cx="5" cy="12" r="2" fill="currentColor"/>
                    <circle cx="19" cy="12" r="2" fill="currentColor"/>
                  </svg>
                  <span className="close-text">CLOSE</span>
                </button>
                <ul className="uc-dropdown-list">
                  {[
                    { label: "HOME",       href: "/" },
                    { label: "MEET LEADS", href: "/leads" },
                    { label: "GALLERY",    href: "#gallery" },
                    { label: "CONTACT",    href: "#contact" },
                  ].map(({ label, href }) => (
                    <li key={label}>
                      <a
                        href={href}
                        className="uc-dropdown-link"
                        onClick={(e) => {
                          if (href === "/") {
                            e.preventDefault();
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }
                          setMenuOpen(false);
                        }}
                      >
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
                <div className="uc-dropdown-footer">
                  <span className="footer-label">CONNECT WITH US:</span>
                  <a href="mailto:iedc@siasindia.org" className="footer-email">iedc@siasindia.org</a>
                </div>
              </nav>
            )}
          </div>
        </div>

        {/* Absolute centre: wordmark */}
        <Link href="/" className="uc-brand-word-center" aria-label="IEDC SIAS Home">
          IEDCSIAS
        </Link>

      </div>

      {/* Old sidebar menu block removed - now integrated in nav as a dropdown */}

      {/* ═══════════════════════════════════════════════════════
          HERO CONTENT
      ═══════════════════════════════════════════════════════ */}

      {/* ── Left Column Stats (Under Logo) ── */}
      <motion.div
        className="hero-uc-left-stats uc-visible"
        initial="hidden"
        animate="visible"
        variants={{
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              staggerChildren: 0.18,
              delayChildren: 0.35,
            },
          },
        }}
      >
        {[
          { target: 30, label: "Events Conducted" },
          { target: 200, label: "Active Members" },
          { target: 40, label: "Workshops Conducted" },
        ].map((item, idx) => (
          <motion.div
            key={idx}
            className="hero-uc-stat-item"
            variants={{
              hidden: { opacity: 0, x: -35, filter: "blur(4px)" },
              visible: {
                opacity: 1,
                x: 0,
                filter: "blur(0px)",
                transition: {
                  duration: 0.75,
                  ease: [0.16, 1, 0.3, 1],
                },
              },
            }}
          >
            <span className="uc-stat-num">
              <CountingNumber target={item.target} duration={1.8} />
              <motion.span
                className="uc-stat-plus"
                initial={{ scale: 0, rotate: -45 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 18,
                  delay: 0.55 + idx * 0.18,
                }}
              >
                +
              </motion.span>
            </span>
            <span className="uc-stat-label">{item.label}</span>
          </motion.div>
        ))}
      </motion.div>

      {/* Top-right: Mission paragraph */}
      <div className={`hero-uc-top-right ${loaded ? "uc-visible" : ""}`}>
        <p className="hero-uc-mission">
          We empower students to build impactful technology ventures.
          Growing fast across Kerala, IEDC SIAS is looking for driven
          innovators who value impact and accountability.
        </p>
        <div className="hero-uc-ksum-tag">
          Kerala Startup Mission (KSUM) Accredited
        </div>
      </div>

      {/* Bottom zone: headline LEFT ← → CTA RIGHT */}
      <div className={`hero-uc-bottom-zone ${loaded ? "uc-visible" : ""}`}>
        <div className="hero-uc-headline-wrap">
          <h1 className="hero-uc-headline">
            <span className="hero-uc-line line-1">
              {"IGNITING IDEAS.".split("").map((char, i) => (
                <span key={i} className="hero-char-mask">
                  <span className="hero-char-inner">
                    {char === " " ? "\u00A0" : char}
                  </span>
                </span>
              ))}
            </span>
            <span className="hero-uc-line line-2">
              {"EMPOWERING".split("").map((char, i) => (
                <span key={i} className="hero-char-mask">
                  <span className="hero-char-inner">{char}</span>
                </span>
              ))}
            </span>
            <span className="hero-uc-line line-3">
              {"ENTREPRENEURS".split("").map((char, i) => (
                <span key={i} className="hero-char-mask">
                  <span className="hero-char-inner hero-uc-line-accent">
                    {char}
                  </span>
                </span>
              ))}
            </span>
          </h1>
        </div>

        <div className="hero-uc-bottom-right">
          <ShaderButton
            text="SUBMIT YOUR IDEA"
            href="#contact"
            id="heroSubmitIdeaBtn"
          />
          <a href="#about" className="btn-uc-secondary" id="heroAboutBtn">
            Explore Programmes
          </a>
        </div>
      </div>

    </section>
  );
}
