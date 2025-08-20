// server.js
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// Security: Limit request size
app.use(express.json({ limit: "10mb" }));

// CORS: Restrict in production
app.use(
  cors({
    origin:
      process.env.NODE_ENV === "production" ? "https://yourapp.com" : true,
    methods: ["GET", "POST", "DELETE"],
    allowedHeaders: ["Content-Type"],
  })
);

// --- MongoDB Connection ---
mongoose
  .connect("mongodb://127.0.0.1:27017/electron_app", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// Handle MongoDB connection events
mongoose.connection.on("error", (err) => {
  console.error("MongoDB connection error:", err);
});
mongoose.connection.on("disconnected", () => {
  console.warn("MongoDB disconnected");
});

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
  { timestamps: true }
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

// List sessions (newest first) – exclude messages for performance
app.get("/api/sessions", async (_req, res) => {
  try {
    const docs = await Session.find({}, { messages: 0 }) // Exclude messages
      .sort({ updatedAt: -1 })
      .lean()
      .exec();
    res.json(docs);
  } catch (error) {
    console.error("Error fetching sessions:", error);
    res.status(500).json({ error: "Failed to fetch sessions" });
  }
});

// Create new session
app.post("/api/sessions", async (_req, res) => {
  try {
    const doc = await Session.create({ title: "New chat", messages: [] });
    res.status(201).json(doc);
  } catch (error) {
    console.error("Error creating session:", error);
    res.status(500).json({ error: "Failed to create session" });
  }
});

// Get a specific session with messages
app.get("/api/sessions/:id", async (req, res) => {
  try {
    const doc = await Session.findById(req.params.id).lean().exec();
    if (!doc) {
      return res.status(404).json({ error: "Session not found" });
    }
    res.json(doc);
  } catch (error) {
    if (error.name === "CastError" && error.path === "_id") {
      return res.status(400).json({ error: "Invalid session ID" });
    }
    console.error("Error fetching session:", error);
    res.status(500).json({ error: "Failed to fetch session" });
  }
});

// Append a message (with bot reply)
app.post("/api/sessions/:id/messages", async (req, res) => {
  const { role, content } = req.body || {};

  if (!role || !content) {
    return res.status(400).json({ error: "Role and content are required" });
  }

  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    // Add user message
    session.messages.push({ role, content });

    // Update title if first message
    if (session.messages.length === 1) {
      session.title = inferTitleFromFirstUserMessage(session.messages);
    }

    // Simple echo bot (replace with LLM later)
    if (role === "user") {
      const reply = `You said: "${content}"`;
      session.messages.push({ role: "assistant", content: reply });
    }

    await session.save();
    res.json(session);
  } catch (error) {
    if (error.name === "CastError" && error.path === "_id") {
      return res.status(400).json({ error: "Invalid session ID" });
    }
    console.error("Error adding message:", error);
    res.status(500).json({ error: "Failed to send message" });
  }
});

// Delete a session
app.delete("/api/sessions/:id", async (req, res) => {
  try {
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Invalid session ID" });
    }

    const session = await Session.findByIdAndDelete(req.params.id);
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    res.json({ message: "Session deleted successfully" });
  } catch (error) {
    console.error("Delete session error:", error);
    res.status(500).json({ error: "Failed to delete session" });
  }
});

// --- Start Server ---
const PORT = 3001;
app.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`);
  console.log(`📁 Database: mongodb://127.0.0.1:27017/electron_app`);
});

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n🛑 Shutting down server...");
  await mongoose.connection.close();
  console.log("📦 MongoDB disconnected");
  process.exit(0);
});
