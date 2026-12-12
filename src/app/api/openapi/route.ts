import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      openapi: "3.1.0",
      info: {
        title: "KassenKern DE · GKV Data & Adjudication API",
        version: "1.5.0",
        description:
          "Operative SGB V §301/§302 ETL ingestion, Art. 9 GDPR KVNR pseudonymization, SQL Data Mart & Load Benchmark API.",
      },
      paths: {
        "/api/etl": {
          post: {
            summary: "Ingest §301/§302 batch with SHA-256 pseudonymization & duplicate check",
          },
        },
        "/api/sql": {
          post: {
            summary: "Execute Read-Only GKV Analytics SQL Query (SGB X SQL Guard)",
          },
        },
        "/api/claims": {
          post: {
            summary: "Adjudicate or flag an active GKV claim record",
          },
        },
        "/api/loadtest": {
          post: {
            summary: "Stress-test Claim Triage Throughput (1000 | 5000 | 10000)",
          },
        },
      },
    },
    { status: 200 },
  );
}
