import { CATEGORIES, SKILLS, type Skill, type SkillCategory } from "./skills";

export type Importance = "required" | "mentioned" | "preferred";
export type MatchState = "matched" | "missing";

export interface SkillFinding {
  id: string;
  name: string;
  category: SkillCategory;
  aliases: string[];
  importance: Importance;
  weight: number;
  state: MatchState;
  jobEvidence: string[];
  resumeEvidence: string[];
}

export interface CategoryScore {
  category: SkillCategory;
  totalWeight: number;
  matchedWeight: number;
  score: number;
  matched: number;
  total: number;
}

export interface BulletReview {
  line: string;
  score: number;
  feedback: string[];
}

export interface Analysis {
  jobTitle: string;
  score: number;
  totalWeight: number;
  matchedWeight: number;
  requiredMissing: number;
  preferredMissing: number;
  matchedCount: number;
  totalSkills: number;
  findings: SkillFinding[];
  categories: CategoryScore[];
  bulletReviews: BulletReview[];
  jobLineCount: number;
  resumeLineCount: number;
  generatedAt: string;
}

const WEIGHTS: Record<Importance, number> = { required: 3, mentioned: 2, preferred: 1 };

const REQUIRED_PATTERN = /\b(required|must have|must-have|essential|minimum qualifications?|mandatory|proficien(?:t|cy)|strong experience)\b/i;
const PREFERRED_PATTERN = /\b(preferred|nice to have|nice-to-have|desirable|bonus|plus|good to have|would be an advantage)\b/i;
const REQUIRED_HEADING = /^(required|minimum|basic|must[- ]have|what you need|qualifications)/i;
const PREFERRED_HEADING = /^(preferred|nice[- ]to[- ]have|bonus|good[- ]to[- ]have|desired)/i;
const ACTION_VERBS = /\b(built|created|designed|delivered|developed|implemented|launched|led|migrated|reduced|increased|improved|automated|deployed|integrated|optimized|optimised|architected|scaled|resolved|owned|drove|saved|cut|grew|shipped|established)\b/i;
const METRIC_PATTERN = /(\d+(?:\.\d+)?\s*%|\$\s?\d+|\b\d+[x×]\b|\b\d+(?:,\d{3})+\b|\b\d+\s?(?:ms|seconds?|minutes?|hours?|days?|weeks?|months?|users?|customers?|requests?|transactions?|teams?|people|services?|countries|regions|engineers?)\b)/i;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function aliasPattern(alias: string): RegExp {
  const escaped = escapeRegex(alias).replace(/\s+/g, "\\s+");
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "i");
}

const COMPILED = new Map<string, RegExp[]>();
for (const skill of SKILLS) {
  COMPILED.set(
    skill.id,
    skill.aliases.map((alias) => aliasPattern(alias)),
  );
}

export function lineHasSkill(line: string, skill: Skill): boolean {
  return (COMPILED.get(skill.id) ?? []).some((pattern) => pattern.test(line));
}

export function cleanText(text: string): string {
  return text
    .replace(/\u0000/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u2022\u25cf\u25aa]/g, "\n• ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function splitLines(text: string): string[] {
  return cleanText(text)
    .split("\n")
    .map((line) => line.replace(/^[•*\-\u2013\u2014]\s*/, "").trim())
    .filter((line) => line.length > 1);
}

function snippet(line: string, max = 320): string {
  const oneLine = line.replace(/\s+/g, " ").trim();
  return oneLine.length > max ? `${oneLine.slice(0, max - 1)}…` : oneLine;
}

function jobTitle(lines: string[]): string {
  const candidate = lines.find((line) => line.length >= 3 && line.length <= 140 && !line.includes("@"));
  return candidate ?? "Target role";
}

function importanceForLines(lines: string[]): Map<string, { importance: Importance; evidence: string[] }> {
  const result = new Map<string, { importance: Importance; evidence: string[] }>();
  let section: "required" | "preferred" | null = null;
  for (const line of lines) {
    if (line.length < 100) {
      if (REQUIRED_HEADING.test(line) && !PREFERRED_HEADING.test(line)) section = "required";
      else if (PREFERRED_HEADING.test(line)) section = "preferred";
    }
    let importance: Importance = section ?? "mentioned";
    if (PREFERRED_PATTERN.test(line)) importance = "preferred";
    else if (REQUIRED_PATTERN.test(line)) importance = "required";

    for (const skill of SKILLS) {
      if (!lineHasSkill(line, skill)) continue;
      const existing = result.get(skill.id);
      if (existing) {
        if (WEIGHTS[importance] > WEIGHTS[existing.importance]) existing.importance = importance;
        if (existing.evidence.length < 3 && !existing.evidence.includes(snippet(line))) {
          existing.evidence.push(snippet(line));
        }
      } else {
        result.set(skill.id, { importance, evidence: [snippet(line)] });
      }
    }
  }
  return result;
}

