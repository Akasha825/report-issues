import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [role, setRole] = useState("citizen");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    let url = "";

    if (role === "citizen") {
      url = "http://localhost:5000/api/auth/citizen-login";
    }
    else if (role === "admin") {
      url = "http://localhost:5000/api/auth/admin-login";
    }
    else {
      // deptHead + staff login
      url = "http://localhost:5000/api/auth/login";
    }

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message);
      return;
    }

    // Save data
    localStorage.setItem("token", data.token);
    localStorage.setItem("role", data.role);
    localStorage.setItem("name", data.name);

    if (data.role === "deptHead" || data.role === "staff") {
      if (data.department) {
        localStorage.setItem("departmentId", data.department.id);
        localStorage.setItem("departmentName", data.department.name);
      }
    }

    // Correct Redirects
    if (data.role === "admin") {
      navigate("/admin/dashboard");
    }
    else if (data.role === "deptHead") {
      navigate("/dept/dashboard");
    }
    else if (data.role === "staff") {
      navigate("/staff/dashboard");
    }
    else if (data.role === "citizen") {
      navigate("/citizen-dashboard");
    }
  };

  return (
    <div className="login-wrapper">
      <form className="login-card" onSubmit={handleLogin}>
        <h2>Report Issues</h2>

        <label>Select Role</label>
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="citizen">Citizen</option>
          <option value="admin">Admin</option>
          <option value="deptHead">Department Head</option>
          <option value="staff">Staff</option>
        </select>

        <input
          type="email"
          placeholder="Enter Email"
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Enter Password"
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button type="submit">Login</button>

        <div className="bottom-links">
          Citizen? <a href="/signup">Create Account</a>
        </div>
      </form>
    </div>
  );
}
