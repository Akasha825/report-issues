import React, { useEffect, useState } from "react";
import StaffSidebar from "../components/StaffSidebar";
import StaffTopbar from "../components/StaffTopbar";
import "../styles/staff.css";

export default function StaffDashboard() {
  const [counts, setCounts] = useState({ total:0, pending:0, inProgress:0, resolved:0 });
  const [recent, setRecent] = useState([]);
  const token = localStorage.getItem("token");

  useEffect(() => {
    const load = async () => {
      try {
        // use staff-specific endpoint (assigned issues)
        const res = await fetch("http://localhost:5000/api/issues/staff/issues", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        // compute counts
        const total = data.length;
        const pending = data.filter(i => i.status === "Pending").length;
        const inProgress = data.filter(i => i.status === "In Progress").length;
        const resolved = data.filter(i => i.status === "Resolved").length;
        setCounts({ total, pending, inProgress, resolved });
        setRecent(data.slice(0,5));
      } catch (err) {
        console.error(err);
      }
    };
    load();
  }, [token]);

  return (
    <div className="admin-wrapper">
      <StaffSidebar />
      <div className="admin-main">
        <StaffTopbar />

        <div className="admin-content">
          <h2>Dashboard Overview</h2>

          <div className="stats-grid">
            <div className="stat-card"><h3>{counts.total}</h3><p>Total Assigned</p></div>
            <div className="stat-card pending"><h3>{counts.pending}</h3><p>Pending</p></div>
            <div className="stat-card progress"><h3>{counts.inProgress}</h3><p>In Progress</p></div>
            <div className="stat-card resolved"><h3>{counts.resolved}</h3><p>Resolved</p></div>
          </div>

          <div className="recent-issues">
            <h3>Recent Assigned</h3>
            <table className="admin-table">
              <thead>
                <tr><th>Citizen</th><th>Issue</th><th>Priority</th><th>Status</th><th>Created</th></tr>
              </thead>
              <tbody>
                {recent.map(it => (
                  <tr key={it._id}>
                    <td>{it.citizenName}</td>
                    <td>{it.issueType}</td>
                    <td><span className={`priority ${it.priority.toLowerCase()}`}>{it.priority}</span></td>
                    <td><span className={`status ${it.status.toLowerCase().replace(/\s+/g,'-')}`}>{it.status}</span></td>
                    <td>{new Date(it.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
