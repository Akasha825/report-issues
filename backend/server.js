require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;

// ---------------------------
// CONNECT TO MONGODB
// ---------------------------
connectDB();

// ---------------------------
// CORS (IMPORTANT FOR FRONTEND)
// ---------------------------
app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// ---------------------------
// JSON BODY PARSER
// ---------------------------
app.use(express.json());

// ---------------------------
// STATIC UPLOAD FOLDER
// ---------------------------
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ---------------------------
// API ROUTES
// ---------------------------
app.use("/api/auth", require("./routes/auth"));
app.use("/api/issues", require("./routes/issues"));
app.use("/api/departments", require("./routes/departments")); 
app.use("/api/dept-heads", require("./routes/deptHeads"));
app.use("/api/users", require("./routes/departmentStaff"));
app.use("/api/staff", require("./routes/staff"));
app.use("/api/issues/staff", require("./routes/staffIssues"));


// ---------------------------
// START SERVER
// ---------------------------
app.listen(PORT, () =>
  console.log(`Server running at http://localhost:${PORT}`)
);
