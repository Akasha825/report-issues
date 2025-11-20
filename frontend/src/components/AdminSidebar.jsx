import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FaTachometerAlt,
  FaTools,
  FaBuilding,
  FaUserTie,
  FaUsers,
  FaCog,
  FaSignOutAlt,
  FaBars,
} from "react-icons/fa";
import "../styles/AdminSidebar.css";

export default function AdminSidebar() {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className={`pro-sidebar ${collapsed ? "collapsed" : ""}`}>
      
      {/* Sidebar Header */}
      <div className="sidebar-header">
        <FaBars
          className="toggle-btn"
          onClick={() => setCollapsed(!collapsed)}
        />
        {!collapsed && <span className="sidebar-brand">RoadWatch Admin</span>}
      </div>

      {/* Menu */}
      <ul className="sidebar-menu">

        <li className={pathname === "/admin/dashboard" ? "active" : ""}>
          <Link to="/admin/dashboard">
            <FaTachometerAlt /> {!collapsed && "Dashboard"}
          </Link>
        </li>

        <li className={pathname === "/admin/issues" ? "active" : ""}>
          <Link to="/admin/issues">
            <FaTools /> {!collapsed && "Issues"}
          </Link>
        </li>

        <li className={pathname === "/admin/departments" ? "active" : ""}>
          <Link to="/admin/departments">
            <FaBuilding /> {!collapsed && "Departments"}
          </Link>
        </li>

        <li className={pathname === "/admin/heads" ? "active" : ""}>
          <Link to="/admin/heads">
            <FaUserTie /> {!collapsed && "Dept Heads"}
          </Link>
        </li>

        <li className={pathname === "/admin/staff" ? "active" : ""}>
          <Link to="/admin/staff">
            <FaUsers /> {!collapsed && "Staff"}
          </Link>
        </li>

        <li className={pathname === "/admin/settings" ? "active" : ""}>
          <Link to="/admin/settings">
            <FaCog /> {!collapsed && "Settings"}
          </Link>
        </li>
      </ul>

      {/* Logout */}
      <div className="sidebar-logout-box">
        <button
          className="sidebar-logout-btn"
          onClick={() => {
            localStorage.clear();
            window.location.href = "/login";
          }}
        >
          <FaSignOutAlt /> {!collapsed && "Logout"}
        </button>
      </div>
    </div>
  );
}
