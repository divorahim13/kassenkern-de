"use client";

import { useState } from "react";
import { formatEur } from "@/domain/gkvEngine";
import type { Cents, Locale, SgbSection } from "@/domain/types";
import { ArrowLeft, MoreHorizontal, Plus, Search, X } from "lucide-react";

interface SegmentShelfProps {
  locale: Locale;
  claimsCount: number;
  autoRatePct: number;
  totalSavedCents: Cents;
  isProcessingEtl: boolean;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  sgbFilter: "ALL" | SgbSection;
  onCycleSgbFilter: () => void;
  onRunEtlBatch: () => void;
  onQuickFilter: (filter: string) => void;
  onJumpToClaims: () => void;
}

export function SegmentShelf({
  locale,
  claimsCount,
  autoRatePct,
  totalSavedCents,
  isProcessingEtl,
  searchQuery,
  onSearchQueryChange,
  sgbFilter,
  onCycleSgbFilter,
  onRunEtlBatch,
  onQuickFilter,
  onJumpToClaims,
}: SegmentShelfProps) {
  const [pinnedExtra, setPinnedExtra] = useState<boolean>(false);

  return (
    <div className="space-y-4">
      {/* Full-Width Sub-header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onSearchQueryChange("");
              onQuickFilter("ALL");
            }}
            className="sx-btn w-8 h-8 rounded-full bg-white/85 border border-white flex items-center justify-center text-[#1c2b36] hover:bg-white cursor-pointer shadow-xs"
            aria-label="Reset filter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <div>
            <h1 className="text-[15px] font-semibold tracking-tight text-[#111b24]">
              {locale === "de" ? "GKV-Fallprüfung & ETL Insights" : "GKV Claims & ETL Insights"}
            </h1>
            <p className="text-[11px] text-[#425766]">
              {locale === "de"
                ? "Echtzeit-Triage nach §301/§302 SGB V"
                : "Real-time claims triage under §301/§302 SGB V"}
            </p>
          </div>
        </div>

        {/* Live Global Search Input */}
        <div className="flex-1 min-w-[220px] max-w-[380px] flex items-center gap-2 rounded-full bg-white/75 border border-white px-4 py-1.5 shadow-xs focus-within:bg-white transition-colors">
          <Search className="w-3.5 h-3.5 text-[#4e6272] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder={
              locale === "de"
                ? "Suchen: Klinik, ICD-10, Pseudonym..."
                : "Search clinic, ICD-10, pseudonym..."
            }
            className="bg-transparent text-[12.5px] text-[#111b24] placeholder:text-[#5b7080] focus:outline-none w-full"
          />
        </div>

        {/* Right Dataset Dark Pill (Interactive SGB Cycle) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCycleSgbFilter}
            className="sx-btn rounded-full bg-[#1c2b36] hover:bg-[#111b24] text-white px-4 py-1.5 text-[12px] font-medium flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
            <span>
              {sgbFilter === "ALL" ? "Demo Data: §301–§302 GKV" : `Dataset: ${sgbFilter}`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSearchQueryChange("");
              onQuickFilter("ALL");
            }}
            aria-label="Clear filters"
            className="sx-btn w-8 h-8 rounded-full bg-white/80 border border-white flex items-center justify-center text-[#304250] hover:bg-white cursor-pointer shadow-xs"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Horizontal Floating-Card Shelf — proportional peeking mini-cards rising proudly with spring hover fan! */}
      <div className="grid grid-cols-1 md:grid-cols-[76px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)] gap-3.5 pt-11 items-stretch">
        {/* Left "+" Batch Trigger Tile */}
        <button
          type="button"
          data-testid="run-etl-batch-btn"
          onClick={onRunEtlBatch}
          disabled={isProcessingEtl}
          title={
            locale === "de"
              ? "Neue §301/§302-Charge via POST /api/etl einspeisen"
              : "Ingest new §301/§302 claim batch via POST /api/etl"
          }
          className="sx-btn group h-[78px] w-full md:w-[76px] rounded-[18px] bg-white/88 hover:bg-white border border-white flex flex-col items-center justify-center gap-1 text-[#111b24] shadow-[0_10px_24px_-10px_rgba(17,27,36,0.14)] cursor-pointer disabled:opacity-60"
        >
          <Plus
            className={`w-4 h-4 transition-transform duration-300 ease-out group-hover:rotate-90 ${
              isProcessingEtl ? "animate-spin" : ""
            }`}
          />
          <span className="text-[10px] font-mono-tech uppercase tracking-wider text-[#4e6272] md:hidden">
            {locale === "de" ? "Charge" : "Ingest"}
          </span>
        </button>

        {/* Tile 1: §301 ETL Overview with crisp high-visibility peeking mini cards + interactive hover fan */}
        <div className="group relative">
          <div className="pointer-events-none absolute -top-9 right-8 flex items-end gap-1 z-0">
            {/* Back-left tilted mini preview card */}
            <div className="w-[78px] h-[54px] rounded-[11px] bg-white border border-slate-200/80 shadow-[0_10px_22px_-8px_rgba(17,27,36,0.22)] -rotate-6 origin-bottom-right p-2 flex flex-col justify-between transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 group-hover:-rotate-12 group-hover:-translate-x-1">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] font-bold text-[#111b24]">
                  {claimsCount} Fälle
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              </div>
              <svg viewBox="0 0 60 16" className="w-full h-4">
                <path
                  d="M 2 13 Q 14 4, 26 9 T 58 3"
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M 2 13 Q 14 4, 26 9 T 58 3 L 58 16 L 2 16 Z"
                  fill="rgba(99, 102, 241, 0.16)"
                />
              </svg>
            </div>

            {/* Back-right tilted mini preview card */}
            <div className="w-[74px] h-[48px] rounded-[11px] bg-white border border-slate-200/80 shadow-[0_10px_22px_-8px_rgba(17,27,36,0.2)] rotate-[7deg] origin-bottom-left p-2 flex flex-col justify-between translate-y-0.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 group-hover:rotate-[13deg] group-hover:translate-x-1">
              <span className="font-mono-tech text-[8.5px] font-semibold text-[#4e6272]">
                SHA-256
              </span>
              <div className="flex items-end gap-1 h-4">
                <span className="flex-1 bg-indigo-300 rounded-t-xs h-1.5" />
                <span className="flex-1 bg-indigo-500 rounded-t-xs h-3" />
                <span className="flex-1 bg-teal-500 rounded-t-xs h-4" />
                <span className="flex-1 bg-sky-400 rounded-t-xs h-2.5" />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onQuickFilter("ALL");
              onJumpToClaims();
            }}
            className="relative z-10 w-full h-[78px] rounded-[18px] bg-[#fafcfe]/96 backdrop-blur-xl border border-white text-left px-4 flex items-center justify-between shadow-[0_12px_28px_-12px_rgba(17,27,36,0.16),inset_0_1px_0_rgba(255,255,255,1)] group-hover:-translate-y-0.5 group-hover:bg-white transition-all duration-200 cursor-pointer"
          >
            <div className="min-w-0 pr-2">
              <div className="text-[13px] font-semibold text-[#111b24] truncate">
                {locale === "de" ? "§301 ETL-Übersicht" : "§301 ETL Overview"}
              </div>
              <div className="text-[11.5px] text-[#4e6272] truncate">
                {locale === "de"
                  ? `Live · ${claimsCount} Datensätze`
                  : `Live · ${claimsCount} records`}
              </div>
            </div>
            <span className="w-7 h-7 rounded-full bg-slate-100/90 group-hover:bg-[#1c2b36] group-hover:text-white flex items-center justify-center text-[#304250] transition-colors shrink-0">
              <MoreHorizontal className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>

        {/* Tile 2: Auto-Freigabe-Quote with crisp high-visibility peeking mini cards + interactive hover fan */}
        <div className="group relative mt-6 md:mt-0">
          <div className="pointer-events-none absolute -top-9 right-8 flex items-end gap-1 z-0">
            {/* Back-left tilted bar chart mini card */}
            <div className="w-[78px] h-[54px] rounded-[11px] bg-white border border-slate-200/80 shadow-[0_10px_22px_-8px_rgba(17,27,36,0.22)] -rotate-5 origin-bottom-right p-2 flex flex-col justify-between transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 group-hover:-rotate-11 group-hover:-translate-x-1">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] font-bold text-[#111b24]">
                  {autoRatePct}% OK
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#e5484d]" />
              </div>
              <div className="flex items-end gap-1 h-4">
                <span className="flex-1 bg-rose-300 rounded-t-xs h-2" />
                <span className="flex-1 bg-[#e5484d] rounded-t-xs h-4" />
                <span className="flex-1 bg-[#1c2b36] rounded-t-xs h-3" />
                <span className="flex-1 bg-rose-400 rounded-t-xs h-2.5" />
              </div>
            </div>

            {/* Back-right tilted SGB V ratio mini card */}
            <div className="w-[74px] h-[48px] rounded-[11px] bg-white border border-slate-200/80 shadow-[0_10px_22px_-8px_rgba(17,27,36,0.2)] rotate-[7deg] origin-bottom-left p-2 flex flex-col justify-between translate-y-0.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 group-hover:rotate-[13deg] group-hover:translate-x-1">
              <span className="font-mono-tech text-[8.5px] text-[#e5484d] font-bold">
                SGB V
              </span>
              <div className="space-y-1">
                <div className="h-2 w-full rounded-full bg-rose-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#e5484d]"
                    style={{ width: `${autoRatePct}%` }}
                  />
                </div>
                <div className="h-1 w-2/3 rounded-full bg-slate-200" />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onQuickFilter("AUTO_FREIGABE");
              onJumpToClaims();
            }}
            className="relative z-10 w-full h-[78px] rounded-[18px] bg-[#fafcfe]/96 backdrop-blur-xl border border-white text-left px-4 flex items-center justify-between shadow-[0_12px_28px_-12px_rgba(17,27,36,0.16),inset_0_1px_0_rgba(255,255,255,1)] group-hover:-translate-y-0.5 group-hover:bg-white transition-all duration-200 cursor-pointer"
          >
            <div className="min-w-0 pr-2">
              <div className="text-[13px] font-semibold text-[#111b24] truncate">
                {locale === "de" ? "Auto-Freigabe-Quote" : "Auto-Triage Rate"}
              </div>
              <div className="text-[11.5px] text-[#4e6272] truncate">
                {locale === "de"
                  ? `Quote · ${autoRatePct}% KI-geprüft`
                  : `Rate · ${autoRatePct}% AI-checked`}
              </div>
            </div>
            <span className="w-7 h-7 rounded-full bg-slate-100/90 group-hover:bg-[#1c2b36] group-hover:text-white flex items-center justify-center text-[#304250] transition-colors shrink-0">
              <MoreHorizontal className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>

        {/* Right Interactive Segment Dropzone Slot */}
        <button
          type="button"
          onClick={() => setPinnedExtra((prev) => !prev)}
          className={`sx-btn w-full h-[78px] rounded-[18px] px-4 flex items-center justify-center text-center transition-all border cursor-pointer ${
            pinnedExtra
              ? "bg-[#fafcfe]/96 border-white shadow-[0_12px_28px_-12px_rgba(17,27,36,0.16)] text-[#111b24]"
              : "bg-white/42 border-dashed border-slate-600/28 text-[#3c505e] hover:bg-white/75"
          }`}
        >
          {pinnedExtra ? (
            <div className="w-full flex items-center justify-between text-left gap-2 sx-animate-in">
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold text-[#111b24] truncate">
                  {locale === "de"
                    ? "Duplikat- & Art.-9-Schutz aktiv"
                    : "Duplicate & GDPR Guard Active"}
                </div>
                <div className="font-mono-tech text-[11px] text-[#0d9488] font-semibold truncate">
                  {formatEur(totalSavedCents, locale)}{" "}
                  {locale === "de" ? "Netto-Ersparnis gesichert" : "net savings secured"}
                </div>
              </div>
              <span className="font-mono-tech text-[10px] rounded-full bg-[#1c2b36] text-white px-2.5 py-1 shrink-0">
                PINNED
              </span>
            </div>
          ) : (
            <span className="text-[12px] font-medium">
              {locale === "de"
                ? "Segment anheften (Klicken für Duplikat-Schutz KPI)"
                : "Pin live KPI segment (Click for Savings & Duplicate Guard)"}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
