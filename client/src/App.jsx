import OnboardingTour from "./components/OnboardingTour";
import NotificationBell from "./components/NotificationBell";
import { useState } from "react";
import { BrowserRouter, Routes, Route, Link, Navigate } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import RegisterPage from "./pages/RegisterPage";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import SubjectsPage from "./pages/SubjectsPage";
import TopicsPage from "./pages/TopicsPage";
import AssessmentPage from "./pages/AssessmentPage";
import LearningGapsPage from "./pages/LearningGapsPage";
import PlannerPage from "./pages/PlannerPage";
import ProgressPage from "./pages/ProgressPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import ProfilePage from "./pages/ProfilePage";
import AiTutorPage from "./pages/AiTutorPage";

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });
  const [replayTour, setReplayTour] = useState(false);


  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  return (
    <BrowserRouter>
      <nav className="navbar">
        <Link to={user ? "/dashboard" : "/"} style={{ textDecoration: "none" }}>
          <h1>Gap2Grow</h1>
        </Link>
        {user ? (
          <div className="nav-links">
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/subjects">Subjects</Link>
            <Link to="/topics">Topics</Link>
            <Link to="/assessment">Assess</Link>
            <Link to="/gaps">Gaps</Link>
            <Link to="/planner">Planner</Link>
            <Link to="/progress">Progress</Link>
            <Link to="/analytics">Analytics</Link>
            <Link to="/ai">AI Tutor</Link>
            <Link to="/profile">Profile</Link>
            <NotificationBell /> <button type="button" onClick={() => setReplayTour(true)}>Tour</button>
          </div>
        ) : (
          <div className="nav-links">
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </div>
        )}
      </nav>

      <main className="container">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage onAuth={setUser} />} />
          <Route path="/dashboard" element={user ? <DashboardPage user={user} /> : <Navigate to="/login" />} />
          <Route path="/subjects" element={user ? <SubjectsPage /> : <Navigate to="/login" />} />
          <Route path="/topics" element={user ? <TopicsPage /> : <Navigate to="/login" />} />
          <Route path="/assessment" element={user ? <AssessmentPage /> : <Navigate to="/login" />} />
          <Route path="/gaps" element={user ? <LearningGapsPage /> : <Navigate to="/login" />} />
          <Route path="/planner" element={user ? <PlannerPage /> : <Navigate to="/login" />} />
          <Route path="/progress" element={user ? <ProgressPage /> : <Navigate to="/login" />} />
          <Route path="/analytics" element={user ? <AnalyticsPage /> : <Navigate to="/login" />} />
          <Route path="/ai" element={user ? <AiTutorPage /> : <Navigate to="/login" />} />
          <Route
            path="/profile"
            element={user ? <ProfilePage user={user} onAuth={setUser} onLogout={logout} /> : <Navigate to="/login" />}
          />
          <Route path="*" element={<Navigate to={user ? "/dashboard" : "/"} />} />
        </Routes>
      </main>
      <OnboardingTour
        user={user}
        forceOpen={replayTour}
        onClose={() => setReplayTour(false)}
      />
    </BrowserRouter>
  );
}