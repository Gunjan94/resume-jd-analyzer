import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const outputDir = process.env.ROLEFIT_SCREENSHOTS ?? "test-results";

test("loads the sample and shows evidence-backed analysis", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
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

  await input.setInputFiles("e2e/fixtures/sample-resume.pdf");
  await expect(page.getByLabel("Resume", { exact: true })).toHaveValue(/Jordan Lee/);
  await expect(page.getByLabel("Resume", { exact: true })).toHaveValue(/AWS Lambda/);

  await input.setInputFiles("e2e/fixtures/sample-resume.docx");
  await expect(page.getByLabel("Resume", { exact: true })).toHaveValue(/Jordan Lee/);

  await input.setInputFiles({
    name: "resume.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Built a Python service used by 200 customers."),
  });
  await expect(page.getByLabel("Resume", { exact: true })).toHaveValue("Built a Python service used by 200 customers.");
  await expect(page.locator(".error-banner")).toHaveCount(0);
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