function bulletReviews(lines: string[]): BulletReview[] {
  return lines
    .filter((line) => line.length >= 35 && line.length <= 500)
    .slice(0, 12)
    .map((line) => {
      const feedback: string[] = [];
      if (!ACTION_VERBS.test(line)) feedback.push("Start with a specific action you took.");
      if (!METRIC_PATTERN.test(line)) feedback.push("Add scale or a measurable result if accurate.");
      const wordCount = line.split(/\s+/).length;
      if (wordCount < 8) feedback.push("Add what you built and why it mattered.");
      if (wordCount > 45) feedback.push("Split this into two shorter bullets.");
      let score = 40;
      if (ACTION_VERBS.test(line)) score += 20;
      if (METRIC_PATTERN.test(line)) score += 25;
      if (wordCount >= 10 && wordCount <= 35) score += 15;
      return { line, score: Math.min(score, 100), feedback };
    });
}

export function analyze(jobDescription: string, resume: string, generatedAt = new Date()): Analysis {
  const jobLines = splitLines(jobDescription);
  const resumeLines = splitLines(resume);
  const jobMatches = importanceForLines(jobLines);

  const resumeMatches = new Map<string, string[]>();
  for (const skill of SKILLS) {
    const evidence: string[] = [];
    for (const line of resumeLines) {
      if (lineHasSkill(line, skill) && !evidence.includes(snippet(line)) && evidence.length < 3) {
        evidence.push(snippet(line));
      }
    }
    if (evidence.length) resumeMatches.set(skill.id, evidence);
  }

  const findings: SkillFinding[] = [];
  for (const skill of SKILLS) {
    const job = jobMatches.get(skill.id);
    if (!job) continue;
    const resumeEvidence = resumeMatches.get(skill.id) ?? [];
    findings.push({
      id: skill.id,
      name: skill.name,
      category: skill.category,
      aliases: skill.aliases,
      importance: job.importance,
      weight: WEIGHTS[job.importance],
      state: resumeEvidence.length ? "matched" : "missing",
      jobEvidence: job.evidence,
      resumeEvidence,
    });
  }

  findings.sort((a, b) => {
    if (a.state !== b.state) return a.state === "missing" ? -1 : 1;
    if (b.weight !== a.weight) return b.weight - a.weight;
    return a.name.localeCompare(b.name);
  });

  const totalWeight = findings.reduce((sum, finding) => sum + finding.weight, 0);
  const matchedWeight = findings.reduce((sum, finding) => sum + (finding.state === "matched" ? finding.weight : 0), 0);
  const categories = CATEGORIES.map((category) => {
    const inCategory = findings.filter((finding) => finding.category === category);
    const total = inCategory.reduce((sum, finding) => sum + finding.weight, 0);
    const matched = inCategory.reduce((sum, finding) => sum + (finding.state === "matched" ? finding.weight : 0), 0);
    return {
      category,
      totalWeight: total,
      matchedWeight: matched,
      score: total ? Math.round((matched / total) * 100) : 0,
      matched: inCategory.filter((finding) => finding.state === "matched").length,
      total: inCategory.length,
    };
  }).filter((category) => category.total > 0);

  return {
    jobTitle: jobTitle(jobLines),
    score: totalWeight ? Math.round((matchedWeight / totalWeight) * 100) : 0,
    totalWeight,
    matchedWeight,
    requiredMissing: findings.filter((finding) => finding.state === "missing" && finding.importance === "required").length,
    preferredMissing: findings.filter(
      (finding) => finding.state === "missing" && finding.importance === "preferred",
    ).length,
    matchedCount: findings.filter((finding) => finding.state === "matched").length,
    totalSkills: findings.length,
    findings,
    categories,
    bulletReviews: bulletReviews(resumeLines),
    jobLineCount: jobLines.length,
    resumeLineCount: resumeLines.length,
    generatedAt: generatedAt.toISOString(),
  };
}

export function recommendation(finding: SkillFinding): string {
  if (finding.state === "matched") {
    return `Keep the ${finding.name} evidence easy to find. Lead with what you built and the result.`;
  }
  const level = finding.importance === "required" ? "Required" : finding.importance === "preferred" ? "Preferred" : "Mentioned";
  return `${level} gap: add ${finding.name} only if you can describe real work. Use a bullet with the problem, your action and a measurable result. Do not add the keyword on its own.`;
}

export function importanceLabel(importance: Importance): string {
  return importance === "required" ? "Required" : importance === "preferred" ? "Preferred" : "Mentioned";
}
