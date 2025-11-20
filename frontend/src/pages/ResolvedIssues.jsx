import React, { useEffect, useState } from "react";
import StaffSidebar from "../components/StaffSidebar";
import StaffTopbar from "../components/StaffTopbar";
import "../styles/admin.css";

export default function ResolvedIssues() {
  const [issues, setIssues] = useState([]);
  const token = localStorage.getItem("token");

  useEffect(()=>{
    const load = async ()=>{
      const res = await fetch("http://localhost:5000/api/issues/staff/solved", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setIssues(data);
    };
    load();
  },[]);

  return (
    <div className="admin-wrapper">
      <StaffSidebar />
      <div className="admin-main">
        <StaffTopbar />
        <div className="admin-content">
          <h2>Resolved Issues</h2>
          <table className="admin-table">
            <thead><tr><th>Citizen</th><th>Issue</th><th>Resolved At</th><th>Message</th><th>Images</th></tr></thead>
            <tbody>
              {issues.map(it=>(
                <tr key={it._id}>
                  <td>{it.citizenName}</td>
                  <td>{it.issueType}</td>
                  <td>{it.resolvedAt ? new Date(it.resolvedAt).toLocaleString() : "-"}</td>
                  <td>{it.resolutionMessage || "-"}</td>
                  <td>
                    {(it.resolutionImages||[]).map((img,i)=>(
                      <img key={i} src={`http://localhost:5000/uploads/${img}`} alt="" className="popup-img" style={{width:60,height:60, marginRight:6}}/>
                    ))}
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
