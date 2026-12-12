import { expect, test } from "@playwright/test";

test.describe("KassenKern DE E2E Verification", () => {
  test("desktop GKV dashboard runs ETL batch ingestion, SQL injection guard & load benchmark", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(page.getByText("KassenKern DE")).toBeVisible();
    await expect(page.getByTestId("claims-table")).toBeVisible();
    await expect(page.getByTestId("savings-canvas")).toBeVisible();

    // Run ETL batch ingestion -> claim count increases from 5 to 7
    await expect(page.getByTestId("kpi-claim-count")).toHaveText("5");
    await page.getByTestId("run-etl-batch-btn").click();
    await page.waitForTimeout(950);
    await expect(page.getByTestId("kpi-claim-count")).toHaveText("7");

    // Capture full clean overview dashboard first
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    await page.screenshot({
      path: "C:/Users/MAS DIVO/.gemini/antigravity/brain/b94612c1-252e-4d5e-b181-aa368d0d4f55/kassenkern_desktop_verified.png",
    });

    // Switch to SQL Mart tab & test SGB X SQL Guard
    await page.getByTestId("tab-sql").click();
    await page.getByTestId("gkv-sql-guard-btn").click();
    await expect(page.getByTestId("gkv-sql-guard-alert")).toContainText("SQL GUARD");

    // Switch to Load Benchmark tab & test 10,000 claim stress run
    await page.getByTestId("tab-benchmark").click();
    await page.getByTestId("load-batch-10000").click();
    await expect(page.getByTestId("load-p95")).toContainText("44ms");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test("mobile 390x844 has zero horizontal overflow", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.waitForTimeout(250);

    await page.screenshot({
      path: "C:/Users/MAS DIVO/.gemini/antigravity/brain/b94612c1-252e-4d5e-b181-aa368d0d4f55/kassenkern_mobile_verified.png",
    });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });
});
