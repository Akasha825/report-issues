import React, { useEffect, useMemo, useState } from "react";
import DeptHeadSidebar from "../components/DeptHeadSidebar";
import DeptHeadTopbar from "../components/DeptHeadTopbar";

import "../styles/admin.css";


export default function DeptHeadStaffList() {
  const [staff, setStaff] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");

  const [loading, setLoading] = useState(true);

  // UI: search, sort, filter
  const [search, setSearch] = useState("");
  const [minIssuesFilter, setMinIssuesFilter] = useState(""); // "", "0", "1+" etc
  const [sortBy, setSortBy] = useState({ col: "name", dir: "asc" });

  // edit modal
  const [editing, setEditing] = useState(null); // { _id, name, email, phone }
  // view issues modal
  const [viewing, setViewing] = useState(null); // { staffId, issues, stats }

  const token = localStorage.getItem("token");

  // load staff
  const loadStaff = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:5000/api/users/department-staff", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        console.error("Failed to load staff", res.status);
        setStaff([]);
        return;
      }
      const data = await res.json();
      setStaff(data);
    } catch (err) {
      console.error("Load Staff Error:", err);
      setStaff([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
    // eslint-disable-next-line
  }, []);

  // create staff
  const createStaff = async () => {
    if (!name || !email || !password) return alert("Name, email & password required");

    try {
      const res = await fetch("http://localhost:5000/api/auth/create-staff", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name, email, password, phone }),
      });
      const data = await res.json();
      if (!res.ok) return alert(data.message || "Create failed");
      alert("Staff created");
      setName(""); setEmail(""); setPassword(""); setPhone("");
      loadStaff();
    } catch (err) {
      console.error("Create Staff Error", err);
      alert("Create failed");
    }
  };

  // delete staff
  const deleteStaff = async (id) => {
    if (!window.confirm("Delete this staff (their assigned issues will be unassigned)?")) return;
    try {
      const res = await fetch(`http://localhost:5000/api/users/staff/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) return alert(data.message || "Delete failed");
      alert("Deleted");
      loadStaff();
    } catch (err) {
      console.error("Delete staff error", err);
      alert("Delete failed");
    }
  };

  // open edit modal
  const openEdit = (s) => setEditing({ _id: s._id, name: s.name, email: s.email, phone: s.phone || "" });

  // save edit
  const saveEdit = async () => {
    if (!editing) return;
    try {
      const body = { name: editing.name, email: editing.email, phone: editing.phone };
      if (editing.password) body.password = editing.password;

      const res = await fetch(`http://localhost:5000/api/users/staff/${editing._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) return alert(data.message || "Update failed");
      alert("Updated");
      setEditing(null);
      loadStaff();
    } catch (err) {
      console.error("Edit save error", err);
      alert("Update failed");
    }
  };

  // view assigned issues & stats
  const viewAssignedIssues = async (staffId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/users/staff/${staffId}/issues`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const txt = await res.text();
        console.error("View issues failed", res.status, txt);
        return alert("Failed to load issues");
      }
      const data = await res.json();
      setViewing({ staffId, issues: data.issues, stats: data.stats });
    } catch (err) {
      console.error("View issues error", err);
      alert("Failed to load issues");
    }
  };

  // sorting
  const toggleSort = (col) => {
    setSortBy((s) => (s.col === col ? { col, dir: s.dir === "asc" ? "desc" : "asc" } : { col, dir: "asc" }));
  };

  const sortedFiltered = useMemo(() => {
    let list = [...staff];

    // search
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((s) => (s.name || "").toLowerCase().includes(q) || (s.email || "").toLowerCase().includes(q));
    }

    // min issues filter
    if (minIssuesFilter === "has") list = list.filter((s) => (s.issuesCount || 0) > 0);
    if (minIssuesFilter === "none") list = list.filter((s) => (s.issuesCount || 0) === 0);

    // sort
    list.sort((a, b) => {
      const dir = sortBy.dir === "asc" ? 1 : -1;
      if (sortBy.col === "name") return (a.name || "").localeCompare(b.name || "") * dir;
      if (sortBy.col === "issuesCount") return ((a.issuesCount || 0) - (b.issuesCount || 0)) * dir;
      return 0;
    });

    return list;
  }, [staff, search, minIssuesFilter, sortBy]);

  return (
    <div className="admin-wrapper">
      <DeptHeadSidebar />
      <DeptHeadTopbar />

      <div className="admin-main">
        <div className="admin-content">
          <h2>Staff Members</h2>

          {/* top controls */}
          <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
            <input className="input" placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="input" value={minIssuesFilter} onChange={(e) => setMinIssuesFilter(e.target.value)}>
              <option value="">All staff</option>
              <option value="has">Has assigned issues</option>
              <option value="none">No assigned issues</option>
            </select>

            <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
              <button className="btn-export" onClick={() => { navigator.clipboard.writeText(JSON.stringify(sortedFiltered, null, 2)); alert("Copied JSON to clipboard (debug)"); }}>Export (debug)</button>
            </div>
          </div>

          {/* create form */}
          <div className="form-card" style={{ marginBottom: 18 }}>
            <h3>Create Staff Member</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <input className="input" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
              <input className="input" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <input className="input" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <input className="input" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>

            <button className="btn-primary" style={{ marginTop: 10 }} onClick={createStaff}>Create Staff</button>
          </div>

          {/* table */}
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ cursor: "pointer" }} onClick={() => toggleSort("name")}>Name {sortBy.col === "name" ? (sortBy.dir === "asc" ? "↑" : "↓") : "↕"}</th>
                <th>Email</th>
                <th>Phone</th>
                <th style={{ cursor: "pointer" }} onClick={() => toggleSort("issuesCount")}>Assigned Issues {sortBy.col === "issuesCount" ? (sortBy.dir === "asc" ? "↑" : "↓") : "↕"}</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr><td colSpan="5">Loading...</td></tr>
              ) : sortedFiltered.length === 0 ? (
                <tr><td colSpan="5">No staff found.</td></tr>
              ) : (
                sortedFiltered.map((s) => (
                  <tr key={s._id}>
                    <td>{s.name}</td>
                    <td>{s.email}</td>
                    <td>{s.phone || "-"}</td>
                    <td>{s.issuesCount || 0}</td>
                    <td>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button className="btn-actions" onClick={() => { openEdit(s); }}>Edit</button>
                        <button className="btn-blue" onClick={() => viewAssignedIssues(s._id)}>View Issues</button>
                        <button className="btn-delete" onClick={() => deleteStaff(s._id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT MODAL */}
      {editing && (
        <div className="modal-overlay" onClick={() => setEditing(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Edit Staff</h3>

            <input className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            <input className="input" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} />
            <input className="input" placeholder="Phone" value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />
            <input className="input" placeholder="New password (leave blank to keep)" type="password" onChange={(e) => setEditing({ ...editing, password: e.target.value })} />

            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button className="btn-primary" onClick={saveEdit}>Save</button>
              <button className="close-btn" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW ISSUES MODAL */}
      {viewing && (
        <div className="modal-overlay" onClick={() => setViewing(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ width: 800 }}>
            <h3>Assigned Issues — Staff</h3>

            <div style={{ display: "flex", gap: 12, marginBottom: 10 }}>
              <div style={{ padding: 10, borderRadius: 8, background: "#f7f7f7" }}>
                <div style={{ fontSize: 24, fontWeight: 700 }}>{viewing.stats.total}</div>
                <div style={{ fontSize: 12 }}>Total</div>
              </div>

              <div style={{ padding: 10, borderRadius: 8, background: "#fff3cd" }}>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{viewing.stats.Pending || 0}</div>
                <div style={{ fontSize: 12 }}>Pending</div>
              </div>

              <div style={{ padding: 10, borderRadius: 8, background: "#dfe9ff" }}>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{viewing.stats["In Progress"] || 0}</div>
                <div style={{ fontSize: 12 }}>In Progress</div>
              </div>

              <div style={{ padding: 10, borderRadius: 8, background: "#d9ffd9" }}>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{viewing.stats.Resolved || 0}</div>
                <div style={{ fontSize: 12 }}>Resolved</div>
              </div>
            </div>

            <div style={{ maxHeight: 420, overflowY: "auto" }}>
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
                  {viewing.issues.length === 0 ? (
                    <tr><td colSpan="5">No issues assigned to this staff.</td></tr>
                  ) : (
                    viewing.issues.map((it) => (
                      <tr key={it._id}>
                        <td>{it.citizenName}</td>
                        <td>{it.issueType}</td>
                        <td><span className={`priority ${it.priority?.toLowerCase()}`}>{it.priority}</span></td>
                        <td><span className={`status ${it.status?.toLowerCase().replace(/\s+/g, "-")}`}>{it.status}</span></td>
                        <td>{new Date(it.createdAt).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button className="close-btn" onClick={() => setViewing(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
