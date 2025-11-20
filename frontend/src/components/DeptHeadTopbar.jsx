import React, { useEffect, useState } from "react";
import {
  Bell,
  Moon,
  Sun,
  UserCircle,
} from "lucide-react";
import "../styles/deptTopbar.css";

export default function DeptHeadTopbar() {
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");
  const [user, setUser] = useState({ name: "Dept Head", email: "", department: "" });
  const [open, setOpen] = useState(false); // 👈 Dropdown toggle state added

  // Load user from localStorage
  useEffect(() => {
    const storedName = localStorage.getItem("name");
    const storedEmail = localStorage.getItem("email");
    const storedDept = localStorage.getItem("departmentName");

    setUser({
      name: storedName || "Dept Head",
      email: storedEmail || "Not Available",
      department: storedDept || "Department",
    });
  }, []);

  // Apply theme on mount
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Toggle dark mode
  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
  };

  return (
    <div className="dept-topbar">
      <h2 className="topbar-title">Dept Head Dashboard</h2>

      <div className="topbar-right">
        
        {/* Notification */}
        <div className="icon-btn">
          <Bell />
        </div>

        {/* Dark Mode Toggle */}
        <div className="icon-btn" onClick={toggleTheme}>
          {theme === "dark" ? <Sun /> : <Moon />}
        </div>

        {/* User Profile */}
        <div className="profile-box">
          <UserCircle
            className="profile-icon"
            onClick={() => setOpen(!open)}   // 👈 Toggle dropdown
          />
          <span className="profile-name">{user.name}</span>

          {/* DROPDOWN - ADDED WITHOUT UI CHANGE */}
          {open && (
            <div className="profile-dropdown">
              <p className="pd-name">{user.name}</p>
              <p className="pd-email">{user.email}</p>
              <p className="pd-dept">Dept: {user.department}</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
