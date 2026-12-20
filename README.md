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
- Shows the exact job and resume lines behind every match or gap.
- Calculates weighted keyword coverage: required skills weigh 3, other skills 2 and preferred skills 1.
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

The first version is intentionally deterministic and explainable. Every finding can be traced to a line in the input. A future AI tailoring service, if added, would be optional and would not be allowed to change evidence or add skills.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for decisions and the optional AWS path.

## Verify it

```
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The unit tests cover matching, weighting, empty inputs, bullet feedback and report safety. Playwright covers editing and re-analyzing, downloading and reopening the report, saving and reloading an analysis, PDF/DOCX/TXT extraction, and mobile layout.

## Current limits

- Keyword and alias matching, not semantic understanding.
- Section detection is heuristic. Unusual job-description layouts may be misclassified.
- Scanned PDFs without a text layer are not supported; paste the text instead.
- Bullet scores are writing prompts, not quality judgments.
- No AI rewriting, semantic fit scoring or interview prediction.

See [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Security and privacy

- No third-party scripts, remote fonts, cookies or analytics.
- No file or text leaves the browser.
- Downloaded reports contain no scripts.
- Dependency installation uses the public npm registry, not a corporate registry.

## Licence

MIT
