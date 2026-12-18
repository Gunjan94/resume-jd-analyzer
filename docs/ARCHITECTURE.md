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

Required skills weigh 3, skills mentioned outside those sections weigh 2, and preferred skills weigh 1. The score is:

```text
100 × sum(weight of skills with resume evidence) / sum(weight of all skills in the job description)
```

The formula and evidence are visible in the UI and report. A missing skill is a prompt to check experience, not proof that a candidate is unsuitable.

## Decisions

| Decision | Choice | Reason |
|---|---|---|
| Runtime | React and TypeScript in the browser | No upload is needed, and the first product works offline after loading. |
| PDF parsing | PDF.js with a bundled worker | No external service and no CDN dependency. |
| DOCX parsing | Mammoth in the browser | Extracts text without sending a resume to a server. |
| Matching | Alias patterns and a versioned taxonomy | Every result is explainable and testable. |
| Scoring | Transparent weighted coverage | A reviewer can reproduce the result by hand. |
| Saved work | HTML and JSON downloads | The user controls their data and can reopen it without an account. |
| AI rewriting | Not included in the first version | Generated claims are a correctness and integrity risk for a resume. |

## Optional AWS path

A deployed AWS version would use S3 and CloudFront for the static site, with an optional API Gateway and Lambda endpoint for Amazon Bedrock. That path has not been built or deployed.

The AI boundary is deliberately narrow:

1. The deterministic analyzer computes matches, gaps and evidence.
2. The model receives only the minimum text needed for a rewriting suggestion.
3. Suggestions must cite an existing resume line.
4. The UI must show the original line beside every suggestion.
5. The user accepts or rejects each suggestion.
6. No new skill or metric is allowed unless it appears in the user's source text.

A future deployment must add explicit retention controls, encryption, access logs with redaction, request limits and a delete policy before it is used with real resumes.

## Adapting it for a team

- The taxonomy is data. A team can add its own skills and aliases through a pull request.
- Every analysis exposes its inputs and score, so a recruiter or hiring manager can challenge it.
- The same analyzer can run in a Lambda for a batch workflow, but batch storage of resumes requires a separate privacy review.
- Evaluation should include a labelled set of real job and resume pairs, false-positive and false-negative rates by skill, and reviewer agreement. None of that exists yet.

## Roadmap

| Step | Done when |
|---|---|
| 1. Local analyzer | File extraction, evidence, scoring and downloads work in the browser. Done. |
| 2. Static hosting | A personal AWS CDK stack deploys the static build with no Amazon account or credentials. Not started. |
| 3. Evaluation corpus | Precision and recall by skill are measured on an agreed labelled set, with failures documented. Not started. |
| 4. Optional AI suggestions | Suggestions cite source lines, preserve all facts, and pass human review. Not started. |
