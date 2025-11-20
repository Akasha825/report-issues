import React, { useEffect, useMemo, useState } from "react";
import StaffSidebar from "../components/StaffSidebar";
import StaffTopbar from "../components/StaffTopbar";
import "../styles/admin.css";

export default function AssignedIssues() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  // filters / sort / pagination
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [sortBy, setSortBy] = useState({ col: 'createdAt', dir: 'desc' });
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // UI states
  const [openActionFor, setOpenActionFor] = useState(null);
  const [resolveModalFor, setResolveModalFor] = useState(null); // issue object
  const [resolutionMessage, setResolutionMessage] = useState("");
  const [resolutionFiles, setResolutionFiles] = useState([]);

  const token = localStorage.getItem("token");

  const load = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:5000/api/issues/staff/issues", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setIssues(data);
    } catch (err) {
      console.error(err);
      setIssues([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleSort = (col) => setSortBy(s => s.col === col ? { col, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { col, dir: 'asc' });

  const comparator = (a, b) => {
    const col = sortBy.col; const dir = sortBy.dir === 'asc' ? 1 : -1;
    if (col === 'createdAt') { return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir; }
    const av = (a[col] || "").toString().toLowerCase(); const bv = (b[col] || "").toString().toLowerCase();
    if (av > bv) return 1 * dir; if (av < bv) return -1 * dir; return 0;
  };

  const filteredSorted = useMemo(() => {
    let arr = [...issues];
    if (statusFilter) arr = arr.filter(i => i.status === statusFilter);
    if (priorityFilter) arr = arr.filter(i => i.priority === priorityFilter);
    arr.sort(comparator);
    return arr;
  }, [issues, statusFilter, priorityFilter, sortBy]);

  const total = filteredSorted.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const current = filteredSorted.slice((page - 1) * perPage, page * perPage);

  useEffect(() => { if (page > totalPages) setPage(1); }, [totalPages]);

  // Mark In Progress (staff endpoint)
  const markInProgress = async (issueId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/issues/staff/status/${issueId}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) { alert(data.message || "Failed"); return; }
      alert(data.message || "Updated");
      load();
      setOpenActionFor(null);
    } catch (err) { console.error(err); alert("Failed"); }
  };

  // Open resolve modal
  const openResolve = (issue) => {
    setResolveModalFor(issue);
    setResolutionMessage("");
    setResolutionFiles([]);
  };

  // Submit resolve (multipart)
  // Submit resolve (multipart)
  const submitResolve = async () => {
    if (!resolveModalFor) return;

    if (resolveModalFor.status !== "In Progress") {
      alert("Issue must be In Progress to resolve");
      return;
    }

    const form = new FormData();
    form.append("resolutionMessage", resolutionMessage || "");

    // must match backend: upload.array("proofImages", 5)
    resolutionFiles.forEach((file) => {
      form.append("proofImages", file);
    });

    try {
      const res = await fetch(
        `http://localhost:5000/api/issues/staff/resolve/${resolveModalFor._id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`, // ❗ DO NOT set Content-Type
          },
          body: form,
        }
      );

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Failed to resolve");
        return;
      }

      alert("Issue resolved successfully");
      setResolveModalFor(null);
      load(); // reload issues list
    } catch (err) {
      console.error("Resolve ERROR:", err);
      alert("Failed");
    }
  };


  return (
    <div className="admin-wrapper">
      <StaffSidebar />
      <div className="admin-main">
        <StaffTopbar />
        <div className="admin-content">
          <h2>Assigned Issues</h2>

          {/* Filters / page size */}
          <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
            <select className="input" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="">All Status</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>

            <select className="input" value={priorityFilter} onChange={e => { setPriorityFilter(e.target.value); setPage(1); }}>
              <option value="">All Priority</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select className="input" value={perPage} onChange={e => { setPerPage(Number(e.target.value)); setPage(1); }}>
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>

          {loading ? <p>Loading...</p> : (
            <>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th onClick={() => toggleSort('citizenName')} style={{ cursor: 'pointer' }}>Citizen</th>
                    <th onClick={() => toggleSort('issueType')} style={{ cursor: 'pointer' }}>Issue</th>
                    <th>Image</th>
                    <th onClick={() => toggleSort('priority')} style={{ cursor: 'pointer' }}>Priority</th>
                    <th onClick={() => toggleSort('status')} style={{ cursor: 'pointer' }}>Status</th>
                    <th onClick={() => toggleSort('createdAt')} style={{ cursor: 'pointer' }}>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {current.length === 0 ? (
                    <tr><td colSpan={7}>No issues found</td></tr>
                  ) : current.map(it => (
                    <tr key={it._id}>
                      <td>{it.citizenName}<br /><small>{it.citizenPhone}</small></td>
                      <td>{it.issueType}<br /><small style={{ color: '#666' }}>{it.description}</small></td>
                      <td>
                        <img src={it.imageUrl?.length ? `http://localhost:5000/uploads/${it.imageUrl[0]}` : '/no-image.png'} className="admin-issue-img" alt="" />
                      </td>
                      <td><span className={`priority ${it.priority.toLowerCase()}`}>{it.priority}</span></td>
                      <td><span className={`status ${it.status.toLowerCase().replace(/\s+/g, '-')}`}>{it.status}</span></td>
                      <td>{new Date(it.createdAt).toLocaleString()}</td>
                      <td onClick={e => e.stopPropagation()}>
                        <div className="action-buttons-row">
                          {/* If Pending -> show Mark In Progress */}
                          {it.status === "Pending" && (
                            <button className="btn-actions" onClick={() => markInProgress(it._id)}>Mark In Progress</button>
                          )}

                          {/* If In Progress -> show Resolve button */}
                          {it.status === "In Progress" && (
                            <button className="btn-actions" onClick={() => openResolve(it)}>Resolve</button>
                          )}

                          {/* If Resolved -> show label */}
                          {it.status === "Resolved" && <span className="assigned-label">Resolved</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* pagination */}
              <div className="pagination-row" style={{ marginTop: 12 }}>
                <button className="btn-primary" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</button>
                {Array.from({ length: totalPages }).map((_, i) => {
                  const n = i + 1;
                  if (totalPages > 7) {
                    if (n === 1 || n === totalPages || (n >= page - 1 && n <= page + 1)) {
                      return <button key={n} className={`page-btn ${n === page ? 'active-page' : ''}`} onClick={() => setPage(n)}>{n}</button>;
                    }
                    if (n === 2 && page > 4) return <span key={n} className="dots">...</span>;
                    if (n === totalPages - 1 && page < totalPages - 3) return <span key={n} className="dots">...</span>;
                    return null;
                  }
                  return <button key={n} className={`page-btn ${n === page ? 'active-page' : ''}`} onClick={() => setPage(n)}>{n}</button>;
                })}
                <button className="btn-primary" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</button>
                <div style={{ marginLeft: 'auto' }}><small>{total} results</small></div>
              </div>
            </>
          )}
        </div>

        {/* Resolve modal */}
        {resolveModalFor && (
          <div className="modal-overlay" onClick={() => setResolveModalFor(null)}>
            <div className="modal-box" onClick={e => e.stopPropagation()}>
              <h3>Resolve Issue</h3>
              <p><b>{resolveModalFor.issueType}</b></p>

              <label>Resolution message</label>
              <textarea className="input" value={resolutionMessage} onChange={e => setResolutionMessage(e.target.value)} />

              <label>Upload proof images (max 5)</label>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => setResolutionFiles([...e.target.files])}
              />

              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button className="btn-green" onClick={submitResolve}>Submit Resolve</button>
                <button className="close-btn" onClick={() => setResolveModalFor(null)}>Cancel</button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
