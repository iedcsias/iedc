"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import SITE_CONFIG from "@/data/site-config";

gsap.registerPlugin(ScrollTrigger);

export default function Footer() {
  const footerRef = useRef(null);
  const bigWordRef = useRef(null);
  const canvasRef = useRef(null);

  // Epic 3D Perspective Entrance on Scroll (Text rises dramatically from below and snaps into place)
  useGSAP(
    () => {
      if (!bigWordRef.current) return;
      
      const mm = gsap.matchMedia();

      // Desktop: Full dramatic 3D perspective rise
      mm.add("(min-width: 769px)", () => {
        gsap.fromTo(
          bigWordRef.current,
          {
            y: 120,
            rotateX: -60,
            transformOrigin: "50% 100% -80px",
            scale: 0.85,
            opacity: 0,
          },
          {
            y: 0,
            rotateX: 0,
            scale: 1,
            opacity: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: footerRef.current,
              start: "top 85%",
              end: "bottom 95%",
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          }
        );
      });

      // Mobile: Trigger directly on the signature element so the rise-from-bottom transition
      // plays right as "IEDC SIAS" enters view and finishes before the bottom bar
      mm.add("(max-width: 768px)", () => {
        gsap.fromTo(
          bigWordRef.current,
          {
            y: 56,
            rotateX: -40,
            transformOrigin: "50% 100%",
            scale: 0.9,
            opacity: 0,
          },
          {
            y: 0,
            rotateX: 0,
            scale: 1,
            opacity: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: bigWordRef.current,
              start: "top 102%",
              end: "bottom 92%",
              scrub: 0.4,
              invalidateOnRefresh: true,
            },
          }
        );
      });

      // Refresh ScrollTrigger if dynamic content above the footer changes document height
      let refreshTimer;
      const ro =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
              clearTimeout(refreshTimer);
              refreshTimer = setTimeout(() => {
                ScrollTrigger.refresh();
              }, 150);
            })
          : null;
      if (ro && document.body) ro.observe(document.body);

      return () => {
        clearTimeout(refreshTimer);
        if (ro) ro.disconnect();
      };
    },
    { scope: footerRef }
  );

  // Halftone Interactive Physics Dot-Matrix (108.supply magnetic displacement & luminous flare)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animationFrameId;
    let width = 0;
    let height = 0;
    let mouseX = -9999;
    let mouseY = -9999;
    let targetX = -9999;
    let targetY = -9999;
    let isHovered = false;

    // Array of particles that form the letters
    let points = [];
    const step = 6.2; // Density of dots

    const textCanvas = document.createElement("canvas");
    const textCtx = textCanvas.getContext("2d", { willReadFrequently: true });

    const initPoints = () => {
      const parentEl = canvas.parentElement;
      const measuredWidth = Math.floor(canvas.offsetWidth || parentEl?.offsetWidth || window.innerWidth || 1200);
      const measuredHeight = Math.floor(canvas.offsetHeight || parentEl?.offsetHeight || 220);

      // Guard against race conditions where element is 0 width/height initially
      width = Math.max(300, measuredWidth);
      height = Math.max(100, measuredHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);

      textCanvas.width = width;
      textCanvas.height = height;

      textCtx.setTransform(1, 0, 0, 1, 0, 0);
      textCtx.clearRect(0, 0, width, height);
      textCtx.fillStyle = "#ffffff";
      textCtx.textAlign = "center";
      textCtx.textBaseline = "middle";

      // Dynamically measure font so text exactly spans 88% of container width
      let currentFontSize = 140;
      textCtx.font = `900 ${currentFontSize}px "Space Grotesk", Impact, Arial Black, sans-serif`;
      let textMetrics = textCtx.measureText("IEDC SIAS");
      const targetWidth = width * 0.88;
      
      if (textMetrics.width > 0) {
        currentFontSize = Math.floor(currentFontSize * (targetWidth / textMetrics.width));
        // Clamp height
        currentFontSize = Math.min(currentFontSize, Math.floor(height * 0.8));
      }
      
      // Ensure font size is valid positive number
      currentFontSize = Math.max(28, currentFontSize);

      textCtx.font = `900 ${currentFontSize}px "Space Grotesk", Impact, Arial Black, sans-serif`;
      textCtx.fillText("IEDC SIAS", width / 2, height / 2);

      // Synchronize the display canvas font to match the computed text size
      ctx.font = `900 ${currentFontSize}px "Space Grotesk", Impact, Arial Black, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const imgData = textCtx.getImageData(0, 0, width, height).data;
      points = [];

      const isMobileCanvas = width < 600;
      const gridStep = isMobileCanvas ? 2.8 : 5.2; // Crisp high-density dots on mobile & desktop
      const dotRadius = isMobileCanvas ? 0.9 : 1.6;
      const alphaThreshold = isMobileCanvas ? 80 : 35;

      for (let y = 0; y < height; y += gridStep) {
        for (let x = 0; x < width; x += gridStep) {
          const pixelX = Math.floor(x);
          const pixelY = Math.floor(y);
          const idx = (pixelY * width + pixelX) * 4;
          const alpha = imgData[idx + 3];

          // Sample pixels inside letter shapes
          if (alpha > alphaThreshold) {
            points.push({
              baseX: x,
              baseY: y,
              currX: x,
              currY: y,
              radius: dotRadius,
              baseRadius: dotRadius,
              alpha: 0.9,
              baseAlpha: 0.9,
            });
          }
        }
      }
    };

    // Initialize after Space Grotesk font is loaded, and re-initialize on resize
    initPoints();
    if (document.fonts) {
      document.fonts.load('900 100px "Space Grotesk"').then(initPoints).catch(() => {});
      document.fonts.ready.then(initPoints);
    }
    const timer = setTimeout(initPoints, 300);
    const timer2 = setTimeout(initPoints, 1000);
    window.addEventListener("resize", initPoints);

    // ResizeObserver ensures whenever the container resizes or layout shifts, dots recalculate properly
    const ro = new ResizeObserver(() => {
      initPoints();
    });
    if (canvas.parentElement) {
      ro.observe(canvas.parentElement);
    }

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
      isHovered = true;
    };

    const handleMouseLeave = () => {
      isHovered = false;
    };

    const parent = canvas.parentElement;
    parent.addEventListener("mousemove", handleMouseMove);
    parent.addEventListener("mouseleave", handleMouseLeave);

    let tick = 0;

    let isVisible = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible) {
          initPoints();
          if (!animationFrameId) {
            animationFrameId = requestAnimationFrame(render);
          }
        }
      },
      { rootMargin: "200px" }
    );
    if (footerRef.current) {
      io.observe(footerRef.current);
    }

    const render = () => {
      if (!isVisible) {
        animationFrameId = null;
        return;
      }
      ctx.clearRect(0, 0, width, height);
      tick += 0.04;

      if (isHovered) {
        mouseX += (targetX - mouseX) * 0.18;
        mouseY += (targetY - mouseY) * 0.18;
      } else {
        mouseX = -9999;
        mouseY = -9999;
      }

      // 1. Subtle outline stroke of the letters directly from the text canvas
      ctx.save();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.strokeText("IEDC SIAS", width / 2, height / 2);
      ctx.restore();

      const hoverRadius = 160;

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const dx = p.baseX - mouseX;
        const dy = p.baseY - mouseY;
        const dist = Math.hypot(dx, dy);

        let targetPosX = p.baseX;
        let targetPosY = p.baseY;
        let targetR = p.baseRadius;
        let targetA = p.baseAlpha;

        if (isHovered && dist < hoverRadius && dist > 0) {
          // Curvature / Magnetic deflection along contours (Photo 1 & 2 effect)
          const force = (1 - dist / hoverRadius);
          const push = Math.pow(force, 1.8) * 32;
          const angle = Math.atan2(dy, dx);

          // Displace outward with swirling vortex tangent
          targetPosX = p.baseX + Math.cos(angle + 0.3) * push;
          targetPosY = p.baseY + Math.sin(angle + 0.3) * push;

          // Bloom / Flare up in size and brightness
          targetR = p.baseRadius + force * 4.2;
          targetA = 0.4 + force * 0.6;
        }

        // Ambient idle shimmer
        const shimmer = Math.sin(p.baseX * 0.015 + p.baseY * 0.015 + tick) * 0.08;
        targetA = Math.min(1, Math.max(0.18, targetA + shimmer));

        // Spring physics interpolation
        p.currX += (targetPosX - p.currX) * 0.16;
        p.currY += (targetPosY - p.currY) * 0.16;
        p.radius += (targetR - p.radius) * 0.2;
        p.alpha += (targetA - p.alpha) * 0.2;

        ctx.beginPath();
        ctx.arc(p.currX, p.currY, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      io.disconnect();
      clearTimeout(timer);
      clearTimeout(timer2);
      ro.disconnect();
      window.removeEventListener("resize", initPoints);
      parent.removeEventListener("mousemove", handleMouseMove);
      parent.removeEventListener("mouseleave", handleMouseLeave);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <footer ref={footerRef} className="editorial-site-footer">
      <div className="container editorial-footer-container">
        
        {/* ── 4-Column Clean Top Grid (Photo 2 Reference) ── */}
        <div className="editorial-footer-grid">
          
          {/* Col 1: CONTACT INFO */}
          <div className="editorial-footer-col">
            <span className="col-heading-tag">CONTACT INFO</span>
            <div className="col-links-stack">
              <a href={`mailto:${SITE_CONFIG.contact.email}`} className="footer-direct-link">
                {SITE_CONFIG.contact.email}
              </a>
              <Link href="#contact" className="footer-direct-link">
                Submit Your Idea
              </Link>
              <a href={`tel:${SITE_CONFIG.contact.phone.replace(/\s+/g, "")}`} className="footer-muted-sub">
                {SITE_CONFIG.contact.phone}
              </a>
            </div>
          </div>

          {/* Col 2: NAVIGATION */}
          <div className="editorial-footer-col">
            <span className="col-heading-tag">NAVIGATION</span>
            <nav className="col-links-stack" aria-label="Footer Navigation">
              <a href="#about" className="footer-nav-link">ABOUT</a>
              <a href="#events" className="footer-nav-link">EVENTS</a>
              <a href="#programmes" className="footer-nav-link">PROGRAMMES</a>
              <a href="#team" className="footer-nav-link">LEADERSHIP</a>
              <a href="#gallery" className="footer-nav-link">GALLERY</a>
            </nav>
          </div>

          {/* Col 3: CAMPUS / HUB */}
          <div className="editorial-footer-col">
            <span className="col-heading-tag">CAMPUS & ECOSYSTEM</span>
            <div className="col-links-stack">
              <a
                href="https://maps.google.com/?q=Safi+Institute+of+Advanced+Study+Rasia+Nagar+Vazhayoor+East+Kerala+673633"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-nav-link"
              >
                Safi Institute of Advanced Study (SIAS)
              </a>
              <span className="footer-muted-sub">Rasia Nagar, Vazhayoor East, Kerala 673633</span>
              <span className="footer-static-line">Kerala Startup Mission (KSUM)</span>
            </div>
          </div>

          {/* Col 4: RIGHTS & ACADEMIC YEARS */}
          <div className="editorial-footer-col">
            <span className="col-heading-tag">DIRECTORY & PRIVACY</span>
            <div className="col-links-stack">
              <span className="footer-static-line">© {new Date().getFullYear()} IEDC SIAS</span>
              <div className="footer-years-row">
                <Link href="/" className="footer-year-chip active">2026–27</Link>
                <a
                  href="https://iedcsias.github.io/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-year-chip"
                >
                  2025–26
                </a>
              </div>
              <span className="footer-muted-sub">Student-run · Future-obsessed</span>
            </div>
          </div>

        </div>

        {/* ── Giant Bottom Signature with 3D Scroll Reveal + Dot-Matrix Hover (Photos 1, 2 & 3) ── */}
        <div ref={bigWordRef} className="editorial-footer-signature-wrap">
          <canvas ref={canvasRef} className="halftone-matrix-canvas" />
        </div>

        {/* ── Editorial Utility Bottom Bar (Photo 1 Reference) ── */}
        <div className="editorial-bottom-bar">
          <div className="bottom-bar-left">
            <span>© {new Date().getFullYear()}</span>
            <span className="bar-separator">·</span>
            <span>Innovated in Kerala</span>
          </div>

          <div className="bottom-bar-center">
            <a href={SITE_CONFIG.contact.instagram} target="_blank" rel="noopener noreferrer" className="bottom-meta-link">
              Instagram {SITE_CONFIG.contact.instagramHandle}
            </a>
          </div>
        </div>

      </div>
    </footer>
  );
}
