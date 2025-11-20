import React, { useEffect, useState } from "react";
import AdminSidebar from "../components/AdminSidebar";
import AdminTopbar from "../components/AdminTopbar";
import "../styles/admin.css";

export default function AdminSettings() {
  const token = localStorage.getItem("token");

  const [profile, setProfile] = useState({
    name: "",
    email: "",
  });

  const [pass, setPass] = useState({
    oldPassword: "",
    newPassword: "",
  });

  // Decode JWT Token
  const decodeToken = (token) => {
    try {
      const base64Url = token.split(".")[1];
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(window.atob(base64));
    } catch (error) {
      return null;
    }
  };

  // Load admin profile from JWT
  useEffect(() => {
    if (token) {
      const decoded = decodeToken(token);
      if (decoded) {
        setProfile({
          name: decoded.name,
          email: decoded.email,
        });
      }
    }
  }, [token]);

  // Update Profile
  const updateProfile = async () => {
    if (!profile.name || !profile.email) {
      alert("Both fields required");
      return;
    }

    const res = await fetch("http://localhost:5000/api/auth/update-profile", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(profile),
    });

    const data = await res.json();
    alert(data.message);
  };

  // Change Password
  const updatePassword = async () => {
    if (!pass.oldPassword || !pass.newPassword) {
      alert("Both fields required");
      return;
    }

    const res = await fetch("http://localhost:5000/api/auth/change-password", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(pass),
    });

    const data = await res.json();
    alert(data.message);

    if (res.ok) {
      setPass({ oldPassword: "", newPassword: "" });
    }
  };

  return (
    <div>
      <AdminSidebar />
      <AdminTopbar />

      <div className="admin-content">
        <h2>Settings</h2>

        {/* Update Profile */}
        <div className="form-card">
          <h3>Update Admin Profile</h3>

          <input
            className="input"
            placeholder="Admin Name"
            value={profile.name}
            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
          />

          <input
            className="input"
            placeholder="Email"
            type="email"
            value={profile.email}
            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
          />

          <button className="btn-primary" onClick={updateProfile}>
            Update Profile
          </button>
        </div>

        {/* Change Password */}
        <div className="form-card" style={{ marginTop: "30px" }}>
          <h3>Change Password</h3>

          <input
            className="input"
            placeholder="Old Password"
            type="password"
            value={pass.oldPassword}
            onChange={(e) => setPass({ ...pass, oldPassword: e.target.value })}
          />

          <input
            className="input"
            placeholder="New Password"
            type="password"
            value={pass.newPassword}
            onChange={(e) => setPass({ ...pass, newPassword: e.target.value })}
          />

          <button className="btn-primary" onClick={updatePassword}>
            Change Password
          </button>
        </div>
      </div>
    </div>
  );
}
