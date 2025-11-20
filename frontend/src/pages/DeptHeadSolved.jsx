import React, { useEffect, useState } from "react";
import DeptHeadSidebar from "../components/DeptHeadSidebar";
import DeptHeadTopbar from "../components/DeptHeadTopbar";
import "../styles/solved.css";

export default function DeptHeadSolved() {
  const [issues, setIssues] = useState([]);
  const token = localStorage.getItem("token");

  useEffect(() => {
    const loadSolved = async () => {
      try {
        const res = await fetch(
          "http://localhost:5000/api/issues/department/issues",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (!res.ok) {
          console.error("Solved fetch failed:", res.status, await res.text());
          return;
        }

        const data = await res.json();
        if (!Array.isArray(data)) return;

        const solved = data.filter((i) => i.status === "Resolved");
        setIssues(solved);
      } catch (err) {
        console.error("Solved Load Error:", err);
      }
    };

    loadSolved();
  }, [token]);

  return (
    <div className="admin-wrapper">
      <DeptHeadSidebar />
      <DeptHeadTopbar />

      <div className="dept-solved-container">
        <h1 className="solved-title">Department Head → Solved Issues</h1>

        <table className="solved-table">
          <thead>
            <tr>
              <th>Citizen</th>
              <th>Issue</th>
              <th>Priority</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {issues.map((item) => (
              <tr key={item._id}>
                <td>{item.citizenName}</td>
                <td>{item.issueType}</td>
                <td>
                  <span
                    className={`priority priority-${(item.priority || "medium").toLowerCase()}`}
                  >
                    {item.priority}
                  </span>
                </td>
                <td>
                  <span
                    className={`status status-${(item.status || "pending").toLowerCase()}`}
                  >
                    {item.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
