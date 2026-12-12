"use client";

import type { Locale } from "@/domain/types";
import { CheckCircle2, Database, FileSpreadsheet, Lock, Sparkles } from "lucide-react";

interface EtlFlowStageProps {
  readonly locale: Locale;
  readonly activeStage: number; // 0..3 while animating, 4 = steady state
  readonly isProcessing: boolean;
  readonly totalClaims: number;
  readonly badgeLabel: string;
  readonly title: string;
}

/**
 * Awwwards Rasa-Orchestrator + Dribbble Data-Pipeline inspired interactive SVG telemetry stage
 * showing animated data packets moving cleanly from §301 Raw Claims -> DSGVO KVNR Hash -> SGB V KI Triage -> SQL Mart.
 */
export function EtlFlowStage({
  locale,
  activeStage,
  isProcessing,
  totalClaims,
  badgeLabel,
  title,
}: EtlFlowStageProps) {
  const nodes = [
    {
      step: "01",
      icon: FileSpreadsheet,
      labelDe: "§301 / §302 Ingest",
      labelEn: "§301 / §302 Ingest",
      subDe: `${totalClaims} Rohdatensätze`,
      subEn: `${totalClaims} raw records`,
    },
    {
      step: "02",
      icon: Lock,
      labelDe: "DSGVO KVNR-Hash",
      labelEn: "GDPR KVNR Hash",
      subDe: "SHA-256 Pseudonym",
      subEn: "SHA-256 Pseudonym",
    },
    {
      step: "03",
      icon: Sparkles,
      labelDe: "KI & SGB V Triage",
      labelEn: "AI & SGB V Triage",
      subDe: "Duplikat- & Tarifcheck",
      subEn: "Dedupe & Tariff Check",
    },
    {
      step: "04",
      icon: Database,
      labelDe: "SQL Data Mart",
      labelEn: "SQL Data Mart",
      subDe: "PostgreSQL · Audit Ready",
      subEn: "PostgreSQL · Audit Ready",
    },
  ];

  return (
    <div className="sx-dark-stage relative overflow-hidden p-4 sm:p-5 text-white">
      {/* Subtle Ambient Teal-Cyan Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/3 h-44 w-96 rounded-full bg-teal-400/15 blur-3xl"
      />

      <div className="relative flex flex-wrap items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              isProcessing ? "bg-amber-400 animate-ping" : "bg-emerald-400 animate-pulse"
            }`}
          />
          <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-teal-300">
            {title}
          </span>
        </div>
        <span className="rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-0.5 font-mono-tech text-[10px] font-semibold text-teal-200">
          {badgeLabel}
        </span>
      </div>

      {/* Animated SVG Bezier Packet Rail behind the 4 Pipeline Nodes */}
      <div className="relative">
        <svg
          aria-hidden="true"
          viewBox="0 0 900 40"
          className="pointer-events-none hidden lg:block absolute top-1/2 -translate-y-1/2 inset-x-10 h-10 w-[calc(100%-5rem)]"
          fill="none"
        >
          <path
            id="kk-pipe-track"
            d="M 10 20 L 890 20"
            stroke="rgba(45, 212, 191, 0.25)"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <circle r="4" fill="#2dd4bf">
            <animateMotion dur={isProcessing ? "0.9s" : "2.8s"} repeatCount="indefinite">
              <mpath href="#kk-pipe-track" />
            </animateMotion>
          </circle>
          <circle r="3" fill="#38bdf8" opacity="0.8">
            <animateMotion dur={isProcessing ? "0.9s" : "2.8s"} begin="1.4s" repeatCount="indefinite">
              <mpath href="#kk-pipe-track" />
            </animateMotion>
          </circle>
        </svg>

        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {nodes.map((node, idx) => {
            const Icon = node.icon;
            const isActiveNow = isProcessing && activeStage === idx;
            const isCompleted = !isProcessing || activeStage > idx;
            return (
              <div
                key={node.step}
                className={`rounded-2xl border px-3.5 py-3 backdrop-blur-md transition-all duration-200 ${
                  isActiveNow
                    ? "border-teal-300 bg-teal-400/20 shadow-[0_0_24px_-6px_rgba(45,212,191,0.65)]"
                    : isCompleted
                      ? "border-white/15 bg-[#0f213a]/90"
                      : "border-white/10 bg-black/25 opacity-55"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] font-bold text-teal-300">
                    <Icon className="h-3.5 w-3.5" />
                    <span>{node.step}</span>
                  </span>
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${
                      isCompleted ? "text-emerald-400" : "text-slate-600"
                    }`}
                  />
                </div>
                <div className="mt-1.5 font-display text-xs font-bold text-white">
                  {locale === "de" ? node.labelDe : node.labelEn}
                </div>
                <div className="mt-0.5 font-mono-tech text-[10px] text-slate-400">
                  {locale === "de" ? node.subDe : node.subEn}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
