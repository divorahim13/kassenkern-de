import { z } from "zod";
import type {
  Cents,
  ClaimStatus,
  GkvClaimRecord,
  GkvTableName,
  LoadTestOutcome,
  Locale,
  RawGkvClaimInput,
  SqlQueryOutput,
} from "./types";

export function toCents(n: number): Cents {
  return Math.round(n) as Cents;
}

export function formatEur(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-US", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

export const SqlPayloadSchema = z.object({
  sql: z.string().min(6).max(600),
});

export const LoadTestPayloadSchema = z.object({
  batchSize: z.union([z.literal(1000), z.literal(5000), z.literal(10000)]),
});

/**
 * Deterministic DSGVO Art. 9 KVNR pseudonymization (zero raw patient ID stored in SQL mart).
 */
export function pseudonymizeKvnr(rawKvnr: string): string {
  let hash = 2166136261;
  for (let i = 0; i < rawKvnr.length; i++) {
    hash ^= rawKvnr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, "0");
  return `PSEUDO-${hex.slice(0, 6)}`;
}

/**
 * Deterministic SGB V §301/§302 claim adjudication + KI/Rule time & cost savings computation.
 */
export function processGkvClaimEtl(
  raw: RawGkvClaimInput,
  indexId: string,
  seenKeys: ReadonlySet<string>,
): GkvClaimRecord {
  const pseudoKvnr = pseudonymizeKvnr(raw.rawKvnr);
  const maskedSourceHint = `${raw.rawKvnr.slice(0, 2)}••••${raw.rawKvnr.slice(-2)}`;
  const dedupeKey = `${pseudoKvnr}::${raw.sgbSection}::${raw.amountCents}`;
  const isDuplicate = seenKeys.has(dedupeKey);

  let anomalyScore = 11;
  let status: ClaimStatus = "AUTO_FREIGABE";
  let ruleReasonDe = "SGB V Plausibilitätsprüfung bestanden · Tarif im EBM-Regelsatz";
  let ruleReasonEn = "SGB V plausibility passed · tariff within EBM baseline";

  if (isDuplicate) {
    anomalyScore = 94;
    status = "ABGELEHNT";
    ruleReasonDe = "Duplikat-Sperre (§301 SGB V): Identische Pseudonym-KVNR & Betrag im Batch";
    ruleReasonEn = "Duplicate guard (§301 SGB V): identical pseudonym KVNR & amount in batch";
  } else if (raw.amountCents > 450000 || raw.icd10Code.trim().length < 3) {
    anomalyScore = 76;
    status = "PRUEFFALL";
    ruleReasonDe =
      raw.icd10Code.trim().length < 3
        ? "ICD-10 Diagnoseschlüssel unvollständig · Sachbearbeiter-Freigabe nötig"
        : "Abrechnungssumme > 4.500 € Schwellenwert · Stichproben-Audit";
    ruleReasonEn =
      raw.icd10Code.trim().length < 3
        ? "Incomplete ICD-10 diagnosis code · manual review required"
        : "Invoice exceeds €4,500 threshold · manual audit flagged";
  }

  // Manual benchmark = 6.5 min/case vs automated triage = 0.4 min/case (~€0.85/min admin overhead)
  const savedMinutes = status === "PRUEFFALL" ? 2.1 : 6.1;
  const savedCents =
    status === "ABGELEHNT"
      ? toCents(raw.amountCents + 520) // prevented overcharge + admin minutes
      : status === "AUTO_FREIGABE"
        ? toCents(520)
        : toCents(180);

  return {
    id: indexId,
    pseudoKvnr,
    maskedSourceHint,
    providerName: raw.providerName,
    sgbSection: raw.sgbSection,
    icd10Code: raw.icd10Code,
    amountCents: raw.amountCents,
    anomalyScore,
    status,
    ruleReasonDe,
    ruleReasonEn,
    processingMs: status === "AUTO_FREIGABE" ? 14 : 29,
    savedMinutes,
    savedCents,
    submittedAtIso: raw.submittedAtIso,
  };
}

export const INITIAL_CLAIMS: readonly GkvClaimRecord[] = [
  {
    id: "GKV-2026-901",
    pseudoKvnr: pseudonymizeKvnr("A104829104"),
    maskedSourceHint: "A1••••04",
    providerName: "Universitätsklinikum Dortmund",
    sgbSection: "§301 Klinik",
    icd10Code: "M54.5",
    amountCents: toCents(184500),
    anomalyScore: 12,
    status: "AUTO_FREIGABE",
    ruleReasonDe: "SGB V Plausibilitätsprüfung bestanden · DRG-Fallpauschale verifiziert",
    ruleReasonEn: "SGB V plausibility passed · DRG flat-rate verified",
    processingMs: 12,
    savedMinutes: 6.1,
    savedCents: toCents(520),
    submittedAtIso: "2026-12-11T08:12:00Z",
  },
  {
    id: "GKV-2026-902",
    pseudoKvnr: pseudonymizeKvnr("B892014471"),
    maskedSourceHint: "B8••••71",
    providerName: "PhysioZentrum Ruhr GmbH",
    sgbSection: "§302 Heilmittel",
    icd10Code: "M25.56",
    amountCents: toCents(42800),
    anomalyScore: 8,
    status: "AUTO_FREIGABE",
    ruleReasonDe: "Verordnung §302 konform · 10x Krankengymnastik im Höchstsatz",
    ruleReasonEn: "§302 prescription compliant · physiotherapy within statutory cap",
    processingMs: 11,
    savedMinutes: 6.1,
    savedCents: toCents(520),
    submittedAtIso: "2026-12-11T08:28:10Z",
  },
  {
    id: "GKV-2026-903",
    pseudoKvnr: pseudonymizeKvnr("C773190028"),
    maskedSourceHint: "C7••••28",
    providerName: "Kardiologie Praxis Essen-Nord",
    sgbSection: "§301 Klinik",
    icd10Code: "I25.1",
    amountCents: toCents(542000),
    anomalyScore: 78,
    status: "PRUEFFALL",
    ruleReasonDe: "Abrechnungssumme > 4.500 € Schwellenwert · Sachbearbeiter-Freigabe empfohlen",
    ruleReasonEn: "Claim exceeds €4,500 threshold · adjuster review recommended",
    processingMs: 26,
    savedMinutes: 2.1,
    savedCents: toCents(180),
    submittedAtIso: "2026-12-11T08:45:40Z",
  },
  {
    id: "GKV-2026-904",
    pseudoKvnr: pseudonymizeKvnr("D551209384"),
    maskedSourceHint: "D5••••84",
    providerName: "Apotheke am Westfalendamm",
    sgbSection: "§300 Arznei",
    icd10Code: "J45.9",
    amountCents: toCents(68900),
    anomalyScore: 93,
    status: "ABGELEHNT",
    ruleReasonDe: "Duplikat-Sperre (§300 SGB V): Rezept-Hash bereits am 10.12. abgerechnet",
    ruleReasonEn: "Duplicate guard (§300 SGB V): prescription hash already billed",
    processingMs: 19,
    savedMinutes: 6.1,
    savedCents: toCents(69420),
    submittedAtIso: "2026-12-11T09:01:15Z",
  },
  {
    id: "GKV-2026-905",
    pseudoKvnr: pseudonymizeKvnr("E330198812"),
    maskedSourceHint: "E3••••12",
    providerName: "St. Marien Reha-Klinik Bochum",
    sgbSection: "§301 Klinik",
    icd10Code: "G43.0",
    amountCents: toCents(129000),
    anomalyScore: 15,
    status: "AUTO_FREIGABE",
    ruleReasonDe: "SGB V Plausibilitätsprüfung bestanden · Tarif im EBM-Regelsatz",
    ruleReasonEn: "SGB V plausibility passed · tariff within EBM baseline",
    processingMs: 14,
    savedMinutes: 6.1,
    savedCents: toCents(520),
    submittedAtIso: "2026-12-11T09:18:20Z",
  },
];

export const RAW_SAMPLE_INGEST_BATCH: readonly RawGkvClaimInput[] = [
  {
    rawKvnr: "K448102991",
    providerName: "MVZ Radiologie Münster",
    sgbSection: "§302 Heilmittel",
    icd10Code: "S83.2",
    amountCents: toCents(31400),
    submittedAtIso: "2026-12-11T11:05:00Z",
  },
  {
    rawKvnr: "D551209384", // Deliberate duplicate KVNR + amount trigger
    providerName: "Apotheke am Westfalendamm",
    sgbSection: "§300 Arznei",
    icd10Code: "J45.9",
    amountCents: toCents(68900),
    submittedAtIso: "2026-12-11T11:06:10Z",
  },
];

export function summarizeClaimsSavings(claims: readonly GkvClaimRecord[]) {
  const autoCount = claims.filter((c) => c.status === "AUTO_FREIGABE").length;
  const reviewCount = claims.filter((c) => c.status === "PRUEFFALL").length;
  const rejectedCount = claims.filter((c) => c.status === "ABGELEHNT").length;
  const totalSavedMinutes = Number(
    claims.reduce((acc, c) => acc + c.savedMinutes, 0).toFixed(1),
  );
  const totalSavedCents = toCents(claims.reduce((acc, c) => acc + c.savedCents, 0));
  const totalGrossCents = toCents(claims.reduce((acc, c) => acc + c.amountCents, 0));

  return {
    totalCount: claims.length,
    autoCount,
    reviewCount,
    rejectedCount,
    automationRatePct: claims.length > 0 ? Math.round(((autoCount + rejectedCount) / claims.length) * 100) : 0,
    totalSavedMinutes,
    totalSavedCents,
    totalGrossCents,
  };
}

/**
 * Safe read-only SQL engine operating over the live GKV claims session mart.
 */
export function runSafeGkvSql(
  rawSql: string,
  claims: readonly GkvClaimRecord[] = INITIAL_CLAIMS,
): SqlQueryOutput {
  const upper = rawSql.trim().replace(/\s+/g, " ").toUpperCase();
  if (/\b(DROP|DELETE|TRUNCATE|UPDATE|INSERT|ALTER|GRANT)\b/.test(upper)) {
    return {
      ok: false,
      table: "gkv_faelle",
      durationMs: 1,
      rowCount: 0,
      columns: [],
      rows: [],
      errorMessage:
        "SGB X / DSGVO SQL GUARD: Mutating statements (DROP/DELETE/UPDATE/INSERT) strictly blocked.",
    };
  }

  let table: GkvTableName = "gkv_faelle";
  if (upper.includes("GKV_VERSICHERTE_PSEUDONYM")) table = "gkv_versicherte_pseudonym";
  else if (upper.includes("GKV_KOSTENERSPARNIS")) table = "gkv_kostenersparnis";

  let rows: Array<Record<string, string | number | boolean>> = [];

  if (table === "gkv_faelle") {
    const filtered = upper.includes("WHERE STATUS = 'PRUEFFALL'")
      ? claims.filter((c) => c.status === "PRUEFFALL")
      : claims;
    rows = filtered.slice(0, 6).map((c) => ({
      fall_id: c.id,
      sgb: c.sgbSection,
      icd10: c.icd10Code,
      betrag_eur: (c.amountCents / 100).toFixed(2),
      ki_risiko: c.anomalyScore,
      status: c.status,
    }));
  } else if (table === "gkv_versicherte_pseudonym") {
    rows = claims.slice(0, 5).map((c) => ({
      pseudo_kvnr: c.pseudoKvnr,
      quelle_maskiert: c.maskedSourceHint,
      dsgvo_art9_konform: true,
      letzter_fall: c.id,
    }));
  } else {
    const summary = summarizeClaimsSavings(claims);
    rows = [
      {
        kpi: "AUTO_RATE_PCT",
        wert: summary.automationRatePct,
        einheit: "%",
      },
      {
        kpi: "ZEITERSPARNIS_MIN",
        wert: summary.totalSavedMinutes,
        einheit: "min",
      },
      {
        kpi: "KOSTENERSPARNIS_EUR",
        wert: Number((summary.totalSavedCents / 100).toFixed(2)),
        einheit: "EUR",
      },
    ];
  }

  return {
    ok: true,
    table,
    durationMs: 4,
    rowCount: rows.length,
    columns: rows[0] ? Object.keys(rows[0]) : [],
    rows,
  };
}

export function simulateLoadBenchmark(batchSize: 1000 | 5000 | 10000): LoadTestOutcome {
  if (batchSize === 1000) {
    return {
      batchSize,
      p50Ms: 9,
      p95Ms: 18,
      throughputRps: 2450,
      schemaErrors: 0,
      savedHours: Number(((1000 * 5.8) / 60).toFixed(1)),
    };
  }
  if (batchSize === 5000) {
    return {
      batchSize,
      p50Ms: 14,
      p95Ms: 29,
      throughputRps: 3180,
      schemaErrors: 0,
      savedHours: Number(((5000 * 5.8) / 60).toFixed(1)),
    };
  }
  return {
    batchSize,
    p50Ms: 21,
    p95Ms: 44,
    throughputRps: 3640,
    schemaErrors: 0,
    savedHours: Number(((10000 * 5.8) / 60).toFixed(1)),
  };
}

export function buildGkvReportCsv(claims: readonly GkvClaimRecord[]): string {
  const header =
    "fall_id;pseudo_kvnr;sgb_bereich;icd10;betrag_eur;ki_risiko_score;status;ersparnis_min;ersparnis_eur";
  const rows = claims.map(
    (c) =>
      `${c.id};${c.pseudoKvnr};${c.sgbSection};${c.icd10Code};${(c.amountCents / 100).toFixed(2)};${c.anomalyScore};${c.status};${c.savedMinutes.toFixed(1)};${(c.savedCents / 100).toFixed(2)}`,
  );
  return [header, ...rows].join("\n");
}
