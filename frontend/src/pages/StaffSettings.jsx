import React, { useEffect, useState } from "react";
import StaffSidebar from "../components/StaffSidebar";
import StaffTopbar from "../components/StaffTopbar";
import "../styles/staff.css";

export default function StaffSettings() {
  const [profile, setProfile] = useState({ name:'', email:'' });
  const [pass, setPass] = useState({ oldPassword:'', newPassword:'' });
  const token = localStorage.getItem("token");

  useEffect(()=>{
    // load profile from token or localStorage
    const name = localStorage.getItem('name') || '';
    const email = localStorage.getItem('email') || '';
    setProfile({ name, email });
  },[]);

  const updateProfile = async ()=>{
    const res = await fetch("http://localhost:5000/api/auth/update-profile", {
      method:'PATCH',
      headers:{ "Content-Type":"application/json", Authorization:`Bearer ${token}`},
      body: JSON.stringify(profile)
    });
    const data = await res.json();
    alert(data.message || "Updated");
    if (res.ok) {
      localStorage.setItem('name', profile.name);
      localStorage.setItem('email', profile.email);
    }
  };

  const updatePassword = async ()=>{
    const res = await fetch("http://localhost:5000/api/auth/change-password", {
      method:'PATCH',
      headers:{ "Content-Type":"application/json", Authorization:`Bearer ${token}`},
      body: JSON.stringify(pass)
    });
    const data = await res.json();
    alert(data.message || "Password change result");
    if (res.ok) setPass({ oldPassword:'', newPassword:'' });
  };

  return (
    <div className="admin-wrapper">
      <StaffSidebar />
      <div className="admin-main">
        <StaffTopbar />
        <div className="admin-content">
          <h2>Settings</h2>
          <div className="form-card">
            <h3>Update Profile</h3>
            <input className="input" value={profile.name} onChange={e=>setProfile({...profile, name:e.target.value})} placeholder="Name"/>
            <input className="input" value={profile.email} onChange={e=>setProfile({...profile, email:e.target.value})} placeholder="Email"/>
            <button className="btn-primary" onClick={updateProfile}>Update Profile</button>
          </div>

          <div className="form-card" style={{marginTop:20}}>
            <h3>Change Password</h3>
            <input className="input" type="password" placeholder="Old password" value={pass.oldPassword} onChange={e=>setPass({...pass, oldPassword:e.target.value})}/>
            <input className="input" type="password" placeholder="New password" value={pass.newPassword} onChange={e=>setPass({...pass, newPassword:e.target.value})}/>
            <button className="btn-primary" onClick={updatePassword}>Change Password</button>
          </div>
        </div>
      </div>
    </div>
  );
}
