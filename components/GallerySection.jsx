"use client";

import { useState, useEffect } from "react";
import ContactSheet from "@/components/ContactSheet";
import { DEFAULT_GALLERY_CONFIG } from "@/data/gallery";
import { fetchSiteContent } from "@/lib/db";

export default function GallerySection() {
  const [config, setConfig] = useState(DEFAULT_GALLERY_CONFIG);

  useEffect(() => {
    const syncConfig = () => {
      try {
        const stored = localStorage.getItem("iedc_gallery_config_v1");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && typeof parsed === "object") {
            setConfig({ ...DEFAULT_GALLERY_CONFIG, ...parsed });
            return;
          }
        }
      } catch {
        // Fallback to default config
      }
      setConfig(DEFAULT_GALLERY_CONFIG);
    };

    syncConfig();

    let cancelled = false;
    fetchSiteContent("gallery_config").then((remote) => {
      if (!cancelled && remote && typeof remote === "object") {
        setConfig({ ...DEFAULT_GALLERY_CONFIG, ...remote });
        try {
          localStorage.setItem("iedc_gallery_config_v1", JSON.stringify(remote));
        } catch {}
      }
    });

    const onStorage = (e) => {
      if (!e || e.key === "iedc_gallery_config_v1") syncConfig();
    };
    window.addEventListener("iedc_gallery_updated", syncConfig);
    window.addEventListener("storage", onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("iedc_gallery_updated", syncConfig);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return (
    <section className="gallery-contact-section" id="gallery">
      {/* ── Contact Sheet Canvas Layer (Photos streaming outward from center & developing) ── */}
      <ContactSheet
        count={24}
        speed={0.00075}
        spiral={0.15}
        rush={1.6}
        blankArea={0.24}
      />

      {/* ── Center Stage Overlay Content ── */}
      <div className="gallery-contact-center">
        <h2 className="gallery-ref-title">{config.title || "IEDC SIAS"}</h2>
        <p className="gallery-ref-subtitle">{config.subtitle || "Moments in real life"}</p>

        <div className="gallery-center-actions">
          <a
            href={config.browseUrl || "https://instagram.com/iedc.sias"}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ref-lime"
          >
            {config.browseLabel || "Browse moments"}
          </a>
        </div>
      </div>
    </section>
  );
}
