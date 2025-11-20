import React, { useEffect, useState } from "react";
import "../styles/MyIssues.css";

export default function MyIssues() {
  const [issues, setIssues] = useState([]);
  const token = localStorage.getItem("token");

  useEffect(() => {
    fetch("http://localhost:5000/api/issues/my-issues", {
      headers: {
        Authorization: token
      }
    })
      .then((res) => res.json())
      .then((data) => {
        setIssues(data);
      })
      .catch((err) => console.error("Fetch My Issues Error:", err));
  }, []);

  return (
    <div className="my-issues-container">
      <h2>My Reported Issues</h2>

      <table className="issues-table">
        <thead>
          <tr>
            <th>Issue Type</th>
            <th>Image</th>
            <th>Created At</th>
            <th>Status</th>
            <th>Resolved At</th>
            <th>Resolution Message</th>
          </tr>
        </thead>

        <tbody>
          {issues.map((item) => (
            <tr key={item._id}>
              <td>{item.issueType}</td>

              <td>
                {item.images && item.images.length > 0 ? (
                  <img
                    src={`http://localhost:5000/uploads/${item.images[0]}`}
                    alt="issue"
                    className="issue-img"
                  />
                ) : (
                  "No Image"
                )}
              </td>

              <td>{new Date(item.createdAt).toLocaleString()}</td>

              <td>
                <span className={`status-badge ${item.status.toLowerCase()}`}>
                  {item.status}
                </span>
              </td>

              <td>
                {item.resolvedAt
                  ? new Date(item.resolvedAt).toLocaleString()
                  : "Not resolved"}
              </td>

              <td>{item.resolutionMessage || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
