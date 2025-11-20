import React, { useEffect, useState } from "react";
import "../styles/AdminTopbar.css";

export default function AdminTopbar() {
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [theme, setTheme] = useState(
    localStorage.getItem("theme") || "light"
  );

  const userName = localStorage.getItem("name") || "Admin";

  /* --------------------------
      Apply Dark Mode Theme
  --------------------------- */
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  return (
    <div className="admin-topbar">

      {/* Left Title */}
      <h2 className="topbar-title">Admin Panel</h2>

      <div className="topbar-right">

        {/* 🔔 Notification Bell */}
        <div className="icon-box" onClick={() => setShowNotif(!showNotif)}>
          <span className="material-icons">notifications</span>
        </div>

        {showNotif && (
          <div className="notif-dropdown">
            <p>No new notifications</p>
          </div>
        )}

        {/* 🌙 Dark mode toggle */}
        <div
          className="icon-box"
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        >
          <span className="material-icons">
            {theme === "light" ? "dark_mode" : "light_mode"}
          </span>
        </div>

        {/* 👤 User Profile */}
        <div className="profile-box" onClick={() => setShowProfile(!showProfile)}>
          <div className="avatar-circle">{userName.charAt(0).toUpperCase()}</div>
        </div>

        {showProfile && (
          <div className="profile-dropdown">
            <p><strong>{userName}</strong></p>
          </div>
        )}
      </div>
    </div>
  );
}
