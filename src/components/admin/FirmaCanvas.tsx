'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eraser, PenLine } from 'lucide-react';

interface FirmaCanvasProps {
  /** chiamata alla conferma: immagine PNG della firma, oppure null se la firma viene cancellata */
  onChange: (immagine: string | null) => void;
  disabled?: boolean;
}

/**
 * Firma con il dito, la penna o il mouse.
 * Nel modulo si vede solo l'anteprima: toccandola si apre un foglio a tutto schermo dedicato alla firma,
 * così la pagina sotto non deve scorrere e non si blocca (problema visto su iPhone).
 */
export function FirmaCanvas({ onChange, disabled }: FirmaCanvasProps) {
  const [aperto, setAperto] = useState(false);
  const [anteprima, setAnteprima] = useState<string | null>(null);

  const conferma = (immagine: string) => {
    setAnteprima(immagine);
    onChange(immagine);
    setAperto(false);
  };

  const cancella = () => {
    setAnteprima(null);
    onChange(null);
  };

  return (
    <div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setAperto(true)}
        aria-label="Apri il riquadro per firmare"
        className="relative w-full h-36 rounded-xl border-2 border-dashed border-slate-300 bg-white flex items-center justify-center overflow-hidden"
      >
        {anteprima ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={anteprima} alt="Firma del cliente" className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="flex items-center gap-2 text-sm font-semibold text-slate-500">
            <PenLine className="w-4 h-4" /> Tocca qui per firmare
          </span>
        )}
      </button>
      <div className="no-stampa mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setAperto(true)}
          disabled={disabled}
          className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
        >
          <PenLine className="w-4 h-4" /> {anteprima ? 'Rifai la firma' : 'Firma'}
        </button>
        {anteprima && (
          <button
            type="button"
            onClick={cancella}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <Eraser className="w-4 h-4" /> Cancella
          </button>
        )}
      </div>
      {aperto && typeof document !== 'undefined' && createPortal(<FoglioFirma onConferma={conferma} onAnnulla={() => setAperto(false)} />, document.body)}
    </div>
  );
}

function FoglioFirma({ onConferma, onAnnulla }: { onConferma: (img: string) => void; onAnnulla: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const disegna = useRef(false);
  const [vuoto, setVuoto] = useState(true);

  // blocco lo scorrimento della pagina sotto finché il foglio è aperto
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prima = { h: html.style.overflow, b: body.style.overflow, o: body.style.overscrollBehavior };
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';
    return () => {
      html.style.overflow = prima.h;
      body.style.overflow = prima.b;
      body.style.overscrollBehavior = prima.o;
    };
  }, []);

  // risoluzione del riquadro adattata alla grandezza reale (anche su schermi ad alta densità)
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round((c.clientWidth || 300) * dpr);
    c.height = Math.round((c.clientHeight || 200) * dpr);
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0f172a';
    }
    // iPhone/iPad: senza questo il dito fa scorrere o zoomare la pagina invece di disegnare
    const ferma = (ev: TouchEvent) => ev.preventDefault();
    c.addEventListener('touchstart', ferma, { passive: false });
    c.addEventListener('touchmove', ferma, { passive: false });
    return () => {
      c.removeEventListener('touchstart', ferma);
      c.removeEventListener('touchmove', ferma);
    };
  }, []);

  const punto = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const inizia = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* alcuni browser non lo permettono: si disegna lo stesso */
    }
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    const p = punto(e);
    disegna.current = true;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + 0.01, p.y + 0.01);
    ctx.stroke();
    setVuoto(false);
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
    disegna.current = false;
  };

  const rifai = () => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.restore();
    setVuoto(true);
  };

  const conferma = () => {
    const c = ref.current;
    if (!c || vuoto) return;
    // sfondo bianco, così la firma si vede anche stampata o aperta in altri programmi
    const copia = document.createElement('canvas');
    copia.width = c.width;
    copia.height = c.height;
    const cx = copia.getContext('2d');
    if (!cx) return;
    cx.fillStyle = '#ffffff';
    cx.fillRect(0, 0, copia.width, copia.height);
    cx.drawImage(c, 0, 0);
    onConferma(copia.toDataURL('image/png'));
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-white flex flex-col"
      style={{ overscrollBehavior: 'none', touchAction: 'none' }}
      role="dialog"
      aria-label="Firma del cliente"
    >
      <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3 border-b border-slate-200">
        <div className="font-bold text-slate-900">Firma del cliente</div>
        <div className="text-xs text-slate-500">Firma qui sotto con il dito o con la penna, poi tocca «Conferma».</div>
      </div>
      <div className="flex-1 min-h-0 p-3">
        <div className="relative h-full rounded-xl border-2 border-dashed border-slate-300 bg-white">
          <canvas
            ref={ref}
            onPointerDown={inizia}
            onPointerMove={muovi}
            onPointerUp={finisce}
            onPointerCancel={finisce}
            aria-label="Riquadro della firma"
            className="block w-full h-full rounded-xl"
            style={{ touchAction: 'none' }}
          />
          {vuoto && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-slate-400">
              Firma qui
            </span>
          )}
        </div>
      </div>
      <div className="px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-200 grid grid-cols-3 gap-2">
        <button type="button" onClick={onAnnulla} className="min-h-[48px] rounded-xl border border-slate-200 text-sm font-semibold text-slate-700">
          Annulla
        </button>
        <button
          type="button"
          onClick={rifai}
          disabled={vuoto}
          className="min-h-[48px] rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 disabled:opacity-40"
        >
          Rifai
        </button>
        <button
          type="button"
          onClick={conferma}
          disabled={vuoto}
          className="min-h-[48px] rounded-xl bg-indigo-600 text-white text-sm font-bold disabled:opacity-40"
        >
          Conferma
        </button>
      </div>
    </div>
  );
}
