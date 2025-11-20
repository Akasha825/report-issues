import React, { useEffect, useState } from "react";
import { Bell, Moon, Sun, UserCircle } from "lucide-react";
import "../styles/staff.css";

export default function StaffTopbar() {
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState({ name: "Staff", email: "", department: "" });

  useEffect(() => {
    const name = localStorage.getItem("name");
    const email = localStorage.getItem("email");
    const dept = localStorage.getItem("departmentName");
    setUser({ name: name || "Staff", email: email || "Not available", department: dept || "" });
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    const nt = theme === "dark" ? "light" : "dark";
    setTheme(nt);
    localStorage.setItem("theme", nt);
  };

  return (
    <div className="dept-topbar">
      <h2 className="topbar-title">Staff Dashboard</h2>

      <div className="topbar-right">
        <div className="icon-btn"><Bell/></div>
        <div className="icon-btn" onClick={toggleTheme}>{theme === "dark" ? <Sun/> : <Moon/>}</div>

        <div className="profile-box">
          <UserCircle className="profile-icon" onClick={() => setOpen(!open)} style={{ cursor: "pointer" }} />
          <span className="profile-name">{user.name}</span>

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
