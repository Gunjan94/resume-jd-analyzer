import { MAX_TEXT_CHARS, TOO_MUCH_TEXT } from "./extract";
import { analyze, importanceLabel, recommendation, type Analysis, type SkillFinding } from "./analyzer";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

function evidence(items: string[]): string {
  if (!items.length) return "<p class=\"muted\">No matching line found.</p>";
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function stateLabel(finding: SkillFinding): string {
  if (finding.state === "missing") return "Not in resume";
  return finding.listedOnly ? "Listed in a skills list (half weight)" : "Evidence found";
}

function findingSection(finding: SkillFinding): string {
  return `<article class="finding ${finding.state}">
    <div class="finding-head">
      <h3>${escapeHtml(finding.name)}</h3>
      <span class="badge ${finding.importance}">${importanceLabel(finding.importance)}</span>
      <span class="state">${stateLabel(finding)}</span>
    </div>
    <p class="category">${escapeHtml(finding.category)}</p>
    <h4>Job description</h4>${evidence(finding.jobEvidence)}
    <h4>Resume evidence</h4>${evidence(finding.resumeEvidence)}
    <p class="recommendation">${escapeHtml(recommendation(finding))}</p>
  </article>`;
}

export function buildReportHtml(analysis: Analysis): string {
  const missing = analysis.findings.filter((finding) => finding.state === "missing");
  const matched = analysis.findings.filter((finding) => finding.state === "matched");
  const bulletRows = analysis.bulletReviews
    .map(
      (bullet) => `<tr><td>${escapeHtml(bullet.line)}</td><td>${bullet.score}/100</td><td>${escapeHtml(
        bullet.feedback.join(" ") || "Clear action and result.",
      )}</td></tr>`,
    )
    .join("");
  const generated = new Date(analysis.generatedAt).toLocaleString("en-SG", {
    dateStyle: "long",
    timeStyle: "short",
  });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>RoleFit — ${escapeHtml(analysis.jobTitle)}</title>
<style>
  :root { --ink:#17241e; --muted:#607067; --accent:#3b5ccc; --line:#d9dfeb; --paper:#f5f7fb; --amber:#996116; }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--paper); color:var(--ink); font:14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
  main { max-width:900px; margin:32px auto; padding:0 20px 48px; }
  section, article { background:#fff; border:1px solid var(--line); border-radius:14px; padding:20px; margin:14px 0; }
  h1 { font-size:28px; line-height:1.2; margin:0 0 8px; letter-spacing:-.02em; font-family:Georgia,"Times New Roman",serif; font-weight:500; }
  h2 { font-size:19px; margin:0 0 14px; }
  h3 { display:inline; font-size:16px; margin:0 8px 0 0; }
  h4 { margin:14px 0 4px; font-size:12px; color:var(--muted); text-transform:uppercase; letter-spacing:.05em; }
  .muted, .category, .note { color:var(--muted); }
  .hero { background:#152642; color:#fff; }
  .score { font-size:52px; font-weight:750; letter-spacing:-.05em; margin:8px 0; }
  .hero .note { color:#c4d8cd; }
  .badge, .state { display:inline-block; padding:3px 8px; border-radius:99px; font-size:11px; font-weight:650; }
  .badge.required { background:#ffe6df; color:#8a321e; }
  .badge.preferred { background:#e7f0e9; color:#245b3e; }
  .badge.mentioned { background:#edf0f2; color:#43515a; }
  .state { background:#f1f4f1; color:var(--muted); margin-left:5px; }
  .missing { border-left:4px solid #b44b38; }
  .matched { border-left:4px solid var(--accent); }
  .finding-head { display:flex; align-items:center; flex-wrap:wrap; gap:4px; }
  li { margin:5px 0; }
  .recommendation { background:#f4f7f4; padding:10px 12px; border-radius:8px; }
  table { width:100%; border-collapse:collapse; }
  th,td { padding:9px 6px; border-bottom:1px solid var(--line); text-align:left; vertical-align:top; }
  th { color:var(--muted); font-weight:550; }
  .stats { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }
  .stat { background:#f3f7f3; padding:14px; border-radius:10px; }
  .stat b { display:block; font-size:20px; }
  @media (max-width:600px) { .stats { grid-template-columns:1fr; } }
  @media print { body { background:#fff; } main { margin:0 auto; } section, article { break-inside:avoid; } }
</style>
</head>
<body><main>
<header>
  <p class="note">RoleFit · Generated ${escapeHtml(generated)}</p>
  <h1>${escapeHtml(analysis.jobTitle)}</h1>
  <p class="note">Resume-to-job-description evidence report. This is a text comparison, not an assessment of ability.</p>
</header>
<section class="hero">
  <div>Weighted keyword coverage</div>
  <div class="score">${analysis.score}%</div>
  <div class="note">${analysis.matchedWeight} of ${analysis.totalWeight} weighted points covered. Required skills weigh 3, other skills 2, preferred skills 1. A skill found only in a skills list counts at half weight.</div>
</section>
<section class="stats">
  <div class="stat"><span class="note">Matched skills</span><b>${analysis.matchedCount} / ${analysis.totalSkills}</b></div>
  <div class="stat"><span class="note">Required gaps</span><b>${analysis.requiredMissing}</b></div>
  <div class="stat"><span class="note">Preferred gaps</span><b>${analysis.preferredMissing}</b></div>
</section>
<section>
  <h2>Missing skills and evidence to add</h2>
  ${missing.length ? missing.map(findingSection).join("") : "<p>No gaps found in the tracked skills. Check the job description manually for role-specific needs.</p>"}
</section>
<section>
  <h2>Matched skills and resume evidence</h2>
  ${matched.map(findingSection).join("")}
</section>
<section>
  <h2>Bullet strength review</h2>
  <p class="note">Scores are writing prompts, not judgments of performance. Add a metric only when it is accurate.</p>
  <table><thead><tr><th>Resume line</th><th>Score</th><th>Suggestion</th></tr></thead><tbody>${bulletRows}</tbody></table>
</section>
<section>
  <h2>Keep this analysis</h2>
  <p class="note">This report is standalone and can be reopened offline. It contains only the job and resume excerpts used for the analysis. No data was uploaded. The JSON file saved by RoleFit lets you reopen and change the analysis later.</p>
  <p class="note">Do not add a skill you cannot discuss in an interview. Use the job description as a guide, not as a script.</p>
</section>
</main></body></html>`;
}

export function downloadText(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadReport(analysis: Analysis): void {
  downloadText(`rolefit-${slug(analysis.jobTitle)}.html`, buildReportHtml(analysis), "text/html;charset=utf-8");
}

export function downloadAnalysis(jobDescription: string, resume: string, analysis: Analysis): void {
  const payload = {
    type: "rolefit-analysis",
    version: SAVED_VERSION,
    jobDescription,
    resume,
    analysis,
  };
  downloadText(`rolefit-${slug(analysis.jobTitle)}.json`, JSON.stringify(payload, null, 2), "application/json");
}

export interface SavedAnalysis {
  jobDescription: string;
  resume: string;
  analysis: Analysis;
}

const SAVED_VERSION = 1;
const NOT_ROLEFIT = "Choose an analysis file downloaded from RoleFit.";

/**
 * Reads a saved file. Only the two texts and the date are used; the analysis is
 * recomputed, so a hand-edited file cannot put its own values into the UI or report.
 */
export function parseAnalysis(text: string): SavedAnalysis {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("This file is not valid JSON.");
  }
  const root = data as { type?: string; version?: number; jobDescription?: string; resume?: string; analysis?: { generatedAt?: unknown } };
  if (root?.type !== "rolefit-analysis") throw new Error(NOT_ROLEFIT);
  if (root.version !== SAVED_VERSION) {
    throw new Error("This analysis was saved by a different version of RoleFit and cannot be opened.");
  }
  const generatedAt = root.analysis?.generatedAt;
  if (
    typeof root.jobDescription !== "string" ||
    typeof root.resume !== "string" ||
    typeof generatedAt !== "string" ||
    Number.isNaN(Date.parse(generatedAt))
  ) {
    throw new Error(NOT_ROLEFIT);
  }
  if (root.jobDescription.length > MAX_TEXT_CHARS || root.resume.length > MAX_TEXT_CHARS) throw new Error(TOO_MUCH_TEXT);
  return {
    jobDescription: root.jobDescription,
    resume: root.resume,
    analysis: analyze(root.jobDescription, root.resume, new Date(generatedAt)),
  };
}

function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "analysis"
  );
}
