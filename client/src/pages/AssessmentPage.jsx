import { useEffect, useState } from "react";
import api from "../api";

const RATING_LABELS = {
  1: "Very Poor (Weak)",
  2: "Poor (Weak)",
  3: "Average (Needs Revision)",
  4: "Good (Strong)",
  5: "Excellent (Strong)",
};

const BADGE_CLASS = {
  Weak: "high",
  "Needs Revision": "medium",
  Strong: "low",
};

export default function AssessmentPage() {
  const [topics, setTopics] = useState([]);
  const [message, setMessage] = useState("");

  const loadTopics = () => api.get("/topics").then(({ data }) => setTopics(data));
  useEffect(() => {
    loadTopics();
  }, []);

  const rateTopic = async (topicId, rating) => {
    const { data } = await api.post("/assessments", { topicId, rating });
    setTopics(topics.map((t) => (t._id === topicId ? { ...t, ...data.topic, subjectId: t.subjectId } : t)));
    setMessage(`Saved rating ${rating}/5 → ${data.topic.latestClassification} (Suggested priority: ${data.suggestedPriority})`);
    setTimeout(() => setMessage(""), 3500);
  };

  const strong = topics.filter((t) => t.latestClassification === "Strong");
  const revision = topics.filter((t) => t.latestClassification === "Needs Revision");
  const weak = topics.filter((t) => t.latestClassification === "Weak");

  return (
    <div>
      <div className="card">
        <h2>Self-Assessment (1–5 Understanding Scale)</h2>
        <p className="hint">
          1–2 = Weak (High Priority) · 3 = Needs Revision (Medium) · 4–5 = Strong (Low Priority).
        </p>
        {message && (
          <div className="badge low" style={{ display: "block", padding: "0.65rem", marginBottom: "0.75rem" }}>
            {message}
          </div>
        )}

        {topics.length === 0 ? (
          <p className="hint">No topics yet. Add topics on the Topic Management page first.</p>
        ) : (
          <ul className="task-list">
            {topics.map((t) => (
              <li key={t._id} className="task">
                <div>
                  <strong>{t.topicName}</strong>
                  <div className="sub-label">
                    {t.subjectId?.subjectName}
                    {t.lastAssessedAt && ` · Assessed ${new Date(t.lastAssessedAt).toLocaleDateString()}`}
                  </div>
                </div>
                <div className="actions">
                  {[1, 2, 3, 4, 5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      title={RATING_LABELS[r]}
                      className={t.latestRating === r ? "btn-primary" : ""}
                      onClick={() => rateTopic(t._id, r)}
                      style={{ padding: "0.4rem 0.7rem" }}
                    >
                      {r}
                    </button>
                  ))}
                  <span className={`badge ${BADGE_CLASS[t.latestClassification] || ""}`}>
                    {t.latestClassification}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="chart-grid">
        <div className="card">
          <h3>Weak Topics ({weak.length})</h3>
          {weak.length === 0 ? (
            <p className="hint">None rated Weak yet.</p>
          ) : (
            <ul className="task-list">
              {weak.map((t) => (
                <li key={t._id} className="task">
                  <span>{t.topicName} <span className="sub-label">({t.subjectId?.subjectName})</span></span>
                  <span className="badge high">Rating {t.latestRating}/5</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h3>Strong &amp; Revision ({strong.length + revision.length})</h3>
          {[...revision, ...strong].length === 0 ? (
            <p className="hint">Rate topics 3–5 to see them here.</p>
          ) : (
            <ul className="task-list">
              {[...revision, ...strong].map((t) => (
                <li key={t._id} className="task">
                  <span>{t.topicName} <span className="sub-label">({t.subjectId?.subjectName})</span></span>
                  <span className={`badge ${BADGE_CLASS[t.latestClassification]}`}>
                    {t.latestClassification} ({t.latestRating}/5)
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}