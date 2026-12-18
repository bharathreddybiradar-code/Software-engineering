import { useEffect, useState } from "react";
import api from "../api";

export default function ProgressPage() {
  const [topics, setTopics] = useState([]);
  const [subjectStats, setSubjectStats] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");

  const loadData = async () => {
    const [tRes, sRes] = await Promise.all([api.get("/topics"), api.get("/analytics/subjects")]);
    setTopics(tRes.data);
    setSubjectStats(sRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateStatus = async (id, status) => {
    await api.put(`/topics/${id}/status`, { status });
    loadData();
  };

  const completed = topics.filter((t) => t.status === "Completed").length;
  const inProgress = topics.filter((t) => t.status === "In Progress").length;
  const pending = topics.length - completed;
  const overallPct = topics.length ? Math.round((completed / topics.length) * 100) : 0;

  const visible = topics.filter((t) => {
    if (statusFilter === "All") return true;
    if (statusFilter === "Pending") return t.status !== "Completed";
    return t.status === statusFilter;
  });

  return (
    <div>
      <div className="kpi-grid">
        <div className="card kpi">
          <span className="kpi-label">Overall Completion</span>
          <span className="kpi-value">{overallPct}%</span>
          <span className="kpi-delta delta-up">{completed} of {topics.length} topics</span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Completed</span>
          <span className="kpi-value">{completed}</span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">In Progress</span>
          <span className="kpi-value">{inProgress}</span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Pending</span>
          <span className="kpi-value">{pending}</span>
        </div>
      </div>

      <div className="card">
        <h3>Subject-Wise Progress</h3>
        {subjectStats.length === 0 ? (
          <p className="hint">Add subjects and topics to track progress.</p>
        ) : (
          subjectStats.map((s) => (
            <div key={s.subjectId} style={{ marginBottom: "0.85rem" }}>
              <div className="plan-header" style={{ marginBottom: "0.2rem" }}>
                <strong>{s.subjectName}</strong>
                <span>{s.completed}/{s.total} ({s.progress}%)</span>
              </div>
              <div className="progress-bar" style={{ margin: 0 }}>
                <div className="progress-fill" style={{ width: `${s.progress}%` }} />
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card">
        <div className="plan-header">
          <h3>Update Topic Status</h3>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Topics</option>
            <option value="Not Started">Not Started</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Pending">All Pending</option>
          </select>
        </div>

        <ul className="task-list">
          {visible.map((t) => (
            <li key={t._id} className="task">
              <div>
                <strong>{t.topicName}</strong>
                <div className="sub-label">{t.subjectId?.subjectName}</div>
              </div>
              <select
                value={t.status}
                onChange={(e) => updateStatus(t._id, e.target.value)}
              >
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}