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
  /** True when every resume line that mentions the skill is part of a skills list. */
  listedOnly: boolean;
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
/** A skill that appears only in a skills list counts for half its weight. */
const LISTED_ONLY_FACTOR = 0.5;

const REQUIRED_PATTERN = /\b(required|must have|must-have|essential|minimum qualifications?|mandatory|proficien(?:t|cy)|strong experience)\b/gi;
const PREFERRED_PATTERN = /\b(?:preferred|nice to have|nice-to-have|desirable|bonus|a plus|good to have|would be an advantage)\b|\(plus\)|\bplus[.)]*$/i;
const REQUIRED_HEADING = /^(?:(?:required|minimum|basic|essential|mandatory|must[- ]have)(?: (?:qualifications?|requirements?|skills|experience))?|qualifications|requirements|what you(?:'ll| will)? need|what we(?:'re| are) looking for|who you are|you bring|you have)$/;
const PREFERRED_HEADING = /^(?:(?:preferred|desired|desirable|bonus|nice[- ]to[- ]haves?|good[- ]to[- ]haves?)(?: (?:qualifications?|requirements?|skills|experience|points))?|extra credit|pluses)$/;
const PREFERRED_MARKER = /\s+(?=(?:nice[- ]to[- ]haves?|preferred(?: (?:qualifications?|skills))?|bonus(?: points)?)\s*:)/i;
const RESET_HEADING = /^(?:(?:key |main )?responsibilit(?:y|ies)|what you(?:'ll| will) (?:do|be doing)|your responsibilities|duties|day[- ]to[- ]day|your impact|who we are|compensation(?: (?:and|&) benefits)?|location|the opportunity|our tech stack|why you(?:'ll| will) love it|the role|the team|about(?: .*)?|(?:our )?benefits(?: (?:and|&) perks)?|perks(?: (?:and|&) benefits)?|what we offer|why join us|what success looks like|overview)$/;
const SKILLS_HEADING = /^(?:(?:technical|key|core|relevant) )?(?:skills|technologies|tech stack|tools(?: (?:and|&) technologies)?|competencies)$/;
const RESUME_HEADING = /^(?:summary|profile|objective|(?:work |professional |relevant )?experience|employment(?: history)?|projects?|education|certifications?|certificates|achievements|awards|publications|languages|interests|references|volunteering)$/;
const ACTION_WORDS = "built|created|designed|delivered|developed|implemented|launched|led|migrated|reduced|increased|improved|automated|deployed|integrated|optimized|optimised|architected|scaled|resolved|owned|drove|saved|cut|grew|shipped|established";
const ACTION_VERBS = new RegExp(`\\b(?:${ACTION_WORDS})\\b`, "i");
const ACTION_START = new RegExp(`^(?:${ACTION_WORDS})\\b`, "i");
const METRIC_PATTERN = /(\d+(?:\.\d+)?\s*%|\$\s?\d+|\b\d+[x×]\b|\b\d+(?:,\d{3})+\b|\b\d+\s?(?:ms|seconds?|minutes?|hours?|days?|weeks?|months?|users?|customers?|requests?|transactions?|teams?|people|services?|countries|regions|engineers?)\b)/i;
const NEGATOR = /^(?:no|not|never|without)$|n't$/;
const NEGATION_WINDOW = 4;
/** How far back from a match to look. A negating phrase is only a few words long. */
const LOOKBACK_CHARS = 100;
const EXPERIENCE = "(?:experience|exposure|knowledge|familiarity|expertise|background)";
const QUALIFIER = "(?:(?:prior|any|professional|hands-on|commercial|practical|direct|real)\\s+)*";
const PREPOSITION = "(?:\\s+(?:with|of|in|on|using|at))?";
const NEGATING_FRAME = [
  `(?:no|little|zero)\\s+${QUALIFIER}${EXPERIENCE}${PREPOSITION}`,
  `(?:never|haven't|hasn't|hadn't|didn't|don't|(?:have|has|had|did|do) not)\\s+(?:used|worked|touched|written|built|seen|tried|deployed|run|ran)${PREPOSITION}`,
  `without\\s+${QUALIFIER}(?:${EXPERIENCE}${PREPOSITION})?`,
  `not\\s+(?:familiar|experienced|proficient|comfortable|skilled)${PREPOSITION}`,
  `(?:lack|lacks|lacking)(?:\\s+of)?\\s+${QUALIFIER}(?:${EXPERIENCE}${PREPOSITION})?`,
].join("|");
const LIST_ITEM = "(?:[a-z0-9.+#/-]+(?:\\s[a-z0-9.+#/-]+){0,2}(?:,\\s*(?:(?:or|and|nor)\\s+)?|\\s+(?:or|and|nor)\\s+|\\s*[/&]\\s*))*";
/** A negating have/know/use phrase, then any skills already listed, right before the match. */
const NEGATED_TAIL = new RegExp(`(?:^|[^a-z0-9'])(?:${NEGATING_FRAME})\\s*${LIST_ITEM}$`);
const NEGATION_SENTENCE_BREAK = /[.;!?]\s+/g;

