"use client";

import { useEffect, useRef } from "react";
import { formatEur } from "@/domain/gkvEngine";
import type { GkvClaimRecord, Locale } from "@/domain/types";

interface SavingsTrendCanvasProps {
  readonly locale: Locale;
  readonly claims: readonly GkvClaimRecord[];
  readonly totalSavedCents: number;
  readonly totalSavedMinutes: number;
}

/**
 * Executive Canvas Analytics Card rendering cumulative GKV time & cost savings
 * per processed claim alongside clean status breakdown bars.
 */
export function SavingsTrendCanvas({
  locale,
  claims,
  totalSavedCents,
  totalSavedMinutes,
}: SavingsTrendCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(rect.width, 240);
    const h = Math.max(rect.height, 145);

    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Subtle horizontal guide lines
    ctx.strokeStyle = "rgba(15, 23, 42, 0.06)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const y = 14 + ((h - 32) / 3) * i;
      ctx.beginPath();
      ctx.moveTo(8, y);
      ctx.lineTo(w - 8, y);
      ctx.stroke();
    }

    const chronological = [...claims].reverse();
    let accEur = 0;
    const pts = chronological.map((c) => {
      accEur += c.savedCents / 100;
      return { value: accEur, isRejected: c.status === "ABGELEHNT" };
    });

    if (pts.length < 2) return;
    const maxVal = Math.max(20, pts[pts.length - 1]?.value ?? 100);
    const padX = 12;
    const padT = 16;
    const padB = 20;
    const plotW = w - padX * 2;
    const plotH = h - padT - padB;

    const xAt = (idx: number) => padX + (idx / (pts.length - 1)) * plotW;
    const yAt = (v: number) => padT + plotH - (v / maxVal) * plotH;

    // Area gradient under savings curve
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const x = xAt(idx);
      const y = yAt(p.value);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(xAt(pts.length - 1), padT + plotH);
    ctx.lineTo(xAt(0), padT + plotH);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, "rgba(13, 148, 136, 0.22)");
    grad.addColorStop(1, "rgba(13, 148, 136, 0.01)");
    ctx.fillStyle = grad;
    ctx.fill();

    // Smooth Curve Stroke
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const x = xAt(idx);
      const y = yAt(p.value);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#0d9488";
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Marker dots (Amber/Rose highlight when duplicate prevented large overcharge)
    pts.forEach((p, idx) => {
      ctx.beginPath();
      ctx.arc(xAt(idx), yAt(p.value), p.isRejected ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fillStyle = p.isRejected ? "#e11d48" : "#0d9488";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
  }, [claims]);

  return (
    <div className="kk-card p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {locale === "de" ? "KI & AUTOMATION ROI VERLAUF" : "AI & AUTOMATION CUMULATIVE ROI"}
          </div>
          <div className="mt-0.5 flex items-baseline gap-3">
            <span className="font-mono-tech text-xl font-bold text-[#0d9488]">
              {formatEur(totalSavedCents, locale)}
            </span>
            <span className="font-mono-tech text-xs font-medium text-slate-600">
              / {totalSavedMinutes} min {locale === "de" ? "eingespart" : "saved"}
            </span>
          </div>
        </div>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-emerald-700">
          6,5m → 0,4m / {locale === "de" ? "Fall" : "claim"}
        </span>
      </div>

      <div className="h-[150px] w-full rounded-xl border border-slate-100 bg-slate-50/50 p-1">
        <canvas ref={canvasRef} data-testid="savings-canvas" className="h-full w-full block" />
      </div>
    </div>
  );
}
