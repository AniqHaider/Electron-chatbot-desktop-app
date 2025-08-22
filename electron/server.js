// server.js
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();

// Initialize Gemini AI
let genAI = null;
let model = null;

// Check if API key is provided
if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here') {
  try {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    console.log("✅ Gemini AI initialized successfully");
  } catch (error) {
    console.error("❌ Failed to initialize Gemini AI:", error.message);
  }
} else {
  console.warn("⚠️ Gemini API key not provided. Please set GEMINI_API_KEY in .env file");
}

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
  .connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/electron_app", {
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
    feedback: { type: String, enum: ["like", "dislike"], default: null },
    copyCount: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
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

    await session.save();

    // Return session with user message immediately
    res.json(session);
  } catch (error) {
    if (error.name === "CastError" && error.path === "_id") {
      return res.status(400).json({ error: "Invalid session ID" });
    }
    console.error("Error adding message:", error);
    res.status(500).json({ error: "Failed to send message" });
  }
});

// Streaming endpoint for Gemini AI responses
app.post("/api/sessions/:id/stream", async (req, res) => {
  const { content } = req.body || {};

  if (!content) {
    return res.status(400).json({ error: "Content is required" });
  }

  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    // Check if Gemini AI is available
    if (!model) {
      const errorMessage = "Gemini AI is not configured. Please check your API key.";
      console.error("Gemini AI not available:", errorMessage);
      
      // Save error response to database
      session.messages.push({ role: "assistant", content: errorMessage });
      await session.save();
      
      return res.status(500).json({ error: errorMessage });
    }

    // Set up Server-Sent Events
    res.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control'
    });

    let fullResponse = "";

    try {
      // Build conversation history for context (only user and assistant messages)
      const conversationHistory = session.messages
        .filter(msg => msg.role && msg.content) // Filter valid messages
        .slice(-6) // Last 6 messages for context (3 exchanges)
        .map(msg => `${msg.role === 'user' ? 'Human' : 'Assistant'}: ${msg.content}`)
        .join('\n');
      
      const prompt = conversationHistory ?
        `${conversationHistory}\nHuman: ${content}\nAssistant:` :
        `Human: ${content}\nAssistant:`;

      console.log("Sending prompt to Gemini:", prompt.substring(0, 100) + "...");

      // Generate streaming response from Gemini
      const result = await model.generateContentStream(prompt);

      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        if (chunkText) {
          fullResponse += chunkText;
          
          // Send chunk to client
          res.write(chunkText);
        }
      }

      // Save assistant response to database
      if (fullResponse.trim()) {
        session.messages.push({ role: "assistant", content: fullResponse.trim() });
        await session.save();
      }

      res.end();
    } catch (aiError) {
      console.error("Gemini AI error:", aiError);
      let errorMessage = "Sorry, I encountered an error while processing your request.";
      
      // Provide more specific error messages
      if (aiError.message?.includes('API_KEY')) {
        errorMessage = "Invalid API key. Please check your Gemini API key configuration.";
      } else if (aiError.message?.includes('quota')) {
        errorMessage = "API quota exceeded. Please try again later.";
      } else if (aiError.message?.includes('safety')) {
        errorMessage = "Content was blocked by safety filters. Please rephrase your message.";
      }
      
      res.write(errorMessage);
      
      // Save error response to database
      session.messages.push({ role: "assistant", content: errorMessage });
      await session.save();
      
      res.end();
    }
  } catch (error) {
    console.error("Stream endpoint error:", error);
    
    // If headers haven't been sent yet, send JSON error
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to process streaming request" });
    } else {
      // If streaming has started, write error message
      res.write("Sorry, an unexpected error occurred.");
      res.end();
    }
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

// Message feedback endpoint
app.post("/api/sessions/:sessionId/messages/:messageId/feedback", async (req, res) => {
  const { sessionId, messageId } = req.params;
  const { feedback } = req.body;

  if (!feedback || !["like", "dislike"].includes(feedback)) {
    return res.status(400).json({ error: "Invalid feedback. Must be 'like' or 'dislike'" });
  }

  try {
    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    // Update the specific message's feedback
    const message = session.messages.id(messageId);
    if (message) {
      message.feedback = feedback;
      await session.save();
      res.json({ success: true, feedback });
    } else {
      res.status(404).json({ error: "Message not found" });
    }
  } catch (error) {
    console.error("Error updating message feedback:", error);
    res.status(500).json({ error: "Failed to update feedback" });
  }
});

// Message copy tracking endpoint
app.post("/api/sessions/:sessionId/messages/:messageId/copy", async (req, res) => {
  const { sessionId, messageId } = req.params;

  try {
    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    // Update the specific message's copy count
    const message = session.messages.id(messageId);
    if (message) {
      message.copyCount = (message.copyCount || 0) + 1;
      await session.save();
      res.json({ success: true, copyCount: message.copyCount });
    } else {
      res.status(404).json({ error: "Message not found" });
    }
  } catch (error) {
    console.error("Error tracking copy action:", error);
    res.status(500).json({ error: "Failed to track copy action" });
  }
});

// --- Start Server ---
const PORT = process.env.PORT || 3001;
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
