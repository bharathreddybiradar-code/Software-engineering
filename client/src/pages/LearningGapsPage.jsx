import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function LearningGapsPage() {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("asc");

  // 5-MCQ Quiz state
  const [quizTopic, setQuizTopic] = useState(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const navigate = useNavigate();

  const loadAll = () => {
    Promise.all([api.get("/subjects"), api.get("/topics")]).then(([sRes, tRes]) => {
      setSubjects(sRes.data);
      setTopics(tRes.data);
    });
  };

  useEffect(() => {
    loadAll();
  }, []);

  const startQuiz = async (topic) => {
    setQuizTopic(topic);
    setQuizLoading(true);
    setQuestions([]);
    setAnswers({});
    setSubmitted(false);
    try {
      const { data } = await api.post("/ai/quiz", {
        subject: topic.subjectId?.subjectName || "",
        topic: topic.topicName,
      });
      setQuestions(data.questions || []);
    } catch (err) {
      alert(err.response?.data?.error || "Could not generate quiz");
      setQuizTopic(null);
    } finally {
      setQuizLoading(false);
    }
  };

  const score = questions.reduce(
    (acc, q, idx) => acc + (answers[idx] === q.answerIndex ? 1 : 0),
    0
  );

  const suggestedRating = score >= 5 ? 5 : score === 4 ? 4 : score === 3 ? 3 : 2;

  const applyQuizRating = async () => {
    if (!quizTopic) return;
    await api.post("/assessments", { topicId: quizTopic._id, rating: suggestedRating });
    setQuizTopic(null);
    loadAll();
  };

  const filtered = topics
    .filter((t) => !subjectFilter || t.subjectId?._id === subjectFilter)
    .sort((a, b) => {
      const ra = a.latestRating ?? 99;
      const rb = b.latestRating ?? 99;
      return sortOrder === "asc" ? ra - rb : rb - ra;
    });

  const groups = [
    { title: "Weak Topics", key: "Weak", badge: "high", dot: "dot-red" },
    { title: "Topics Needing Revision", key: "Needs Revision", badge: "medium", dot: "dot-amber" },
    { title: "Strong Topics", key: "Strong", badge: "low", dot: "dot-green" },
  ];

  return (
    <div>
      <div className="exec-header">
        <div>
          <h2>Learning Gaps Breakdown</h2>
          <p>Filter by subject, quiz yourself on weak topics, or schedule focused study.</p>
        </div>
        <div className="exec-controls">
          <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>{s.subjectName}</option>
            ))}
          </select>
          <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
            <option value="asc">Rating: Low to High</option>
            <option value="desc">Rating: High to Low</option>
          </select>
        </div>
      </div>

      {/* Inline 5-MCQ Quiz Card */}
      {quizTopic && (
        <div className="card">
          <div className="plan-header">
            <h3>
              Quick Quiz: {quizTopic.topicName}{" "}
              <span className="sub-label">({quizTopic.subjectId?.subjectName})</span>
            </h3>
            <button type="button" onClick={() => setQuizTopic(null)}>Close Quiz</button>
          </div>

          {quizLoading ? (
            <p className="hint">Generating 5 MCQs with AI...</p>
          ) : (
            <div>
              {questions.map((q, idx) => (
                <div key={idx} className="topic-row">
                  <div style={{ width: "100%" }}>
                    <strong>{idx + 1}. {q.question}</strong>
                    <div style={{ display: "grid", gap: "0.45rem", marginTop: "0.6rem" }}>
                      {q.options.map((opt, optIdx) => {
                        const selected = answers[idx] === optIdx;
                        const isCorrect = submitted && optIdx === q.answerIndex;
                        const isWrong = submitted && selected && optIdx !== q.answerIndex;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={submitted}
                            onClick={() => setAnswers({ ...answers, [idx]: optIdx })}
                            className={selected && !submitted ? "btn-primary" : ""}
                            style={{
                              textAlign: "left",
                              borderColor: isCorrect
                                ? "var(--soft-green)"
                                : isWrong
                                ? "var(--soft-red)"
                                : undefined,
                              color: isCorrect
                                ? "var(--soft-green-text)"
                                : isWrong
                                ? "var(--soft-red-text)"
                                : undefined,
                            }}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {submitted && (
                      <p className="sub-label" style={{ marginTop: "0.5rem", marginBottom: 0 }}>
                        {answers[idx] === q.answerIndex ? "✓ Correct — " : "✕ "} {q.explanation}
                      </p>
                    )}
                  </div>
                </div>
              ))}

              <div className="actions" style={{ marginTop: "1rem" }}>
                {!submitted ? (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={Object.keys(answers).length < questions.length}
                    onClick={() => setSubmitted(true)}
                  >
                    Submit Answers
                  </button>
                ) : (
                  <>
                    <strong>Score: {score} / {questions.length}</strong>
                    <button type="button" className="btn-primary" onClick={applyQuizRating}>
                      Update Topic Rating to {suggestedRating}/5
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {groups.map((g) => {
        const items = filtered.filter((t) => t.latestClassification === g.key);
        return (
          <div key={g.key} className="card">
            <h3>
              <span className="status-cell">
                <span className={`status-dot ${g.dot}`} />
                {g.title} ({items.length})
              </span>
            </h3>
            {items.length === 0 ? (
              <p className="hint" style={{ marginBottom: 0 }}>No topics in this category.</p>
            ) : (
              <ul className="task-list">
                {items.map((t) => (
                  <li key={t._id} className="task">
                    <div>
                      <strong>{t.topicName}</strong>
                      <div className="sub-label">
                        {t.subjectId?.subjectName}
                        {t.lastAssessedAt && ` · Assessed ${new Date(t.lastAssessedAt).toLocaleDateString()}`}
                      </div>
                    </div>
                    <div className="actions">
                      <span className={`badge ${g.badge}`}>Rating {t.latestRating}/5</span>
                      <button type="button" onClick={() => startQuiz(t)}>
                        Test Me (5 MCQs)
                      </button>
                      {g.key !== "Strong" && (
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() =>
                            navigate(
                              `/planner?subjectId=${t.subjectId?._id}&topicId=${t._id}&priority=${
                                g.key === "Weak" ? "High" : "Medium"
                              }`
                            )
                          }
                        >
                          + Plan Study
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}