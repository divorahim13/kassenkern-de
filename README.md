# KassenKern DE · GKV Datenprozesse, SQL & KI-Abrechnungsprüfung

Live Demo: https://kassenkern-de.vercel.app

Portfolio: https://www.devdivo.my.id

## Overview

Operational GKV healthcare data cockpit (`§301/§302 SGB V`) featuring DSGVO pseudonymization inside the ETL pipeline flow, AI case triage with cost/time savings insights, SQL Data Mart explorer, and load test runner.

## Stack & Modules

- **Core Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS, Zod, Vitest, Playwright
- **Key Modules:** ETL Flow Stage, GKV Savings & Telemetry Canvas, Segment Shelf, OpenAPI & SQL Data Mart routes

## Local Development & Verification

```bash
npm install
npm run dev         # Start local development server
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint verification
npm run test        # Vitest unit tests
npm run build       # Production Next.js build
npm run test:e2e    # Playwright end-to-end tests
```

---

Copyright (c) 2026 Divo Tarjono (devdivo.my.id)