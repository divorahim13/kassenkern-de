import { NextResponse } from "next/server";
import { z } from "zod";
import { RAW_SAMPLE_INGEST_BATCH, processGkvClaimEtl } from "@/domain/gkvEngine";

const EtlRequestSchema = z.object({
  existingKeys: z.array(z.string()).max(200).optional(),
  currentCount: z.number().int().min(0).max(500).optional(),
});

export async function POST(request: Request) {
  const started = performance.now();
  const body = await request.json().catch(() => null);
  const parsed = EtlRequestSchema.safeParse(body ?? {});
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "INVALID_ETL_PAYLOAD" },
      { status: 400 },
    );
  }

  const seenKeys = new Set(parsed.data.existingKeys ?? []);
  const batchBase = (parsed.data.currentCount ?? 5) + 1;

  const addedClaims = RAW_SAMPLE_INGEST_BATCH.map((raw, idx) =>
    processGkvClaimEtl(raw, `GKV-2026-9${batchBase + idx}`, seenKeys),
  );

  return NextResponse.json(
    {
      ok: true,
      addedClaims,
      totalBatchMs: Math.max(4, Math.round(performance.now() - started)),
      serverTimestamp: new Date().toISOString(),
    },
    { status: 200 },
  );
}
