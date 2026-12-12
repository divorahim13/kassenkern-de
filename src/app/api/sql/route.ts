import { NextResponse } from "next/server";
import { INITIAL_CLAIMS, runSafeGkvSql } from "@/domain/gkvEngine";
import type { GkvClaimRecord } from "@/domain/types";
import { z } from "zod";

const ExtendedSqlPayloadSchema = z.object({
  sql: z.string().min(6).max(600),
  claims: z.array(z.record(z.string(), z.unknown())).max(100).optional(),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = ExtendedSqlPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, errorMessage: "INVALID_SQL_INPUT" },
      { status: 200 },
    );
  }

  const activeClaims =
    parsed.data.claims && parsed.data.claims.length > 0
      ? (parsed.data.claims as unknown as ReadonlyArray<GkvClaimRecord>)
      : INITIAL_CLAIMS;

  const result = runSafeGkvSql(parsed.data.sql, activeClaims);
  return NextResponse.json(result, { status: 200 });
}
