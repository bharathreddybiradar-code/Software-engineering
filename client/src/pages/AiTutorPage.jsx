import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

const DIFF_TO_BADGE = { Easy: "low", Medium: "medium", Tough: "high" };
const DIFF_TO_SCORE = { Easy: 85, Medium: 65, Tough: 40 };

export default function AiTutorPage() {
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfResult, setPdfResult] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  const [analysis, setAnalysis] = useState("");
  const [analysisLoading, setAnalysisLoading] = useState(false);

  const [subject, setSubject] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [askLoading, setAskLoading] = useState(false);

  const navigate = useNavigate();

  const handlePdfUpload = async (e) => {
    e.preventDefault();
    if (!pdfFile) return alert("Select a PDF file first.");
    setPdfLoading(true);
    try {
      const formData = new FormData();
      formData.append("pdf", pdfFile);
      const { data } = await api.post("/ai/analyze-pdf", formData);
      setPdfResult(data);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to analyze PDF");
    } finally {
      setPdfLoading(false);
    }
  };

  // Turn AI-sorted PDF topics directly into a prioritized Study Plan
  const sendToPlanner = async () => {
    if (!pdfResult?.topics?.length) return;
    try {
      const { data } = await api.post("/ai/import-pdf-topics", {
        subjectName: pdfResult.subject || "PDF Subject",
        summary: pdfResult.summary || "",
        topics: pdfResult.topics,
      });
      navigate(`/topics?subjectId=${data.subject._id}`);
    } catch (err) {
      alert(err.response?.data?.error || "Could not import PDF topics");
    }
  };
  const handleAnalyzeGaps = async () => {
    setAnalysisLoading(true);
    try {
      const { data } = await api.post("/ai/analyze-gaps");
      setAnalysis(data.analysis);
    } catch (err) {
      alert(err.response?.data?.error || "Could not analyze learning gaps");
    } finally {
      setAnalysisLoading(false);
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    setAskLoading(true);
    try {
      const { data } = await api.post("/ai/ask", { question, subject });
      setAnswer(data.answer);
    } catch (err) {
      alert(err.response?.data?.error || "Could not get an answer");
    } finally {
      setAskLoading(false);
    }
  };

  return (
    <div>
      {/* 1. PDF Topic Analyzer (Easy -> Tough) */}
      <div className="card">
        <h2>PDF Syllabus &amp; Notes Analyzer</h2>
        <p className="hint">
          Upload any subject PDF—AI extracts the topics and sorts them from Easy to Tough.
        </p>
        <form onSubmit={handlePdfUpload} className="row">
          <input
            type="file"
            accept="application/pdf"
            aria-label="Upload subject PDF"
            onChange={(e) => setPdfFile(e.target.files[0])}
          />
          <button type="submit" className="btn-primary" disabled={pdfLoading}>
            {pdfLoading ? "Analyzing PDF..." : "Analyze PDF"}
          </button>
        </form>

        {pdfResult && (
          <div style={{ marginTop: "1.25rem" }}>
            <div className="plan-header">
              <h3>{pdfResult.subject}</h3>
              <button type="button" className="btn-primary" onClick={sendToPlanner}>
                + Build Study Plan from PDF
              </button>
            </div>
            <p className="hint">{pdfResult.summary}</p>
            <ul className="task-list">
              {pdfResult.topics?.map((t, idx) => (
                <li key={idx} className="task">
                  <div>
                    <strong>
                      {idx + 1}. {t.topic}
                    </strong>
                    <div className="sub-label">{t.reason}</div>
                  </div>
                  <div className="task-meta">
                    <span className={`badge ${DIFF_TO_BADGE[t.difficulty] || "medium"}`}>
                      {t.difficulty}
                    </span>
                    <span>{t.estimatedMinutes} min</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* 2. Real AI Learning Gap Analysis */}
      <div className="card">
        <div className="plan-header">
          <h2>AI Learning Gap Analysis</h2>
          <button
            type="button"
            className="btn-primary"
            onClick={handleAnalyzeGaps}
            disabled={analysisLoading}
          >
            {analysisLoading ? "Analyzing..." : "Analyze My Assessments"}
          </button>
        </div>
        {analysis && <div className="ai-output">{analysis}</div>}
      </div>

      {/* 3. Ask AI Tutor */}
      <div className="card">
        <h2>Ask AI Study Tutor</h2>
        <form onSubmit={handleAsk}>
          <input
            placeholder="Subject (optional, e.g., Operating Systems)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <input
            placeholder="Ask a quick question (e.g., Explain deadlocks simply)"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            required
          />
          <button type="submit" className="btn-primary" disabled={askLoading}>
            {askLoading ? "Thinking..." : "Ask AI"}
          </button>
        </form>
        {answer && <div className="ai-output">{answer}</div>}
      </div>
    </div>
  );
}