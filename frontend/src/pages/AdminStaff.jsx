import React, { useEffect, useState } from "react";
import AdminSidebar from "../components/AdminSidebar";
import AdminTopbar from "../components/AdminTopbar";
import "../styles/admin.css";

export default function AdminStaff() {
  const [staff, setStaff] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deptFilter, setDeptFilter] = useState("");
  const token = localStorage.getItem("token");

  // Load all staff (optionally by department)
  const loadStaff = async (departmentId = "") => {
    try {
      setLoading(true);
      const q = departmentId ? `?departmentId=${departmentId}` : "";
      const res = await fetch(`http://localhost:5000/api/staff${q}`, {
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

  // Load departments for filter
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
      console.error("Load Departments Error:", err);
      setDepartments([]);
    }
  };

  useEffect(() => {
    loadDepartments();
    loadStaff();
    // eslint-disable-next-line
  }, []);

  // On department change
  useEffect(() => {
    loadStaff(deptFilter);
  }, [deptFilter]);

  // Delete staff
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this staff member? Their assigned issues will be unassigned.")) return;

    try {
      const res = await fetch(`http://localhost:5000/api/staff/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Delete failed");
        return;
      }
      alert("Staff deleted");
      loadStaff(deptFilter);
    } catch (err) {
      console.error("Delete Staff Error:", err);
      alert("Delete failed");
    }
  };

  return (
    <div className="admin-wrapper">
      <AdminSidebar />
      <div className="admin-main">
        <AdminTopbar />

        <div className="admin-content">
          <div className="issues-header-row">
            <h2>Staff Members</h2>

            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <select
                className="input"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <p>Loading staff...</p>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Assigned Issues</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {staff.length === 0 ? (
                  <tr>
                    <td colSpan="5">No staff members found.</td>
                  </tr>
                ) : (
                  staff.map((s) => (
                    <tr key={s._id}>
                      <td>{s.name}</td>
                      <td>{s.email}</td>
                      <td>{s.department?.name || "Not Assigned"}</td>
                      <td>{s.issuesCount ?? 0}</td>
                      <td>
                        <button
                          className="btn-delete"
                          onClick={() => handleDelete(s._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
