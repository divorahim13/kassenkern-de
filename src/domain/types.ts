export type Locale = "de" | "en";

export type Cents = number & { readonly __brand: "Cents" };

export type SgbSection = "§301 Klinik" | "§302 Heilmittel" | "§300 Arznei";

export type ClaimStatus = "AUTO_FREIGABE" | "PRUEFFALL" | "ABGELEHNT";

export type GkvTableName =
  | "gkv_faelle"
  | "gkv_versicherte_pseudonym"
  | "gkv_kostenersparnis";

export interface RawGkvClaimInput {
  readonly rawKvnr: string;
  readonly providerName: string;
  readonly sgbSection: SgbSection;
  readonly icd10Code: string;
  readonly amountCents: Cents;
  readonly submittedAtIso: string;
}

export interface GkvClaimRecord {
  readonly id: string;
  readonly pseudoKvnr: string;
  readonly maskedSourceHint: string;
  readonly providerName: string;
  readonly sgbSection: SgbSection;
  readonly icd10Code: string;
  readonly amountCents: Cents;
  readonly anomalyScore: number; // 0-100
  readonly status: ClaimStatus;
  readonly ruleReasonDe: string;
  readonly ruleReasonEn: string;
  readonly processingMs: number;
  readonly savedMinutes: number;
  readonly savedCents: Cents;
  readonly submittedAtIso: string;
}

export interface SqlQueryOutput {
  readonly ok: boolean;
  readonly table: GkvTableName;
  readonly durationMs: number;
  readonly rowCount: number;
  readonly columns: readonly string[];
  readonly rows: ReadonlyArray<Record<string, string | number | boolean>>;
  readonly errorMessage?: string;
}

export interface LoadTestOutcome {
  readonly batchSize: 1000 | 5000 | 10000;
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly throughputRps: number;
  readonly schemaErrors: number;
  readonly savedHours: number;
}
