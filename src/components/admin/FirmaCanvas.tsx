'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Eraser } from 'lucide-react';

interface FirmaCanvasProps {
  /** chiamata a ogni tratto: immagine PNG della firma, oppure null se il riquadro è vuoto */
  onChange: (immagine: string | null) => void;
  disabled?: boolean;
}

/** Riquadro per firmare con il dito, la penna o il mouse (tablet, telefono, computer). */
export function FirmaCanvas({ onChange, disabled }: FirmaCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const disegna = useRef(false);
  const [vuoto, setVuoto] = useState(true);

  // il riquadro ha una risoluzione propria: la adatto alla larghezza reale (anche su schermi ad alta densità)
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const larghezza = c.clientWidth || 300;
    const altezza = c.clientHeight || 140;
    c.width = Math.round(larghezza * dpr);
    c.height = Math.round(altezza * dpr);
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0f172a';
    }
  }, []);

  const punto = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const inizia = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    const p = punto(e);
    disegna.current = true;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + 0.01, p.y + 0.01); // anche un solo tocco lascia un segno
    ctx.stroke();
  };

  const muovi = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!disegna.current) return;
    e.preventDefault();
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    const p = punto(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const finisce = () => {
    if (!disegna.current) return;
    disegna.current = false;
    const c = ref.current;
    if (!c) return;
    setVuoto(false);
    // sfondo bianco, così la firma si vede anche stampata o aperta in altri programmi
    const copia = document.createElement('canvas');
    copia.width = c.width;
    copia.height = c.height;
    const cx = copia.getContext('2d');
    if (!cx) return;
    cx.fillStyle = '#ffffff';
    cx.fillRect(0, 0, copia.width, copia.height);
    cx.drawImage(c, 0, 0);
    onChange(copia.toDataURL('image/png'));
  };

  const cancella = () => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.restore();
    setVuoto(true);
    onChange(null);
  };

  return (
    <div>
      <div className="relative rounded-xl border-2 border-dashed border-slate-300 bg-white">
        <canvas
          ref={ref}
          onPointerDown={inizia}
          onPointerMove={muovi}
          onPointerUp={finisce}
          onPointerCancel={finisce}
          onPointerLeave={finisce}
          aria-label="Riquadro della firma del cliente"
          className="block w-full h-36 touch-none rounded-xl"
          style={{ touchAction: 'none' }}
        />
        {vuoto && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-slate-400">
            Firma qui con il dito o con la penna
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={cancella}
        disabled={vuoto}
        className="mt-2 min-h-[44px] px-4 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1.5"
      >
        <Eraser className="w-4 h-4" /> Cancella e rifai
      </button>
    </div>
  );
}
