"use client";

import { useEffect, useRef, useState, type ReactNode, type PointerEvent } from "react";

/**
 * WhatsApp-style bottom sheet — lightweight edition.
 * - Only the grabber + backdrop start a drag (content touches, e.g. drawing
 *   on the whiteboard, never move the sheet or scroll the page).
 * - Motion is transform-only (GPU composited), so opening feels smooth
 *   even on low-end phones. No layout thrash, no backdrop-filter.
 * - Body scroll is locked while open, so the page behind never drifts.
 */
export default function Sheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const [mounted, setMounted] = useState(open);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ y: number; time: number } | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setDrag(0);
      setDragging(false);
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = prev; };
    }
    const timer = setTimeout(() => setMounted(false), 200);
    return () => clearTimeout(timer);
  }, [open]);

  if (!mounted) return null;

  function down(e: PointerEvent) {
    // Only the grabber area starts a drag; everything else is content.
    const target = e.target as HTMLElement;
    if (!target.closest("[data-sheet-drag]")) return;
    start.current = { y: e.clientY, time: Date.now() };
    sheetRef.current?.setPointerCapture?.(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!start.current) return;
    const distance = Math.max(0, e.clientY - start.current.y);
    if (distance > 4 && !dragging) setDragging(true);
    if (dragging || distance > 4) setDrag(distance);
  }
  function up() {
    if (!start.current) return;
    const speed = drag / Math.max(1, Date.now() - start.current.time);
    start.current = null;
    setDragging(false);
    if (drag > 80 || (drag > 28 && speed > 0.45)) { setDrag(0); onClose(); }
    else setDrag(0);
  }

  return (
    <div className={`sheet-backdrop ${open ? "" : "closing"}`} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={sheetRef}
        className="sheet" role="dialog" aria-modal="true" aria-label={label}
        style={dragging && drag ? { transform: `translate3d(0, ${drag}px, 0)`, transition: "none" } : undefined}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      >
        <div className="sheet-grabber" data-sheet-drag />
        {children}
      </div>
    </div>
  );
}
