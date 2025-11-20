import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, CheckCircle, Users, ClipboardList, LogOut } from "lucide-react";
import "../styles/deptPremium.css";

export default function DeptHeadSidebar() {
  const { pathname } = useLocation();

  const active = (path) => (pathname === path ? "active" : "");

  return (
    <div className="dept-sidebar">
      <h2 className="dept-title">Dept Head Panel</h2>

      <div className="dept-menu">

        <Link to="/dept/dashboard" className={`dept-link ${active("/dept/dashboard")}`}>
          <Home className="icon" /> <span>Dashboard</span>
        </Link>

        <Link to="/dept/issues" className={`dept-link ${active("/dept/issues")}`}>
          <ClipboardList className="icon" /> <span>Issues</span>
        </Link>


        <Link to="/dept/solved" className={`dept-link ${active("/dept/solved")}`}>
          <CheckCircle className="icon" /> <span>Solved</span>
        </Link>

        <Link to="/dept/staff" className={`dept-link ${active("/dept/staff")}`}>
          <Users className="icon" /> <span>Staff Members</span>
        </Link>

      </div>

      <button
        className="dept-logout"
        onClick={() => {
          localStorage.clear();
          window.location.href = "/";
        }}
      >
        <LogOut className="icon" /> Logout
      </button>
    </div>
  );
}
