import { useEffect, useRef, useState } from "react";
import api from "../api";

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  const loadNotifications = () => {
    api.get("/notifications").then(({ data }) => setItems(data)).catch(() => {});
  };

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const markRead = async (id) => {
    const { data } = await api.put(`/notifications/${id}/read`);
    setItems(items.map((n) => (n._id === id ? data : n)));
  };

  const removeItem = async (id) => {
    await api.delete(`/notifications/${id}`);
    setItems(items.filter((n) => n._id !== id));
  };

  const unreadCount = items.filter((n) => !n.isRead).length;

  return (
    <div className="notif-wrap" ref={boxRef}>
      <button
        type="button"
        className="icon-btn notif-btn"
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          if (!open) loadNotifications();
        }}
      >
        <span aria-hidden="true">🔔</span>
        {unreadCount > 0 && <span className="notif-count">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-dropdown" role="region" aria-label="Study notifications">
          <div className="notif-head">
            <strong>Notifications</strong>
            <span className="sub-label">{unreadCount} unread</span>
          </div>

          {items.length === 0 ? (
            <p className="hint" style={{ padding: "0.75rem", margin: 0 }}>
              No reminders yet. Schedule a High-priority session to receive one.
            </p>
          ) : (
            <ul className="notif-list">
              {items.map((n) => (
                <li key={n._id} className={n.isRead ? "notif-item read" : "notif-item"}>
                  <div>
                    <div className="notif-msg">{n.message}</div>
                    <div className="sub-label">
                      {n.type} · {new Date(n.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="notif-actions">
                    {!n.isRead && (
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => markRead(n._id)}
                      >
                        Mark read
                      </button>
                    )}
                    <button
                      type="button"
                      className="link-btn"
                      aria-label="Delete notification"
                      onClick={() => removeItem(n._id)}
                      style={{ color: "var(--ex-red-text)" }}
                    >
                      ✕
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}