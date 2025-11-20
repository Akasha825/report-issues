import "./login.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./components/Login";
import Signup from "./components/Signup";

import CitizenDashboard from "./pages/CitizenDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import DeptHeadDashboard from "./pages/DeptHeadDashboard";
import StaffDashboard from "./pages/StaffDashboard";

import AdminIssues from "./pages/AdminIssues";
import AdminDepartments from "./pages/AdminDepartments";
import AdminDeptHeads from "./pages/AdminDeptHeads";
import AdminStaff from "./pages/AdminStaff";
import AdminSettings from "./pages/AdminSettings";

import DeptHeadIssues from "./pages/DeptHeadIssues";
import DeptHeadSolved from "./pages/DeptHeadSolved";
import DeptHeadStaffList from "./pages/DeptHeadStaffList";

import AssignedIssues from "./pages/AssignedIssues";
import ResolvedIssues from "./pages/ResolvedIssues";
import StaffSettings from "./pages/StaffSettings";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Auth */}
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Citizen */}
        <Route path="/citizen-dashboard" element={<CitizenDashboard />} />

        {/* Admin */}
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/issues" element={<AdminIssues />} />
        <Route path="/admin/departments" element={<AdminDepartments />} />
        <Route path="/admin/heads" element={<AdminDeptHeads />} />
        <Route path="/admin/staff" element={<AdminStaff />} />
        <Route path="/admin/settings" element={<AdminSettings />} />

        {/* DEPT HEAD */}
        <Route path="/dept/dashboard" element={<DeptHeadDashboard />} />
        <Route path="/dept/issues" element={<DeptHeadIssues />} />
        <Route path="/dept/solved" element={<DeptHeadSolved />} />
        <Route path="/dept/staff" element={<DeptHeadStaffList />} />

        {/* STAFF */}
        <Route path="/staff/dashboard" element={<StaffDashboard />} />
        <Route path="/staff/assigned" element={<AssignedIssues />} />
        <Route path="/staff/resolved" element={<ResolvedIssues />} />
        <Route path="/staff/settings" element={<StaffSettings />} />


      </Routes>
    </BrowserRouter>
  );
}

export default App;
