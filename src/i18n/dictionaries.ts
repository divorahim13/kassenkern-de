import type { Locale } from "@/domain/types";

export interface KassenDictionary {
  readonly brand: {
    readonly name: string;
    readonly subtitle: string;
    readonly portfolioLink: string;
  };
  readonly nav: {
    readonly overview: string;
    readonly sqlMart: string;
    readonly loadAndApi: string;
  };
  readonly hero: {
    readonly eyebrow: string;
    readonly titlePrefix: string;
    readonly titleAccent: string;
    readonly titleSuffix: string;
    readonly lead: string;
    readonly runEtlBtn: string;
    readonly exportCsvBtn: string;
  };
  readonly kpi: {
    readonly claimsProcessed: string;
    readonly autoRate: string;
    readonly timeSaved: string;
    readonly costSaved: string;
  };
  readonly etl: {
    readonly title: string;
    readonly badge: string;
  };
  readonly claims: {
    readonly title: string;
    readonly allFilter: string;
    readonly inspectorTitle: string;
    readonly approveBtn: string;
    readonly flagBtn: string;
  };
  readonly sql: {
    readonly title: string;
    readonly runBtn: string;
    readonly guardBtn: string;
  };
  readonly benchmark: {
    readonly title: string;
    readonly runLoadBtn: string;
    readonly apiTitle: string;
  };
}

export const KASSEN_DICTIONARIES: Record<Locale, KassenDictionary> = {
  de: {
    brand: {
      name: "KassenKern DE",
      subtitle: "GKV Datenprozesse · SQL · API",
      portfolioLink: "devdivo.my.id",
    },
    nav: {
      overview: "01 GKV-Cockpit & ETL",
      sqlMart: "02 SQL Data Mart",
      loadAndApi: "03 Lasttests & OpenAPI",
    },
    hero: {
      eyebrow: "GESETZLICHE KRANKENVERSICHERUNG // §301–§302 SGB V DATENPLATTFORM",
      titlePrefix: "Prüfsichere ",
      titleAccent: "GKV-Datenprozesse",
      titleSuffix: " mit messbarer Ersparnis.",
      lead: "Operatives Data-Engineering- & Abrechnungscockpit für gesetzliche Krankenkassen: DSGVO-Pseudonymisierung im ETL-Fluss, automatisierte SGB-V-Falltriage mit Kosten-/Zeitersparnis, geschützter SQL Data Mart & reproduzierbare Lasttests.",
      runEtlBtn: "Neue §301-Charge einspeisen",
      exportCsvBtn: "Prüfbericht CSV",
    },
    kpi: {
      claimsProcessed: "GKV-Fälle im Bestand",
      autoRate: "KI & Regel-Automatisierung",
      timeSaved: "Zeitersparnis (vs. Manuell)",
      costSaved: "Ersparnis & Duplikatschutz",
    },
    etl: {
      title: "DEFINIERTER DATENPROZESS & DSGVO-PSEUDONYMISIERUNG",
      badge: "ART. 9 DSGVO · SHA-256 PSEUDONYM",
    },
    claims: {
      title: "ABRECHNUNGSPRÜFUNG & KI-RISIKO-SCORE",
      allFilter: "Alle Fälle",
      inspectorTitle: "Fall-Inspektor & Regelwerk",
      approveBtn: "Manuell freigeben",
      flagBtn: "Zur Nachprüfung",
    },
    sql: {
      title: "GESCHÜTZTER SQL DATA MART EXPLORER",
      runBtn: "Query ausführen",
      guardBtn: "SQL-Injection Guard testen",
    },
    benchmark: {
      title: "VALIDIERUNGS- & LASTTEST SIMULATOR",
      runLoadBtn: "Lasttest ausführen",
      apiTitle: "STANDARDISIERTE GKV REST API (OPENAPI 3.1)",
    },
  },
  en: {
    brand: {
      name: "KassenKern DE",
      subtitle: "German GKV Data · SQL · API",
      portfolioLink: "devdivo.my.id",
    },
    nav: {
      overview: "01 GKV Cockpit & ETL",
      sqlMart: "02 SQL Data Mart",
      loadAndApi: "03 Load Tests & OpenAPI",
    },
    hero: {
      eyebrow: "GERMAN STATUTORY HEALTHCARE // §301–§302 SGB V DATA PLATFORM",
      titlePrefix: "Auditable ",
      titleAccent: "GKV Data Pipelines",
      titleSuffix: " with real ROI.",
      lead: "Operational claims adjudication & data engineering cockpit built for German statutory health insurance: GDPR pseudonymization during ETL ingestion, AI + rule-based claims triage, read-only SQL data mart & load testing.",
      runEtlBtn: "Ingest §301 Claim Batch",
      exportCsvBtn: "Audit Report CSV",
    },
    kpi: {
      claimsProcessed: "Processed GKV Claims",
      autoRate: "AI & Rule Automation",
      timeSaved: "Time Saved (vs. Manual)",
      costSaved: "Savings & Duplicate Guard",
    },
    etl: {
      title: "DEFINED ETL PIPELINE & GDPR PSEUDONYMIZATION",
      badge: "ART. 9 GDPR · SHA-256 PSEUDONYM",
    },
    claims: {
      title: "CLAIMS ADJUDICATION & AI RISK SCORE",
      allFilter: "All Claims",
      inspectorTitle: "Claim & Rule Inspector",
      approveBtn: "Approve Claim",
      flagBtn: "Flag for Review",
    },
    sql: {
      title: "SAFE READ-ONLY SQL DATA MART EXPLORER",
      runBtn: "Run Query",
      guardBtn: "Test SQL Injection Guard",
    },
    benchmark: {
      title: "VALIDATION & LOAD TEST BENCHMARK",
      runLoadBtn: "Run Load Test",
      apiTitle: "STANDARDIZED GKV REST API (OPENAPI 3.1)",
    },
  },
};
