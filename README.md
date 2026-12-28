# RoleFit

**A private, evidence-first Resume-to-JD gap analyzer.**

Paste a job description, upload or paste a resume, and see which requirements have evidence and which are missing. Download a standalone report or save the analysis to reopen later.

The workbench has three steps: job description, resume, then analysis. No account, upload, analytics or AI service. Resume files are parsed in the browser and never sent to a server.

<picture>
  <source media="(max-width: 640px)" srcset="docs/images/mobile.png">
  <img src="docs/images/desktop.png" alt="RoleFit analysis screen">
</picture>

## Try it

Requires Node.js 20 or later.

```
cd resume-jd-analyzer
npm ci
npm run dev -- --host 127.0.0.1
```

Open the local URL printed by Vite. Sample data is loaded so the analysis is visible immediately.

## What it does

- Extracts text from PDF, DOCX, TXT and Markdown resumes in the browser.
- Detects required, preferred and mentioned skills using a transparent keyword taxonomy.
- Shows up to three job lines and three resume lines behind each match or gap.
- Calculates weighted keyword coverage: required skills weigh 3, other skills 2 and preferred skills 1. A skill found only in a skills list counts at half weight and is labelled.
- Reviews resume bullets for action verbs, measurable outcomes and length.
- Downloads a self-contained HTML report and a JSON analysis that can be loaded again.

The score is a writing aid, not an assessment of ability. RoleFit does not invent experience or claim that a keyword equals competence.

## Design

```text
job description ─┐
                 ├─► local skill extraction ─► weighted match ─► evidence report
resume / file ───┘          │                       │
                            └─ categories ──────────┘
```

The first version is intentionally deterministic and explainable. Every finding can be traced to a line in the input.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for decisions.

## Verify it

```
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The unit tests cover matching, negation, job-description sections, skills lists, weighting, empty inputs, bullet feedback, file-size limits, saved-file handling and report safety. Playwright runs against the production build (`npm run build` then `npm run preview`) and covers editing and re-analyzing, downloading and reopening the report, saving and reloading an analysis, a tampered saved file, PDF/DOCX/TXT extraction, oversized files, and mobile layout.

## Current limits

- Keyword and alias matching, not semantic understanding.
- Section detection is heuristic. Unusual job-description layouts may be misclassified.
- Negation only covers phrases like "no experience with X", "never used X" and "not familiar with X". Years of experience are not compared.
- Text is capped at 300,000 characters and PDFs at 30 pages.
- Scanned PDFs without a text layer are not supported; paste the text instead.
- Bullet scores are writing prompts, not quality judgments.
- No AI rewriting, semantic fit scoring or interview prediction.

See [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Security and privacy

- No third-party scripts, remote fonts, cookies or analytics.
- No file or text leaves the browser.
- Downloaded reports contain no scripts, and carry a content security policy that blocks them.
- The app page has its own content security policy that allows only its own scripts and PDF worker.
- Opening a saved analysis recomputes the result from the saved text, so an edited file cannot inject content. A file saved by an older version is scored again with the current rules, so its score can differ from the one it was saved with.

## Licence

MIT
