import React, { useEffect, useState } from "react";
import DeptHeadSidebar from "../components/DeptHeadSidebar";
import DeptHeadTopbar from "../components/DeptHeadTopbar";
import "../styles/deptdashbord.css";

export default function DeptHeadDashboard() {
  const [stats, setStats] = useState({
    pending: 0,
    progress: 0,
    resolved: 0,
    total: 0,
  });

  const [recent, setRecent] = useState([]);
  const token = localStorage.getItem("token");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await fetch(
          "http://localhost:5000/api/issues/dept/issues",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        const data = await res.json();
        if (!Array.isArray(data)) return;

        // Stats Count
        const pending = data.filter((i) => i.status === "Pending").length;
        const progress = data.filter((i) => i.status === "In Progress").length;
        const resolved = data.filter((i) => i.status === "Resolved").length;

        setStats({
          pending,
          progress,
          resolved,
          total: data.length,
        });

        // Last 5 issues
        setRecent(data.slice(0, 5));
      } catch (err) {
        console.error("Dashboard Load Error:", err);
      }
    };

    loadDashboard();
  }, [token]);

  return (
    <div className="admin-wrapper">
      <DeptHeadSidebar />
      <DeptHeadTopbar />

      <div className="dept-main-content">
        <h1 className="page-title">Dept Head Dashboard</h1>

        {/* TOP CARDS */}
        <div className="dashboard-card-row">

          <div className="dash-card dash-pending">
            <h3>{stats.pending}</h3>
            <p>Pending Issues</p>
          </div>

          <div className="dash-card dash-progress">
            <h3>{stats.progress}</h3>
            <p>In Progress</p>
          </div>

          <div className="dash-card dash-resolved">
            <h3>{stats.resolved}</h3>
            <p>Resolved</p>
          </div>

          <div className="dash-card dash-total">
            <h3>{stats.total}</h3>
            <p>Total Issues</p>
          </div>

        </div>

        {/* RECENT ISSUES */}
        <div className="recent-issues-box">
          <h2>Recent Issues</h2>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Citizen</th>
                <th>Issue</th>
                <th>Priority</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {recent.map((i) => (
                <tr key={i._id}>
                  <td>{i.citizenName}</td>
                  <td>{i.issueType}</td>
                  <td>
                    <span className={`priority-${i.priority.toLowerCase()}`}>
                      {i.priority}
                    </span>
                  </td>
                  <td>
                    <span className={`status-${i.status.replace(" ", "").toLowerCase()}`}>
                      {i.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

        </div>
      </div>
    </div>
  );
}
