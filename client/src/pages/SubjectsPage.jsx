import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ subjectName: "", description: "" });
  const [editingId, setEditingId] = useState(null);
  const navigate = useNavigate();

  const loadSubjects = () => api.get("/subjects").then(({ data }) => setSubjects(data));
  useEffect(() => {
    loadSubjects();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingId) {
      await api.put(`/subjects/${editingId}`, form);
      setEditingId(null);
    } else {
      await api.post("/subjects", form);
    }
    setForm({ subjectName: "", description: "" });
    loadSubjects();
  };

  const handleEdit = (s) => {
    setEditingId(s._id);
    setForm({ subjectName: s.subjectName, description: s.description || "" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this subject and all its topics?")) return;
    await api.delete(`/subjects/${id}`);
    loadSubjects();
  };

  const filtered = subjects.filter((s) =>
    s.subjectName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="card">
        <h2>{editingId ? "Edit Subject" : "Add New Subject"}</h2>
        <form onSubmit={handleSubmit} className="row">
          <input
            placeholder="Subject Name (e.g., Mathematics, DBMS, DAA)"
            value={form.subjectName}
            onChange={(e) => setForm({ ...form, subjectName: e.target.value })}
            required
            style={{ flex: 1, marginBottom: 0 }}
          />
          <input
            placeholder="Description (optional)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            style={{ flex: 1, marginBottom: 0 }}
          />
          <button type="submit" className="btn-primary">
            {editingId ? "Update" : "+ Add Subject"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm({ subjectName: "", description: "" });
              }}
            >
              Cancel
            </button>
          )}
        </form>
      </div>

      <div className="card">
        <div className="plan-header">
          <h2>My Subjects</h2>
          <input
            type="search"
            placeholder="Search subjects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: "220px", marginBottom: 0 }}
          />
        </div>

        <div className="table-wrap">
          <table className="exec-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th className="num">Total Topics</th>
                <th className="num">Completed</th>
                <th className="num">Progress</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="5" className="skeleton-note">No subjects added yet.</td></tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s._id} className="exec-row">
                    <td onClick={() => navigate(`/topics?subjectId=${s._id}`)}>
                      <strong>{s.subjectName}</strong>
                      {s.description && <div className="sub-label">{s.description}</div>}
                    </td>
                    <td className="num">{s.totalTopics}</td>
                    <td className="num">{s.completedTopics}</td>
                    <td className="num">{s.progress}%</td>
                    <td>
                      <div className="actions">
                        <button type="button" onClick={() => navigate(`/topics?subjectId=${s._id}`)}>
                          Open Topics
                        </button>
                        <button type="button" onClick={() => handleEdit(s)}>Edit</button>
                        <button type="button" className="btn-danger" onClick={() => handleDelete(s._id)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}