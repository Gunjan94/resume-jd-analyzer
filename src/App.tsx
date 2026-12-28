import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { analyze, importanceLabel, recommendation, type Analysis, type SkillFinding } from "./analyzer";
import { ACCEPTED_EXTENSIONS, extractTextFromFile, MAX_FILE_BYTES, MAX_TEXT_CHARS } from "./extract";
import { downloadAnalysis, downloadReport, parseAnalysis } from "./report";
import { SAMPLE_JOB, SAMPLE_RESUME } from "./sample";
import "./styles.css";

type Filter = "all" | "missing" | "matched" | "required";

function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function FindingCard({ finding }: { finding: SkillFinding }) {
  return (
    <details className={`finding-card ${finding.state}`} open={finding.state === "missing" && finding.importance === "required"}>
      <summary>
        <span className="finding-main">
          <span className="finding-name">{finding.name}</span>
          <span className="finding-category">{finding.category}</span>
        </span>
        <span className="badges">
          <span className={`badge ${finding.importance}`}>{importanceLabel(finding.importance)}</span>
          <span className={`state-badge ${finding.state === "matched" && finding.listedOnly ? "listed" : finding.state}`}>
            {finding.state === "missing" ? "Not in resume" : finding.listedOnly ? "Listed in a skills list" : "Evidence found"}
          </span>
        </span>
      </summary>
      <div className="finding-body">
        <div className="evidence-grid">
          <div>
            <h3>Job description</h3>
            <ul>
              {finding.jobEvidence.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Resume evidence</h3>
            {finding.resumeEvidence.length ? (
              <ul>
                {finding.resumeEvidence.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : (
              <p className="no-evidence">No matching resume line found.</p>
            )}
          </div>
        </div>
        <p className="recommendation">{recommendation(finding)}</p>
      </div>
    </details>
  );
}

export default function App() {
  const [jobDescription, setJobDescription] = useState(SAMPLE_JOB);
  const [resume, setResume] = useState(SAMPLE_RESUME);
  const [analysis, setAnalysis] = useState<Analysis>(() => analyze(SAMPLE_JOB, SAMPLE_RESUME));
  const [stale, setStale] = useState(false);
  const [error, setError] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [showAll, setShowAll] = useState(false);
  const [step, setStep] = useState<"job" | "resume" | "results">("results");
  const fileRef = useRef<HTMLInputElement>(null);
  const savedRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    let findings = analysis.findings;
    if (filter === "missing") findings = findings.filter((finding) => finding.state === "missing");
    if (filter === "matched") findings = findings.filter((finding) => finding.state === "matched");
    if (filter === "required") findings = findings.filter((finding) => finding.importance === "required");
    return findings;
  }, [analysis, filter]);
  const visible = showAll ? filtered : filtered.slice(0, 10);

  const runAnalysis = () => {
    if (wordCount(jobDescription) < 20 || wordCount(resume) < 20) {
      setError("Add a fuller job description and resume, at least 20 words each.");
      return;
    }
    if (jobDescription.length > MAX_TEXT_CHARS || resume.length > MAX_TEXT_CHARS) {
      setError(`The job description and the resume must each be under ${MAX_TEXT_CHARS.toLocaleString("en-US")} characters. Paste only the relevant part.`);
      return;
    }
    setAnalysis(analyze(jobDescription, resume));
    setStale(false);
    setError("");
    setShowAll(false);
    setStep("results");
    setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  };

  const updateJob = (value: string) => {
    setJobDescription(value);
    setStale(true);
  };
  const updateResume = (value: string) => {
    setResume(value);
    setStale(true);
  };

  const loadSample = () => {
    setJobDescription(SAMPLE_JOB);
    setResume(SAMPLE_RESUME);
    setAnalysis(analyze(SAMPLE_JOB, SAMPLE_RESUME));
    setStale(false);
    setError("");
    setFilter("all");
    setStep("results");
  };

  const clearAll = () => {
    setJobDescription("");
    setResume("");
    setStale(true);
    setError("");
    setStep("job");
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    setExtracting(true);
    setError("");
    try {
      const text = await extractTextFromFile(file);
      updateResume(text);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not read that file.");
    } finally {
      setExtracting(false);
    }
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    await importFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const onDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    await importFile(event.dataTransfer.files?.[0]);
  };

  const onSavedFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const saved = parseAnalysis(await file.text());
      setJobDescription(saved.jobDescription);
      setResume(saved.resume);
      setAnalysis(saved.analysis);
      setStale(false);
      setError("");
      setFilter("all");
      setStep("results");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not open that analysis.");
    }
    event.target.value = "";
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#top">
          <span className="brand-mark">R</span>
          <span>RoleFit</span>
        </a>
        <span className="privacy-badge">
          <span className="privacy-dot" />
          Resumes never leave this browser
        </span>
      </header>

      <main id="top">
        <section className="intro">
          <p className="eyebrow">Resume-to-JD gap analyzer</p>
          <h1>Show the evidence. Close the real gaps.</h1>
          <p className="intro-copy">
            Compare a role with your resume, check the evidence behind every match, and download a private report.
          </p>
        </section>

        <section className="workspace-card">
          <div className="workspace-toolbar">
            <div>
              <h2>Your comparison</h2>
              <p>Three steps, one evidence report. Sample data is loaded.</p>
            </div>
            <div className="toolbar-actions">
              <button className="text-button" type="button" onClick={loadSample}>
                Load sample
              </button>
              <button className="text-button" type="button" onClick={clearAll}>
                Clear
              </button>
              <button className="text-button" type="button" onClick={() => savedRef.current?.click()}>
                Open saved analysis
              </button>
              <input ref={savedRef} className="visually-hidden" type="file" accept=".json" onChange={onSavedFile} />
            </div>
          </div>

          <nav className="step-nav" aria-label="Comparison steps">
            <button className={step === "job" ? "active" : ""} aria-current={step === "job" ? "step" : undefined} type="button" onClick={() => setStep("job")}>
              <span className="step-number">01</span>
              <span>
                <strong>Job description</strong>
                <small>{wordCount(jobDescription)} words</small>
              </span>
            </button>
            <button className={step === "resume" ? "active" : ""} aria-current={step === "resume" ? "step" : undefined} type="button" onClick={() => setStep("resume")}>
              <span className="step-number">02</span>
              <span>
                <strong>Resume</strong>
                <small>{wordCount(resume)} words</small>
              </span>
            </button>
            <button className={step === "results" ? "active" : ""} aria-current={step === "results" ? "step" : undefined} type="button" onClick={() => setStep("results")}>
              <span className="step-number">03</span>
              <span>
                <strong>Analysis</strong>
                <small>{analysis.score}% coverage</small>
              </span>
            </button>
          </nav>

          {step === "job" && (
            <div className="single-editor">
              <div className="editor-panel">
                <div className="editor-heading">
                  <div>
                    <span className="step-label">STEP 01</span>
                    <h3>Paste the full job description</h3>
                  </div>
                  <span className="word-count">{wordCount(jobDescription)} words</span>
                </div>
                <textarea
                  aria-label="Job description"
                  value={jobDescription}
                  onChange={(event) => updateJob(event.target.value)}
                  placeholder="Paste the full job description, including required and preferred qualifications."
                  spellCheck
                />
              </div>
              <div className="step-actions">
                <span>Include the qualifications section so the weighting is accurate.</span>
                <button className="primary-button" type="button" onClick={() => setStep("resume")}>
                  Continue to resume
                </button>
              </div>
            </div>
          )}

          {step === "resume" && (
            <div className="single-editor">
              <div className="editor-panel">
                <div className="editor-heading">
                  <div>
                    <span className="step-label">STEP 02</span>
                    <h3>Upload or paste your resume</h3>
                  </div>
                  <span className="word-count">{wordCount(resume)} words</span>
                </div>
                <div
                  className={`upload-zone ${extracting ? "busy" : ""}`}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={onDrop}
                >
                  <input
                    ref={fileRef}
                    className="visually-hidden"
                    type="file"
                    accept={ACCEPTED_EXTENSIONS.join(",")}
                    onChange={onFile}
                    aria-label="Upload resume"
                  />
                  <button className="upload-button" type="button" onClick={() => fileRef.current?.click()}>
                    {extracting ? "Reading file…" : "Upload resume"}
                  </button>
                  <span>
                    PDF, DOCX, TXT or MD, up to {MAX_FILE_BYTES / 1024 / 1024} MB. Parsed on this device.
                  </span>
                </div>
                <textarea
                  aria-label="Resume"
                  value={resume}
                  onChange={(event) => updateResume(event.target.value)}
                  placeholder="Paste your resume, or upload a file above."
                  spellCheck
                />
              </div>
              <div className="step-actions">
                <button className="secondary-button" type="button" onClick={() => setStep("job")}>
                  Back to job
                </button>
                <span>
                  {stale
                    ? "Inputs changed. Run the analysis to refresh the report."
                    : "Required skills weigh 3, other skills 2 and preferred skills 1."}
                </span>
                <button className="primary-button" type="button" onClick={runAnalysis}>
                  Analyze my fit
                </button>
              </div>
            </div>
          )}

          {step === "results" && (
            <p className="results-step-note">
              Reviewing the latest analysis. Use the steps above to change the job description or resume.
            </p>
          )}
          {error && (
            <p className="error-banner" role="alert">
              {error}
            </p>
          )}
        </section>

        <section className="results" id="results">
          <div className="results-header">
            <div>
              <p className="eyebrow">Analysis</p>
              <h2>{analysis.jobTitle}</h2>
            </div>
            <div className="download-actions">
              <button
                className="secondary-button"
                type="button"
                disabled={stale}
                onClick={() => downloadAnalysis(jobDescription, resume, analysis)}
              >
                Save analysis
              </button>
              <button className="primary-button" type="button" disabled={stale} onClick={() => downloadReport(analysis)}>
                Download report
              </button>
            </div>
          </div>

          {stale && (
            <div className="stale-banner">
              This is the previous analysis. Select <strong>Analyze my fit</strong> to include your latest changes.
            </div>
          )}

          <div className="score-grid">
            <div className="score-card">
              <div
                className="score-ring"
                style={{ background: `conic-gradient(var(--accent) ${analysis.score * 3.6}deg, #e4ebe5 0deg)` }}
              >
                <div className="score-center">
                  <strong>{analysis.score}%</strong>
                  <span>keyword coverage</span>
                </div>
              </div>
              <p>
                {analysis.matchedWeight} of {analysis.totalWeight} weighted points. A skill found only in a skills list
                counts half. This measures the text, not your ability.
              </p>
            </div>
            <div className="metric-grid">
              <div className="metric-card">
                <span>Skills with evidence</span>
                <strong>
                  {analysis.matchedCount} / {analysis.totalSkills}
                </strong>
              </div>
              <div className="metric-card alert">
                <span>Required gaps</span>
                <strong>{analysis.requiredMissing}</strong>
              </div>
              <div className="metric-card">
                <span>Preferred gaps</span>
                <strong>{analysis.preferredMissing}</strong>
              </div>
              <div className="metric-card">
                <span>Resume lines reviewed</span>
                <strong>{analysis.resumeLineCount}</strong>
              </div>
            </div>
          </div>

          <section className="result-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Where you stand</p>
                <h2>Evidence by skill</h2>
              </div>
              <div className="filters" role="group" aria-label="Filter skills">
                {(["all", "missing", "matched", "required"] as Filter[]).map((value) => (
                  <button
                    key={value}
                    className={`filter-button ${filter === value ? "active" : ""}`}
                    type="button"
                    onClick={() => {
                      setFilter(value);
                      setShowAll(false);
                    }}
                  >
                    {value === "all" ? "All" : value === "required" ? "Required" : value === "missing" ? "Gaps" : "Matched"}
                  </button>
                ))}
              </div>
            </div>
            {filtered.length ? (
              <>
                <div className="finding-list">
                  {visible.map((finding) => (
                    <FindingCard key={finding.id} finding={finding} />
                  ))}
                </div>
                {filtered.length > 10 && (
                  <button className="secondary-button show-more" type="button" onClick={() => setShowAll((value) => !value)}>
                    {showAll ? "Show fewer skills" : `Show all ${filtered.length} skills`}
                  </button>
                )}
              </>
            ) : (
              <p className="empty-state">
                {analysis.totalSkills
                  ? "No skills match this filter."
                  : "No tracked skills were found in the job description. Add the full qualifications section and try again."}
              </p>
            )}
          </section>

          <section className="result-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Writing prompts</p>
                <h2>Make strong evidence easier to see</h2>
              </div>
            </div>
            <div className="bullet-list">
              {analysis.bulletReviews.slice(0, 6).map((bullet) => (
                <article className="bullet-card" key={bullet.line}>
                  <div className="bullet-score">
                    <span>Bullet strength</span>
                    <strong>{bullet.score}</strong>
                  </div>
                  <div>
                    <p>{bullet.line}</p>
                    <ul>
                      {(bullet.feedback.length ? bullet.feedback : ["Clear action and result."]).map((feedback) => (
                        <li key={feedback}>{feedback}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
              {!analysis.bulletReviews.length && (
                <p className="empty-state">Add experience bullets to see writing prompts.</p>
              )}
            </div>
          </section>

          <section className="category-section">
            <h3>Coverage by category</h3>
            <div className="category-list">
              {analysis.categories.map((category) => (
                <div className="category-row" key={category.category}>
                  <div className="category-label">
                    <span>{category.category}</span>
                    <span>
                      {category.matched}/{category.total} matched
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${category.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="download-card">
            <div>
              <p className="eyebrow">Keep your work</p>
              <h2>Download the evidence report</h2>
              <p>
                The report includes matched and missing skills, the evidence found, and writing prompts. The saved
                analysis file lets you reopen and change this comparison later.
              </p>
            </div>
            <div className="download-actions">
              <button className="primary-button" type="button" disabled={stale} onClick={() => downloadReport(analysis)}>
                Download report
              </button>
              <button
                className="secondary-button"
                type="button"
                disabled={stale}
                onClick={() => downloadAnalysis(jobDescription, resume, analysis)}
              >
                Save analysis
              </button>
            </div>
          </section>
          <p className="disclaimer">
            RoleFit compares text. It does not know your ability and does not use AI to rewrite your experience. Add a
            skill only when you can discuss real work in an interview.
          </p>
        </section>

        <section className="how-it-works">
          <div>
            <p className="eyebrow">Private by design</p>
            <h2>Your resume is not training data.</h2>
            <p>
              Files are parsed in the browser and discarded when you close the page. There is no account, analytics,
              server upload or AI service in this version.
            </p>
          </div>
          <div className="steps">
            <div>
              <span>01</span>
              <strong>Paste the role</strong>
              <p>Use the full job description so required and preferred qualifications are visible.</p>
            </div>
            <div>
              <span>02</span>
              <strong>Check the evidence</strong>
              <p>See the exact lines behind every match or gap. The weighting formula is visible.</p>
            </div>
            <div>
              <span>03</span>
              <strong>Improve without inventing</strong>
              <p>Strengthen real evidence, download the report, and keep the JSON for the next version.</p>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <span>RoleFit · Personal project</span>
        <span>Local text analysis. No AI service, no upload.</span>
      </footer>
    </div>
  );
}
