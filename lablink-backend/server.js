const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 8081;

// Allow requests from your React frontend (Vite default port 5173)
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

// Parse JSON bodies
app.use(express.json());

// Demo users – replace with your real DB later
const users = [
  { email: "admin@lablink.pk", password: "admin123", role: "ADMIN", full_name: "Admin User" },
  { email: "ali@student.pk", password: "ali123", role: "STUDENT", full_name: "Ali Student" },
];

// Simple login API for testing (different from your FastAPI,
// but useful if you want Node backend later)
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;

  const user = users.find(
    (u) => u.email === email && u.password === password
  );

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const token = "fake-jwt-token-" + user.role;

  return res.json({
    access_token: token,
    role: user.role,
    full_name: user.full_name,
  });
});

// Simple health check
app.get("/", (req, res) => {
  res.send("LabLink backend is running");
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});