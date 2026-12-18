import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api";

export default function TopicsPage() {
  const [searchParams] = useSearchParams();
  const initialSubject = searchParams.get("subjectId") || "";

  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [filterSubject, setFilterSubject] = useState(initialSubject);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    subjectId: initialSubject,
    topicName: "",
    description: "",
    estimatedDuration: "",
  });

  const loadAll = async () => {
    const [sRes, tRes] = await Promise.all([api.get("/subjects"), api.get("/topics")]);
    setSubjects(sRes.data);
    setTopics(tRes.data);
    if (!form.subjectId && sRes.data.length) {
      setForm((f) => ({ ...f, subjectId: initialSubject || sRes.data[0]._id }));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingId) {
      await api.put(`/topics/${editingId}`, form);
      setEditingId(null);
    } else {
      await api.post("/topics", form);
    }
    setForm({ subjectId: filterSubject || subjects[0]?._id || "", topicName: "", description: "", estimatedDuration: 60 });
    loadAll();
  };

  const updateStatus = async (id, status) => {
    const { data } = await api.put(`/topics/${id}/status`, { status });
    setTopics(topics.map((t) => (t._id === id ? data : t)));
  };

  const handleDelete = async (id) => {
    await api.delete(`/topics/${id}`);
    setTopics(topics.filter((t) => t._id !== id));
  };

  const filtered = topics.filter((t) => {
    const bySubject = !filterSubject || t.subjectId?._id === filterSubject;
    const bySearch =
      t.topicName.toLowerCase().includes(search.toLowerCase()) ||
      (t.subjectId?.subjectName || "").toLowerCase().includes(search.toLowerCase());
    return bySubject && bySearch;
  });

  return (
    <div>
      <div className="card">
        <h2>{editingId ? "Edit Topic" : "Add Topic"}</h2>
        <form onSubmit={handleSubmit}>
          <div className="filter-bar">
            <select
              value={form.subjectId}
              onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              required
            >
              <option value="">Select Subject</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>{s.subjectName}</option>
              ))}
            </select>
            <input
              placeholder="Topic Name (e.g., Matrices, Normalization)"
              value={form.topicName}
              onChange={(e) => setForm({ ...form, topicName: e.target.value })}
              required
            />
            <input
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <input
              type="number"
              min="10"
              placeholder="Est. duration (mins)"
              value={form.estimatedDuration}
              onChange={(e) => setForm({ ...form, estimatedDuration: e.target.value })}
            />
          </div>
          <div className="actions">
            <button type="submit" className="btn-primary">
              {editingId ? "Update Topic" : "+ Add Topic"}
            </button>
            {editingId && (
              <button type="button" onClick={() => setEditingId(null)}>Cancel</button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <div className="plan-header">
          <h2>Topic Management</h2>
          <div className="exec-controls">
            <input
              type="search"
              placeholder="Search topics..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: "200px", marginBottom: 0 }}
            />
            <select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}>
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>{s.subjectName}</option>
              ))}
            </select>
          </div>
        </div>

        <ul className="task-list">
          {filtered.length === 0 ? (
            <li className="hint">No topics found. Add your first topic above.</li>
          ) : (
            filtered.map((t) => (
              <li key={t._id} className="task">
                <div>
                  <strong>{t.topicName}</strong>
                  <div className="sub-label">
                    {t.subjectId?.subjectName} · {t.estimatedDuration} min
                    {t.description ? ` · ${t.description}` : ""}
                  </div>
                </div>
                <div className="actions">
                  <select
                    aria-label={`Status for ${t.topicName}`}
                    value={t.status}
                    onChange={(e) => updateStatus(t._id, e.target.value)}
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(t._id);
                      setForm({
                        subjectId: t.subjectId?._id || "",
                        topicName: t.topicName,
                        description: t.description || "",
                        estimatedDuration: t.estimatedDuration || 60,
                      });
                    }}
                  >
                    Edit
                  </button>
                  <button type="button" className="btn-danger" onClick={() => handleDelete(t._id)}>
                    Delete
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}