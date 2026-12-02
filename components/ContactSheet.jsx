"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import SITE_DATA from "@/data/content-2026-27";
import DEFAULT_GALLERY_PHOTOS from "@/data/gallery";
import { fetchSiteContent } from "@/lib/db";

/**
 * ContactSheet: High-Performance Canvas & Animation Stream
 * Photos continuously emerge from the center, scale up in 3D perspective,
 * develop from dark monochrome to rich full color like darkroom prints,
 * and accelerate outward to the perimeter.
 */
export default function ContactSheet({
  count = 24,
  speed = 0.0018,
  spiral = 0.8,
  rush = 2.4,
  blankArea = 0.18,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const requestRef = useRef(null);

  const fallbackList =
    SITE_DATA.gallery && SITE_DATA.gallery.length > 5
      ? SITE_DATA.gallery
      : DEFAULT_GALLERY_PHOTOS;
  const [imagesList, setImagesList] = useState(fallbackList);

  useEffect(() => {
    const syncGallery = () => {
      try {
        const stored = localStorage.getItem("iedc_gallery_photos_v1");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            const visible = parsed.filter((item) => item && item.active !== false && item.src);
            if (visible.length > 0) {
              setImagesList(visible);
              return;
            }
          }
        }
      } catch {
        // Fallback to default gallery photos
      }
      setImagesList(fallbackList);
    };

    syncGallery();

    let cancelled = false;
    fetchSiteContent("gallery_photos").then((remote) => {
      if (!cancelled && Array.isArray(remote)) {
        const visible = remote.filter((item) => item && item.active !== false && item.src);
        if (visible.length > 0) setImagesList(visible);
        try {
          localStorage.setItem("iedc_gallery_photos_v1", JSON.stringify(remote));
        } catch {}
      }
    });

    const onStorage = (e) => {
      if (!e || e.key === "iedc_gallery_photos_v1") syncGallery();
    };
    window.addEventListener("iedc_gallery_updated", syncGallery);
    window.addEventListener("storage", onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("iedc_gallery_updated", syncGallery);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isVisible = false;
    let animationFrameId = null;

    // Load HTMLImageElements
    const loadedImages = [];
    imagesList.forEach((item) => {
      const img = new Image();
      img.src = item.src;
      loadedImages.push(img);
    });

    // Particle pool definition (never show duplicate photos simultaneously)
    const particles = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5)); // ~137.5 deg for organic spiral dispersal
    const effectiveCount = Math.min(count, loadedImages.length);

    // Shuffle indices so initial visible prints are unique and varied
    const shuffledIndices = loadedImages.map((_, idx) => idx);
    for (let i = shuffledIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledIndices[i], shuffledIndices[j]] = [shuffledIndices[j], shuffledIndices[i]];
    }

    for (let i = 0; i < effectiveCount; i++) {
      particles.push({
        progress: i / effectiveCount, // distributed along the depth timeline from 0 (center) to 1 (screen edges)
        angle: i * goldenAngle + (Math.random() - 0.5) * 0.4,
        imgIdx: shuffledIndices[i],
        aspectRatio: 1.0, // standard portrait / photo print
        roll: (Math.random() - 0.5) * 0.18, // subtle tilt angle
        drift: (Math.random() - 0.5) * 0.2,
      });
    }

    const pickUnusedImgIdx = (currentParticle) => {
      if (loadedImages.length <= 1) return 0;
      const usedByOthers = new Set();
      for (let k = 0; k < particles.length; k++) {
        if (particles[k] !== currentParticle) {
          usedByOthers.add(particles[k].imgIdx);
        }
      }
      const available = [];
      for (let idx = 0; idx < loadedImages.length; idx++) {
        if (!usedByOthers.has(idx)) available.push(idx);
      }
      if (available.length > 0) {
        return available[Math.floor(Math.random() * available.length)];
      }
      return currentParticle.imgIdx;
    };

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { alpha: true });

    let width = 0;
    let height = 0;
    let cx = 0;
    let cy = 0;
    let maxDist = 0;

    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = container.clientWidth;
      height = container.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = width / 2;
      cy = height / 2;
      maxDist = Math.hypot(cx, cy) * 1.05;
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    // Interactive mouse / wheel / scroll nudge
    let scrollSpeedMult = 1.0;
    let targetSpeedMult = 1.0;

    const handleWheel = (e) => {
      targetSpeedMult += e.deltaY * 0.002;
      targetSpeedMult = Math.max(-2.5, Math.min(3.5, targetSpeedMult));
    };

    window.addEventListener("wheel", handleWheel, { passive: true });

    let lastTime = performance.now();

    const render = (now) => {
      if (!isVisible) {
        requestRef.current = null;
        return;
      }
      // Delta time normalized to standard 60fps frame rate for silky smooth motion across 60Hz, 120Hz, and 144Hz displays
      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeScale = delta * 60;

      // Buttery smooth lerp for scroll interaction
      scrollSpeedMult += (targetSpeedMult - scrollSpeedMult) * 0.05 * timeScale;
      targetSpeedMult += (1.0 - targetSpeedMult) * 0.02 * timeScale;

      ctx.clearRect(0, 0, width, height);

      // Sort particles by progress so closer (larger) prints render on top
      particles.sort((a, b) => a.progress - b.progress);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const isMobileWidth = width < 600;
        const mobileSpeedBoost = isMobileWidth ? 1.45 : 1.0;

        // Advance progress smoothly with delta time compensation
        p.progress += speed * mobileSpeedBoost * scrollSpeedMult * (1 + Math.pow(p.progress, rush)) * timeScale;

        // Loop back when reaching outside screen boundary
        if (p.progress > 1) {
          p.progress = 0.005;
          p.angle += Math.PI * 0.618;
          p.imgIdx = pickUnusedImgIdx(p);
        } else if (p.progress < 0) {
          p.progress = 0.995;
          p.imgIdx = pickUnusedImgIdx(p);
        }

        // Apply non-linear depth acceleration (rush)
        // t goes from 0 (born at blankArea radius) to 1 (outer screen edge)
        const effectiveT = Math.pow(p.progress, 1.85);

        // Distance from center
        const radius = (blankArea * Math.min(cx, cy)) + effectiveT * maxDist;

        // Spiral curved trajectory
        const currentAngle = p.angle + effectiveT * spiral;

        const posX = cx + Math.cos(currentAngle) * radius;
        const posY = cy + Math.sin(currentAngle) * radius;

        const img = loadedImages[p.imgIdx];

        // Card size: preserve each photo's natural aspect ratio without stretching or cropping
        const baseWidth = isMobileWidth
          ? Math.min(width * 0.28, 125)
          : Math.min(width * 0.16, 175);
        const minScale = isMobileWidth ? 0.52 : 0.35;
        const baseSize = baseWidth * (minScale + effectiveT * 1.35);

        let cardW = baseSize;
        let cardH = baseSize * 1.15;
        if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
          const naturalRatio = img.naturalWidth / img.naturalHeight;
          cardW = baseSize * Math.sqrt(naturalRatio);
          cardH = baseSize / Math.sqrt(naturalRatio);
          const maxDim = baseSize * 1.85;
          if (cardW > maxDim) {
            const k = maxDim / cardW;
            cardW *= k;
            cardH *= k;
          } else if (cardH > maxDim) {
            const k = maxDim / cardH;
            cardW *= k;
            cardH *= k;
          }
        }

        // Box dimensions of center text zone so NO photos overlap or spawn inside text
        const halfTextW = isMobileWidth
          ? Math.min(width * 0.38, 165)
          : Math.min(width * 0.23, 220);
        const halfTextH = isMobileWidth ? 105 : 90;

        // Check if card position falls inside the center text area or its margins
        if (
          Math.abs(posX - cx) < (halfTextW + cardW * 0.45) &&
          Math.abs(posY - cy) < (halfTextH + cardH * 0.45)
        ) {
          continue; // Do not render inside or over the center text area
        }

        // Darkroom development effect:
        // As it streams outward from center, opacity rises and image develops
        const opacity = Math.min(1, Math.max(0, (p.progress - 0.04) * 4.5));

        // Edge fade out as it reaches screen bounds
        const edgeFade = p.progress > 0.88 ? Math.max(0, (1 - p.progress) / 0.12) : 1;
        const finalAlpha = opacity * edgeFade;

        if (finalAlpha <= 0.01) continue;

        ctx.save();
        ctx.globalAlpha = finalAlpha;
        ctx.translate(posX, posY);

        // Rounded print frame clipping
        const cornerR = Math.max(6, 14 * effectiveT);
        ctx.beginPath();
        ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, cornerR);
        ctx.closePath();
        ctx.clip();

        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, -cardW / 2, -cardH / 2, cardW, cardH);
          // Fast darkroom fade-in overlay instead of expensive ctx.filter
          const darkOverlay = Math.max(0, 0.45 - effectiveT * 0.75);
          if (darkOverlay > 0.02) {
            ctx.fillStyle = `rgba(0, 0, 0, ${darkOverlay})`;
            ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
          }
        } else {
          ctx.fillStyle = "#1c1d22";
          ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
        }

        ctx.restore();
      }

      requestRef.current = requestAnimationFrame(render);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !requestRef.current) {
          lastTime = performance.now();
          requestRef.current = requestAnimationFrame(render);
        }
      },
      { rootMargin: "250px" }
    );
    io.observe(container);

    return () => {
      io.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("wheel", handleWheel);
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
      }
    };
  }, [count, speed, spiral, rush, blankArea, imagesList]);

  return (
    <div ref={containerRef} className="contact-sheet-canvas-wrap">
      <canvas ref={canvasRef} className="contact-sheet-canvas" />
    </div>
  );
}
