// Store token and global issue list
const token = localStorage.getItem("token");
let issuesList = [];

if (!token) {
  alert("Access denied! Admins only.");
  window.location.href = "/login";
}

// Fetch all issues from backend once
async function fetchIssues() {
  try {
    const res = await fetch("/api/issues", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Failed to fetch issues");

    issuesList = await res.json(); // Save in global variable
    renderIssues(issuesList);
    updateStats(issuesList);
  } catch (err) {
    console.error("fetchIssues error:", err);
    alert("Failed to load issues. Check console.");
  }
}

// Update top stats
function updateStats(issues) {
  const total = issues.length;
  const pending = issues.filter((i) => i.status === "Pending").length;
  const resolved = issues.filter((i) => i.status === "Resolved").length;

  document.getElementById("total").textContent = total;
  document.getElementById("pending").textContent = pending;
  document.getElementById("resolved").textContent = resolved;
}

// Render issue table
function renderIssues(issues) {
  const tbody = document.getElementById("issuesTable");
  tbody.innerHTML = "";

  issues.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  issues.forEach((issue) => {
    const createdAt = issue.createdAt
      ? new Date(issue.createdAt).toLocaleString()
      : "-";
    const resolvedAt = issue.resolvedAt
      ? new Date(issue.resolvedAt).toLocaleString()
      : "-";
    const resolvedBy = issue.resolvedBy || "-";

    const row = document.createElement("tr");
    row.innerHTML = `
      <td><img src="/uploads/${issue.imageUrl}" width="60" height="60" style="border-radius:5px"></td>
      <td>${issue.citizenName}</td>
      <td>${issue.citizenPhone}</td>
      <td>${issue.issueType}</td>
      <td>${issue.description || "-"}</td>
      <td>${issue.priority}</td>
      <td>${issue.status}</td>
      <td>${issue.location?.coordinates ? `${issue.location.coordinates[1].toFixed(3)}, ${issue.location.coordinates[0].toFixed(3)}` : "-"}</td>
      <td>${createdAt}</td>
      <td>${resolvedBy}</td>
      <td>${resolvedAt}</td>
      <td><button class="btn btn-danger btn-sm deleteBtn">Delete</button></td>
    `;

    // On row click — directly open popup (no fetch)
    row.addEventListener("click", (e) => {
      if (e.target.classList.contains("deleteBtn")) return;
      showIssueDetails(issue);
    });

    // Delete issue
    row.querySelector(".deleteBtn").addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!confirm("Are you sure you want to delete this issue?")) return;

      try {
        await fetch(`/api/issues/${issue._id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        await fetchIssues(); // refresh table
      } catch (err) {
        console.error(" Delete error:", err);
        alert("Failed to delete issue.");
      }
    });

    tbody.appendChild(row);
  });
}

// Show issue details in popup
function showIssueDetails(issue) {
  document.getElementById("m_id").value = issue._id;
  document.getElementById("m_name").textContent = issue.citizenName;
  document.getElementById("m_phone").textContent = issue.citizenPhone;
  document.getElementById("m_type").textContent = issue.issueType;
  document.getElementById("m_desc").value = issue.description || "";
  document.getElementById("m_priority").value = issue.priority;
  document.getElementById("m_status").value = issue.status;
  document.getElementById("m_location").textContent = issue.location?.coordinates
    ? `${issue.location.coordinates[1]}, ${issue.location.coordinates[0]}`
    : "-";
  document.getElementById("m_created").textContent = issue.createdAt
    ? new Date(issue.createdAt).toLocaleString()
    : "-";
  document.getElementById("m_image").src = "/uploads/" + issue.imageUrl;
  

  document.getElementById("m_resolvedAt").textContent = issue.resolvedAt
    ? new Date(issue.resolvedAt).toLocaleString()
    : "-";
  document.getElementById("m_resolvedBy").textContent = issue.resolvedBy || "-";

  const resolvedSection = document.getElementById("resolvedSection");
  resolvedSection.style.display =
    issue.status === "Resolved" && issue.resolvedAt ? "block" : "none";

  const editBtn = document.getElementById("editBtn");
  const saveBtn = document.getElementById("saveBtn");

  if (issue.status === "Resolved") {
    editBtn.disabled = true;
    editBtn.classList.replace("btn-warning", "btn-secondary");
    saveBtn.disabled = true;
  } else {
    editBtn.disabled = false;
    editBtn.classList.replace("btn-secondary", "btn-warning");
    saveBtn.disabled = true;
  }

  document.getElementById("issueModal").style.display = "block";
}

// Modal logic
const modal = document.getElementById("issueModal");
document.querySelector(".close").onclick = () =>
  (modal.style.display = "none");
window.onclick = (e) => {
  if (e.target === modal) modal.style.display = "none";
};

// Edit + Save
document.getElementById("editBtn").onclick = () => {
  document.getElementById("m_priority").disabled = false;
  document.getElementById("m_status").disabled = false;
  document.getElementById("m_desc").disabled = false;
  document.getElementById("saveBtn").disabled = false;
};

document.getElementById("saveBtn").onclick = async () => {
  const id = document.getElementById("m_id").value;
  const priority = document.getElementById("m_priority").value;
  const status = document.getElementById("m_status").value;
  const description = document.getElementById("m_desc").value;

  try {
    const res = await fetch(`/api/issues/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ priority, status, description }),
    });
    if (!res.ok) throw new Error("Failed to update issue");
    alert("Issue updated successfully!");
    modal.style.display = "none";
    await fetchIssues(); // refresh after edit
  } catch (err) {
    console.error("Save error:", err);
    alert("Failed to update issue.");
  }
};

// Logout
document.getElementById("logoutBtn").onclick = () => {
  localStorage.clear();
  window.location.href = "/login";
};



function applyFilters() {
  const priorityFilter = document.getElementById("filterPriority").value;
  const statusFilter = document.getElementById("filterStatus").value;

  let filtered = [...issuesList];

  if (priorityFilter) filtered = filtered.filter((i) => i.priority === priorityFilter);
  if (statusFilter) filtered = filtered.filter((i) => i.status === statusFilter);

  renderIssues(filtered);
}

document.getElementById("filterPriority").addEventListener("change", applyFilters);
document.getElementById("filterStatus").addEventListener("change", applyFilters);

// Load initial data
fetchIssues();
