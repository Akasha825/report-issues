// Initialize Map
const map = L.map("map").setView([19.2183, 72.978], 13);

// Normal Street View Layer
const normalLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap contributors"
});

// Google Satellite Layer
const satelliteLayer = L.tileLayer(
  "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
  {
    maxZoom: 20,
    attribution: "© Google"
  }
);

// Add default (normal) view
normalLayer.addTo(map);

// Toggle control for satellite / street view
L.control.layers(
  {
    "Street View": normalLayer,
    "Satellite View": satelliteLayer
  }
).addTo(map);


let userMarker;

// Load all issues from backend and show markers
async function loadIssues() {
  try {
    const res = await fetch("/api/issues");
    const issues = await res.json();

    // Remove old markers (except user location)
    map.eachLayer(layer => {
      if (layer instanceof L.Marker && layer !== userMarker) {
        map.removeLayer(layer);
      }
    });

    issues.forEach(issue => {
      const [lon, lat] = issue.location.coordinates;

      //  Marker color based on priority
      const color =
        issue.priority === "High" ? "red" :
          issue.priority === "Medium" ? "orange" : "green";

      const markerIcon = L.divIcon({
        className: "custom-marker",
        html: `<div style="
          background:${color};
          width:14px;height:14px;
          border-radius:50%;
          border:2px solid white;
          box-shadow:0 0 4px rgba(0,0,0,0.4);
        "></div>`,
        iconSize: [14, 14],
      });

      const marker = L.marker([lat, lon], { icon: markerIcon }).addTo(map);

      const imgHtml = issue.imageUrl
        ? `<br><img src="/uploads/${issue.imageUrl}" width="120" style="border-radius:8px;margin-top:4px;">`
        : "";

      marker.bindPopup(`
        <b>${issue.issueType}</b><br>
         <b>${issue.citizenName}</b> (${issue.citizenPhone})<br>
         ${new Date(issue.createdAt).toLocaleString()}<br>
         Priority: <b>${issue.priority}</b><br>
        <small>Status: ${issue.status}</small><br>
        ${issue.description || ""}${imgHtml}
      `);
    });

  } catch (err) {
    console.error("Failed to load issues:", err);
  }
}

loadIssues();

// Auto-fill location using browser geolocation
function updateLocation(lat, lon) {
  document.querySelector('input[name="lat"]').value = lat.toFixed(6);
  document.querySelector('input[name="lon"]').value = lon.toFixed(6);

  if (userMarker) map.removeLayer(userMarker);

  userMarker = L.marker([lat, lon]).addTo(map)
    .bindPopup("Your selected location")
    .openPopup();

  map.setView([lat, lon], 15);
}

if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude, longitude } = pos.coords;
      updateLocation(latitude, longitude);
    },
    err => {
      console.warn(" Geolocation not allowed", err);
      showMessage("Could not access location. Please select manually.", "warning");
    }
  );
} else {
  showMessage("Geolocation not supported by your browser.", "danger");
}

//  Allow user to manually select map location
map.on("click", e => {
  const { lat, lng } = e.latlng;
  updateLocation(lat, lng);
});

// Helper: Bootstrap-style messages
function showMessage(msg, type = "info") {
  const alertBox = document.getElementById("formMessage");
  alertBox.innerHTML = msg;
  alertBox.className = `alert alert-${type}`;
  setTimeout(() => {
    alertBox.innerHTML = "";
    alertBox.className = "";
  }, 4000);
}

//  Submit new issue form
const issueForm = document.getElementById("issueForm");

issueForm.addEventListener("submit", async e => {
  e.preventDefault();

  const formData = new FormData(issueForm);
  const lat = formData.get("lat");
  const lon = formData.get("lon");

  if (!lat || !lon) {
    showMessage(" Please select a location first.", "warning");
    return;
  }

  try {
    const res = await fetch("/api/issues", {
      method: "POST",
      body: formData
    });

    const data = await res.json();

    if (res.ok) {
      showMessage(" Issue submitted successfully!", "success");
      issueForm.reset();

      // Keep existing location fields
      document.querySelector('input[name="lat"]').value = lat;
      document.querySelector('input[name="lon"]').value = lon;

      // Reload issues
      loadIssues();
    } else {
      showMessage(` ${data.error || "Submission failed"}`, "danger");
    }

  } catch (err) {
    console.error("Submit error:", err);
    showMessage(" Server error, please try again.", "danger");
  }
});

// Active Button Script
const citizenBtn = document.getElementById("citizenBtn");
const adminBtn = document.getElementById("adminBtn");
const path = window.location.pathname;

if (path === "/") {
  citizenBtn.classList.add("active-btn");
} else if (path.includes("login") || path.includes("admin")) {
  adminBtn.classList.add("active-btn");
}

citizenBtn.addEventListener("click", () => window.location.href = "/");
adminBtn.addEventListener("click", () => window.location.href = "/login")