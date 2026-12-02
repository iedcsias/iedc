"use client";

import Link from "next/link";

export default function AboutSection() {
  return (
    <section className="about-sage-section" id="about">
      <div className="container about-sage-container">
        {/* Section Header */}
        <div className="section-head lit about-section-head">
          <h2>About us</h2>
        </div>

        {/* Reference-matched banner card: Lime canvas, massive bold uppercase typography, concise tagline, brutalist button */}
        <div className="about-banner-card" data-reveal>
          <div className="about-banner-left">
            <h2 className="about-banner-title">
              THE LAUNCHPAD<br />
              ABOVE ALL<br />
              VENTURES
            </h2>
          </div>

          <div className="about-banner-right">
            <p className="about-banner-text">
              Innovation &amp; Entrepreneurship Development Centre at Safi Institute of Advanced Study. 
              Run by students, backed by Kerala Startup Mission (KSUM).
            </p>
            <Link href="/leads" className="about-banner-btn">
              MEET THE LEADS
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Wave Transition returning back to dark theme */}
      <div className="events-bottom-wave-divider" aria-hidden="true">
        <svg
          viewBox="0 0 1440 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="events-wave-svg"
        >
          {/* Wave connecting light sage into black canvas */}
          <path
            d="M0,0 L1440,0 L1440,30 C1200,90 950,20 720,70 C460,115 240,40 0,65 Z"
            fill="#e5f8cc"
          />
          {/* Lime highlight border on bottom curve */}
          <path
            d="M0,65 C240,40 460,115 720,70 C950,20 1200,90 1440,30"
            stroke="#9efd38"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </div>
    </section>
  );
}
