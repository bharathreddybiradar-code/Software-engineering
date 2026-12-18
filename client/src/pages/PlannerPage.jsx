import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api";

export default function PlannerPage() {
  const [searchParams] = useSearchParams();
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [view, setView] = useState("all"); // daily | weekly | all
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    subjectId: searchParams.get("subjectId") || "",
    topicId: searchParams.get("topicId") || "",
    studyDate: new Date().toISOString().slice(0, 10),
    startTime: "08:00",
    endTime: "09:00",
    priority: searchParams.get("priority") || "High",
    notes: "",
  });

  const loadAll = async () => {
    const [sRes, tRes, pRes] = await Promise.all([
      api.get("/subjects"),
      api.get("/topics"),
      api.get("/study-sessions"),
    ]);
    setSubjects(sRes.data);
    setTopics(tRes.data);
    setSessions(pRes.data);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const subjectTopics = topics.filter((t) => t.subjectId?._id === form.subjectId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        await api.put(`/study-sessions/${editingId}`, form);
        setEditingId(null);
      } else {
        await api.post("/study-sessions", form);
      }
      setForm({ ...form, notes: "" });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || "Could not save study session");
    }
  };

  const toggleStatus = async (s) => {
    const next = s.status === "Completed" ? "Pending" : "Completed";
    const { data } = await api.put(`/study-sessions/${s._id}/status`, { status: next });
    setSessions(sessions.map((item) => (item._id === s._id ? data : item)));
  };

  const deleteSession = async (id) => {
    await api.delete(`/study-sessions/${id}`);
    setSessions(sessions.filter((s) => s._id !== id));
  };

  const todayIso = new Date().toISOString().slice(0, 10);
  const weekAhead = new Date();
  weekAhead.setDate(weekAhead.getDate() + 7);

  const visibleSessions = sessions.filter((s) => {
    const sDate = new Date(s.studyDate).toISOString().slice(0, 10);
    if (view === "daily") return sDate === todayIso;
    if (view === "weekly") return sDate >= todayIso && new Date(s.studyDate) <= weekAhead;
    return true;
  });

  return (
    <div>
      <div className="card">
        <h2>{editingId ? "Edit Study Session" : "Create Study Session"}</h2>
        {error && <p className="error">{error}</p>}
        <form onSubmit={handleSubmit}>
          <div className="filter-bar">
            <select
              value={form.subjectId}
              onChange={(e) => setForm({ ...form, subjectId: e.target.value, topicId: "" })}
              required
            >
              <option value="">Select Subject</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>{s.subjectName}</option>
              ))}
            </select>

            <select
              value={form.topicId}
              onChange={(e) => setForm({ ...form, topicId: e.target.value })}
              required
            >
              <option value="">Select Topic</option>
              {subjectTopics.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.topicName} ({t.latestClassification})
                </option>
              ))}
            </select>

            <input
              type="date"
              value={form.studyDate}
              onChange={(e) => setForm({ ...form, studyDate: e.target.value })}
              required
            />

            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
          </div>

          <div className="row" style={{ marginBottom: "0.75rem" }}>
            <label>
              Start:
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                required
                style={{ width: "auto", marginLeft: "0.4rem", marginBottom: 0 }}
              />
            </label>
            <label>
              End:
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                required
                style={{ width: "auto", marginLeft: "0.4rem", marginBottom: 0 }}
              />
            </label>
            <input
              placeholder="Notes (optional)"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              style={{ flex: 1, marginBottom: 0 }}
            />
            <button type="submit" className="btn-primary">
              {editingId ? "Update Session" : "+ Add Session"}
            </button>
            {editingId && (
              <button type="button" onClick={() => setEditingId(null)}>Cancel</button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <div className="plan-header">
          <h2>Study Schedule</h2>
          <div className="actions">
            {["daily", "weekly", "all"].map((mode) => (
              <button
                key={mode}
                type="button"
                className={view === mode ? "btn-primary" : ""}
                onClick={() => setView(mode)}
              >
                {mode === "daily" ? "Today" : mode === "weekly" ? "This Week" : "All Sessions"}
              </button>
            ))}
          </div>
        </div>

        <ul className="task-list">
          {visibleSessions.length === 0 ? (
            <li className="hint">No study sessions in this view.</li>
          ) : (
            visibleSessions.map((s) => {
              const sIso = new Date(s.studyDate).toISOString().slice(0, 10);
              const isOverdue = s.status === "Pending" && sIso < todayIso;
              return (
                <li key={s._id} className={s.status === "Completed" ? "task done" : "task"}>
                  <label>
                    <input
                      type="checkbox"
                      checked={s.status === "Completed"}
                      onChange={() => toggleStatus(s)}
                    />
                    <div>
                      <strong className="topic-name">{s.topicId?.topicName}</strong>
                      <div className="sub-label">
                        {s.subjectId?.subjectName} · {new Date(s.studyDate).toLocaleDateString()} · {s.startTime}–{s.endTime}
                        {s.notes ? ` · ${s.notes}` : ""}
                      </div>
                    </div>
                  </label>
                  <div className="actions">
                    {isOverdue && <span className="badge high">Overdue</span>}
                    <span className={`badge ${s.priority.toLowerCase()}`}>{s.priority}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(s._id);
                        setForm({
                          subjectId: s.subjectId?._id || "",
                          topicId: s.topicId?._id || "",
                          studyDate: sIso,
                          startTime: s.startTime,
                          endTime: s.endTime,
                          priority: s.priority,
                          notes: s.notes || "",
                        });
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" className="btn-danger" onClick={() => deleteSession(s._id)}>
                      Delete
                    </button>
                  </div>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}