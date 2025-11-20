import React, { useEffect, useState } from "react";
import AdminSidebar from "../components/AdminSidebar";
import AdminTopbar from "../components/AdminTopbar";
import "../styles/admin.css";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
    highPriority: 0,
  });

  const [recent, setRecent] = useState([]);

  const token = localStorage.getItem("token");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await fetch(
          "http://localhost:5000/api/issues/admin/issues",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!res.ok) {
          console.log("Admin Fetch Error:", res.status);
          return;
        }

        const data = await res.json();

        // ----- Calculate Stats -----
        const total = data.length;
        const pending = data.filter((i) => i.status === "Pending").length;
        const inProgress = data.filter((i) => i.status === "In Progress").length;
        const resolved = data.filter((i) => i.status === "Resolved").length;
        const highPriority = data.filter((i) => i.priority === "High").length;

        setStats({
          total,
          pending,
          inProgress,
          resolved,
          highPriority,
        });

        // last 5 issues
        setRecent(data.slice(0, 5));

      } catch (err) {
        console.error("Admin Dashboard Load Error:", err);
      }
    };

    loadDashboard();
  }, [token]);

  return (
    <div>
      <AdminSidebar />
      <AdminTopbar />

      <div className="admin-content">
        <h2>Dashboard Overview</h2>

        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <h3>{stats.total}</h3>
            <p>Total Issues</p>
          </div>

          <div className="stat-card pending">
            <h3>{stats.pending}</h3>
            <p>Pending</p>
          </div>

          <div className="stat-card progress">
            <h3>{stats.inProgress}</h3>
            <p>In Progress</p>
          </div>

          <div className="stat-card resolved">
            <h3>{stats.resolved}</h3>
            <p>Resolved</p>
          </div>

          <div className="stat-card high">
            <h3>{stats.highPriority}</h3>
            <p>High Priority</p>
          </div>
        </div>

        {/* Recent Issues */}
        <div className="recent-issues">
          <h3>Recent Issues</h3>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Citizen</th>
                <th>Issue Type</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>

            <tbody>
              {recent.map((item) => (
                <tr key={item._id}>
                  <td>{item.citizenName}</td>
                  <td>{item.issueType}</td>
                  <td>{item.priority}</td>
                  <td>{item.status}</td>
                  <td>{new Date(item.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}
