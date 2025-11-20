import React, { useEffect, useMemo, useState } from "react";
import DeptHeadSidebar from "../components/DeptHeadSidebar";
import DeptHeadTopbar from "../components/DeptHeadTopbar";
import "../styles/deptHeadIssues.css";

export default function DeptHeadIssues() {
  const token = localStorage.getItem("token");
  const [issues, setIssues] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);

  // UI state
  const [query, setQuery] = useState("");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterAssigned, setFilterAssigned] = useState("all"); // all / assigned / unassigned
  const [sortBy, setSortBy] = useState({ col: "createdAt", dir: "desc" });

  // pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // modals
  const [viewing, setViewing] = useState(null); // issue object
  const [assigning, setAssigning] = useState(null); // issue object for assignment
  const [selectedStaff, setSelectedStaff] = useState("");

  // action dropdown per row
  const [openActionsFor, setOpenActionsFor] = useState(null);

  // ------------------ API calls ------------------
  const loadIssues = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:5000/api/issues/department/issues", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        console.error("Failed loading dept issues", res.status);
        setIssues([]);
        return;
      }
      const data = await res.json();
      setIssues(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Dept issues load error:", err);
      setIssues([]);
    } finally {
      setLoading(false);
    }
  };

  const loadStaff = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/users/department-staff", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        console.error("Failed loading staff", res.status);
        setStaff([]);
        return;
      }
      const data = await res.json();
      setStaff(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Staff load error:", err);
      setStaff([]);
    }
  };

  useEffect(() => {
    loadIssues();
    loadStaff();
    // eslint-disable-next-line
  }, []);

  // ------------------ helpers: sorting/filtering/search ------------------
  const processed = useMemo(() => {
    let list = [...issues];

    // search across citizen name, phone, issueType, description, staff name
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((it) => {
        const staffName = it.assignedStaff?.name || "";
        return (
          (it.citizenName || "").toLowerCase().includes(q) ||
          (it.citizenPhone || "").toLowerCase().includes(q) ||
          (it.issueType || "").toLowerCase().includes(q) ||
          (it.description || "").toLowerCase().includes(q) ||
          staffName.toLowerCase().includes(q)
        );
      });
    }

    // filters
    if (filterPriority !== "all") {
      list = list.filter((it) => (it.priority || "").toLowerCase() === filterPriority);
    }
    if (filterStatus !== "all") {
      list = list.filter((it) => (it.status || "").toLowerCase() === filterStatus);
    }
    if (filterAssigned === "assigned") {
      list = list.filter((it) => !!it.assignedStaff);
    } else if (filterAssigned === "unassigned") {
      list = list.filter((it) => !it.assignedStaff);
    }

    // sort
    const dir = sortBy.dir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      const A = (a[sortBy.col] ?? "").toString().toLowerCase();
      const B = (b[sortBy.col] ?? "").toString().toLowerCase();

      // for createdAt handle date
      if (sortBy.col === "createdAt") {
        return (new Date(a.createdAt) - new Date(b.createdAt)) * -dir;
      }

      if (A < B) return -1 * dir;
      if (A > B) return 1 * dir;
      return 0;
    });

    return list;
  }, [issues, query, filterPriority, filterStatus, filterAssigned, sortBy]);

  // pagination slice
  const totalRows = processed.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
    // eslint-disable-next-line
  }, [totalPages]);

  const pageItems = processed.slice((page - 1) * pageSize, page * pageSize);

  // ------------------ actions ------------------
  const exportCSV = () => {
    const headers = ["Citizen", "Phone", "Issue", "Priority", "Status", "AssignedStaff", "CreatedAt"];
    const rows = processed.map((i) => [
      i.citizenName || "",
      i.citizenPhone || "",
      (i.issueType || "") + (i.description ? ` — ${i.description}` : ""),
      i.priority || "",
      i.status || "",
      i.assignedStaff?.name || "",
      new Date(i.createdAt).toLocaleString(),
    ]);
    let csv = headers.join(",") + "\n";
    rows.forEach((r) => (csv += r.map((c) => `"${(c + "").replace(/"/g, '""')}"`).join(",") + "\n"));
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dept-issues-${Date.now()}.csv`;
    a.click();
  };

  const assignToStaff = async () => {
    if (!assigning || !selectedStaff) {
      alert("Select a staff to assign");
      return;
    }
    try {
      const res = await fetch(
        `http://localhost:5000/api/issues/assign-staff/${assigning._id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ staffId: selectedStaff }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Assign failed");
      alert(data.message || "Assigned");
      setAssigning(null);
      setSelectedStaff("");
      loadIssues();
    } catch (err) {
      console.error("Assign error", err);
      alert(err.message || "Assign failed");
    }
  };

  // status update: one-way: Pending -> In Progress -> Resolved
  const updateStatus = async (issueId, toStatus) => {
    try {
      // prevent illegal transitions
      const iss = issues.find((x) => x._id === issueId);
      if (!iss) return;
      const cur = iss.status;
      if (cur === "Resolved") {
        alert("Issue already resolved — status cannot be changed.");
        return;
      }
      // allow only next stage or Resolve
      const allowed =
        (cur === "Pending" && (toStatus === "In Progress" || toStatus === "Resolved")) ||
        (cur === "In Progress" && toStatus === "Resolved");
      if (!allowed) {
        alert("Invalid status change.");
        return;
      }

      const res = await fetch(`http://localhost:5000/api/issues/${issueId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: toStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Status update failed");
      alert(data.message || "Status updated");
      setOpenActionsFor(null);
      loadIssues();
    } catch (err) {
      console.error("Status update error", err);
      alert(err.message || "Status update failed");
    }
  };

  // quick UI helpers
  const toggleSort = (col) => {
    setSortBy((s) => (s.col === col ? { col, dir: s.dir === "asc" ? "desc" : "asc" } : { col, dir: "asc" }));
  };

  // small safe image helper
  const thumbUrl = (img) => {
    if (!img) return "/no-image.png";
    if (img.startsWith("http")) return img;
    return `http://localhost:5000/uploads/${img}`;
  };

  // ------------------ render ------------------
  return (
    <div className="admin-wrapper">
      <DeptHeadSidebar />
      <DeptHeadTopbar />

      <div className="dept-issues-main">
        <div className="dept-issues-header glass">
          <div>
            <h1>Department Issues</h1>
            <p className="muted">Issues assigned to your department — manage assignment and status.</p>
          </div>

          <div className="header-actions">
            <div className="search-box">
              <input
                placeholder="Search citizen / phone / issue / staff..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="filters-row">
              <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
                <option value="all">All Priority</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>

              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="all">All Status</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>

              <select value={filterAssigned} onChange={(e) => setFilterAssigned(e.target.value)}>
                <option value="all">All</option>
                <option value="assigned">Assigned</option>
                <option value="unassigned">Unassigned</option>
              </select>

              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={5}>5 / page</option>
                <option value={10}>10 / page</option>
                <option value={20}>20 / page</option>
              </select>

              <button className="btn-export" onClick={exportCSV}>Export CSV</button>
            </div>
          </div>
        </div>

        <div className="dept-issues-card">
          {loading ? (
            <div className="loading">Loading issues…</div>
          ) : (
            <>
              <table className="dept-issues-table">
                <thead>
                  <tr>
                    <th onClick={() => toggleSort("citizenName")}>Citizen {sortBy.col === "citizenName" ? (sortBy.dir === "asc" ? "↑" : "↓") : "↕"}</th>
                    <th onClick={() => toggleSort("issueType")}>Issue {sortBy.col === "issueType" ? (sortBy.dir === "asc" ? "↑" : "↓") : "↕"}</th>
                    <th>Image</th>
                    <th onClick={() => toggleSort("priority")}>Priority {sortBy.col === "priority" ? (sortBy.dir === "asc" ? "↑" : "↓") : ""}</th>
                    <th onClick={() => toggleSort("status")}>Status {sortBy.col === "status" ? (sortBy.dir === "asc" ? "↑" : "↓") : ""}</th>
                    <th onClick={() => toggleSort("assignedStaff")}>Staff</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {pageItems.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: "center", padding: 30 }}>No issues found.</td></tr>
                  ) : pageItems.map((it) => (
                    <tr key={it._id} onClick={() => setViewing(it)} className="clickable-row">
                      <td>
                        <div className="citizen-name">{it.citizenName}</div>
                        <div className="citizen-phone">{it.citizenPhone}</div>
                      </td>

                      <td>
                        <div className="issue-type">{it.issueType}</div>
                        <div className="issue-desc">{it.description ? it.description.slice(0, 80) + (it.description.length > 80 ? "…" : "") : ""}</div>
                      </td>

                      <td>
                        <img src={thumbUrl(it.imageUrl?.[0])} alt="thumb" className="issue-thumb" onError={(e)=>{e.target.src="/no-image.png"}} />
                      </td>

                      <td>
                        <span className={`pill priority-pill ${((it.priority||"").toLowerCase())}`}>{it.priority || "Medium"}</span>
                      </td>

                      <td>
                        <span className={`pill status-pill ${((it.status||"").toLowerCase().replace(/\s+/g,"-"))}`}>{it.status}</span>
                      </td>

                      <td>{it.assignedStaff?.name || <em className="muted">Not Assigned</em>}</td>

                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="row-actions">
                          {!it.assignedStaff && <button className="btn-small btn-blue" onClick={() => { setAssigning(it); setOpenActionsFor(null); }}>Assign</button>}

                          <div className="actions-dropdown-wrap">
                            <button
                              className="btn-small btn-actions"
                              onClick={() => setOpenActionsFor(openActionsFor === it._id ? null : it._id)}
                            >
                              Actions ▾
                            </button>

                            {openActionsFor === it._id && (
                              <div className="actions-menu">
                                {it.status === "Pending" && (
                                  <>
                                    <button className="action-item" onClick={() => updateStatus(it._id, "In Progress")}>Mark In Progress</button>
                                    <button className="action-item" onClick={() => updateStatus(it._id, "Resolved")}>Mark Resolved</button>
                                  </>
                                )}
                                {it.status === "In Progress" && (
                                  <button className="action-item" onClick={() => updateStatus(it._1d, "Resolved") || updateStatus(it._id, "Resolved")}>Mark Resolved</button>
                                )}
                                {it.status === "Resolved" && <div className="action-item done">Completed</div>}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* pagination controls */}
              <div className="pagination-row">
                <div className="pagination-info">
                  Showing <strong>{(page - 1) * pageSize + 1}</strong> - <strong>{Math.min(page * pageSize, totalRows)}</strong> of <strong>{totalRows}</strong>
                </div>

                <div className="pagination-controls">
                  <button onClick={() => setPage(1)} disabled={page === 1} className="pg-btn">« First</button>
                  <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="pg-btn">‹ Prev</button>
                  <span className="pg-current">Page {page} / {totalPages}</span>
                  <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="pg-btn">Next ›</button>
                  <button onClick={() => setPage(totalPages)} disabled={page === totalPages} className="pg-btn">Last »</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* VIEW MODAL */}
      {viewing && (
        <div className="modal-overlay" onClick={() => setViewing(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Issue Details</h3>
            <p><strong>Citizen:</strong> {viewing.citizenName} — {viewing.citizenPhone}</p>
            <p><strong>Issue:</strong> {viewing.issueType}</p>
            <p><strong>Description:</strong> {viewing.description || "-"}</p>

            <div className="image-list">
              {(viewing.imageUrl || []).map((img, i) => (
                <img key={i} src={thumbUrl(img)} alt={`img-${i}`} className="popup-img" onError={(e)=>{e.target.src="/no-image.png"}} />
              ))}
            </div>

            <p><strong>Priority:</strong> {viewing.priority}</p>
            <p><strong>Status:</strong> {viewing.status}</p>
            <p><strong>Assigned Staff:</strong> {viewing.assignedStaff?.name || "Not Assigned"}</p>

            <div className="modal-actions">
              <button className="close-btn" onClick={() => setViewing(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGN POPUP */}
      {assigning && (
        <div className="modal-overlay" onClick={() => setAssigning(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Assign Issue: {assigning.issueType}</h3>

            <select className="input" value={selectedStaff} onChange={(e) => setSelectedStaff(e.target.value)}>
              <option value="">Select Staff</option>
              {staff.map((s) => (
                <option key={s._id} value={s._id}>{s.name} — {s.email}</option>
              ))}
            </select>

            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <button className="btn-green" onClick={assignToStaff}>Assign</button>
              <button className="close-btn" onClick={() => setAssigning(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
