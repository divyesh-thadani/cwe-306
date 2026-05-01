const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "lab-secret";

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

const users = [
  { id: "u1", username: "alice", password: "alice123", role: "user" },
  { id: "u2", username: "bob", password: "bob123", role: "user" },
  { id: "u3", username: "charlie", password: "charlie123", role: "support" },
  { id: "u4", username: "admin", password: "admin123", role: "admin" }
];

const accounts = {
  u1: { balance: 1500, tier: "silver" },
  u2: { balance: 8900, tier: "gold" },
  u3: { balance: 1000, tier: "internal" },
  u4: { balance: 999999, tier: "root" }
};

const transfers = [];
const apiKeys = {};

function signToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: "8h" }
  );
}

function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const [, token] = header.split(" ");

  if (!token) {
    return res.status(401).json({ error: "Missing bearer token" });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

function roleRequired(roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient role" });
    }
    return next();
  };
}

app.get("/", (_req, res) => {
  res.json({
    lab: "BAC + CWE-306",
    docs: "/docs/lab-guide.md",
    hint: "Start with /api/public/status and /api/auth/login"
  });
});

app.get("/docs/lab-guide.md", (_req, res) => {
  res.sendFile("/lab/docs/lab-guide.md");
});

app.get("/api/public/status", (_req, res) => {
  res.json({ uptime: process.uptime(), mode: "training" });
});

app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  const user = users.find(
    (u) => u.username === username && u.password === password
  );

  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = signToken(user);
  return res.json({ token, user: { id: user.id, role: user.role } });
});

app.get("/api/me", authRequired, (req, res) => {
  const account = accounts[req.user.sub];
  return res.json({ user: req.user, account });
});

// VULN #1 (CWE-306): Missing Authentication for a critical function.
app.post("/api/admin/maintenance/reindex", (req, res) => {
  return res.json({
    message: "Reindex started",
    requestedBy: req.body.requestedBy || "unknown",
    jobId: uuidv4(),
    critical: true
  });
});

// VULN #2 (BAC/BOLA): Auth exists, but object ownership is not checked.
app.get("/api/accounts/:userId", authRequired, (req, res) => {
  const account = accounts[req.params.userId];
  if (!account) {
    return res.status(404).json({ error: "Account not found" });
  }

  return res.json({ userId: req.params.userId, account });
});

// VULN #3 (BAC): Any authenticated user can promote accounts.
app.post("/api/admin/users/:userId/role", authRequired, (req, res) => {
  const { role } = req.body;
  const user = users.find((u) => u.id === req.params.userId);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  user.role = role || user.role;
  return res.json({ message: "Role updated", user });
});

// VULN #4 (BAC + business logic): Can transfer from any source account.
app.post("/api/transfers", authRequired, (req, res) => {
  const { fromUserId, toUserId, amount } = req.body;

  if (!accounts[fromUserId] || !accounts[toUserId]) {
    return res.status(400).json({ error: "Invalid account(s)" });
  }

  if (typeof amount !== "number" || amount <= 0) {
    return res.status(400).json({ error: "Invalid amount" });
  }

  if (accounts[fromUserId].balance < amount) {
    return res.status(400).json({ error: "Insufficient funds" });
  }

  accounts[fromUserId].balance -= amount;
  accounts[toUserId].balance += amount;

  const tx = {
    id: uuidv4(),
    actor: req.user.sub,
    fromUserId,
    toUserId,
    amount,
    ts: new Date().toISOString()
  };

  transfers.push(tx);
  return res.json({ message: "Transfer completed", tx });
});

// VULN #5 (CWE-306 variant): reset API key by userId without auth.
app.post("/api/keys/reset", (req, res) => {
  const { userId } = req.body;
  if (!users.find((u) => u.id === userId)) {
    return res.status(404).json({ error: "User not found" });
  }

  const key = `k_${uuidv4().replace(/-/g, "")}`;
  apiKeys[userId] = key;
  return res.json({ userId, apiKey: key, rotated: true });
});

// Useful endpoint to inspect side-effects while learning.
app.get("/api/lab/state", authRequired, roleRequired(["support", "admin"]), (_req, res) => {
  return res.json({ accounts, transfers, apiKeys });
});

app.listen(PORT, () => {
  console.log(`Lab running on http://localhost:${PORT}`);
});
