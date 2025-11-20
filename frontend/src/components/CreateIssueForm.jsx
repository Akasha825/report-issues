// src/components/CreateIssueForm.jsx
import React, { useState } from "react";

function CreateIssueForm({ onLocationDetect, onSubmitted }) {
  const [form, setForm] = useState({
    issueType: "",
    name: "",
    phone: "",
    priority: "",
    description: "",
    lat: "",
    lon: "",
    photos: [] // IMPORTANT: This must be an array, not FileList
  });

  const token = localStorage.getItem("token");

  // Detect GPS Location
  const detectLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;

        setForm((prev) => ({
          ...prev,
          lat: latitude,
          lon: longitude
        }));

        if (onLocationDetect) onLocationDetect({ latitude, longitude });
      },
      (err) => alert("Location error: " + err.message),
      { enableHighAccuracy: true }
    );
  };

  // Handle multiple images
  const handleFiles = (e) => {
    const files = Array.from(e.target.files); // convert FileList → Array

    setForm((prev) => ({
      ...prev,
      photos: files // store array of files
    }));

    console.log("Selected Images:", files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.issueType || !form.name || !form.phone) {
      alert("Fill required fields");
      return;
    }

    const fd = new FormData();
    fd.append("issueType", form.issueType);
    fd.append("name", form.name);
    fd.append("phone", form.phone);
    fd.append("priority", form.priority);
    fd.append("description", form.description);
    fd.append("lat", form.lat);
    fd.append("lon", form.lon);

    // MULTIPLE IMAGES LOOP (100% correct)
    form.photos.forEach((file) => {
      fd.append("photos", file);
    });

    console.log("FormData photos:", form.photos);

    try {
      const res = await fetch("http://localhost:5000/api/issues", {
        method: "POST",
        headers: {
          Authorization: token
        },
        body: fd
      });

      const data = await res.json();

      if (res.ok) {
        alert("Issue submitted successfully!");
        if (onSubmitted) onSubmitted();
      } else {
        alert(data.error || "Failed");
      }
    } catch (err) {
      console.error("Submit error:", err);
      alert("Network issue");
    }
  };

  return (
    <form className="create-form" onSubmit={handleSubmit}>
      <h2>Create New Issue</h2>

      <label>Issue Type</label>
      <select
        className="input"
        value={form.issueType}
        onChange={(e) => setForm({ ...form, issueType: e.target.value })}
      >
        <option value="">Select Issue Type</option>
        <option>Pothole</option>
        <option>Street Light</option>
        <option>Water Leakage</option>
        <option>Accident</option>
        <option>Tree Fallen</option>
      </select>

      <label>Name</label>
      <input
        className="input"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        placeholder="Enter your name"
      />

      <label>Phone</label>
      <input
        className="input"
        value={form.phone}
        onChange={(e) => setForm({ ...form, phone: e.target.value })}
        placeholder="Enter phone"
      />

      <label>Priority</label>
      <select
        className="input"
        value={form.priority}
        onChange={(e) => setForm({ ...form, priority: e.target.value })}
      >
        <option value="">Select Priority</option>
        <option>High</option>
        <option>Medium</option>
        <option>Low</option>
      </select>

      <label>Description</label>
      <textarea
        className="input"
        rows="4"
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
        placeholder="Describe the issue"
      />

      <div className="coords-row">
        <div>
          <label>Latitude</label>
          <input className="input" readOnly value={form.lat} />
        </div>
        <div>
          <label>Longitude</label>
          <input className="input" readOnly value={form.lon} />
        </div>
      </div>

      <label>Upload Images (Multiple Allowed)</label>
      <input
        type="file"
        name="photos"
        multiple     // <-- MOST IMPORTANT
        accept="image/*"
        onChange={handleFiles}
        style={{ border: "1px solid #ccc", padding: "8px", background: "#fff" }}
      />

      <p className="detect-text" onClick={detectLocation}>
        Detect Location
      </p>

      <button className="submit-btn" type="submit">Submit Issue</button>
    </form>
  );
}

export default CreateIssueForm;
