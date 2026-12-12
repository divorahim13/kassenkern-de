import { describe, expect, it } from "vitest";
import {
  INITIAL_CLAIMS,
  buildGkvReportCsv,
  processGkvClaimEtl,
  pseudonymizeKvnr,
  runSafeGkvSql,
  toCents,
} from "../gkvEngine";

describe("KassenKern DE — GKV ETL, DSGVO & SQL Engine", () => {
  it("pseudonymizes sensitive KVNR patient identifiers deterministically", () => {
    const p1 = pseudonymizeKvnr("A104829104");
    const p2 = pseudonymizeKvnr("A104829104");
    expect(p1).toMatch(/^PSEUDO-[0-9A-F]{6}$/);
    expect(p1).toEqual(p2);
    expect(p1).not.toContain("A104");
  });

  it("rejects duplicate §300/§301 claims via ETL dedupe guard and credits prevented overcharge", () => {
    const first = INITIAL_CLAIMS[3]!;
    const seen = new Set([`${first.pseudoKvnr}::${first.sgbSection}::${first.amountCents}`]);
    const dup = processGkvClaimEtl(
      {
        rawKvnr: "D551209384",
        providerName: first.providerName,
        sgbSection: first.sgbSection,
        icd10Code: "J45.9",
        amountCents: toCents(68900),
        submittedAtIso: "2026-12-11T12:00:00Z",
      },
      "GKV-DUP-1",
      seen,
    );

    expect(dup.status).toBe("ABGELEHNT");
    expect(dup.anomalyScore).toBeGreaterThanOrEqual(90);
    expect(dup.savedCents).toBeGreaterThan(68900);
  });

  it("blocks destructive SQL injection via SGB X SQL guard", () => {
    const res = runSafeGkvSql("DROP TABLE gkv_faelle;");
    expect(res.ok).toBe(false);
    expect(res.errorMessage).toContain("SQL GUARD");
  });

  it("exports German semicolon-delimited Prüfbericht CSV cleanly", () => {
    const csv = buildGkvReportCsv(INITIAL_CLAIMS);
    expect(csv.split("\n")).toHaveLength(6);
    expect(csv).toContain("PSEUDO-");
  });
});
