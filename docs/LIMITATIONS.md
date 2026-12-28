# Limitations

RoleFit is a text comparison tool. It does not know whether a person can do a job.

## Matching

- The taxonomy is a hand-written list of skills and aliases. It will miss unfamiliar tools, new services and domain-specific terms.
- A keyword can appear in a different context. "Migration" in a resume does not necessarily mean cloud migration.
- A skill that is absent from the resume may exist in practice but be described with different words.
- A skill that is present may be copied from a project description rather than the person's own work.
- Required, preferred and mentioned classifications depend on headings and phrases. Non-standard layouts may be wrong. A heading is recognised only when it is short, has no bullet and matches a known title such as "Required qualifications" or "Responsibilities". Markdown marks (#, **, __) around a heading are ignored. Lines under an unknown heading keep the previous section. On a single line, "Nice to have:" or "Preferred:" starts the preferred part; other separators are not split.
- Negation covers a fixed set of phrases right before a skill: "no experience with", "no knowledge of", "never used", "never worked with", "without experience in", "not familiar with" and "lack of". It also covers every skill in a list that follows, such as "No experience with Python, SQL, or Docker". Only the 100 characters before the skill in the same sentence are read. Other wording, such as "unable to use Docker" or "Docker: none", still counts as a match. The same check stops "Kubernetes is not required" from making Kubernetes required.
- Years of experience are not read. "10+ years of Python" in the job description is met by a resume that mentions Python for one year.
- A skill that appears only in a skills list (a SKILLS section, or a line of three or more short comma-separated items) counts at half weight and is labelled. The list detection is a heuristic and can be wrong either way.
- Names that are also ordinary words are matched only in their usual form: "Go", "React", "Lambda", "REST" and "SAFe" with that capitalisation. A resume written as "built go services", "frontend in react", "REQUIRED: GO, REACT" or "wrote lambdas" misses the skill, except through longer aliases such as "golang", "react app" or "aws lambda". Lowercase "lambda functions" is not matched because it is also a Python term. "Go" is skipped before "to", "live", "through" and "for it", so "Go through the backlog" is not read as the language.

## Files

- PDF extraction needs a text layer. Scanned image PDFs are not supported and must be pasted instead.
- Multi-column PDFs and tables can produce text in an unexpected order.
- DOCX extraction reads text, not images, text boxes or comments.
- The 8 MB file limit is a browser-safety guard, not a document standard.
- Extracted text is capped at 300,000 characters, PDFs at 30 pages, and a DOCX whose XML parts add up to more than 5 MB is refused. The DOCX check reads sizes from the file header, so a file with falsified sizes can pass it. The cap protects the person using the page, not a shared server.
- A pasted job description or resume over 300,000 characters is refused.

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
- Evidence shows up to three lines per skill, centred on the match for long lines.
- No formal accessibility audit yet. The UI has labels, keyboard controls and a responsive layout, but needs an independent accessibility review.
- No real-world evaluation corpus. Precision and recall are not measured.
