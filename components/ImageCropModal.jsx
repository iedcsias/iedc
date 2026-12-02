"use client";

import { useState, useEffect, useRef } from "react";

export default function ImageCropModal({
  src,
  aspectRatio = 4 / 3,
  onCancel,
  onApply,
}) {
  const [imgEl, setImgEl] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const previewCanvasRef = useRef(null);

  const VIEW_W = 360;
  const VIEW_H = Math.round(VIEW_W / aspectRatio);

  useEffect(() => {
    if (!src) return;
    setLoadError(false);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    const img = new Image();
    if (!src.startsWith("data:") && !src.startsWith("/")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => setImgEl(img);
    img.onerror = () => setLoadError(true);
    img.src = src;
  }, [src]);

  // Compute cover base dimensions so zoom=1 fills the 4:3 viewport
  const getDrawMetrics = (img, targetW, targetH, currentZoom, currentOffset) => {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = targetW / targetH;
    let baseW, baseH;
    if (imgRatio > boxRatio) {
      baseH = targetH;
      baseW = baseH * imgRatio;
    } else {
      baseW = targetW;
      baseH = baseW / imgRatio;
    }
    const drawW = baseW * currentZoom;
    const drawH = baseH * currentZoom;
    const maxPanX = Math.max(0, (drawW - targetW) / 2);
    const maxPanY = Math.max(0, (drawH - targetH) / 2);
    const clampedX = Math.max(-maxPanX, Math.min(maxPanX, currentOffset.x * (targetW / VIEW_W)));
    const clampedY = Math.max(-maxPanY, Math.min(maxPanY, currentOffset.y * (targetH / VIEW_H)));
    const dx = (targetW - drawW) / 2 + clampedX;
    const dy = (targetH - drawH) / 2 + clampedY;
    return { dx, dy, drawW, drawH, maxPanX, maxPanY };
  };

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !imgEl) return;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = VIEW_W * dpr;
    canvas.height = VIEW_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    const { dx, dy, drawW, drawH } = getDrawMetrics(imgEl, VIEW_W, VIEW_H, zoom, offset);
    ctx.drawImage(imgEl, dx, dy, drawW, drawH);
  }, [imgEl, zoom, offset, VIEW_W, VIEW_H]);

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active || !imgEl) return;
    const nextX = dragRef.current.origX + (e.clientX - dragRef.current.startX);
    const nextY = dragRef.current.origY + (e.clientY - dragRef.current.startY);
    const { maxPanX, maxPanY } = getDrawMetrics(imgEl, VIEW_W, VIEW_H, zoom, { x: nextX, y: nextY });
    setOffset({
      x: Math.max(-maxPanX, Math.min(maxPanX, nextX)),
      y: Math.max(-maxPanY, Math.min(maxPanY, nextY)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleApply = () => {
    if (!imgEl) return;
    const OUT_W = 800;
    const OUT_H = Math.round(OUT_W / aspectRatio);
    const outCanvas = document.createElement("canvas");
    outCanvas.width = OUT_W;
    outCanvas.height = OUT_H;
    const ctx = outCanvas.getContext("2d");
    const { dx, dy, drawW, drawH } = getDrawMetrics(imgEl, OUT_W, OUT_H, zoom, offset);
    ctx.drawImage(imgEl, dx, dy, drawW, drawH);
    try {
      const dataUrl = outCanvas.toDataURL("image/jpeg", 0.9);
      onApply(dataUrl);
    } catch {
      onApply(src);
    }
  };

  return (
    <div
      className="modal-overlay open"
      style={{ zIndex: 1200 }}
      onClick={onCancel}
    >
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "430px", width: "94%", padding: "1.35rem" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
          <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#ffffff" }}>
            Crop Card Photo (4:3)
          </h3>
          <button
            type="button"
            onClick={onCancel}
            style={{ background: "transparent", border: "none", color: "#9ca3af", cursor: "pointer", fontSize: "1.2rem" }}
            aria-label="Close cropper"
          >
            ✕
          </button>
        </div>

        <p style={{ fontSize: "0.78rem", color: "#9ca3af", margin: "0 0 0.85rem 0" }}>
          Drag to reposition and use the slider to zoom in/out.
        </p>

        {loadError ? (
          <div style={{ padding: "2rem 1rem", textAlign: "center", color: "#f87171", fontSize: "0.85rem", border: "1px dashed rgba(248,113,113,0.4)", borderRadius: "10px" }}>
            Could not load this image for cropping (CORS or invalid URL). Try uploading a local image file.
          </div>
        ) : (
          <>
            <div
              style={{
                position: "relative",
                width: "100%",
                maxWidth: `${VIEW_W}px`,
                aspectRatio: `${aspectRatio}`,
                margin: "0 auto",
                borderRadius: "12px",
                overflow: "hidden",
                border: "2px solid #05f0a1",
                background: "#0b0c10",
                cursor: "grab",
                touchAction: "none",
              }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              <canvas
                ref={previewCanvasRef}
                style={{ width: "100%", height: "100%", display: "block" }}
              />
              {/* Rule-of-thirds overlay */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  pointerEvents: "none",
                  border: "1px solid rgba(255,255,255,0.15)",
                  backgroundImage:
                    "linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)",
                  backgroundSize: "33.333% 33.333%",
                }}
              />
            </div>

            <div style={{ marginTop: "1rem", display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span style={{ fontSize: "0.78rem", color: "#d1d5db", minWidth: "48px" }}>
                Zoom
              </span>
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                style={{ flex: 1, accentColor: "#05f0a1" }}
              />
              <span style={{ fontSize: "0.78rem", color: "#05f0a1", minWidth: "36px", textAlign: "right", fontWeight: 700 }}>
                {zoom.toFixed(1)}x
              </span>
            </div>
          </>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem", marginTop: "1.15rem", paddingTop: "0.85rem", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <button type="button" className="btn-premium btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          {!loadError && (
            <button type="button" className="btn-premium btn-save" onClick={handleApply}>
              Apply Crop
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
