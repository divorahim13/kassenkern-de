"use client";

import Image from "next/image";
import { useState } from "react";
import type { Locale } from "@/domain/types";
import {
  Activity,
  Bell,
  ChevronDown,
  ChevronRight,
  Database,
  ExternalLink,
  Gauge,
  Home,
  LayoutGrid,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";

export type WorkspaceTab = "overview" | "sql" | "benchmark";

interface SynthexSidebarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  locale: Locale;
  claimsCount: number;
  autoRatePct: number;
  activeSegmentFilter: string;
  onSelectSegmentFilter: (segment: string) => void;
  onRunGuardQuickCheck: () => void;
  onJumpToClaims: () => void;
}

export function SynthexSidebar({
  activeTab,
  onSelectTab,
  locale,
  claimsCount,
  autoRatePct,
  activeSegmentFilter,
  onSelectSegmentFilter,
  onRunGuardQuickCheck,
  onJumpToClaims,
}: SynthexSidebarProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [dimOpen, setDimOpen] = useState(true);
  const [metricsOpen, setMetricsOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const dimItems = [
    { id: "ALL", label: locale === "de" ? "Alle §301–§302" : "Overview", count: null },
    { id: "INSIGHTS", label: "GKV Insights", count: 2 },
    { id: "PRUEFFALL", label: locale === "de" ? "Prüf-Fälle" : "Review Cases", count: null },
    { id: "ABGELEHNT", label: locale === "de" ? "Duplikat-Stopps" : "Duplicate Stops", count: null },
  ].filter((item) => item.label.toLowerCase().includes(searchTerm.toLowerCase()));

  const metricItems = [
    { id: "COST", label: locale === "de" ? "Ersparnis / Fall" : "Savings / Claim", badge: "15+" },
    { id: "AUTO", label: locale === "de" ? "Auto-Freigabe" : "Auto-Triage Rate", badge: `${autoRatePct}%` },
    { id: "LATENCY", label: locale === "de" ? "ETL Durchlaufzeit" : "ETL Processing Time", badge: null },
    { id: "KVNR", label: locale === "de" ? "KVNR Pseudonyme" : "Pseudonym KVNR", badge: String(claimsCount) },
  ].filter((item) => item.label.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <aside className="w-full lg:w-[272px] shrink-0 flex flex-col justify-between gap-4 border-b lg:border-b-0 lg:border-r border-white/70 bg-white/45 backdrop-blur-xl px-4 py-3.5 lg:py-5 lg:sticky lg:top-[49px] lg:h-[calc(100vh-49px)] lg:overflow-y-auto">
      {/* Compact Mobile Drawer Header */}
      <div className="flex lg:hidden items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-[12px] bg-white/75 border border-white px-3 py-1.5 text-[12px] font-medium text-[#111b24] flex items-center gap-2 shadow-2xs"
        >
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${mobileMenuOpen ? "rotate-180" : ""}`}
          />
          <span>{locale === "de" ? "GKV-Dimensionen & KPIs" : "Dimensions & Metrics"}</span>
        </button>
        <Image
          src="/assets/executive-avatar.jpg"
          alt="Divo Tarjono Engineer Avatar"
          width={30}
          height={30}
          className="w-7.5 h-7.5 rounded-full object-cover border border-white shadow-xs"
        />
      </div>

      <div className={`${mobileMenuOpen ? "space-y-4" : "hidden lg:block lg:space-y-4"}`}>
        {/* Search Row */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#5c7080] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={locale === "de" ? "Navigation filtern..." : "Filter workspace..."}
              className="w-full rounded-[12px] bg-white/65 border border-white/90 pl-8 pr-3 py-1.5 text-[12.5px] text-[#111b24] placeholder:text-[#667a8a] focus:outline-none focus:bg-white/95"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              onSelectSegmentFilter("ALL");
            }}
            title={locale === "de" ? "Filter zurücksetzen" : "Reset filters"}
            className="w-8 h-8 rounded-[10px] bg-white/70 border border-white flex items-center justify-center text-[#3c505e] hover:bg-white transition cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Two Quick Workspace Tiles (Cockpit + SQL Data Mart) */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onSelectTab("overview")}
            className={`sx-btn rounded-[14px] px-3 py-3 flex flex-col items-center justify-center gap-1.5 border cursor-pointer ${
              activeTab === "overview"
                ? "bg-white/95 border-white shadow-sm text-[#111b24]"
                : "bg-white/45 border-white/75 text-[#465a69] hover:bg-white/80"
            }`}
          >
            <Home className="w-4 h-4" />
            <span className="text-[12px] font-medium">
              {locale === "de" ? "Cockpit" : "Home"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("sql")}
            className={`sx-btn rounded-[14px] px-3 py-3 flex flex-col items-center justify-center gap-1.5 border cursor-pointer ${
              activeTab === "sql"
                ? "bg-white/95 border-white shadow-sm text-[#111b24]"
                : "bg-white/45 border-white/75 text-[#465a69] hover:bg-white/80"
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span className="text-[12px] font-medium">SQL Data Mart</span>
          </button>
        </div>

        {/* Dimensions Tree with Nano Banana 3D Database Asset */}
        <div className="pt-1">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setDimOpen((prev) => !prev)}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-[10px] bg-white/85 border border-white p-0.5 flex items-center justify-center shadow-xs overflow-hidden">
                <Image
                  src="/assets/icon-3d-dimensions.jpg"
                  alt="3D GKV Database Dimensions"
                  width={32}
                  height={32}
                  className="w-full h-full object-cover rounded-[8px] mix-blend-multiply"
                />
              </div>
              <span className="text-[13px] font-semibold text-[#1c2b36]">
                {locale === "de" ? "GKV-Dimensionen" : "Dimensions"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDimOpen((prev) => !prev)}
              aria-label="Toggle dimensions"
              className="text-[#4e6272] hover:text-[#111b24] p-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {dimOpen && (
            <div className="mt-2.5 ml-3.5 pl-3 border-l border-slate-900/14 space-y-1">
              <div className="flex items-center gap-1.5 py-1 text-[12px] font-medium text-[#304250]">
                <ChevronDown className="w-3 h-3 text-[#607382]" />
                <span>{locale === "de" ? "SGB V §301 / §302" : "SGB V Claims"}</span>
              </div>
              <div className="pl-2.5 space-y-0.5">
                {dimItems.map((item) => {
                  const selected = activeSegmentFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab("overview");
                        onSelectSegmentFilter(item.id);
                      }}
                      className={`w-full flex items-center justify-between rounded-[9px] px-2.5 py-1.5 text-[12px] transition cursor-pointer ${
                        selected
                          ? "bg-white/85 text-[#111b24] font-semibold shadow-2xs"
                          : "text-[#4a5e6d] hover:text-[#111b24] hover:bg-white/55"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            selected ? "bg-[#111b24]" : "bg-transparent"
                          }`}
                        />
                        {item.label}
                      </span>
                      {item.count !== null && (
                        <span className="font-mono-tech text-[10px] font-semibold bg-[#1c2b36] text-white rounded-full px-1.5 py-0.5 leading-none">
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onJumpToClaims}
                className="flex items-center gap-1.5 pt-1 text-[12px] text-[#4a5e6d] hover:text-[#111b24] cursor-pointer"
              >
                <ChevronRight className="w-3 h-3 text-[#607382]" />
                <span>{locale === "de" ? "Falltabelle öffnen" : "Open Claims Table"}</span>
              </button>
            </div>
          )}
        </div>

        {/* Metrics Tree with Nano Banana 3D Analytics Ring Asset */}
        <div className="pt-1">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMetricsOpen((prev) => !prev)}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-[10px] bg-white/85 border border-white p-0.5 flex items-center justify-center shadow-xs overflow-hidden">
                <Image
                  src="/assets/icon-3d-metrics.jpg"
                  alt="3D GKV Metrics Dial"
                  width={32}
                  height={32}
                  className="w-full h-full object-cover rounded-[8px] mix-blend-multiply"
                />
              </div>
              <span className="text-[13px] font-semibold text-[#1c2b36]">
                {locale === "de" ? "KPI-Metriken" : "Metrics"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMetricsOpen((prev) => !prev)}
              aria-label="Toggle metrics"
              className="text-[#4e6272] hover:text-[#111b24] p-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {metricsOpen && (
            <div className="mt-2 ml-3.5 pl-3 border-l border-slate-900/14 space-y-1">
              {metricItems.map((metric) => (
                <button
                  key={metric.id}
                  type="button"
                  onClick={() => {
                    if (metric.id === "LATENCY") {
                      onSelectTab("benchmark");
                    } else if (metric.id === "KVNR") {
                      onSelectTab("sql");
                    } else {
                      onSelectTab("overview");
                      onJumpToClaims();
                    }
                  }}
                  className="w-full flex items-center justify-between rounded-[9px] px-2 py-1.5 text-[12px] text-[#4a5e6d] hover:text-[#111b24] hover:bg-white/60 transition cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <ChevronDown className="w-3 h-3 text-[#607382] shrink-0" />
                    <span className="truncate">{metric.label}</span>
                  </span>
                  {metric.badge && (
                    <span className="font-mono-tech text-[10px] font-semibold bg-[#1c2b36] text-white rounded-full px-1.5 py-0.5 leading-none shrink-0">
                      {metric.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Utility Dock + SQL Guard CTA + Avatar */}
      <div
        className={`${
          mobileMenuOpen
            ? "pt-3 border-t border-white/70 space-y-3"
            : "hidden lg:block pt-3 border-t border-white/70 space-y-3"
        }`}
      >
        {statusNotice && (
          <div className="rounded-[10px] bg-white/90 border border-white px-2.5 py-1.5 text-[11px] text-[#1c2b36] shadow-xs">
            {statusNotice}
          </div>
        )}

        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => {
              onSelectTab("overview");
              onJumpToClaims();
            }}
            title="ETL & Falltabelle"
            className="h-8 rounded-[10px] bg-white/65 border border-white flex items-center justify-center text-[#304250] hover:bg-white transition cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("sql")}
            title="SQL Data Mart"
            className="h-8 rounded-[10px] bg-white/65 border border-white flex items-center justify-center text-[#304250] hover:bg-white transition cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("benchmark")}
            title="Lasttests & OpenAPI"
            className="h-8 rounded-[10px] bg-white/65 border border-white flex items-center justify-center text-[#304250] hover:bg-white transition cursor-pointer"
          >
            <Gauge className="w-3.5 h-3.5" />
          </button>
          <a
            href="https://www.devdivo.my.id"
            target="_blank"
            rel="noopener noreferrer"
            title="devdivo.my.id"
            className="h-8 rounded-[10px] bg-white/65 border border-white flex items-center justify-center text-[#304250] hover:bg-white transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onRunGuardQuickCheck}
            className="sx-btn flex-1 rounded-full bg-[#1c2b36] hover:bg-[#111b24] text-white px-3.5 py-2 text-[11.5px] font-medium flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-teal-300" />
            <span>{locale === "de" ? "SQL Guard Test" : "Test SQL Guard"}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setStatusNotice((prev) =>
                prev
                  ? null
                  : locale === "de"
                    ? "DSGVO Art. 9 · Alle KVNR pseudonymisiert."
                    : "GDPR Art. 9 · All KVNR values pseudonymized.",
              )
            }
            aria-label="Compliance notifications"
            className="w-8 h-8 rounded-full bg-white/75 border border-white flex items-center justify-center text-[#3c505e] hover:bg-white shrink-0 cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
          </button>

          <Image
            src="/assets/executive-avatar.jpg"
            alt="Divo Tarjono Engineer Avatar"
            width={32}
            height={32}
            className="w-8 h-8 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
          />
        </div>
      </div>
    </aside>
  );
}
