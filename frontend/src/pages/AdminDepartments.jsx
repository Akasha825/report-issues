import React, { useEffect, useState } from "react";
import AdminSidebar from "../components/AdminSidebar";
import AdminTopbar from "../components/AdminTopbar";
import "../styles/admin.css";

export default function AdminDepartments() {
  const [departments, setDepartments] = useState([]);
  const [deptName, setDeptName] = useState("");
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem("token");

  // ---------------------------------------------------
  // LOAD ALL DEPARTMENTS
  // ---------------------------------------------------
  const loadDepartments = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:5000/api/departments", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) {
        console.error("Department Load Failed:", data);
        return;
      }

      setDepartments(data);
    } catch (err) {
      console.error("Department Load Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  // ---------------------------------------------------
  // ADD NEW DEPARTMENT
  // ---------------------------------------------------
  const handleAddDepartment = async () => {
    if (!deptName.trim()) {
      alert("Please enter a department name");
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/api/departments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: deptName }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Failed to create department");
        return;
      }

      alert("Department created successfully!");
      setDeptName("");
      loadDepartments();
    } catch (err) {
      console.error("Add Department Error:", err);
    }
  };

  // ---------------------------------------------------
  // DELETE DEPARTMENT
  // ---------------------------------------------------
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this department?")) return;

    try {
      const res = await fetch(`http://localhost:5000/api/departments/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Delete failed");
        return;
      }

      alert("Department deleted!");
      loadDepartments();
    } catch (err) {
      console.error("Delete Department Error:", err);
    }
  };

  return (
    <div>
      <AdminSidebar />
      <AdminTopbar />

      <div className="admin-content">
        <h2>Departments</h2>

        {/* Add Department */}
        <div className="form-card">
          <h3>Add New Department</h3>

          <input
            type="text"
            placeholder="Department Name"
            className="input"
            value={deptName}
            onChange={(e) => setDeptName(e.target.value)}
          />

          <button className="btn-primary" onClick={handleAddDepartment}>
            Add Department
          </button>
        </div>

        <h3 style={{ marginTop: "30px" }}>Department List</h3>

        {/* Department List */}
        {loading ? (
          <p>Loading departments...</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Total Staff</th>
                <th>Total Issues</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {departments.length === 0 ? (
                <tr>
                  <td colSpan="4">No departments available</td>
                </tr>
              ) : (
                departments.map((dept) => (
                  <tr key={dept._id}>
                    <td>{dept.name}</td>
                    <td>{dept.staffCount ?? 0}</td>
                    <td>{dept.issuesCount ?? 0}</td>

                    <td>
                      <button
                        className="btn-delete"
                        onClick={() => handleDelete(dept._id)}
                        disabled={(dept.staffCount ?? 0) > 0 || (dept.issuesCount ?? 0) > 0}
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
  );
}