interface Line {
  text: string;
  bullet: boolean;
}

interface ResumeLine extends Line {
  listed: boolean;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function aliasPattern(alias: string): RegExp {
  const escaped = escapeRegex(alias).replace(/\s+/g, "\\s+");
  return new RegExp(`(?<![a-z0-9])${escaped}s?(?![a-z0-9])`, "gi");
}

const COMPILED = new Map<string, RegExp[]>();
for (const skill of SKILLS) {
  COMPILED.set(skill.id, [...skill.aliases.map((alias) => aliasPattern(alias)), ...(skill.patterns ?? [])]);
}

/** The sentence text in the short stretch before `index`. Never looks at the rest of the line. */
function tailBefore(text: string, index: number): string {
  const start = Math.max(0, index - LOOKBACK_CHARS);
  let tail = text.slice(start, index);
  if (start > 0) tail = tail.replace(/^\S*/, "");
  const breaks = [...tail.matchAll(NEGATION_SENTENCE_BREAK)];
  const last = breaks[breaks.length - 1];
  if (last) tail = tail.slice(last.index + last[0].length);
  return tail.toLowerCase().replace(/’/g, "'");
}

/** True when the skill at `index` is introduced by a phrase such as "no experience with" or "never used". */
function negatedBefore(text: string, index: number): boolean {
  return NEGATED_TAIL.test(tailBefore(text, index));
}

/** True when a negating word sits within a few words before a cue such as "required", as in "is not required". */
function negatedCue(text: string, index: number): boolean {
  const words = tailBefore(text, index).split(/\s+/).filter(Boolean).slice(-NEGATION_WINDOW);
  return words.some((word) => NEGATOR.test(word.replace(/^[("']+|[,:)"']+$/g, "")));
}

/** Index of the first mention of the skill in the line, or -1. */
function skillIndex(line: string, skill: Skill, skipNegated: boolean): number {
  let first = -1;
  for (const pattern of COMPILED.get(skill.id) ?? []) {
    for (const match of line.matchAll(pattern)) {
      if (skipNegated && negatedBefore(line, match.index)) continue;
      if (first < 0 || match.index < first) first = match.index;
      break;
    }
  }
  return first;
}

export function lineHasSkill(line: string, skill: Skill, skipNegated = false): boolean {
  return skillIndex(line, skill, skipNegated) >= 0;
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

function parseLines(text: string): Line[] {
  return cleanText(text)
    .split("\n")
    .map((raw) => {
      const trimmed = raw.trim();
      const stripped = trimmed.replace(/^[•*\-\u2013\u2014](?!\*)\s*/, "");
      return { text: stripped.replace(/\s+/g, " ").trim(), bullet: stripped !== trimmed };
    })
    .filter((line) => line.text.length > 1);
}

export function splitLines(text: string): string[] {
  return parseLines(text).map((line) => line.text);
}

/** Shortens a long line to a window around the matched skill. */
function snippet(line: string, at: number, max = 320): string {
  if (line.length <= max) return line;
  const start = Math.max(0, Math.min(at - Math.floor(max / 2), line.length - max));
  const end = Math.min(line.length, start + max);
  return `${start > 0 ? "…" : ""}${line.slice(start, end).trim()}${end < line.length ? "…" : ""}`;
}

/** The lower-case label of a heading line, or null for body text and bullets. */
function headingLabel(line: Line): string | null {
  if (line.bullet) return null;
  // Drop markdown marks: "## Requirements", "**Requirements**", "**Requirements:** ...".
  const text = line.text.replace(/^[#*_]+\s*/, "").replace(/[*_]+(?=:)|(?<=:)[*_]+|[*_]+$/g, "");
  const inline = /^([^:]{1,50}):(?:\s|$)/.exec(text);
  if (!inline && /[.!?;,]$/.test(text)) return null;
  const label = inline ? inline[1] : text;
  if (label.split(" ").length > 8) return null;
  return label.toLowerCase().replace(/’/g, "'").trim();
}

function looksLikeSkillList(text: string): boolean {
  const items = text.replace(/^[^:]{1,30}:\s*/, "").split(/\s*[,;|•·]\s*/).filter(Boolean);
  return items.length >= 3 && items.every((item) => item.split(" ").length <= 4) && !ACTION_VERBS.test(text);
}

function markSkillLists(lines: Line[]): ResumeLine[] {
  let inSkills = false;
  return lines.map((line) => {
    const label = headingLabel(line);
    if (label !== null && SKILLS_HEADING.test(label)) inSkills = true;
    else if (label !== null && RESUME_HEADING.test(label)) inSkills = false;
    return { ...line, listed: (inSkills && !ACTION_VERBS.test(line.text)) || looksLikeSkillList(line.text) };
  });
}

function jobTitle(lines: Line[]): string {
  const candidate = lines
    .map((line) => line.text)
    .find((line) => line.length >= 3 && line.length <= 140 && !line.includes("@"));
  return candidate ?? "Target role";
}

function importanceForLines(lines: Line[]): Map<string, { importance: Importance; evidence: string[] }> {
  const result = new Map<string, { importance: Importance; evidence: string[] }>();
  let section: "required" | "preferred" | null = null;
  const segments = lines.flatMap((line) => line.text.split(PREFERRED_MARKER).map((text) => ({ ...line, text })));
  for (const line of segments) {
    const label = headingLabel(line);
    if (label !== null) {
      if (PREFERRED_HEADING.test(label)) section = "preferred";
      else if (REQUIRED_HEADING.test(label)) section = "required";
      else if (RESET_HEADING.test(label)) section = null;
    }
    // A required cue wins over a preferred cue. "Not required" makes a skill preferred, not required.
    const requiredCues = [...line.text.matchAll(REQUIRED_PATTERN)];
    const requiredCue = requiredCues.some((cue) => !negatedCue(line.text, cue.index));
    let importance: Importance = section ?? "mentioned";
    if (requiredCue) importance = "required";
    else if (PREFERRED_PATTERN.test(line.text) || requiredCues.length) importance = "preferred";

    for (const skill of SKILLS) {
      const at = skillIndex(line.text, skill, false);
      if (at < 0) continue;
      const text = snippet(line.text, at);
      const existing = result.get(skill.id);
      if (existing) {
        if (WEIGHTS[importance] > WEIGHTS[existing.importance]) existing.importance = importance;
        if (existing.evidence.length < 3 && !existing.evidence.includes(text)) existing.evidence.push(text);
      } else {
        result.set(skill.id, { importance, evidence: [text] });
      }
    }
  }
  return result;
}

function bulletReviews(lines: Line[]): BulletReview[] {
  return lines
    .filter((line) => (line.bullet || ACTION_START.test(line.text)) && line.text.length >= 35 && line.text.length <= 500)
    .map((line) => line.text)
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

function resumeEvidenceFor(skill: Skill, lines: ResumeLine[]): { evidence: string[]; listedOnly: boolean } | null {
  const hits: { text: string; listed: boolean }[] = [];
  for (const line of lines) {
    const at = skillIndex(line.text, skill, true);
    if (at < 0) continue;
    const text = snippet(line.text, at);
    if (!hits.some((hit) => hit.text === text)) hits.push({ text, listed: line.listed });
  }
  if (!hits.length) return null;
  // Show lines from experience before lines from a skills list.
  const ordered = [...hits.filter((hit) => !hit.listed), ...hits.filter((hit) => hit.listed)];
  return { evidence: ordered.slice(0, 3).map((hit) => hit.text), listedOnly: hits.every((hit) => hit.listed) };
}

function credit(finding: SkillFinding): number {
  if (finding.state !== "matched") return 0;
  return finding.listedOnly ? finding.weight * LISTED_ONLY_FACTOR : finding.weight;
}

export function analyze(jobDescription: string, resume: string, generatedAt = new Date()): Analysis {
  const jobLines = parseLines(jobDescription);
  const resumeLines = markSkillLists(parseLines(resume));
  const jobMatches = importanceForLines(jobLines);

  const findings: SkillFinding[] = [];
  for (const skill of SKILLS) {
    const job = jobMatches.get(skill.id);
    if (!job) continue;
    const resumeMatch = resumeEvidenceFor(skill, resumeLines);
    findings.push({
      id: skill.id,
      name: skill.name,
      category: skill.category,
      aliases: skill.aliases,
      importance: job.importance,
      weight: WEIGHTS[job.importance],
      state: resumeMatch ? "matched" : "missing",
      listedOnly: resumeMatch?.listedOnly ?? false,
      jobEvidence: job.evidence,
      resumeEvidence: resumeMatch?.evidence ?? [],
    });
  }

  findings.sort((a, b) => {
    if (a.state !== b.state) return a.state === "missing" ? -1 : 1;
    if (b.weight !== a.weight) return b.weight - a.weight;
    return a.name.localeCompare(b.name);
  });

  const totalWeight = findings.reduce((sum, finding) => sum + finding.weight, 0);
  const matchedWeight = findings.reduce((sum, finding) => sum + credit(finding), 0);
  const categories = CATEGORIES.map((category) => {
    const inCategory = findings.filter((finding) => finding.category === category);
    const total = inCategory.reduce((sum, finding) => sum + finding.weight, 0);
    const matched = inCategory.reduce((sum, finding) => sum + credit(finding), 0);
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
  if (finding.state === "matched" && finding.listedOnly) {
    return `${finding.name} appears only in a skills list, so it counts at half weight. Add a bullet that shows real work with it and the result.`;
  }
  if (finding.state === "matched") {
    return `Keep the ${finding.name} evidence easy to find. Lead with what you built and the result.`;
  }
  const level = finding.importance === "required" ? "Required" : finding.importance === "preferred" ? "Preferred" : "Mentioned";
  return `${level} gap: add ${finding.name} only if you can describe real work. Use a bullet with the problem, your action and a measurable result. Do not add the keyword on its own.`;
}

export function importanceLabel(importance: Importance): string {
  return importance === "required" ? "Required" : importance === "preferred" ? "Preferred" : "Mentioned";
}
