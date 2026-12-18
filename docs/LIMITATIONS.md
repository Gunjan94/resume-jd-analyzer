# Limitations

RoleFit is a text comparison tool. It does not know whether a person can do a job.

## Matching

- The taxonomy is a hand-written list of skills and aliases. It will miss unfamiliar tools, new services and domain-specific terms.
- A keyword can appear in a different context. "Migration" in a resume does not necessarily mean cloud migration.
- A skill that is absent from the resume may exist in practice but be described with different words.
- A skill that is present may be copied from a project description rather than the person's own work.
- Required, preferred and mentioned classifications depend on headings and phrases. Non-standard layouts may be wrong.

## Files

- PDF extraction needs a text layer. Scanned image PDFs are not supported and must be pasted instead.
- Multi-column PDFs and tables can produce text in an unexpected order.
- DOCX extraction reads text, not images, text boxes or comments.
- The 8 MB file limit is a browser-safety guard, not a document standard.

## Writing review

- Bullet scores use simple patterns for action verbs, metrics and length. They do not assess truth, relevance or impact.
- A long bullet can be appropriate, and a short bullet can be strong. Treat suggestions as prompts.
- RoleFit never verifies a metric or claim.

## Scoring

- Weighting is deliberately simple. It does not measure seniority, depth, recency or quality of experience.
- The score should not be used as an automated hiring or rejection threshold.
- A high score can reflect keyword overlap rather than fit. A low score can reflect wording rather than missing ability.

## Product

- No AI rewriting, semantic matching, interview prediction, job-board integration or applicant tracking system integration.
- No cloud deployment, accounts, sharing or server-side saved history.
- No formal accessibility audit yet. The UI has labels, keyboard controls and a responsive layout, but needs an independent accessibility review.
- No real-world evaluation corpus. Precision and recall are not measured.
