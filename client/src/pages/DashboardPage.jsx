import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import api from "../api";

export default function DashboardPage({ user }) {
  const [data, setData] = useState(null);
  const [subjectStats, setSubjectStats] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.get("/dashboard"), api.get("/analytics/subjects")])
      .then(([dRes, sRes]) => {
        setData(dRes.data);
        setSubjectStats(sRes.data);
      })
      .catch((err) => {
        setError(
          `${err.response?.status || "Network Error"}: ${
            err.response?.data?.error || err.message
          }`
        );
      });
  }, []);

  if (error) return <div className="card"><p className="error">{error}</p></div>;
  if (!data) return <div className="card">Loading your dashboard...</div>;

  if (!data) return <div className="card">Loading your dashboard...</div>;

  return (
    <div>
      {/* Welcome Section */}
      <div className="exec-header">
        <div>
          <h2>Welcome back, {user?.name || "Student"}</h2>
          <p>Here is your live learning overview from MongoDB.</p>
        </div>
        <div className="exec-controls">
          <span className="badge medium" style={{ fontSize: "0.9rem", padding: "0.45rem 0.9rem" }}>
             🔥 {data.studyStreak || 0}-Day Streak
        </span>
          <Link to="/assessment"><button type="button">Rate Topics</button></Link>
          <Link to="/planner"><button type="button" className="btn-primary">+ Schedule Session</button></Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="card kpi">
          <span className="kpi-label">Overall Progress</span>
          <span className="kpi-value">{data.overallProgress}%</span>
          <span className="kpi-delta delta-up">
            ▲ {data.completedTopics} / {data.totalTopics} completed
          </span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Total Subjects</span>
          <span className="kpi-value">{data.totalSubjects}</span>
          <span className="kpi-delta delta-flat">{data.totalTopics} total topics</span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Weak Topics</span>
          <span className="kpi-value">{data.weakTopics}</span>
          <span className={`kpi-delta ${data.weakTopics === 0 ? "delta-up" : "delta-down"}`}>
            {data.weakTopics === 0 ? "▲ All on track" : "▼ Needs priority study"}
          </span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Pending Topics</span>
          <span className="kpi-value">{data.pendingTopics}</span>
          <span className="kpi-delta delta-flat">{data.todayTasks.length} scheduled today</span>
        </div>
      </div>

      {/* Progress Chart + Weak Topic List */}
      <div className="chart-grid">
        <div className="card">
          <h3>Subject-Wise Progress Chart</h3>
          {subjectStats.length ? (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={subjectStats} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="subjectName" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="progress" name="Completion (%)" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="hint">Add subjects and topics to see your progress chart.</p>
          )}
        </div>

        <div className="card">
          <div className="plan-header">
            <h3>Weak Topic List</h3>
            <Link to="/gaps">View all</Link>
          </div>
          {data.weakTopicList.length === 0 ? (
            <p className="hint">No weak topics recorded yet.</p>
          ) : (
            <ul className="task-list">
              {data.weakTopicList.slice(0, 5).map((t) => (
                <li key={t._id} className="task">
                  <div>
                    <strong>{t.topicName}</strong>
                    <div className="sub-label">{t.subjectId?.subjectName}</div>
                  </div>
                  <span className="status-cell">
                    <span className="status-dot dot-red" />
                    Rating {t.latestRating}/5
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Today's Tasks & Upcoming Tasks */}
      <div className="chart-grid">
        <div className="card">
          <h3>Today's Study Tasks</h3>
          {data.todayTasks.length === 0 ? (
            <p className="hint">No study sessions scheduled for today.</p>
          ) : (
            <ul className="task-list">
              {data.todayTasks.map((s) => (
                <li key={s._id} className="task">
                  <div>
                    <strong>{s.topicId?.topicName}</strong>
                    <div className="sub-label">
                      {s.subjectId?.subjectName} · {s.startTime}–{s.endTime}
                    </div>
                  </div>
                  <span className={`badge ${s.priority.toLowerCase()}`}>{s.priority}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h3>Upcoming Tasks</h3>
          {data.upcomingTasks.length === 0 ? (
            <p className="hint">No upcoming sessions scheduled yet.</p>
          ) : (
            <ul className="task-list">
              {data.upcomingTasks.map((s) => (
                <li key={s._id} className="task">
                  <div>
                    <strong>{s.topicId?.topicName}</strong>
                    <div className="sub-label">
                      {s.subjectId?.subjectName} · {new Date(s.studyDate).toLocaleDateString()} ({s.startTime})
                    </div>
                  </div>
                  <span className={`badge ${s.priority.toLowerCase()}`}>{s.priority}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}