"use client";

import { useRef, useState, useEffect } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

function StackCard({ children, className, index, total, progress, isMobile }) {
  const targetScale = 1 - (total - 1 - index) * 0.045;
  const startRange = index / total;
  const scale = useTransform(progress, [startRange, 1], [1, targetScale]);

  return (
    <motion.div
      className={className}
      data-reveal
      style={{
        "--i": index,
        ...(isMobile ? { scale, top: `calc(86px + ${index * 18}px)` } : {}),
      }}
    >
      {children}
    </motion.div>
  );
}

export default function SupportSection() {
  const gridRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 1080);
    check();
    window.addEventListener("resize", check, { passive: true });
    return () => window.removeEventListener("resize", check);
  }, []);

  const { scrollYProgress } = useScroll({
    target: gridRef,
    offset: ["start start", "end end"],
  });

  return (
    <section className="section support-trio-section" id="support">
      <div className="container">
        <div className="section-head lit">
          <h2>How we support you</h2>
        </div>
        <p className="section-sub in" data-reveal>
          Turning creative ideas into working ventures with mentoring, resources, and institutional support.
        </p>

        <div ref={gridRef} className="support-trio-grid">
          {/* CARD 1: Lime Accent Card — "OBJECTIVE" */}
          <StackCard
            className="support-card-ref card-lime in"
            index={0}
            total={3}
            progress={scrollYProgress}
            isMobile={isMobile}
          >
            {/* Top pill/dot label */}
            <div className="card-top-pill">
              <span className="pill-dot"></span>
              <span className="pill-label">Foundational Pillars</span>
            </div>

            {/* Middle body: paragraph + dot grid graphic */}
            <div className="card-mid-body">
              <p className="card-desc-text">
                Fostering an entrepreneurial culture and building an inclusive platform that turns rough student concepts into viable, high-potential ventures.
              </p>
              <div className="card-dot-matrix matrix-dark" aria-hidden="true">
                {Array.from({ length: 16 }).map((_, i) => (
                  <span key={i} className="dot-circle" />
                ))}
              </div>
            </div>

            {/* Divider rule */}
            <div className="card-rule" />

            {/* Large Bold Headline */}
            <div className="card-title-wrap">
              <h3 className="card-bold-title">
                OBJECTIVE-<br />
                DRIVEN<br />
                VENTURES
              </h3>
            </div>

            {/* Footer tags */}
            <div className="card-footer-tags">
              <span>Bootcamps</span>
              <span className="slash">/</span>
              <span>Prototyping</span>
              <span className="slash">/</span>
              <span>Workshops</span>
              <span className="slash">/</span>
              <span>Investor Linkages</span>
            </div>
          </StackCard>

          {/* CARD 2: Crisp White Card — "VISION" */}
          <StackCard
            className="support-card-ref card-white in"
            index={1}
            total={3}
            progress={scrollYProgress}
            isMobile={isMobile}
          >
            {/* Top pill/dot label */}
            <div className="card-top-pill">
              <span className="pill-dot dot-lime"></span>
              <span className="pill-label">Future Roadmap</span>
            </div>

            {/* Large Bold Headline */}
            <div className="card-title-wrap">
              <h3 className="card-bold-title">
                FUTURE-READY<br />
                INNOVATION<br />
                LAUNCHPAD
              </h3>
            </div>

            {/* Description */}
            <p className="card-desc-text">
              Becoming Kerala’s premier collegiate innovation launchpad—empowering a generation of accountable problem solvers who build sustainable, tech-enabled ventures straight out of SIAS.
            </p>

            {/* Horizontal Line-Separated Feature List */}
            <ul className="card-rule-list">
              <li>Problem Solvers First</li>
              <li>Sustainable Tech Incubation</li>
              <li>Vazhayoor Innovation Hub</li>
              <li>Statewide Impact &amp; Growth</li>
            </ul>

            {/* Footer tags */}
            <div className="card-footer-tags">
              <span>Student Led</span>
              <span className="slash">/</span>
              <span>Long-Term Impact</span>
              <span className="slash">/</span>
              <span>Venture Growth</span>
            </div>
          </StackCard>

          {/* CARD 3: Obsidian Dark Card with Vertical Typography — "HOW WE SUPPORT" */}
          <StackCard
            className="support-card-ref card-dark in"
            index={2}
            total={3}
            progress={scrollYProgress}
            isMobile={isMobile}
          >
            <div className="card-dark-left">
              {/* Top pill/dot label */}
              <div className="card-top-pill">
                <span className="pill-dot dot-white"></span>
                <span className="pill-label">Direct Ecosystem Support</span>
              </div>

              {/* Dot matrix */}
              <div className="card-dot-matrix matrix-light" aria-hidden="true">
                {Array.from({ length: 16 }).map((_, i) => (
                  <span key={i} className="dot-circle" />
                ))}
              </div>

              {/* Description */}
              <p className="card-desc-text">
                Direct access to KSUM seed grants up to ₹10L, makerspace prototyping gear, IP &amp; patent guidance, and exclusive startup incubation facilities.
              </p>

              {/* Footer tags */}
              <div className="card-footer-tags">
                <span>KSUM Grants</span>
                <span className="slash">/</span>
                <span>IP &amp; Patents</span>
                <span className="slash">/</span>
                <span>Makerspace</span>
              </div>
            </div>

            {/* Giant Vertical Typography along the right edge */}
            <div className="card-dark-vertical-text" aria-hidden="true">
              <span>SUPPORT</span>
            </div>
          </StackCard>
        </div>
      </div>
    </section>
  );
}
