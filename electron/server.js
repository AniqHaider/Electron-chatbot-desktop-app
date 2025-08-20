const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors()); // in dev you have different ports (5173 vs 3001)
app.use(express.json());

// --- Mongo connection (reuse your working DB/port) ---
mongoose
  .connect("mongodb://127.0.0.1:27017/electron_app")
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error(err));

// --- Schemas / Models ---
const MessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
  },
  { _id: false, timestamps: { createdAt: true, updatedAt: false } }
);

const SessionSchema = new mongoose.Schema(
  {
    title: { type: String, default: "New chat" },
    messages: { type: [MessageSchema], default: [] },
  },
  { timestamps: true } // createdAt / updatedAt
);

const Session = mongoose.model("Session", SessionSchema);

// --- Helpers ---
function inferTitleFromFirstUserMessage(messages) {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser) return "New chat";
  const t = firstUser.content.trim().replace(/\s+/g, " ").slice(0, 60);
  return t || "New chat";
}

// --- Routes ---
// List sessions (newest first)
app.get("/api/sessions", async (_req, res) => {
  const docs = await Session.find({}, { messages: { $slice: 0 } }) // exclude messages for list (perf)
    .sort({ updatedAt: -1 })
    .lean();
  res.json(docs);
});

// Create session
app.post("/api/sessions", async (_req, res) => {
  const doc = await Session.create({ title: "New chat", messages: [] });
  res.json(doc);
});

// Get a session with messages
app.get("/api/sessions/:id", async (req, res) => {
  const doc = await Session.findById(req.params.id).lean();
  if (!doc) return res.status(404).json({ error: "Session not found" });
  res.json(doc);
});

// Append a message (and auto-generate a bot reply)
app.post("/api/sessions/:id/messages", async (req, res) => {
  const { role, content } = req.body || {};
  if (!role || !content)
    return res.status(400).json({ error: "role and content are required" });

  const session = await Session.findById(req.params.id);
  if (!session) return res.status(404).json({ error: "Session not found" });

  // push user message
  session.messages.push({ role, content });

  // set/refresh title from first user message
  if (session.messages.length === 1) {
    session.title = inferTitleFromFirstUserMessage(session.messages);
  }

  // very simple "bot" reply (echo). Replace this with your LLM call later.
  if (role === "user") {
    const reply = `You said: "${content}"`;
    session.messages.push({ role: "assistant", content: reply });
  }

  await session.save();
  res.json(session);
});

// --- Start server ---
const PORT = 3001; // keep same port as your old working setup
app.listen(PORT, () =>
  console.log(`✅ Backend running on http://localhost:${PORT}`)
);
