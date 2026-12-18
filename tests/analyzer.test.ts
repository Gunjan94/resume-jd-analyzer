import { describe, expect, it } from "vitest";
import { analyze, importanceLabel, lineHasSkill, recommendation, splitLines } from "../src/analyzer";
import { SAMPLE_JOB, SAMPLE_RESUME } from "../src/sample";
import { getSkill } from "../src/skills";
import { buildReportHtml, parseAnalysis } from "../src/report";

const SAMPLE_DATE = new Date("2026-12-18T06:00:00Z");

function finding(analysis: ReturnType<typeof analyze>, id: string) {
  const result = analysis.findings.find((item) => item.id === id);
  if (!result) throw new Error(`Missing finding: ${id}`);
  return result;
}

describe("skill matching", () => {
  it("matches aliases without treating common words as Go", () => {
    const go = getSkill("go")!;
    const lambda = getSkill("lambda")!;
    expect(lineHasSkill("Built services in Golang", go)).toBe(true);
    expect(lineHasSkill("Go-to-market strategy", go)).toBe(false);
    expect(lineHasSkill("Deployed AWS Lambda functions", lambda)).toBe(true);
  });

  it("cleans bullets and whitespace", () => {
    expect(splitLines("  • Built a service  \n\n- Reduced cost ")).toEqual(["Built a service", "Reduced cost"]);
  });
});

describe("analysis", () => {
  it("finds required and preferred gaps in a focused case", () => {
    const job = `Solutions Engineer
Required qualifications
- Must have Kubernetes, Amazon Bedrock, RAG and Python.
Preferred qualifications
- Terraform is a plus.`;
    const resume = "Built data services in Python. Deployed them with GitHub Actions.";
    const result = analyze(job, resume, SAMPLE_DATE);

    expect(finding(result, "python").state).toBe("matched");
    expect(finding(result, "kubernetes").state).toBe("missing");
    expect(finding(result, "bedrock").importance).toBe("required");
    expect(finding(result, "rag").importance).toBe("required");
    expect(finding(result, "terraform").importance).toBe("preferred");
    expect(result.requiredMissing).toBe(3);
    expect(result.preferredMissing).toBe(1);
    expect(result.score).toBe(23);
    expect(result.jobTitle).toBe("Solutions Engineer");
    expect(result.generatedAt).toBe("2026-12-18T06:00:00.000Z");
  });

  it("scores the sample with evidence for every match", () => {
    const result = analyze(SAMPLE_JOB, SAMPLE_RESUME, SAMPLE_DATE);
    expect(result.totalSkills).toBeGreaterThan(15);
    expect(result.score).toBeGreaterThan(70);
    expect(result.score).toBeLessThan(100);
    for (const item of result.findings.filter((f) => f.state === "matched")) {
      expect(item.resumeEvidence.length).toBeGreaterThan(0);
    }
    expect(finding(result, "bedrock").state).toBe("missing");
    expect(finding(result, "kubernetes").state).toBe("missing");
    expect(finding(result, "docker").state).toBe("matched");
    expect(finding(result, "rag").importance).toBe("preferred");
  });

  it("returns an honest empty result when no tracked skills are found", () => {
    const result = analyze("A short role description without tracked technology", "A resume with unrelated experience");
    expect(result.totalSkills).toBe(0);
    expect(result.score).toBe(0);
  });

  it("reviews bullet strength without claiming the content is false", () => {
    const result = analyze("Required: Python", "Built a Python service used by 200 customers.\nPython");
    expect(result.bulletReviews[0].score).toBeGreaterThan(60);
    expect(result.bulletReviews[0].feedback).toEqual([]);
    expect(recommendation(finding(result, "python"))).toContain("Keep");
    expect(importanceLabel("required")).toBe("Required");
  });
});

describe("saved reports", () => {
  it("escapes report content and includes evidence and weighting", () => {
    const result = analyze("Required: Python", "Built a Python service for 20 customers.");
    result.jobTitle = "<script>alert('x')</script>";
    const html = buildReportHtml(result);
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("Required skills weigh 3");
    expect(html).toContain("Built a Python service");
  });

  it("round-trips saved analysis files", () => {
    const result = analyze(SAMPLE_JOB, SAMPLE_RESUME, SAMPLE_DATE);
    const payload = JSON.stringify({ type: "rolefit-analysis", version: 1, jobDescription: SAMPLE_JOB, resume: SAMPLE_RESUME, analysis: result });
    const saved = parseAnalysis(payload);
    expect(saved.analysis.score).toBe(result.score);
    expect(saved.jobDescription).toBe(SAMPLE_JOB);
    expect(() => parseAnalysis("{}")).toThrow(/downloaded from RoleFit/);
  });
});
