// src/pages/CitizenDashboard.jsx
import React, { useState } from "react";
import CreateIssueForm from "../components/CreateIssueForm";
import IssueMap from "../components/IssueMap";
import MyIssues from "../components/MyIssues";
import "../styles/citizen.css";

export default function CitizenDashboard() {
    // coordinates used by the map (initial center)
    const [coords, setCoords] = useState({ lat: 12.964423, lon: 77.749324 });

    // which sidebar tab is active
    const [tab, setTab] = useState("create"); // "create" or "myissues"

    // dummy user name (if you save name in localStorage earlier)
    const citizenName = localStorage.getItem("name") || "Citizen";

    const handleLogout = () => {
        localStorage.clear();
        // redirect to login or homepage
        window.location.href = "/";
    };

    // called when the form detects location (GPS or map click)
    const onLocationDetect = (coordsObj) => {
        setCoords({ lat: coordsObj.latitude, lon: coordsObj.longitude });
    };

    return (
        <div className="citizen-page">
            {/* Top navbar */}
            <div className="topbar">
                <div className="brand">Citizen Dashboard</div>
                <div className="top-actions">
                    <span className="citizen-name">{citizenName}</span>
                    <button className="logout-btn" onClick={handleLogout}>Logout</button>
                </div>
            </div>

            {/* Main layout */}
            <div className="main-layout">
                {/* Sidebar */}
                <aside className="sidebar">
                    <button
                        className={`sidebar-btn ${tab === "create" ? "active" : ""}`}
                        onClick={() => setTab("create")}
                    >
                        ➕ Create Issue
                    </button>

                    <button
                        className={`sidebar-btn ${tab === "myissues" ? "active" : ""}`}
                        onClick={() => setTab("myissues")}
                    >
                        📄 My Issues
                    </button>
                </aside>

                {/* Content area */}
                <main className="content-area">
                    {tab === "create" && (
                        <div className="content-inner">
                            {/* Left: Form */}
                            <div className="form-column">
                                <CreateIssueForm onLocationDetect={onLocationDetect} />
                            </div>

                            {/* Right: Map */}
                            <div className="map-column">
                                <IssueMap lat={coords.lat} lon={coords.lon} />
                            </div>
                        </div>
                    )}

                    {tab === "myissues" && (
                        <div className="content-inner single-column">
                            <MyIssues />
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
