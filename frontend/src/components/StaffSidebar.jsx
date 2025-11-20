import React from "react";
import { Link, useLocation } from "react-router-dom";
import "../styles/staff.css";

export default function StaffSidebar() {
  const { pathname } = useLocation();
  const active = (p) => (pathname === p ? "active" : "");

  return (
    <div className="staff-sidebar">

      {/* Title */}
      <h2 className="sidebar-title">Staff Panel</h2>

      {/* Menu */}
      <div className="sidebar-menu">
        <Link to="/staff/dashboard" className={`sidebar-link ${active("/staff/dashboard")}`}>
          Dashboard
        </Link>

        <Link to="/staff/assigned" className={`sidebar-link ${active("/staff/assigned")}`}>
          Assigned Issues
        </Link>

        <Link to="/staff/resolved" className={`sidebar-link ${active("/staff/resolved")}`}>
          Resolved Issues
        </Link>

        <Link to="/staff/settings" className={`sidebar-link ${active("/staff/settings")}`}>
          Settings
        </Link>
      </div>

      {/* Logout bottom */}
      <button
        className="sidebar-logout-btn"
        onClick={() => {
          localStorage.clear();
          window.location.href = "/login";
        }}
      >
        Logout
      </button>
    </div>
  );
}
