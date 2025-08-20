import { useEffect, useRef, useState } from "react";

/**
 * Chatbot UI with sessions and history
 */
function App() {
  const [sessions, setSessions] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const scrollRef = useRef(null);

  // auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // load sessions
  useEffect(() => {
    const load = async () => {
      const s = await fetch("/api/sessions").then((r) => r.json());
      setSessions(s);

      if (s.length) {
        setActiveId(s[0]._id);
      } else {
        const created = await fetch("/api/sessions", { method: "POST" }).then(
          (r) => r.json()
        );
        setSessions([created]);
        setActiveId(created._id);
      }
    };
    load();
  }, []);

  // load messages for active session
  useEffect(() => {
    if (!activeId) return;
    fetch(`/api/sessions/${activeId}`)
      .then((r) => r.json())
      .then((doc) => {
        setMessages(doc?.messages ?? []);
      });
  }, [activeId]);

  const newSession = async () => {
    const created = await fetch("/api/sessions", { method: "POST" }).then((r) =>
      r.json()
    );
    setSessions((prev) => [created, ...prev]);
    setActiveId(created._id);
    setMessages([]);
  };

  const send = async () => {
    const text = input.trim();
    if (!text || !activeId) return;

    setInput("");

    // optimistic UI
    const optimistic = [
      ...messages,
      { role: "user", content: text, createdAt: new Date().toISOString() },
    ];
    setMessages(optimistic);

    // POST message
    const updated = await fetch(`/api/sessions/${activeId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "user", content: text }),
    }).then((r) => r.json());

    setMessages(updated.messages || optimistic);

    // refresh sidebar
    const s = await fetch("/api/sessions").then((r) => r.json());
    setSessions(s);
  };

  return (
    <div className="h-screen w-screen grid grid-cols-[260px_1fr] font-sans">
      {/* Sidebar */}
      <aside className="bg-[#111] text-gray-200 border-r border-gray-800 flex flex-col">
        <div className="p-4 border-b border-gray-800 flex justify-between items-center">
          <h2 className="text-lg font-semibold">💬 Sessions</h2>
          <button
            onClick={newSession}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-500 rounded text-sm"
          >
            + New
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {sessions.map((s) => (
            <div
              key={s._id}
              onClick={() => setActiveId(s._id)}
              className={`cursor-pointer p-3 rounded-lg border ${
                s._id === activeId
                  ? "bg-blue-600/20 border-blue-500 text-white"
                  : "bg-gray-900 border-gray-800 hover:bg-gray-800"
              }`}
            >
              <div className="font-medium truncate">
                {s.title || "Untitled chat"}
              </div>
              <div className="text-xs opacity-70">
                {new Date(s.updatedAt || s.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
          {!sessions.length && (
            <div className="text-gray-500">No sessions yet</div>
          )}
        </div>
      </aside>

      {/* Chat area */}
      <main className="flex flex-col bg-[#0b0f17] text-gray-100">
        {/* Header */}
        <header className="p-4 border-b border-gray-800 bg-[#0d1117]">
          <h1 className="font-bold text-xl">AI Chatbot</h1>
        </header>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-gray-400 mt-20">
              Start the conversation…
            </div>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${
                m.role === "assistant" ? "justify-start" : "justify-end"
              }`}
            >
              <div
                className={`px-4 py-2 rounded-2xl max-w-[70%] shadow ${
                  m.role === "assistant"
                    ? "bg-gray-800 text-gray-200"
                    : "bg-blue-600 text-white"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <div className="p-4 border-t border-gray-800 bg-[#0d1117] flex gap-2">
          <input
            className="flex-1 rounded-lg px-4 py-2 bg-gray-900 border border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
          />
          <button
            onClick={send}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg"
          >
            Send
          </button>
        </div>
      </main>
    </div>
  );
}

export default App;
