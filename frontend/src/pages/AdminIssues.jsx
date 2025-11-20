import React, { useEffect, useMemo, useState } from "react";
import AdminSidebar from "../components/AdminSidebar";
import AdminTopbar from "../components/AdminTopbar";
import "../styles/admin.css";

/**
 * AdminIssues (final)
 * - Pagination
 * - Table header sorting
 * - Table header filtering
 * - One-way status flow (Pending -> In Progress -> Resolved)
 */

export default function AdminIssues() {
  const [issues, setIssues] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // UI state: filters + sorting + pagination
  const [priorityFilter, setPriorityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");

  const [sortBy, setSortBy] = useState({ col: "createdAt", dir: "desc" }); // default newest first

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // modals / interactions
  const [selectedIssue, setSelectedIssue] = useState(null); // row click -> details
  const [assignIssue, setAssignIssue] = useState(null); // assign modal
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [openActionFor, setOpenActionFor] = useState(null); // action dropdown state

  const token = localStorage.getItem("token");

  // -------------------------
  // Load data
  // -------------------------
  const loadIssues = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:5000/api/issues/admin/issues", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        console.error("Failed to load issues", res.status);
        setIssues([]);
        return;
      }
      const data = await res.json();
      setIssues(data);
    } catch (err) {
      console.error("Load Issues Error:", err);
      setIssues([]);
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/departments", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setDepartments([]);
        return;
      }
      const data = await res.json();
      setDepartments(data);
    } catch (err) {
      console.error("Department Load Error:", err);
      setDepartments([]);
    }
  };

  useEffect(() => {
    loadIssues();
    loadDepartments();
    // eslint-disable-next-line
  }, []);

  // -------------------------
  // Sorting helper
  // -------------------------
  const toggleSort = (col) => {
    setPage(1);
    setSortBy((s) => {
      if (s.col === col) {
        return { col, dir: s.dir === "asc" ? "desc" : "asc" };
      }
      return { col, dir: "asc" };
    });
  };

  const comparator = (a, b) => {
    const col = sortBy.col;
    const dir = sortBy.dir === "asc" ? 1 : -1;

    let av = a[col];
    let bv = b[col];

    // handle nested / types
    if (col === "createdAt") {
      av = new Date(a.createdAt).getTime();
      bv = new Date(b.createdAt).getTime();
    } else if (col === "citizenName") {
      av = (a.citizenName || "").toLowerCase();
      bv = (b.citizenName || "").toLowerCase();
    } else if (col === "issueType") {
      av = (a.issueType || "").toLowerCase();
      bv = (b.issueType || "").toLowerCase();
    } else if (col === "priority") {
      const rank = { High: 3, Medium: 2, Low: 1 };
      av = rank[a.priority] || 0;
      bv = rank[b.priority] || 0;
    } else if (col === "status") {
      const rank = { Pending: 1, "In Progress": 2, Resolved: 3 };
      av = rank[a.status] || 0;
      bv = rank[b.status] || 0;
    } else if (col === "department") {
      av = (a.assignedDepartment?.name || "").toLowerCase();
      bv = (b.assignedDepartment?.name || "").toLowerCase();
    }

    if (av > bv) return 1 * dir;
    if (av < bv) return -1 * dir;
    return 0;
  };

  // -------------------------
  // Filtering + sorting + pagination (memoized)
  // -------------------------
  const filteredSorted = useMemo(() => {
    let items = [...issues];

    if (priorityFilter) items = items.filter((it) => it.priority === priorityFilter);
    if (statusFilter) items = items.filter((it) => it.status === statusFilter);
    if (departmentFilter)
      items = items.filter((it) => it.assignedDepartment && it.assignedDepartment._id === departmentFilter);

    items.sort(comparator);
    return items;
  }, [issues, priorityFilter, statusFilter, departmentFilter, sortBy]);

  const total = filteredSorted.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const paginated = filteredSorted.slice((page - 1) * perPage, page * perPage);

  useEffect(() => {
    if (page > totalPages) setPage(1);
  }, [totalPages, page]);

  // -------------------------
  // CSV Export (filtered set)
  // -------------------------
  const exportCSV = () => {
    const rows = [
      ["Citizen", "Phone", "Issue Type", "Priority", "Status", "Created At", "Department", "Resolved By"],
    ];
    filteredSorted.forEach((it) => {
      rows.push([
        it.citizenName || "",
        it.citizenPhone || "",
        it.issueType || "",
        it.priority || "",
        it.status || "",
        new Date(it.createdAt).toLocaleString(),
        it.assignedDepartment?.name || "",
        it.resolvedBy || "",
      ]);
    });

    const csvContent = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `issues_export_${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // -------------------------
  // One-way status update (enforce allowed transitions)
  // -------------------------
  const allowedNextStatuses = (current) => {
    if (!current) return [];
    if (current === "Pending") return ["In Progress"];
    if (current === "In Progress") return ["Resolved"];
    return [];
  };

  const changeStatus = async (issueId, currentStatus, desiredStatus) => {
    // validate client-side
    const allowed = allowedNextStatuses(currentStatus);
    if (!allowed.includes(desiredStatus)) {
      alert("This status transition is not allowed.");
      return;
    }

    const body = { status: desiredStatus };
    if (desiredStatus === "Resolved") {
      const resolutionMessage = prompt("Enter resolution message (optional):") || "";
      if (resolutionMessage) body.resolutionMessage = resolutionMessage;
    }

    try {
      const res = await fetch(`http://localhost:5000/api/issues/${issueId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      alert(data.message || "Status updated");
      setOpenActionFor(null);
      loadIssues();
    } catch (err) {
      console.error("Change status error", err);
      alert("Status update failed");
    }
  };

  // -------------------------
  // Assign flow (admin assigns department -> status becomes In Progress)
  // -------------------------
  const handleAssign = async () => {
    if (!selectedDepartment) {
      alert("Please select a department");
      return;
    }

    try {
      // assign department
      const res = await fetch(
        `http://localhost:5000/api/issues/assign-department/${assignIssue._id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ departmentId: selectedDepartment }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Assign failed");
        return;
      }

      // after assign, update status to In Progress (one-way)
      await fetch(`http://localhost:5000/api/issues/${assignIssue._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: "In Progress" }),
      });

      alert(data.message || "Assigned & status set to In Progress");
      setAssignIssue(null);
      setSelectedDepartment("");
      loadIssues();
    } catch (err) {
      console.error("Assign Issue Error:", err);
      alert("Assign failed");
    }
  };

  // -------------------------
  // Delete (from details modal)
  // -------------------------
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this issue? This is permanent.")) return;
    try {
      const res = await fetch(`http://localhost:5000/api/issues/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Delete failed");
        return;
      }
      alert("Issue deleted");
      setSelectedIssue(null);
      loadIssues();
    } catch (err) {
      console.error("Delete error", err);
      alert("Delete failed");
    }
  };

  // -------------------------
  // Render
  // -------------------------
  const renderSortIcon = (col) => {
    if (sortBy.col !== col) return "↕";
    return sortBy.dir === "asc" ? "↑" : "↓";
  };

  return (
    <div className="admin-wrapper">
      <AdminSidebar />
      <div className="admin-main">
        <AdminTopbar />

        <div className="admin-content">
          {/* header: title + export */}
          <div className="issues-header-row">
            <h2>All Reported Issues</h2>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <select
                className="input"
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={10}>10 / page</option>
                <option value={20}>20 / page</option>
                <option value={50}>50 / page</option>
              </select>

              <button className="btn-export" onClick={exportCSV}>
                Export CSV
              </button>
            </div>
          </div>

          {/* table */}
          {loading ? (
            <p>Loading...</p>
          ) : (
            <>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th onClick={() => toggleSort("citizenName")} style={{ cursor: "pointer" }}>
                      Citizen {renderSortIcon("citizenName")}
                    </th>

                    <th onClick={() => toggleSort("issueType")} style={{ cursor: "pointer" }}>
                      Issue {renderSortIcon("issueType")}
                    </th>

                    <th>Image</th>

                    <th>
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ cursor: "pointer" }} onClick={() => toggleSort("priority")}>
                          Priority {renderSortIcon("priority")}
                        </span>

                        {/* priority filter */}
                        <select
                          className="input"
                          value={priorityFilter}
                          onChange={(e) => {
                            setPriorityFilter(e.target.value);
                            setPage(1);
                          }}
                        >
                          <option value="">All Priority</option>
                          <option value="High">High</option>
                          <option value="Medium">Medium</option>
                          <option value="Low">Low</option>
                        </select>
                      </div>
                    </th>

                    <th>
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ cursor: "pointer" }} onClick={() => toggleSort("status")}>
                          Status {renderSortIcon("status")}
                        </span>

                        {/* status filter */}
                        <select
                          className="input"
                          value={statusFilter}
                          onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setPage(1);
                          }}
                        >
                          <option value="">All Status</option>
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </div>
                    </th>

                    <th onClick={() => toggleSort("createdAt")} style={{ cursor: "pointer" }}>
                      Created At {renderSortIcon("createdAt")}
                    </th>

                    <th>
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ cursor: "pointer" }} onClick={() => toggleSort("department")}>
                          Department {renderSortIcon("department")}
                        </span>

                        <select
                          className="input"
                          value={departmentFilter}
                          onChange={(e) => {
                            setDepartmentFilter(e.target.value);
                            setPage(1);
                          }}
                        >
                          <option value="">All Departments</option>
                          {departments.map((d) => (
                            <option key={d._id} value={d._id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </th>

                    <th>Solved By</th>

                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {paginated.length === 0 ? (
                    <tr>
                      <td colSpan="9">No issues found.</td>
                    </tr>
                  ) : (
                    paginated.map((item) => (
                      <tr
                        key={item._id}
                        onClick={() => setSelectedIssue(item)}
                        style={{ cursor: "pointer" }}
                      >
                        <td>
                          <div style={{ fontWeight: 700 }}>{item.citizenName}</div>
                          <div style={{ fontSize: 12, color: "#666" }}>{item.citizenPhone}</div>
                        </td>

                        <td>
                          <div style={{ fontWeight: 600 }}>{item.issueType}</div>
                          <div style={{ fontSize: 13, color: "#666", maxWidth: 360, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {item.description}
                          </div>
                        </td>

                        <td onClick={(e) => e.stopPropagation()}>
                          <img
                            src={item.imageUrl?.length ? `http://localhost:5000/uploads/${item.imageUrl[0]}` : "/no-image.png"}
                            alt=""
                            className="admin-issue-img"
                            onClick={() => setSelectedIssue(item)}
                          />
                        </td>

                        <td>
                          <span className={`priority ${item.priority?.toLowerCase()}`}>{item.priority}</span>
                        </td>

                        <td>
                          <span className={`status ${item.status?.toLowerCase().replace(/\s+/g, "-")}`}>{item.status}</span>
                        </td>

                        <td>{new Date(item.createdAt).toLocaleString()}</td>

                        <td>{item.assignedDepartment?.name || "Not Assigned"}</td>

                        <td>{item.resolvedBy || "-"}</td>

                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="action-buttons-row" style={{ gap: 8 }}>
                            {/* Assign button */}
                            {item.assignedDepartment ? (
                              <span className="assigned-label">Assigned</span>
                            ) : (
                              <button
                                className="btn-blue"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAssignIssue(item);
                                  setSelectedDepartment("");
                                }}
                              >
                                Assign
                              </button>
                            )}

                            {/* Action dropdown: shows only allowed next statuses */}
                            <div className="action-dropdown-box" style={{ position: "relative" }}>
                              <button
                                className="btn-actions"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenActionFor(openActionFor === item._id ? null : item._id);
                                }}
                              >
                                Actions ▾
                              </button>

                              {openActionFor === item._id && (
                                <div className="action-dropdown">
                                  {allowedNextStatuses(item.status).length === 0 ? (
                                    <div className="action-item disabled">No actions</div>
                                  ) : (
                                    allowedNextStatuses(item.status).map((s) => (
                                      <button
                                        key={s}
                                        className="action-item"
                                        onClick={() => changeStatus(item._id, item.status, s)}
                                      >
                                        {s}
                                      </button>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* Pagination controls */}
              <div className="pagination-row" style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 12 }}>
                <button className="btn-primary" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Prev</button>

                {/* page numbers: simple sliding window */}
                {Array.from({ length: totalPages }).map((_, i) => {
                  const n = i + 1;
                  // show a window if many pages
                  if (totalPages > 7) {
                    if (n === 1 || n === totalPages || (n >= page - 1 && n <= page + 1)) {
                      return (
                        <button
                          key={n}
                          className={`page-btn ${n === page ? "active-page" : ""}`}
                          onClick={() => setPage(n)}
                        >
                          {n}
                        </button>
                      );
                    }
                    if (n === 2 && page > 4) return <span key={n} className="dots">...</span>;
                    if (n === totalPages - 1 && page < totalPages - 3) return <span key={n} className="dots">...</span>;
                    return null;
                  }
                  return (
                    <button
                      key={n}
                      className={`page-btn ${n === page ? "active-page" : ""}`}
                      onClick={() => setPage(n)}
                    >
                      {n}
                    </button>
                  );
                })}

                <button className="btn-primary" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</button>

                <div style={{ marginLeft: "auto" }}>
                  <small>{total} results</small>
                </div>
              </div>
            </>
          )}
        </div>

        {/* DETAILS MODAL */}
        {selectedIssue && (
          <div className="modal-overlay" onClick={() => setSelectedIssue(null)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ width: 760 }}>
              <h3>Issue Details</h3>

              <div style={{ display: "flex", gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <p><b>Citizen:</b> {selectedIssue.citizenName}</p>
                  <p><b>Phone:</b> {selectedIssue.citizenPhone}</p>
                  <p><b>Issue Type:</b> {selectedIssue.issueType}</p>
                  <p><b>Description:</b> {selectedIssue.description}</p>
                  <p><b>Status:</b> {selectedIssue.status}</p>
                  <p><b>Priority:</b> {selectedIssue.priority}</p>
                </div>

                <div style={{ width: 300 }}>
                  <p><b>Images</b></p>
                  <div className="image-list">
                    {(selectedIssue.imageUrl || []).map((img, i) => (
                      <img key={i} src={`http://localhost:5000/uploads/${img}`} alt="" className="popup-img" />
                    ))}
                  </div>

                  <p style={{ marginTop: 12 }}><b>Location</b></p>
                  {selectedIssue.location?.coordinates ? (
                    <>
                      <div style={{ width: "100%", height: 200, borderRadius: 8, overflow: "hidden", border: "1px solid var(--border-color)" }}>
                        <iframe title="map" src={`https://maps.google.com/maps?q=${selectedIssue.location.coordinates[1]},${selectedIssue.location.coordinates[0]}&z=16&output=embed`} style={{ width: "100%", height: "100%", border: 0 }} />
                      </div>
                      <div style={{ fontSize: 13, marginTop: 8 }}>
                        Lat, Lon: {selectedIssue.location.coordinates[1]}, {selectedIssue.location.coordinates[0]} <br />
                        <a href={`https://maps.google.com?q=${selectedIssue.location.coordinates[1]},${selectedIssue.location.coordinates[0]}`} target="_blank" rel="noreferrer">Open in Google Maps</a>
                      </div>
                    </>
                  ) : (
                    <div>No location provided</div>
                  )}
                </div>
              </div>

              <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                <button className="close-btn" onClick={() => setSelectedIssue(null)}>Close</button>

                <button className="btn-delete" onClick={() => handleDelete(selectedIssue._id)}>Delete</button>
              </div>
            </div>
          </div>
        )}

        {/* ASSIGN MODAL */}
        {assignIssue && (
          <div className="modal-overlay" onClick={() => setAssignIssue(null)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
              <h3>Assign Issue</h3>
              <p><b>{assignIssue.issueType}</b></p>

              <select className="input" value={selectedDepartment} onChange={(e) => setSelectedDepartment(e.target.value)}>
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>

              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button className="btn-green" onClick={handleAssign}>Assign</button>
                <button className="close-btn" onClick={() => setAssignIssue(null)}>Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
