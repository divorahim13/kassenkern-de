import { NextResponse } from "next/server";
import { LoadTestPayloadSchema, simulateLoadBenchmark } from "@/domain/gkvEngine";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = LoadTestPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_BATCH_SIZE" },
      { status: 400 },
    );
  }
  const outcome = simulateLoadBenchmark(parsed.data.batchSize);
  return NextResponse.json(outcome, { status: 200 });
}
