import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function ProfilePage({ user, onAuth, onLogout }) {
  const [profile, setProfile] = useState({ name: user?.name || "", email: user?.email || "" });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/auth/me").then(({ data }) => {
      setProfile({ name: data.name, email: data.email });
    });
  }, []);

  const updateProfile = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      const { data } = await api.put("/auth/profile", profile);
      localStorage.setItem("user", JSON.stringify(data));
      onAuth(data);
      setMsg("Profile updated successfully.");
    } catch (error) {
      setErr(error.response?.data?.error || "Could not update profile");
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      const { data } = await api.put("/auth/change-password", passwords);
      setPasswords({ currentPassword: "", newPassword: "" });
      setMsg(data.message);
    } catch (error) {
      setErr(error.response?.data?.error || "Could not change password");
    }
  };

  const deleteAccount = async () => {
    if (!window.confirm("Permanently delete your account and all study data?")) return;
    await api.delete("/auth/account");
    onLogout();
    navigate("/");
  };

  return (
    <div>
      {msg && (
        <div className="badge low" style={{ display: "block", padding: "0.75rem", marginBottom: "1rem" }}>
          {msg}
        </div>
      )}
      {err && <p className="error">{err}</p>}

      <div className="chart-grid">
        <div className="card">
          <h2>Profile Details</h2>
          <form onSubmit={updateProfile}>
            <input
              placeholder="Full Name"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              required
            />
            <input
              type="email"
              placeholder="Email Address"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              required
            />
            <button type="submit" className="btn-primary">Save Profile</button>
          </form>
        </div>

        <div className="card">
          <h2>Change Password</h2>
          <form onSubmit={changePassword}>
            <input
              type="password"
              placeholder="Current Password"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              required
            />
            <input
              type="password"
              placeholder="New Password (min 6 chars)"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              required
            />
            <button type="submit" className="btn-primary">Update Password</button>
          </form>
        </div>
      </div>

      <div className="card">
        <h3>Account Actions</h3>
        <div className="actions">
          <button type="button" onClick={onLogout}>Log Out</button>
          <button type="button" className="btn-danger" onClick={deleteAccount}>
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}