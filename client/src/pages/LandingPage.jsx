import { Link } from "react-router-dom";

export default function LandingPage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="card" style={{ textAlign: "center", padding: "3rem 1.5rem" }}>
        <span className="badge low" style={{ marginBottom: "0.75rem", display: "inline-block" }}>
          Gap2Grow · Smart Study Platform
        </span>
        <h1 style={{ fontSize: "2.25rem", marginBottom: "0.75rem" }}>
          Identify Your Learning Gaps. Plan Smarter. Learn Better.
        </h1>
        <p className="hint" style={{ maxWidth: "620px", margin: "0 auto 1.5rem", fontSize: "1rem" }}>
          Organize your subjects, rate your real understanding on every topic, automatically spot
          weak areas, and build a focused study schedule backed by visual analytics and AI.
        </p>
        <div className="actions" style={{ justifyContent: "center" }}>
          <Link to="/register">
            <button type="button" className="btn-primary">Get Started Free</button>
          </Link>
          <Link to="/login">
            <button type="button">Student Login</button>
          </Link>
        </div>
      </section>

      {/* About */}
      <section className="card">
        <h2>About the Platform</h2>
        <p className="hint" style={{ marginBottom: 0 }}>
          Most students spend too much time revising topics they already know while leaving weak
          chapters until exam week. Gap2Grow separates topic completion from actual understanding
          so you always study what moves your grades the most.
        </p>
      </section>

      {/* Features */}
      <section className="card">
        <h2>Core Features</h2>
        <div className="kpi-grid" style={{ marginBottom: 0 }}>
          <div className="topic-row">
            <strong>Subject &amp; Topic Hub</strong>
            <span className="sub-label">Track every chapter, duration, and completion status.</span>
          </div>
          <div className="topic-row">
            <strong>1–5 Self-Assessment</strong>
            <span className="sub-label">Classify topics into Weak, Needs Revision, or Strong.</span>
          </div>
          <div className="topic-row">
            <strong>Smart Study Planner</strong>
            <span className="sub-label">Time-slotted schedules with overlap checks and priorities.</span>
          </div>
          <div className="topic-row">
            <strong>Analytics &amp; AI Tutor</strong>
            <span className="sub-label">5 visual reports plus PDF syllabus analysis and Q&amp;A.</span>
          </div>
        </div>
      </section>

      {/* How It Works & Benefits */}
      <div className="chart-grid">
        <section className="card">
          <h2>How It Works</h2>
          <ol style={{ paddingLeft: "1.25rem", margin: 0, lineHeight: 1.8 }}>
            <li>Add your academic subjects and syllabus topics.</li>
            <li>Rate your understanding from 1 (Very Poor) to 5 (Excellent).</li>
            <li>Review auto-detected Weak and Needs Revision gaps.</li>
            <li>Schedule prioritized study sessions and track improvement.</li>
          </ol>
        </section>

        <section className="card">
          <h2>Benefits for Students</h2>
          <ul style={{ paddingLeft: "1.25rem", margin: 0, lineHeight: 1.8 }}>
            <li>Eliminate last-minute exam panic with clear priorities.</li>
            <li>Track real understanding growth across reassessments.</li>
            <li>Avoid schedule conflicts with validated time slots.</li>
            <li>Spot subject-wise progress at a single glance.</li>
          </ul>
        </section>
      </div>

      {/* Footer */}
      <footer style={{ textAlign: "center", padding: "1.5rem 0", color: "var(--ex-muted)", fontSize: "0.875rem" }}>
        © {new Date().getFullYear()} Gap2Grow — Learning Gap Self-Assessment &amp; Study Planner
      </footer>
    </div>
  );
}