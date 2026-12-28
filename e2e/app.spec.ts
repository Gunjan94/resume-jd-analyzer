import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const outputDir = process.env.ROLEFIT_SCREENSHOTS ?? "test-results";

test("loads the sample and shows evidence-backed analysis", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") pageErrors.push(message.text());
  });
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Show the evidence. Close the real gaps." })).toBeVisible();
  await expect(page.locator(".score-center strong")).toHaveText(/\d+%/);
  await expect(page.getByRole("heading", { name: "Senior Solutions Architect — Northstar Cloud" })).toBeVisible();
  await expect(page.getByText("Resumes never leave this browser")).toBeVisible();

  await page.getByRole("button", { name: "Gaps", exact: true }).click();
  await expect(page.locator(".finding-card.missing").first()).toBeVisible();
  await expect(page.getByText("Amazon Bedrock").first()).toBeVisible();
  await page.getByRole("button", { name: "Matched", exact: true }).click();
  await expect(page.locator(".finding-card.matched").first()).toBeVisible();
  expect(pageErrors).toEqual([]);

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: `${outputDir}/desktop.png`, fullPage: false });
});

test("re-analyzes edited text and downloads report and saved analysis", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Job description/ }).click();
  await page.getByLabel("Job description").fill("Solutions Engineer\nAbout the role\nJoin our team to help customers deliver reliable outcomes.\nRequired qualifications\n- Must have Kubernetes, Amazon Bedrock, RAG and Python.\nPreferred qualifications\n- Terraform is a plus.");
  await page.getByRole("button", { name: "Continue to resume" }).click();
  await page.getByLabel("Resume", { exact: true }).fill("Built data services in Python for six customer teams. Deployed them with GitHub Actions across production, staging and development environments every week.");
  await page.getByRole("button", { name: "Analyze my fit" }).click();

  await expect(page.locator(".score-center strong")).toHaveText("23%");
  await expect(page.locator(".metric-card.alert strong")).toHaveText("3");

  const reportDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download report" }).first().click();
  const report = await reportDownload;
  const reportPath = resolve(outputDir, "rolefit-report.html");
  await report.saveAs(reportPath);
  const html = await readFile(reportPath, "utf-8");
  expect(html).toContain("Weighted keyword coverage");
  expect(html).toContain("23%");
  expect(html).not.toContain("<script");

  const reportPage = await page.context().newPage();
  await reportPage.goto(`file://${reportPath}`);
  await expect(reportPage.getByRole("heading", { name: "Solutions Engineer" })).toBeVisible();
  await reportPage.screenshot({ path: `${outputDir}/report.png`, fullPage: false });
  await reportPage.close();

  const saveDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save analysis" }).first().click();
  const saved = await saveDownload;
  const savedPath = resolve(outputDir, "rolefit-analysis.json");
  await saved.saveAs(savedPath);
  await page.locator('input[type="file"][accept=".json"]').setInputFiles(savedPath);
  await page.getByRole("button", { name: /Resume/ }).first().click();
  await expect(page.getByLabel("Resume", { exact: true })).toHaveValue(/Python/);
});

test("extracts PDF, DOCX and TXT resumes locally", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Resume/ }).first().click();
  const input = page.locator('input[type="file"][accept*=".pdf"]');
  const resume = page.getByLabel("Resume", { exact: true });

  // Empty the box before each upload so every assertion waits for that file's own text.
  await resume.fill("");
  await input.setInputFiles("e2e/fixtures/sample-resume.pdf");
  await expect(resume).toHaveValue(/Jordan Lee/);
  await expect(resume).toHaveValue(/AWS Lambda/);

  await resume.fill("");
  await input.setInputFiles("e2e/fixtures/sample-resume.docx");
  await expect(resume).toHaveValue(/Jordan Lee/);

  await resume.fill("");
  await input.setInputFiles({
    name: "resume.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Built a Python service used by 200 customers."),
  });
  await expect(resume).toHaveValue("Built a Python service used by 200 customers.");
  await expect(page.locator(".error-banner")).toHaveCount(0);
});

test("rejects oversized files quickly with a readable alert", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Resume/ }).first().click();
  const input = page.locator('input[type="file"][accept*=".pdf"]');
  const alert = page.getByRole("alert");

  const started = Date.now();
  await input.setInputFiles("e2e/fixtures/oversized-xml.docx");
  await expect(alert).toContainText("far more document data than a normal resume");
  expect(Date.now() - started).toBeLessThan(3000);

  await input.setInputFiles({
    name: "long.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Built a service used by 20 customers. ".repeat(10_000)),
  });
  await expect(alert).toContainText("too much text");

  const pages = Array.from({ length: 31 }, (_, index) => `${index + 3} 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj`);
  const kids = pages.map((_, index) => `${index + 3} 0 R`).join(" ");
  const pdf = `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[${kids}]/Count 31>>endobj\n${pages.join("\n")}\ntrailer<</Root 1 0 R/Size 34>>\n%%EOF`;
  await input.setInputFiles({ name: "long.pdf", mimeType: "application/pdf", buffer: Buffer.from(pdf) });
  await expect(alert).toContainText("That PDF has 31 pages");
});

test("opens a tampered saved analysis safely", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", async (dialog) => {
    dialogs.push(dialog.message());
    await dialog.dismiss();
  });
  await page.goto("/");
  const hostile = "<img src=x onerror=alert(1)>";
  const saved = {
    type: "rolefit-analysis",
    version: 1,
    jobDescription: "Required: Python",
    resume: "Built a Python service used by 200 customers every week.",
    analysis: { generatedAt: "2026-01-02T03:04:05.000Z", score: hostile, findings: [{ id: "python", importance: hostile }] },
  };
  await page.locator('input[type="file"][accept=".json"]').setInputFiles({
    name: "tampered.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(saved)),
  });
  await expect(page.locator(".score-center strong")).toHaveText("100%");

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download report" }).first().click();
  const reportPath = resolve(outputDir, "tampered-report.html");
  await (await download).saveAs(reportPath);
  const html = await readFile(reportPath, "utf-8");
  expect(html).not.toContain("<img");
  expect(html).toContain("Content-Security-Policy");

  const reportPage = await page.context().newPage();
  reportPage.on("dialog", async (dialog) => {
    dialogs.push(dialog.message());
    await dialog.dismiss();
  });
  await reportPage.goto(`file://${reportPath}`);
  await expect(reportPage.getByRole("heading", { name: "Required: Python" })).toBeVisible();
  expect(dialogs).toEqual([]);
});

test("works at mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".score-center strong")).toHaveText(/\d+%/);
  await page.getByRole("button", { name: /Resume/ }).first().click();
  await page.getByRole("button", { name: "Analyze my fit" }).click();
  await expect(page.locator(".score-center strong")).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: `${outputDir}/mobile.png`, fullPage: false });
});
