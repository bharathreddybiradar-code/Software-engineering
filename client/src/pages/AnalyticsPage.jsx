import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import api from "../api";

export default function AnalyticsPage() {
  const [overview, setOverview] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [assessments, setAssessments] = useState(null);
  const [studyTime, setStudyTime] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get("/analytics/overview"),
      api.get("/analytics/subjects"),
      api.get("/analytics/assessments"),
      api.get("/analytics/study-time"),
    ]).then(([o, s, a, st]) => {
      setOverview(o.data);
      setSubjects(s.data);
      setAssessments(a.data);
      setStudyTime(st.data);
    });
  }, []);

  if (!overview || !assessments) return <div className="card">Loading analytics...</div>;

  const progressMix = [
    { name: "Completed", value: overview.completedTopics },
    { name: "Pending", value: overview.pendingTopics || (overview.completedTopics ? 0 : 1) },
  ];

  return (
    <div>
      <div className="kpi-grid">
        <div className="card kpi">
          <span className="kpi-label">Total Study Sessions</span>
          <span className="kpi-value">{overview.totalSessions}</span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Completed Sessions</span>
          <span className="kpi-value">{overview.completedSessions}</span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Pending Sessions</span>
          <span className="kpi-value">{overview.pendingSessions}</span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Weak Topics</span>
          <span className="kpi-value">{overview.weakTopics}</span>
        </div>
      </div>

      {/* 1. Doughnut + 3. Completed vs Pending Pie */}
      <div className="chart-grid">
        <div className="card">
          <h3>Overall Progress (Doughnut)</h3>
          <ResponsiveContainer width="100%" height={230}>
            <PieChart>
              <Pie data={progressMix} dataKey="value" nameKey="name" innerRadius={58} outerRadius={85}>
                <Cell fill="#2563EB" />
                <Cell fill="#E5E7EB" />
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3>Completed vs. Pending Topics (Pie)</h3>
          <ResponsiveContainer width="100%" height={230}>
            <PieChart>
              <Pie data={progressMix} dataKey="value" nameKey="name" outerRadius={85} label>
                <Cell fill="#10B981" />
                <Cell fill="#EF4444" />
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Subject-wise Bar + 4. Assessment Distribution Bar */}
      <div className="chart-grid">
        <div className="card">
          <h3>Subject-Wise Progress (%)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={subjects}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="subjectName" />
              <YAxis domain={[0, 100]} unit="%" />
              <Tooltip />
              <Bar dataKey="progress" name="Progress (%)" fill="#2563EB" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3>Learning Assessment Distribution</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={assessments.distribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="rating" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" name="Topics" fill="#F59E0B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 5. Weekly Study Activity Line Chart */}
      <div className="card">
        <h3>Weekly Study Activity</h3>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={studyTime}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="day" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="scheduled" name="Scheduled" stroke="#2563EB" strokeWidth={2} />
            <Line type="monotone" dataKey="completed" name="Completed" stroke="#10B981" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="card">
        <h3>Most Improved Subjects</h3>
        {overview.mostImprovedSubjects.length === 0 ? (
          <p className="hint" style={{ marginBottom: 0 }}>
            Reassess topics over time to track improvement gains here.
          </p>
        ) : (
          <ul className="task-list">
            {overview.mostImprovedSubjects.map((s) => (
              <li key={s.subjectName} className="task">
                <strong>{s.subjectName}</strong>
                <span className="kpi-delta delta-up">▲ +{s.gain} rating pts</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}