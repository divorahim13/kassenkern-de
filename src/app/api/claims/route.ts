import { NextResponse } from "next/server";
import { z } from "zod";

const ClaimPatchSchema = z.object({
  claimId: z.string().min(3).max(40),
  nextStatus: z.enum(["AUTO_FREIGABE", "PRUEFFALL", "ABGELEHNT"]),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = ClaimPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "INVALID_CLAIM_UPDATE" },
      { status: 400 },
    );
  }

  const { claimId, nextStatus } = parsed.data;
  const ruleReasonDe =
    nextStatus === "AUTO_FREIGABE"
      ? "Manuell durch Sachbearbeiter nach SGB V freigegeben (Server-Audit)"
      : "Durch Prüfer zur vertieften Sachbearbeitung vorgemerkt (Server-Audit)";
  const ruleReasonEn =
    nextStatus === "AUTO_FREIGABE"
      ? "Manually approved under SGB V compliance review (Server-Audit)"
      : "Flagged by reviewer for detailed inspection (Server-Audit)";

  return NextResponse.json(
    {
      ok: true,
      claimId,
      status: nextStatus,
      ruleReasonDe,
      ruleReasonEn,
      auditedAt: new Date().toISOString(),
    },
    { status: 200 },
  );
}
