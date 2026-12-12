"use client";

import { useMemo, useState } from "react";
import { EtlFlowStage } from "@/components/EtlFlowStage";
import { SegmentShelf } from "@/components/SegmentShelf";
import {
  HatchedEngagementChart,
  SemiGaugeRing,
  StemLollipopChart,
} from "@/components/SynthexCharts";
import { SynthexSidebar, type WorkspaceTab } from "@/components/SynthexSidebar";
import {
  INITIAL_CLAIMS,
  RAW_SAMPLE_INGEST_BATCH,
  buildGkvReportCsv,
  formatEur,
  processGkvClaimEtl,
  runSafeGkvSql,
  simulateLoadBenchmark,
  summarizeClaimsSavings,
} from "@/domain/gkvEngine";
import type {
  ClaimStatus,
  GkvClaimRecord,
  LoadTestOutcome,
  Locale,
  SgbSection,
  SqlQueryOutput,
} from "@/domain/types";
import { KASSEN_DICTIONARIES } from "@/i18n/dictionaries";
import {
  Activity,
  CheckCircle2,
  Database,
  Download,
  Gauge,
  LayoutGrid,
  Play,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";

const SQL_PRESETS = [
  "SELECT fall_id, sgb, betrag_eur, ki_risiko, status FROM gkv_faelle;",
  "SELECT * FROM gkv_faelle WHERE status = 'PRUEFFALL';",
  "SELECT pseudo_kvnr, dsgvo_art9_konform FROM gkv_versicherte_pseudonym;",
  "SELECT kpi, wert, einheit FROM gkv_kostenersparnis;",
];

export default function KassenKernPage() {
  const [locale, setLocale] = useState<Locale>("de");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");
  const [claims, setClaims] = useState<GkvClaimRecord[]>([...INITIAL_CLAIMS]);
  const [selectedClaimId, setSelectedClaimId] = useState<string>(INITIAL_CLAIMS[2]!.id);
  const [statusFilter, setStatusFilter] = useState<ClaimStatus | "ALL">("ALL");
  const [sgbFilter, setSgbFilter] = useState<"ALL" | SgbSection>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [etlStage, setEtlStage] = useState<number>(4);
  const [isProcessingEtl, setIsProcessingEtl] = useState<boolean>(false);

  const [sqlText, setSqlText] = useState<string>(SQL_PRESETS[0]!);
  const [sqlOutput, setSqlOutput] = useState<SqlQueryOutput>(() =>
    runSafeGkvSql(SQL_PRESETS[0]!, INITIAL_CLAIMS),
  );

  const [selectedBatch, setSelectedBatch] = useState<1000 | 5000 | 10000>(5000);
  const [loadOutcome, setLoadOutcome] = useState<LoadTestOutcome>(() =>
    simulateLoadBenchmark(5000),
  );

  const dict = KASSEN_DICTIONARIES[locale];
  const summary = useMemo(() => summarizeClaimsSavings(claims), [claims]);
  const filteredClaims = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return claims.filter((c) => {
      const statusOk = statusFilter === "ALL" || c.status === statusFilter;
      const sgbOk = sgbFilter === "ALL" || c.sgbSection === sgbFilter;
      const queryOk =
        !q ||
        c.providerName.toLowerCase().includes(q) ||
        c.icd10Code.toLowerCase().includes(q) ||
        c.pseudoKvnr.toLowerCase().includes(q) ||
        c.sgbSection.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q);
      return statusOk && sgbOk && queryOk;
    });
  }, [claims, statusFilter, sgbFilter, searchQuery]);
  const activeClaim = claims.find((c) => c.id === selectedClaimId) ?? claims[0]!;

  const handleRunEtlBatch = async () => {
    if (isProcessingEtl) return;
    setIsProcessingEtl(true);
    setEtlStage(0);

    const existingKeys = claims.map(
      (c) => `${c.pseudoKvnr}::${c.sgbSection}::${c.amountCents}`,
    );

    const apiPromise = fetch("/api/etl", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        existingKeys,
        currentCount: claims.length,
      }),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as {
          ok: boolean;
          addedClaims?: GkvClaimRecord[];
        };
      })
      .catch(() => null);

    [0, 1, 2, 3].forEach((step) => {
      window.setTimeout(() => {
        setEtlStage(step + 1);
      }, step * 160);
    });

    const [serverRes] = await Promise.all([
      apiPromise,
      new Promise<void>((resolve) => window.setTimeout(resolve, 720)),
    ]);

    setClaims((prev) => {
      if (serverRes?.ok && serverRes.addedClaims && serverRes.addedClaims.length > 0) {
        return [...serverRes.addedClaims, ...prev];
      }
      const seenKeys = new Set(
        prev.map((c) => `${c.pseudoKvnr}::${c.sgbSection}::${c.amountCents}`),
      );
      const batchNum = prev.length + 1;
      const added = RAW_SAMPLE_INGEST_BATCH.map((raw, idx) =>
        processGkvClaimEtl(raw, `GKV-2026-9${batchNum + idx}`, seenKeys),
      );
      return [...added, ...prev];
    });
    setIsProcessingEtl(false);
  };

  const handleUpdateClaimStatus = async (claimId: string, nextStatus: ClaimStatus) => {
    let serverReasons: { ruleReasonDe: string; ruleReasonEn: string } | null = null;
    try {
      const res = await fetch("/api/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claimId, nextStatus }),
      });
      if (res.ok) {
        const payload = (await res.json()) as {
          ok: boolean;
          ruleReasonDe: string;
          ruleReasonEn: string;
        };
        if (payload.ok) {
          serverReasons = {
            ruleReasonDe: payload.ruleReasonDe,
            ruleReasonEn: payload.ruleReasonEn,
          };
        }
      }
    } catch {
      // Deterministic client fallback
    }

    setClaims((prev) =>
      prev.map((c) =>
        c.id === claimId
          ? {
              ...c,
              status: nextStatus,
              ruleReasonDe:
                serverReasons?.ruleReasonDe ??
                (nextStatus === "AUTO_FREIGABE"
                  ? "Manuell durch Sachbearbeiter nach SGB V freigegeben"
                  : "Durch Prüfer zur vertieften Sachbearbeitung vorgemerkt"),
              ruleReasonEn:
                serverReasons?.ruleReasonEn ??
                (nextStatus === "AUTO_FREIGABE"
                  ? "Manually approved under SGB V compliance review"
                  : "Flagged by reviewer for detailed inspection"),
            }
          : c,
      ),
    );
  };

  const handleRunSql = async (overrideSql?: string) => {
    const query = overrideSql ?? sqlText;
    if (overrideSql) setSqlText(overrideSql);
    try {
      const res = await fetch("/api/sql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql: query, claims }),
      });
      if (res.ok) {
        const data = (await res.json()) as SqlQueryOutput;
        setSqlOutput(data);
        return;
      }
    } catch {
      // Deterministic client-side fallback
    }
    setSqlOutput(runSafeGkvSql(query, claims));
  };

  const handleRunLoadTest = async (batchSize: 1000 | 5000 | 10000) => {
    setSelectedBatch(batchSize);
    try {
      const res = await fetch("/api/loadtest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchSize }),
      });
      if (res.ok) {
        setLoadOutcome((await res.json()) as LoadTestOutcome);
        return;
      }
    } catch {
      // Local deterministic fallback
    }
    setLoadOutcome(simulateLoadBenchmark(batchSize));
  };

  const exportCsv = () => {
    const csv = buildGkvReportCsv(claims);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kassenkern-gkv-pruefbericht.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSidebarFilter = (segment: string) => {
    if (segment === "ALL" || segment === "INSIGHTS") {
      setStatusFilter("ALL");
    } else if (segment === "PRUEFFALL" || segment === "ABGELEHNT") {
      setStatusFilter(segment);
    }
  };

  const handleCycleSgbFilter = () => {
    const order: Array<"ALL" | SgbSection> = [
      "ALL",
      "§301 Klinik",
      "§302 Heilmittel",
      "§300 Arznei",
    ];
    const nextIdx = (order.indexOf(sgbFilter) + 1) % order.length;
    setSgbFilter(order[nextIdx] ?? "ALL");
  };

  const handleJumpToClaims = () => {
    setActiveTab("overview");
    window.setTimeout(() => {
      document.getElementById("claims-section")?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  return (
    <div className="sx-workspace-shell min-h-screen w-full flex flex-col">
      {/* Full-Bleed Sticky Top Workspace Bar */}
      <header className="sx-topbar-chrome sticky top-0 z-30 w-full px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-white">
          <div className="flex items-center gap-4 sm:gap-7">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-6 rounded-[7px] bg-[#e5484d] flex items-center justify-center font-display text-[11px] font-bold text-white shadow-sm">
                KK
              </span>
              <span className="text-[13px] font-medium tracking-tight text-white">
                KassenKern DE
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-5 text-[12px] text-white/75">
              <button
                type="button"
                onClick={() => setActiveTab("overview")}
                className={`transition hover:text-white ${
                  activeTab === "overview" ? "text-white font-medium" : ""
                }`}
              >
                {locale === "de" ? "Cockpit" : "Project"}
              </button>
              <button
                type="button"
                data-testid="tab-sql"
                onClick={() => setActiveTab("sql")}
                className={`transition hover:text-white ${
                  activeTab === "sql" ? "text-white font-medium" : ""
                }`}
              >
                SQL Data Mart
              </button>
              <button
                type="button"
                data-testid="tab-benchmark"
                onClick={() => setActiveTab("benchmark")}
                className={`transition hover:text-white ${
                  activeTab === "benchmark" ? "text-white font-medium" : ""
                }`}
              >
                {locale === "de" ? "Lasttests & API" : "Load & API"}
              </button>
              <a
                href="https://www.devdivo.my.id"
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-white"
              >
                devdivo.my.id ↗
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRunEtlBatch}
              disabled={isProcessingEtl}
              className="rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-3 py-1 text-[11.5px] font-medium text-white flex items-center gap-1.5 transition cursor-pointer"
            >
              <span>{locale === "de" ? "Refresh" : "Refresh"}</span>
              <RefreshCw className={`w-3 h-3 ${isProcessingEtl ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              onClick={exportCsv}
              title={dict.hero.exportCsvBtn}
              className="w-7 h-7 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center rounded-full border border-white/25 bg-black/15 p-0.5 font-mono-tech text-[10.5px]">
              {(["de", "en"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLocale(lang)}
                  className={`rounded-full px-2 py-0.5 uppercase transition cursor-pointer ${
                    locale === lang ? "bg-white text-[#111b24] font-semibold" : "text-white/75"
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Mobile Quick Tabs */}
        <div className="flex md:hidden items-center gap-1.5 px-4 pt-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
              activeTab === "overview" ? "bg-[#1c2b36] text-white" : "bg-white/60 text-[#304250]"
            }`}
          >
            Cockpit
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("sql")}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
              activeTab === "sql" ? "bg-[#1c2b36] text-white" : "bg-white/60 text-[#304250]"
            }`}
          >
            SQL Data Mart
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("benchmark")}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
              activeTab === "benchmark" ? "bg-[#1c2b36] text-white" : "bg-white/60 text-[#304250]"
            }`}
          >
            {locale === "de" ? "Lasttests & API" : "Load & API"}
          </button>
        </div>

        {/* Workspace Split Body: Full-Height Frosted Sidebar + Edge-to-Edge Main Canvas */}
        <div className="flex-1 flex flex-col lg:flex-row w-full">
          <SynthexSidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            locale={locale}
            claimsCount={summary.totalCount}
            autoRatePct={summary.automationRatePct}
            activeSegmentFilter={statusFilter === "ALL" ? "INSIGHTS" : statusFilter}
            onSelectSegmentFilter={handleSidebarFilter}
            onRunGuardQuickCheck={() => {
              setActiveTab("sql");
              void handleRunSql("DROP TABLE gkv_faelle;");
            }}
            onJumpToClaims={handleJumpToClaims}
          />

          <main className="flex-1 min-w-0 px-4 sm:px-7 lg:px-9 py-5 sm:py-6 pb-24 space-y-6">
            {activeTab === "overview" && (
              <div className="sx-animate-in space-y-6">
                {/* Top Segment Shelf with Stacked Floating Previews & "+" Batch Button */}
                <SegmentShelf
                  locale={locale}
                  claimsCount={summary.totalCount}
                  autoRatePct={summary.automationRatePct}
                  totalSavedCents={summary.totalSavedCents}
                  isProcessingEtl={isProcessingEtl}
                  searchQuery={searchQuery}
                  onSearchQueryChange={setSearchQuery}
                  sgbFilter={sgbFilter}
                  onCycleSgbFilter={handleCycleSgbFilter}
                  onRunEtlBatch={handleRunEtlBatch}
                  onQuickFilter={(filter) =>
                    setStatusFilter(filter as ClaimStatus | "ALL")
                  }
                  onJumpToClaims={handleJumpToClaims}
                />

                {/* Centerpiece Hero Card: Massive Tabular KPI + Hatched Wave Chart */}
                <section className="sx-bento p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-medium text-[#111b24]">
                        {locale === "de"
                          ? "GKV-Abrechnung & Fallprüfung (§301/§302)"
                          : "GKV Claims Adjudication & Throughput"}
                      </h2>
                      <p className="text-[11.5px] text-[#6b7f8e]">
                        {locale === "de"
                          ? "Letzte 7 Tage · DSGVO Art. 9 KVNR-Pseudonymisierung aktiv"
                          : "Last 7 days · GDPR Art. 9 KVNR pseudonymization active"}
                      </p>
                    </div>

                    {/* Pill Filter Strip matching Synthex Header */}
                    <div className="flex flex-wrap items-center gap-2">
                      {(["ALL", "§301 Klinik", "§302 Heilmittel", "§300 Arznei"] as const).map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setSgbFilter(sec)}
                          className={`rounded-full px-3 py-1 text-[11px] font-medium transition cursor-pointer ${
                            sgbFilter === sec
                              ? "bg-[#1c2b36] text-white shadow-xs"
                              : "bg-white/65 border border-white/85 text-[#4e6272] hover:bg-white"
                          }`}
                        >
                          {sec === "ALL" ? (locale === "de" ? "Alle §301–§302" : "All SGB V") : sec.split(" ")[0]}
                        </button>
                      ))}
                      {(["ALL", "PRUEFFALL", "ABGELEHNT"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={`rounded-full px-3 py-1 text-[11px] font-medium transition cursor-pointer ${
                            statusFilter === st && st !== "ALL"
                              ? "bg-[#e5484d] text-white shadow-xs"
                              : "bg-white/65 border border-white/85 text-[#4e6272] hover:bg-white"
                          }`}
                        >
                          {st === "ALL"
                            ? locale === "de"
                              ? "Prüfstatus"
                              : "Status"
                            : st}
                        </button>
                      ))}
                      <span className="w-7 h-7 rounded-full bg-white/75 border border-white flex items-center justify-center text-[#4e6272]">
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
                    {/* Left Massive KPI Numeral + 2x2 Sub-Metrics */}
                    <div className="xl:col-span-4 space-y-5">
                      <div>
                        <div className="text-[11.5px] text-[#6b7f8e]">
                          {locale === "de"
                            ? "Gesicherte Kostenersparnis / Woche"
                            : "Total Net Savings / Week"}
                        </div>
                        <div className="mt-1 flex items-baseline gap-2.5">
                          <span className="font-display text-[36px] sm:text-[42px] font-light tracking-tight text-[#111b24] tabular-nums leading-none">
                            {formatEur(summary.totalSavedCents, locale)}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-x-5 gap-y-3.5 pt-1">
                        <div>
                          <div className="text-[11px] text-[#6b7f8e]">
                            {dict.kpi.claimsProcessed}
                          </div>
                          <div
                            data-testid="kpi-claim-count"
                            className="font-mono-tech text-[19px] font-normal text-[#111b24] mt-0.5"
                          >
                            {summary.totalCount}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#6b7f8e]">
                            {dict.kpi.autoRate}
                          </div>
                          <div className="font-mono-tech text-[19px] font-normal text-[#111b24] mt-0.5">
                            {summary.automationRatePct}%
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#6b7f8e]">
                            {dict.kpi.timeSaved}
                          </div>
                          <div className="font-mono-tech text-[19px] font-normal text-[#111b24] mt-0.5">
                            {summary.totalSavedMinutes} min
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#6b7f8e]">
                            {locale === "de" ? "Duplikate blockiert" : "Duplicates Blocked"}
                          </div>
                          <div className="font-mono-tech text-[19px] font-normal text-[#e5484d] mt-0.5">
                            {summary.rejectedCount}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Diagonal-Hatch Area Chart */}
                    <div className="xl:col-span-8">
                      <HatchedEngagementChart claims={claims} locale={locale} />
                    </div>
                  </div>
                </section>

                {/* Bottom 2-Column Bento Cards matching RonDesignLab Synthex */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <section className="sx-bento p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-[14px] font-medium text-[#111b24]">
                          {locale === "de" ? "Prüflauf & Ersparnis" : "Adjudication & ROI Ring"}
                        </h3>
                        <p className="text-[11px] text-[#6b7f8e]">
                          {locale === "de" ? "Aktuelle §301-Charge" : "Current batch split"}
                        </p>
                      </div>
                      <span className="rounded-full bg-white/75 border border-white px-2.5 py-0.5 font-mono-tech text-[10px] text-[#455a69]">
                        Art. 9 DSGVO
                      </span>
                    </div>

                    <SemiGaugeRing
                      savedCents={summary.totalSavedCents}
                      autoRatePct={summary.automationRatePct}
                      locale={locale}
                    />
                  </section>

                  <section className="sx-bento p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-[14px] font-medium text-[#111b24]">
                          {locale === "de" ? "ETL-Durchsatz pro Minute" : "ETL Throughput / Min"}
                        </h3>
                        <p className="text-[11px] text-[#6b7f8e]">
                          {locale === "de" ? "6,5m → 0,4m pro GKV-Fall" : "6.5m → 0.4m per case"}
                        </p>
                      </div>
                      <span className="rounded-full bg-white/75 border border-white px-2.5 py-0.5 font-mono-tech text-[10px] text-[#0d9488]">
                        SGB V Live
                      </span>
                    </div>

                    <StemLollipopChart
                      claimsCount={summary.totalCount}
                      savedMinutes={summary.totalSavedMinutes}
                      locale={locale}
                    />
                  </section>
                </div>

                {/* ETL Telemetry Stage */}
                <EtlFlowStage
                  locale={locale}
                  activeStage={etlStage}
                  isProcessing={isProcessingEtl}
                  totalClaims={claims.length}
                  badgeLabel={dict.etl.badge}
                  title={dict.etl.title}
                />

                {/* Claims Table + Live Case Adjudication Inspector */}
                <div id="claims-section" className="grid grid-cols-1 xl:grid-cols-12 gap-5 scroll-mt-16">
                  <section className="xl:col-span-8 sx-bento overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/6 px-5 py-3.5">
                      <span className="text-[13px] font-medium text-[#111b24]">
                        {dict.claims.title}
                      </span>
                      <span className="font-mono-tech text-[11px] text-[#607382]">
                        {filteredClaims.length} / {claims.length}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table data-testid="claims-table" className="w-full text-left text-xs">
                        <thead className="border-b border-slate-900/6 bg-white/40 font-mono-tech text-[10px] uppercase tracking-wider text-[#6b7f8e]">
                          <tr>
                            <th className="px-4 py-2.5">Fall-ID</th>
                            <th className="px-4 py-2.5">Leistungserbringer</th>
                            <th className="px-4 py-2.5">Pseudonym KVNR</th>
                            <th className="px-4 py-2.5 text-right">Betrag</th>
                            <th className="px-4 py-2.5 text-center">KI-Risiko</th>
                            <th className="px-4 py-2.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900/6">
                          {filteredClaims.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-4 py-8 text-center text-xs text-[#4e6272]">
                                <div>
                                  {locale === "de"
                                    ? "Keine §301/§302-Fälle für diese Filterauswahl gefunden."
                                    : "No claims match the active filters."}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSearchQuery("");
                                    setStatusFilter("ALL");
                                    setSgbFilter("ALL");
                                  }}
                                  className="mt-2.5 rounded-full bg-[#1c2b36] px-3.5 py-1 text-[11px] font-medium text-white hover:bg-[#0d9488] cursor-pointer"
                                >
                                  {locale === "de" ? "Filter zurücksetzen" : "Reset filters"}
                                </button>
                              </td>
                            </tr>
                          ) : (
                            filteredClaims.map((claim) => {
                            const isSelected = claim.id === activeClaim.id;
                            const badgeClass =
                              claim.status === "AUTO_FREIGABE"
                                ? "bg-teal-50/90 text-[#0d9488] border-teal-200/70"
                                : claim.status === "ABGELEHNT"
                                  ? "bg-rose-50/90 text-[#e5484d] border-rose-200/70"
                                  : "bg-amber-50/90 text-amber-800 border-amber-200/70";
                            return (
                              <tr
                                key={claim.id}
                                onClick={() => setSelectedClaimId(claim.id)}
                                className={`cursor-pointer transition-colors ${
                                  isSelected ? "bg-white/75" : "hover:bg-white/45"
                                }`}
                              >
                                <td className="px-4 py-3 font-mono-tech font-semibold text-[#111b24] whitespace-nowrap">
                                  {claim.id}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="font-medium text-[#111b24]">
                                    {claim.providerName}
                                  </div>
                                  <div className="font-mono-tech text-[10px] text-[#6b7f8e]">
                                    {claim.sgbSection} · ICD {claim.icd10Code}
                                  </div>
                                </td>
                                <td className="px-4 py-3 font-mono-tech text-[11px] text-[#536776] whitespace-nowrap">
                                  {claim.pseudoKvnr}
                                </td>
                                <td className="px-4 py-3 text-right font-mono-tech font-semibold text-[#111b24] whitespace-nowrap">
                                  {formatEur(claim.amountCents, locale)}
                                </td>
                                <td className="px-4 py-3 text-center font-mono-tech font-bold">
                                  <span
                                    className={
                                      claim.anomalyScore >= 75
                                        ? "text-[#e5484d]"
                                        : claim.anomalyScore >= 40
                                          ? "text-amber-600"
                                          : "text-[#0d9488]"
                                    }
                                  >
                                    {claim.anomalyScore}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span
                                    className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold ${badgeClass}`}
                                  >
                                    {claim.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  {/* Selected Case Adjudication Inspector */}
                  <section className="xl:col-span-4 sx-bento p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-900/6 pb-3">
                      <span className="text-[13px] font-medium text-[#111b24]">
                        {dict.claims.inspectorTitle}
                      </span>
                      <span className="font-mono-tech text-xs font-semibold text-[#0d9488]">
                        {activeClaim.id}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="font-medium text-[#111b24]">{activeClaim.providerName}</div>
                      <div className="font-mono-tech text-[11px] text-[#607382]">
                        {activeClaim.pseudoKvnr} ({activeClaim.maskedSourceHint}) ·{" "}
                        {activeClaim.processingMs} ms
                      </div>
                      <div className="rounded-[14px] border border-white bg-white/75 p-3.5 text-xs text-[#304250] leading-relaxed">
                        {locale === "de" ? activeClaim.ruleReasonDe : activeClaim.ruleReasonEn}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        data-testid="approve-claim-btn"
                        onClick={() => handleUpdateClaimStatus(activeClaim.id, "AUTO_FREIGABE")}
                        className="sx-btn flex items-center justify-center gap-1.5 rounded-[12px] bg-[#1c2b36] hover:bg-[#0d9488] py-2.5 text-xs font-medium text-white cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{dict.claims.approveBtn}</span>
                      </button>
                      <button
                        type="button"
                        data-testid="flag-claim-btn"
                        onClick={() => handleUpdateClaimStatus(activeClaim.id, "PRUEFFALL")}
                        className="sx-btn flex items-center justify-center gap-1.5 rounded-[12px] border border-rose-200 bg-rose-50/90 hover:bg-[#e5484d] py-2.5 text-xs font-medium text-[#e5484d] hover:text-white cursor-pointer"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        <span>{dict.claims.flagBtn}</span>
                      </button>
                    </div>
                  </section>
                </div>
              </div>
            )}

            {activeTab === "sql" && (
              <section className="sx-bento sx-animate-in p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/6 pb-3">
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4 text-[#0d9488]" />
                    <h2 className="text-[14px] font-medium text-[#111b24]">{dict.sql.title}</h2>
                  </div>
                  <span className="rounded-full border border-teal-200 bg-teal-50/80 px-3 py-0.5 font-mono-tech text-[10px] font-semibold text-[#0d9488]">
                    POST /api/sql · READ-ONLY SANDBOX
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {SQL_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => void handleRunSql(preset)}
                      className={`rounded-[10px] border px-3 py-1.5 font-mono-tech text-[11px] cursor-pointer transition-colors ${
                        sqlText === preset
                          ? "border-[#1c2b36] bg-[#1c2b36] text-white"
                          : "border-white/90 bg-white/65 text-[#495c6b] hover:bg-white"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <textarea
                  data-testid="gkv-sql-input"
                  rows={3}
                  value={sqlText}
                  onChange={(e) => setSqlText(e.target.value)}
                  className="w-full rounded-[14px] border border-slate-900/10 bg-[#17242e] p-3.5 font-mono-tech text-xs text-teal-100 focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="gkv-sql-run"
                      onClick={() => void handleRunSql()}
                      className="sx-btn inline-flex items-center gap-1.5 rounded-full bg-[#1c2b36] px-4 py-2 text-xs font-medium text-white hover:bg-[#0d9488] cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{dict.sql.runBtn}</span>
                    </button>

                    <button
                      type="button"
                      data-testid="gkv-sql-guard-btn"
                      onClick={() => void handleRunSql("DROP TABLE gkv_faelle;")}
                      className="sx-btn inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-[#e5484d] hover:bg-[#e5484d] hover:text-white cursor-pointer"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>{dict.sql.guardBtn}</span>
                    </button>
                  </div>

                  <span className="font-mono-tech text-xs text-[#607382]">
                    {sqlOutput.ok
                      ? `${sqlOutput.rowCount} rows · ${sqlOutput.durationMs}ms`
                      : "BLOCKED"}
                  </span>
                </div>

                {!sqlOutput.ok && sqlOutput.errorMessage ? (
                  <div
                    data-testid="gkv-sql-guard-alert"
                    className="rounded-[14px] border border-rose-200 bg-rose-50 px-4 py-3 font-mono-tech text-xs font-semibold text-[#e5484d]"
                  >
                    {sqlOutput.errorMessage}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-[14px] border border-white/80 bg-white/75">
                    <table data-testid="gkv-sql-table" className="w-full text-left font-mono-tech text-xs">
                      <thead className="border-b border-slate-900/6 bg-white/60 text-[10px] uppercase text-[#6b7f8e]">
                        <tr>
                          {sqlOutput.columns.map((col) => (
                            <th key={col} className="px-4 py-2.5 font-semibold">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900/6">
                        {sqlOutput.rows.map((row, idx) => (
                          <tr key={idx}>
                            {sqlOutput.columns.map((col) => (
                              <td key={col} className="px-4 py-2.5 text-[#111b24] whitespace-nowrap">
                                {String(row[col])}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {activeTab === "benchmark" && (
              <div className="sx-animate-in grid grid-cols-1 lg:grid-cols-2 gap-5">
                <section className="sx-bento p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-900/6 pb-3">
                    <h2 className="text-[14px] font-medium text-[#111b24]">
                      {dict.benchmark.title}
                    </h2>
                    <Gauge className="h-4 w-4 text-[#0d9488]" />
                  </div>

                  <div className="flex flex-wrap gap-2 font-mono-tech text-xs">
                    {([1000, 5000, 10000] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        data-testid={`load-batch-${sz}`}
                        onClick={() => void handleRunLoadTest(sz)}
                        className={`sx-btn rounded-full px-3.5 py-2 font-medium cursor-pointer ${
                          selectedBatch === sz
                            ? "bg-[#1c2b36] text-white"
                            : "bg-white/70 border border-white text-[#304250] hover:bg-white"
                        }`}
                      >
                        {sz.toLocaleString("de-DE")} {locale === "de" ? "Fälle" : "Claims"}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3 font-mono-tech">
                    <div className="rounded-[14px] border border-white bg-white/70 p-3.5">
                      <div className="text-[10px] text-[#6b7f8e]">P50 / P95 LATENCY</div>
                      <div data-testid="load-p95" className="mt-1 text-lg font-medium text-[#0d9488]">
                        {loadOutcome.p50Ms}ms / {loadOutcome.p95Ms}ms
                      </div>
                    </div>
                    <div className="rounded-[14px] border border-white bg-white/70 p-3.5">
                      <div className="text-[10px] text-[#6b7f8e]">THROUGHPUT</div>
                      <div className="mt-1 text-lg font-medium text-[#111b24]">
                        {loadOutcome.throughputRps} req/s
                      </div>
                    </div>
                    <div className="rounded-[14px] border border-white bg-white/70 p-3.5">
                      <div className="text-[10px] text-[#6b7f8e]">SCHEMA VALIDATION</div>
                      <div className="mt-1 text-lg font-medium text-[#0d9488]">
                        {loadOutcome.schemaErrors} Errors
                      </div>
                    </div>
                    <div className="rounded-[14px] border border-white bg-white/70 p-3.5">
                      <div className="text-[10px] text-[#6b7f8e]">ZEITERSPARNIS BATCH</div>
                      <div className="mt-1 text-lg font-medium text-[#1c2b36]">
                        {loadOutcome.savedHours} Std.
                      </div>
                    </div>
                  </div>
                </section>

                <section className="sx-bento p-5 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-900/6 pb-3">
                    <span className="text-[14px] font-medium text-[#111b24]">
                      {dict.benchmark.apiTitle}
                    </span>
                    <a
                      href="/api/openapi"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-[#1c2b36] px-3 py-1 font-mono-tech text-[10.5px] font-medium text-white hover:bg-[#0d9488] transition"
                    >
                      GET /api/openapi ↗
                    </a>
                  </div>
                  <pre className="rounded-[14px] bg-[#17242e] p-4 font-mono-tech text-[11px] leading-relaxed text-teal-100 overflow-x-auto">
{`openapi: 3.1.0
info:
  title: KassenKern GKV Data & Adjudication API
  version: 1.5.0
paths:
  /api/etl:
    post:
      summary: §301/§302 Batch Ingest + SHA-256 Pseudonymization
  /api/sql:
    post:
      summary: Execute Read-Only GKV Analytics Query
      security: [ { SgbXSqlGuard: [] } ]
  /api/claims:
    post:
      summary: Adjudicate or Flag Active Claim Record
  /api/loadtest:
    post:
      summary: Stress-test Claim Triage Throughput
      requestBody: { batchSize: 1000 | 5000 | 10000 }
  /api/openapi:
    get:
      summary: Download Machine-Readable OpenAPI 3.1 JSON Spec`}
                  </pre>
                </section>
              </div>
            )}
          </main>
        </div>

      {/* Centered Floating Bottom Glass Capsule Dock matching RonDesignLab Synthex */}
      <div className="hidden md:block fixed bottom-4 left-1/2 -translate-x-1/2 z-40">
        <div className="sx-floating-tooltip rounded-full px-2 py-1.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            title="Cockpit"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
              activeTab === "overview"
                ? "bg-[#1c2b36] text-white shadow-sm"
                : "text-[#495c6b] hover:bg-white/80"
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("sql")}
            title="SQL Data Mart"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
              activeTab === "sql"
                ? "bg-[#1c2b36] text-white shadow-sm"
                : "text-[#495c6b] hover:bg-white/80"
            }`}
          >
            <Database className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("benchmark")}
            title="Lasttests & API"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
              activeTab === "benchmark"
                ? "bg-[#1c2b36] text-white shadow-sm"
                : "text-[#495c6b] hover:bg-white/80"
            }`}
          >
            <Gauge className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRunEtlBatch}
            title={locale === "de" ? "Neue §301-Charge einspeisen" : "Ingest batch"}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#0d9488] hover:bg-white/80 transition cursor-pointer"
          >
            <Activity className={`w-4 h-4 ${isProcessingEtl ? "animate-pulse" : ""}`} />
          </button>
        </div>
      </div>
    </div>
  );
}
