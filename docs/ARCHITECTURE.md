# Architecture

## Principles

1. **Evidence before generation.** A match or gap must point to a line in the job description or resume.
2. **No invented experience.** The first version does not rewrite a resume or generate claims.
3. **Private by default.** Parsing, analysis and reports run locally in the browser.
4. **A deterministic baseline before AI.** Any future semantic or generative feature must be compared with this baseline.

## Delivered design

```mermaid
flowchart LR
  JD[Job description] --> A[Analyzer]
  FILE[PDF / DOCX / TXT / MD] --> P[Browser file parsers]
  PASTE[Pasted resume] --> A
  P --> A
  R[Versioned skill taxonomy] --> A
  A --> F[Skill findings + evidence]
  A --> B[Bullet writing prompts]
  F --> UI[React results UI]
  B --> UI
  UI --> HTML[Standalone HTML report]
  UI --> JSON[Saved analysis JSON]
```

There is no application server, account system, database or third-party runtime service. The production build is a static site plus a locally bundled PDF worker.

## Scoring

Required skills weigh 3, skills mentioned outside those sections weigh 2, and preferred skills weigh 1. A skill whose only resume evidence is a skills list counts for half its weight. The score is:

```text
100 × sum(credit of skills with resume evidence) / sum(weight of all skills in the job description)
```

where credit is the full weight, or half the weight for a skill found only in a skills list.

The formula and evidence are visible in the UI and report. A missing skill is a prompt to check experience, not proof that a candidate is unsuitable.

## Decisions

| Decision | Choice | Reason |
|---|---|---|
| Runtime | React and TypeScript in the browser | No upload is needed, and the first product works offline after loading. |
| PDF parsing | PDF.js with a bundled worker | No external service and no CDN dependency. |
| DOCX parsing | Mammoth in the browser | Extracts text without sending a resume to a server. |
| Matching | Alias patterns and a versioned taxonomy | Every result is explainable and testable. |
| Scoring | Transparent weighted coverage | A reviewer can reproduce the result by hand. |
| Saved work | HTML and JSON downloads | The user controls their data and can reopen it without an account. Opening a JSON file recomputes the analysis from the saved texts, so the stored result is never trusted. |
| Content security policy | A meta CSP in the app and in the downloaded report | The app needs only its own scripts and PDF worker. The report needs no scripts at all. |
| AI rewriting | Not included in the first version | Generated claims are a correctness and integrity risk for a resume. |
