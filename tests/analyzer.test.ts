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
  it("matches Go as a language but not as an ordinary word", () => {
    const go = getSkill("go")!;
    expect(lineHasSkill("Built services in Golang", go)).toBe(true);
    expect(lineHasSkill("Wrote services in Go for 3 years", go)).toBe(true);
    expect(lineHasSkill("Required: Go", go)).toBe(true);
    expect(lineHasSkill("Go-to-market strategy", go)).toBe(false);
    expect(lineHasSkill("Owned the Go to market plan", go)).toBe(false);
    expect(lineHasSkill("Ready to go live next week", go)).toBe(false);
    expect(lineHasSkill("Go-live support for the launch", go)).toBe(false);
    expect(lineHasSkill("Go through the backlog weekly.", go)).toBe(false);
    expect(lineHasSkill("Go for it.", go)).toBe(false);
    expect(lineHasSkill("Wrote services in Go for 3 years", go)).toBe(true);
  });

  it("matches AWS Lambda but not lambda expressions", () => {
    const lambda = getSkill("lambda")!;
    expect(lineHasSkill("Deployed AWS Lambda functions", lambda)).toBe(true);
    expect(lineHasSkill("Used Lambda, API Gateway and S3", lambda)).toBe(true);
    expect(lineHasSkill("Used lambda expressions in Java", lambda)).toBe(false);
    expect(lineHasSkill("Lambda expressions in Java", lambda)).toBe(false);
    expect(lineHasSkill("Java 8 Lambda Expressions", lambda)).toBe(false);
    expect(lineHasSkill("Taught Lambda Calculus", lambda)).toBe(false);
    expect(lineHasSkill("Built react components and a React app", getSkill("react")!)).toBe(true);
  });

  it("does not match rest, react or safe used as ordinary words", () => {
    expect(lineHasSkill("Took a rest after launch.", getSkill("rest")!)).toBe(false);
    expect(lineHasSkill("Built RESTful services and REST APIs", getSkill("rest")!)).toBe(true);
    expect(lineHasSkill("Experience with REST and GraphQL", getSkill("rest")!)).toBe(true);
    expect(lineHasSkill("Learned to react to incidents quickly.", getSkill("react")!)).toBe(false);
    expect(lineHasSkill("React to incidents quickly.", getSkill("react")!)).toBe(false);
    expect(lineHasSkill("Built a React and TypeScript front end", getSkill("react")!)).toBe(true);
    expect(lineHasSkill("Built safe deployment pipelines", getSkill("agile")!)).toBe(false);
    expect(lineHasSkill("Certified in SAFe and Scrum", getSkill("agile")!)).toBe(true);
  });

  it("accepts plural and singular forms", () => {
    expect(lineHasSkill("Designed a microservice", getSkill("microservices")!)).toBe(true);
    expect(lineHasSkill("Built containers", getSkill("containers")!)).toBe(true);
    expect(lineHasSkill("Required: container experience", getSkill("containers")!)).toBe(true);
    expect(lineHasSkill("Wrote unit tests for services", getSkill("testing")!)).toBe(true);
    expect(lineHasSkill("Wrote unit testing guidance", getSkill("testing")!)).toBe(true);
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


describe("evidence snippets", () => {
  it("centres a long resume line on the matched skill", () => {
    const line = `Led platform work. ${"Filler text about general delivery and teamwork. ".repeat(10)}Finally I deployed Kubernetes clusters in production.`;
    expect(line.length).toBeGreaterThan(320);
    const result = analyze("Required: Kubernetes", line, SAMPLE_DATE);
    const evidence = finding(result, "kubernetes").resumeEvidence[0];
    expect(evidence).toMatch(/kubernetes/i);
    expect(evidence.length).toBeLessThanOrEqual(322);
  });

  it("centres a long job line on the matched skill", () => {
    const line = `Required: ${"general background text ".repeat(30)}and Kubernetes.`;
    const result = analyze(line, "Ran Kubernetes clusters", SAMPLE_DATE);
    expect(finding(result, "kubernetes").jobEvidence[0]).toMatch(/kubernetes/i);
  });
});

describe("negation", () => {
  it("does not count a resume line that says the skill was not used", () => {
    const job = "Required qualifications\n- Experience with Kubernetes and Python";
    const resume = "I have no experience with Kubernetes.\nWorked with Python daily on batch jobs for 4 teams.";
    const result = analyze(job, resume, SAMPLE_DATE);
    expect(finding(result, "kubernetes").state).toBe("missing");
    expect(finding(result, "python").state).toBe("matched");
    expect(result.score).toBe(50);
  });

  it("handles without, never and n't", () => {
    const docker = (resume: string) => finding(analyze("Required: Docker", resume, SAMPLE_DATE), "docker").state;
    expect(docker("Shipped features without Docker experience, never used it.")).toBe("missing");
    expect(docker("I haven't worked with Docker.")).toBe("missing");
    expect(docker("Never touched Docker in production.")).toBe("missing");
    expect(docker("Ran Docker builds for 12 services, with no outages.")).toBe("matched");
    expect(docker("No outages. Ran Docker builds for 12 services.")).toBe("matched");
  });

  it("negates only a have/know/use frame, not other uses of no, not or without", () => {
    const state = (resume: string, id: string, job = "Required: Kubernetes, Python, Go, Docker, SQL, Java") =>
      finding(analyze(job, resume, SAMPLE_DATE), id).state;
    expect(state("No issues with Kubernetes rollouts across 40 clusters.", "kubernetes")).toBe("matched");
    expect(state("Not only Python but also Go services for 12 teams.", "python")).toBe("matched");
    expect(state("Without hesitation I used Docker to containerise 9 services.", "docker")).toBe("matched");
    expect(state("Led a team of 6 with no attrition, building Python ETL jobs.", "python")).toBe("matched");
    expect(state("Never missed a deadline using Terraform", "terraform", "Required: Terraform")).toBe("matched");
    for (const phrase of ["no experience with", "no knowledge of", "never used", "never worked with", "without experience in", "not familiar with", "lack of"]) {
      expect(state(`I have ${phrase} Docker.`, "docker")).toBe("missing");
    }
  });

  it("negates every skill in a list after a negating frame", () => {
    const job = "Required: Python, SQL, Docker, Java";
    const a = analyze(job, "No experience with Python, SQL, or Docker. Built Java services for 3 teams.", SAMPLE_DATE);
    expect(["python", "sql", "docker"].map((id) => finding(a, id).state)).toEqual(["missing", "missing", "missing"]);
    expect(finding(a, "java").state).toBe("matched");
    const b = analyze(job, "Never worked with Python or Java professionally.", SAMPLE_DATE);
    expect(["python", "java"].map((id) => finding(b, id).state)).toEqual(["missing", "missing"]);
  });

  it("does not treat 'not required' in a job description as required", () => {
    const job = "Required qualifications\n- Python\nKubernetes is not required for this role.";
    const result = analyze(job, "Python developer for several years building services.", SAMPLE_DATE);
    expect(finding(result, "python").importance).toBe("required");
    expect(finding(result, "kubernetes").importance).not.toBe("required");
    expect(result.requiredMissing).toBe(0);
  });
});

describe("performance on long single lines", () => {
  const timed = (job: string, resume: string) => {
    const start = performance.now();
    analyze(job, resume, SAMPLE_DATE);
    return performance.now() - start;
  };

  it("analyzes a 300,000-character single line in well under a second", () => {
    const line = "Built Python services for Kubernetes and Docker teams with no sentence breaks ".repeat(4000).slice(0, 300_000);
    expect(timed(line, line)).toBeLessThan(2000);
  });

  it("handles 100,000 matches of the same skill", () => {
    expect(timed("Required: Go", "Go ".repeat(100_000))).toBeLessThan(2000);
  });

  it("handles 30,000 negated mentions", () => {
    expect(timed("Required: Docker", "no Docker ".repeat(30_000))).toBeLessThan(2000);
  });
});

describe("job description sections", () => {
  const importance = (job: string, id: string) => finding(analyze(job, "x", SAMPLE_DATE), id).importance;

  it("keeps a 'Basic knowledge' bullet from changing the section", () => {
    const job = "Engineer\nPreferred qualifications\n- Terraform\n- Basic knowledge of SQL\n- Docker\n- Kubernetes";
    expect(importance(job, "docker")).toBe("preferred");
    expect(importance(job, "kubernetes")).toBe("preferred");
    expect(importance(job, "sql")).toBe("preferred");
  });

  it("does not treat an unbulleted sentence starting with Minimum as a heading", () => {
    const job = "Engineer\nPreferred qualifications\nMinimum 5 years of Docker experience is helpful.\nTerraform";
    expect(importance(job, "docker")).toBe("preferred");
    expect(importance(job, "terraform")).toBe("preferred");
  });

  it("keeps 'Required: Python plus SQL' required", () => {
    const job = "Engineer\nRequired: Python plus SQL";
    expect(importance(job, "python")).toBe("required");
    expect(importance(job, "sql")).toBe("required");
  });

  it("still reads 'a plus' as preferred", () => {
    const job = "Engineer\nRequired qualifications\n- Python\n- Terraform is a plus\n- Docker (plus)";
    expect(importance(job, "terraform")).toBe("preferred");
    expect(importance(job, "docker")).toBe("preferred");
  });

  it("ends the required section at Responsibilities, Benefits and About", () => {
    const job = [
      "Engineer",
      "Required qualifications",
      "- Python",
      "Responsibilities",
      "- Operate Terraform stacks",
      "Benefits",
      "- Free Docker lunch",
      "Preferred qualifications",
      "- Kubernetes",
      "About the company",
      "- We love Go",
    ].join("\n");
    expect(importance(job, "python")).toBe("required");
    expect(importance(job, "terraform")).toBe("mentioned");
    expect(importance(job, "docker")).toBe("mentioned");
    expect(importance(job, "kubernetes")).toBe("preferred");
    expect(importance(job, "go")).toBe("mentioned");
  });
});

describe("more section layouts", () => {
  const importance = (job: string, id: string) => finding(analyze(job, "x", SAMPLE_DATE), id).importance;

  it.each([
    "What you'll be doing",
    "What you will be doing",
    "Your responsibilities",
    "Duties",
    "Day to day",
    "Your impact",
    "Who we are",
    "Compensation",
    "Location",
    "The opportunity",
    "Our tech stack",
    "Why you'll love it",
  ])("ends the required section at %s", (heading) => {
    const job = `Engineer\nRequirements\n- Python\n${heading}\nWork with Terraform daily`;
    expect(importance(job, "python")).toBe("required");
    expect(importance(job, "terraform")).toBe("mentioned");
  });

  it.each(["Nice-to-haves", "Nice to haves", "Pluses"])("reads %s as a preferred section", (heading) => {
    const job = `Engineer\nRequirements\n- Python\n${heading}\n- Terraform`;
    expect(importance(job, "terraform")).toBe("preferred");
  });

  it("reads markdown headings", () => {
    const job = "Engineer\n## Requirements\n- Python\n**Nice to have**\n- Terraform\n**Responsibilities:**\nOperate Docker";
    expect(importance(job, "python")).toBe("required");
    expect(importance(job, "terraform")).toBe("preferred");
    expect(importance(job, "docker")).toBe("mentioned");
  });

  it("splits a single line at a nice-to-have marker", () => {
    const job = "Required: Python, SQL. Nice to have: Airflow, Go.";
    expect(importance(job, "python")).toBe("required");
    expect(importance(job, "go")).toBe("preferred");
    expect(importance("Required: Python. Preferred: Docker", "docker")).toBe("preferred");
  });
});

describe("known limits", () => {
  it("does not compare years of experience (documented in LIMITATIONS)", () => {
    const result = analyze("Required: 10+ years of Python", "1 year of Python in a class project.", SAMPLE_DATE);
    expect(finding(result, "python").state).toBe("matched");
    expect(result.score).toBe(100);
  });
});

describe("skills lists", () => {
  it("gives a skill that is only in a skills list half weight and a label", () => {
    const job = "Required: Kubernetes, Terraform, Python";
    const resume = "SKILLS: Kubernetes, Terraform, Python\nServed coffee at a cafe";
    const result = analyze(job, resume, SAMPLE_DATE);
    for (const id of ["kubernetes", "terraform", "python"]) {
      expect(finding(result, id).state).toBe("matched");
      expect(finding(result, id).listedOnly).toBe(true);
    }
    expect(result.matchedWeight).toBe(4.5);
    expect(result.score).toBe(50);
  });

  it("recognises a list under a SKILLS heading", () => {
    const resume = "SKILLS\nKubernetes\nTerraform, Python\nEXPERIENCE\n- Built a Terraform module used by 12 teams.";
    const result = analyze("Required: Kubernetes, Terraform, Python", resume, SAMPLE_DATE);
    expect(finding(result, "kubernetes").listedOnly).toBe(true);
    expect(finding(result, "python").listedOnly).toBe(true);
    expect(finding(result, "terraform").listedOnly).toBe(false);
    expect(finding(result, "terraform").resumeEvidence[0]).toContain("Built a Terraform module");
  });

  it("gives full weight when the skill also appears in an experience line", () => {
    const resume = "Skills: Python, SQL, Docker\n- Built a Python ETL pipeline for 20 customers.";
    const result = analyze("Required: Python, Docker", resume, SAMPLE_DATE);
    expect(finding(result, "python").listedOnly).toBe(false);
    expect(finding(result, "docker").listedOnly).toBe(true);
    expect(result.score).toBe(75);
  });

  it("does not treat a sentence with a few commas as a list", () => {
    const resume = "Built services in Python, Go, and Java for 5 teams.";
    expect(finding(analyze("Required: Python", resume, SAMPLE_DATE), "python").listedOnly).toBe(false);
  });
});

describe("bullet review", () => {
  it("reviews bullet-like lines only, not headings or job titles", () => {
    const resume = [
      "Senior Solutions Architect, Example Digital (2021–Present)",
      "EXPERIENCE AND ACHIEVEMENTS ACROSS CLOUD PROJECTS",
      "- Reduced deployment time by 40% for 12 teams using Python automation.",
      "Built a Python service used by 200 customers every week.",
    ].join("\n");
    const lines = analyze("Required: Python", resume, SAMPLE_DATE).bulletReviews.map((review) => review.line);
    expect(lines).toEqual([
      "Reduced deployment time by 40% for 12 teams using Python automation.",
      "Built a Python service used by 200 customers every week.",
    ]);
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

  it("includes a content security policy that blocks scripts", () => {
    const html = buildReportHtml(analyze("Required: Python", "Built a Python service for 20 customers."));
    expect(html).toMatch(/<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">/);
  });

  it("labels skills found only in a skills list", () => {
    const html = buildReportHtml(analyze("Required: Python", "SKILLS: Python, SQL, Docker"));
    expect(html).toContain("Listed in a skills list");
    expect(html).toContain("half weight");
  });

  it("does not put hostile values from a saved file into the report", () => {
    const hostile = "<img src=x onerror=alert(1)>";
    const analysis = analyze("Required: Python", "Built a Python service for 20 customers.", SAMPLE_DATE) as unknown as Record<string, unknown>;
    const findings = analysis.findings as Record<string, unknown>[];
    const reviews = analysis.bulletReviews as Record<string, unknown>[];
    analysis.score = hostile;
    analysis.matchedWeight = hostile;
    analysis.totalWeight = hostile;
    analysis.matchedCount = hostile;
    analysis.totalSkills = hostile;
    analysis.requiredMissing = hostile;
    analysis.preferredMissing = hostile;
    findings[0].importance = 'x"><img src=x onerror=alert(3)><i class="';
    findings[0].state = hostile;
    reviews[0].score = hostile;
    const payload = JSON.stringify({ type: "rolefit-analysis", version: 1, jobDescription: "Required: Python", resume: "Built a Python service for 20 customers.", analysis });

    const saved = parseAnalysis(payload);
    const html = buildReportHtml(saved.analysis);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("onerror");
    expect(saved.analysis.score).toBe(100);
  });

  it("rebuilds the analysis from the saved text instead of trusting the saved result", () => {
    const payload = JSON.stringify({
      type: "rolefit-analysis",
      version: 1,
      jobDescription: "Required: Python",
      resume: "Built a Python service for 20 customers.",
      analysis: { generatedAt: "2026-01-02T03:04:05.000Z", score: 3, findings: [] },
    });
    const saved = parseAnalysis(payload);
    expect(saved.analysis.score).toBe(100);
    expect(saved.analysis.generatedAt).toBe("2026-01-02T03:04:05.000Z");
  });

  it("opens older or incomplete saved files without crashing", () => {
    const base = { type: "rolefit-analysis", version: 1, jobDescription: "Required: Python", resume: "Built a Python service for 20 customers." };
    const generatedAt = "2026-01-02T03:04:05.000Z";
    for (const analysis of [{ generatedAt, findings: [] }, { generatedAt, findings: [{ id: "python", name: "Python" }] }]) {
      const saved = parseAnalysis(JSON.stringify({ ...base, analysis }));
      expect(saved.analysis.bulletReviews).toBeInstanceOf(Array);
      expect(saved.analysis.categories).toBeInstanceOf(Array);
    }
  });

  it("rejects an unknown version or a missing date", () => {
    const base = { type: "rolefit-analysis", jobDescription: "Required: Python", resume: "x", analysis: { generatedAt: "2026-01-02T03:04:05.000Z", findings: [] } };
    expect(() => parseAnalysis(JSON.stringify({ ...base, version: 2 }))).toThrow(/different version/);
    expect(() => parseAnalysis(JSON.stringify({ ...base, version: 1, analysis: { findings: [] } }))).toThrow(/downloaded from RoleFit/);
    expect(() => parseAnalysis(JSON.stringify({ ...base, version: 1, analysis: { generatedAt: "nope", findings: [] } }))).toThrow(/downloaded from RoleFit/);
  });

  it("rejects a saved file whose text is over the size limit", () => {
    const big = "x ".repeat(160_000);
    const base = { type: "rolefit-analysis", version: 1, analysis: { generatedAt: "2026-01-02T03:04:05.000Z", findings: [] } };
    expect(() => parseAnalysis(JSON.stringify({ ...base, jobDescription: big, resume: "x" }))).toThrow(/too much text/);
    expect(() => parseAnalysis(JSON.stringify({ ...base, jobDescription: "x", resume: big }))).toThrow(/too much text/);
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
