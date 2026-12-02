"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ANNOUNCEMENTS from "@/data/announcements";
import { fetchSiteContent } from "@/lib/db";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolledPast, setIsScrolledPast] = useState(false);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [activeAnn, setActiveAnn] = useState(() => ANNOUNCEMENTS.filter((a) => a.active));
  const menuTimeoutRef = useRef(null);
  const pathname = usePathname();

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

    const onStorage = (e) => {
      if (!e || e.key === "iedc_hero_news_v1") loadNews();
    };
    window.addEventListener("iedc_news_updated", loadNews);
    window.addEventListener("storage", onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("iedc_news_updated", loadNews);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolledPast(window.scrollY > 120);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (activeAnn.length < 2) return;
    const id = setInterval(() => {
      setTickerIdx((i) => (i + 1) % activeAnn.length);
    }, 4000);
    return () => clearInterval(id);
  }, [activeAnn.length]);

  const currentNews = activeAnn[tickerIdx] ?? activeAnn[0];
  const marqueeText =
    (activeAnn.length
      ? activeAnn.map((a) => a.title).join("   ·   ")
      : "IEDC SIAS 2026–27 Programmes Now Open") + "   ·   ";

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

  const navLinks = [
    { label: "HOME", href: "/" },
    { label: "MEET LEADS", href: "/leads" },
    { label: "GALLERY", href: "/#gallery" },
    { label: "CONTACT", href: "/#contact" },
  ];

  return (
    <header className="page-home-navbar">
      {/* ══ Top News / Announcement Bar & Quick Links (Seamlessly Transparent) ══ */}
      <div className="home-nav-top-strip">
        <div className="home-nav-top-inner">
          <div className="top-strip-left" style={{ flex: 1, minWidth: 0 }}>
            <span className="strip-badge-news">NEWS</span>
            <span className="strip-dot" aria-hidden="true">·</span>
            <span className="strip-headline uc-news-desktop-only" key={tickerIdx}>
              {currentNews?.title ?? "IEDC SIAS 2026–27 Programmes Now Open"}
            </span>
            <span className="uc-news-marquee-wrap uc-news-mobile-only" aria-hidden="true">
              <span className="uc-news-marquee-track">
                <span className="uc-news-marquee-item">{marqueeText}</span>
                <span className="uc-news-marquee-item">{marqueeText}</span>
              </span>
            </span>
          </div>
          <div className="top-strip-right">
            <a 
              href="https://startupmission.kerala.gov.in/" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="top-strip-link ksum-portal-link"
            >
              KSUM PORTAL
            </a>
            <span className="top-strip-sep">|</span>
            <a 
              href="https://iedcsias.github.io/" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="top-strip-link"
            >
              IEDC 2025 WEBSITE
            </a>
          </div>
        </div>
      </div>

      {/* ══ Main Nav Bar: Logo on left | Centered IEDCSIAS | MENU on right ══ */}
      <div className="home-nav-main-bar">
        {/* Left: IEDC Logo */}
        <div className="home-nav-left-group">
          <Link href="/" className="uc-logo-link" aria-label="IEDC SIAS Home">
            <img
              src="/assets/images/iedc-logo-new.png"
              alt="IEDC SIAS Logo"
              className="uc-logo-img"
            />
          </Link>
        </div>

        {/* Absolute Centered Wordmark matching Home Page */}
        <Link href="/" className="uc-brand-word-center" aria-label="IEDC SIAS Home">
          IEDCSIAS
        </Link>

        {/* Right: Hoverable/Clickable MENU Button */}
        <div className="home-nav-right-group">
          <div
            className={`home-nav-menu-wrapper uc-menu-wrapper ${isScrolledPast ? "floating-top-right" : ""}`}
            onMouseEnter={handleMenuEnter}
            onMouseLeave={handleMenuLeave}
          >
            <button
              className={`uc-menu-btn ${menuOpen ? "open" : ""}`}
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation"
            >
              <span className="uc-menu-dots" aria-hidden="true">••••</span>
              {!isScrolledPast && <span className="uc-menu-label">MENU</span>}
            </button>

            {/* Dropdown Menu (Anchored to right) */}
            {menuOpen && (
              <nav
                className="uc-dropdown-menu dropdown-open-left"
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
                  {navLinks.map(({ label, href }) => (
                    <li key={label}>
                      {href.startsWith("/") && !href.startsWith("/#") ? (
                        <Link
                          href={href}
                          className={`uc-dropdown-link ${pathname === href ? "active" : ""}`}
                          onClick={() => setMenuOpen(false)}
                        >
                          {label}
                        </Link>
                      ) : (
                        <a
                          href={href}
                          className="uc-dropdown-link"
                          onClick={() => setMenuOpen(false)}
                        >
                          {label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>

                <div className="uc-dropdown-footer">
                  <span className="footer-label">CONNECT WITH US:</span>
                  <a href="mailto:iedc@siasindia.org" className="footer-email">
                    iedc@siasindia.org
                  </a>
                </div>
              </nav>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
