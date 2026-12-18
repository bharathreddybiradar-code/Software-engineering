import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const TOUR_STEPS = [
  {
    path: "/dashboard",
    title: "1. Welcome to Gap2Grow",
    text: "Your Dashboard gives you a live overview of your overall completion percentage, Study Streak, today's sessions, and weak topics.",
  },
  {
    path: "/subjects",
    title: "2. Add Your Subjects",
    text: "Start by adding your academic subjects (like Mathematics, DBMS, or DAA). Click any subject to open its syllabus topics.",
  },
  {
    path: "/topics",
    title: "3. Manage Topics",
    text: "Add individual chapters or topics under each subject with optional notes and estimated study minutes.",
  },
  {
    path: "/assessment",
    title: "4. Rate Your Understanding (1–5)",
    text: "Honestly rate every topic from 1 (Very Poor) to 5 (Excellent). Gap2Grow automatically classifies them as Weak, Needs Revision, or Strong.",
  },
  {
    path: "/gaps",
    title: "5. Close Your Learning Gaps",
    text: "See all Weak and Revision topics grouped together. Click 'Test Me (5 MCQs)' for an instant AI quiz or '+ Plan Study' to schedule it.",
  },
  {
    path: "/planner",
    title: "6. Build Your Study Schedule",
    text: "Schedule time-slotted study sessions with overlap protection, priority tags, and daily or weekly views.",
  },
  {
    path: "/analytics",
    title: "7. Track Progress & Analytics",
    text: "Visualize your progress with 5 interactive charts—including subject-wise completion, weekly activity, and most improved subjects.",
  },
  {
    path: "/ai",
    title: "8. AI Tutor & PDF Analyzer",
    text: "Upload any syllabus or chapter PDF to auto-sort topics from Easy to Tough, import them into My Subjects, or ask quick study questions.",
  },
];

export default function OnboardingTour({ user, forceOpen, onClose }) {
  const storageKey = user ? `gap2grow_tour_done_${user.id || user._id || user.email}` : null;
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const navigate = useNavigate();

  // Auto-open once for first-time users
  useEffect(() => {
    if (!storageKey) return;
    if (forceOpen) {
      setStepIndex(0);
      setAutoPlay(true);
      setOpen(true);
    } else if (!localStorage.getItem(storageKey)) {
      setOpen(true);
    }
  }, [storageKey, forceOpen]);

  // Navigate to the current step's page automatically
  useEffect(() => {
    if (open && TOUR_STEPS[stepIndex]) {
      navigate(TOUR_STEPS[stepIndex].path);
    }
  }, [open, stepIndex, navigate]);

  // Auto-advance every 5.5 seconds while Auto-Play is on
  useEffect(() => {
    if (!open || !autoPlay) return;
    const timer = setTimeout(() => {
      if (stepIndex < TOUR_STEPS.length - 1) {
        setStepIndex((i) => i + 1);
      } else {
        setAutoPlay(false);
      }
    }, 5500);
    return () => clearTimeout(timer);
  }, [open, autoPlay, stepIndex]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") finishTour();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const finishTour = () => {
    if (storageKey) localStorage.setItem(storageKey, "true");
    setOpen(false);
    setAutoPlay(false);
    if (onClose) onClose();
  };

  if (!open || !user) return null;

  const step = TOUR_STEPS[stepIndex];
  const progressPct = Math.round(((stepIndex + 1) / TOUR_STEPS.length) * 100);

  return (
    <aside className="tour-card" role="dialog" aria-label="Website guided tour">
      <div className="plan-header" style={{ marginBottom: "0.4rem" }}>
        <span className="badge low">
          Step {stepIndex + 1} of {TOUR_STEPS.length}
        </span>
        <div className="actions" style={{ gap: "0.4rem" }}>
          <button
            type="button"
            className="link-btn"
            onClick={() => setAutoPlay((p) => !p)}
          >
            {autoPlay ? "Pause Auto" : "Resume Auto"}
          </button>
          <button
            type="button"
            className="link-btn"
            aria-label="Skip guided tour"
            onClick={finishTour}
            style={{ color: "var(--soft-muted)" }}
          >
            Skip ✕
          </button>
        </div>
      </div>

      <div className="progress-bar" style={{ height: "6px", margin: "0.35rem 0 0.75rem" }}>
        <div className="progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <h3 style={{ marginBottom: "0.35rem" }}>{step.title}</h3>
      <p className="hint" style={{ marginBottom: "0.9rem" }}>{step.text}</p>

      <div className="plan-header" style={{ marginBottom: 0 }}>
        <button
          type="button"
          disabled={stepIndex === 0}
          onClick={() => {
            setAutoPlay(false);
            setStepIndex((i) => Math.max(0, i - 1));
          }}
        >
          ← Back
        </button>

        {stepIndex < TOUR_STEPS.length - 1 ? (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setAutoPlay(false);
              setStepIndex((i) => i + 1);
            }}
          >
            Next →
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={finishTour}>
            Finish Tour ✓
          </button>
        )}
      </div>
    </aside>
  );
}
