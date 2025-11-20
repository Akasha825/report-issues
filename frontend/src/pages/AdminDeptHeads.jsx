import React, { useEffect, useState } from "react";
import AdminSidebar from "../components/AdminSidebar";
import AdminTopbar from "../components/AdminTopbar";
import "../styles/admin.css";

export default function AdminDeptHeads() {
  const [departments, setDepartments] = useState([]);
  const [heads, setHeads] = useState([]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [departmentId, setDepartmentId] = useState("");

  const token = localStorage.getItem("token");

  // Load Departments
  const loadDepartments = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/departments", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setDepartments(data);
    } catch (err) {
      console.error("Load Departments Error:", err);
    }
  };

  // Load All Department Heads
  const loadHeads = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/auth/department-heads", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setHeads(data);
    } catch (err) {
      console.error("Load Heads Error:", err);
    }
  };

  useEffect(() => {
    loadDepartments();
    loadHeads();
  }, []);

  // Create Department Head
  const handleCreateHead = async () => {
    if (!name.trim() || !email.trim() || !password.trim() || !departmentId) {
      alert("All fields are required!");
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/api/auth/create-dept-head", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name,
          email,
          password,
          departmentId
        })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Failed to create department head");
        return;
      }

      alert("Department Head created successfully!");

      // Reset fields
      setName("");
      setEmail("");
      setPassword("");
      setDepartmentId("");

      loadHeads();
    } catch (err) {
      console.error("Create Head Error:", err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this Department Head?")) return;

    try {
      const res = await fetch(`http://localhost:5000/api/auth/department-heads/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Failed to delete");
        return;
      }

      alert("Department Head deleted!");
      loadHeads();
    } catch (err) {
      console.error("Delete Head Error:", err);
    }
  };


  return (
    <div>
      <AdminSidebar />
      <AdminTopbar />

      <div className="admin-content">
        <h2>Department Heads</h2>

        {/* Create Head Form */}
        <div className="form-card">
          <h3>Create Department Head</h3>

          <input
            className="input"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <input
            className="input"
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            className="input"
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <select
            className="input"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
          >
            <option value="">Select Department</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>

          <button className="btn-primary" onClick={handleCreateHead}>
            Create Head
          </button>
        </div>

        {/* Heads List */}
        <h3 style={{ marginTop: "30px" }}>All Department Heads</h3>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {heads.length === 0 ? (
              <tr>
                <td colSpan="4">No department heads created yet.</td>
              </tr>
            ) : (
              heads.map((head) => (
                <tr key={head._id}>
                  <td>{head.name}</td>
                  <td>{head.email}</td>
                  <td>{head.departmentId?.name || "Not Assigned"}</td>

                  <td>
                    <button
                      className="btn-delete"
                      onClick={() => handleDelete(head._id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

      </div>
    </div>
  );
}
