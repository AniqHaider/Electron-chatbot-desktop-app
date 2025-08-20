import { useEffect, useState } from "react";
import Sidebar from "./components/sidebar";
import ChatArea from "./components/chat-area";

/**
 * Main Chatbot UI with sessions and history
 */
function App() {
  const [sessions, setSessions] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
        const validMessages = (doc?.messages ?? []).filter(
          (msg) =>
            msg &&
            typeof msg === "object" &&
            msg.role &&
            msg.content !== undefined
        );
        setMessages(validMessages);
      })
      .catch((error) => {
        console.error("Error loading messages:", error);
        setMessages([]);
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

  const sendMessage = async (text) => {
    if (!text || !activeId) return;

    // Create valid message object
    const userMessage = {
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    // optimistic UI
    const optimistic = [...messages, userMessage];
    setMessages(optimistic);

    try {
      // POST message
      const updated = await fetch(`/api/sessions/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userMessage),
      }).then((r) => r.json());

      // Filter and validate messages from response
      const validMessages = (updated.messages ?? optimistic).filter(
        (msg) =>
          msg &&
          typeof msg === "object" &&
          msg.role &&
          msg.content !== undefined
      );
      setMessages(validMessages);

      // refresh sidebar
      const s = await fetch("/api/sessions").then((r) => r.json());
      setSessions(s);
    } catch (error) {
      console.error("Error sending message:", error);
      // Keep optimistic update on error
    }
  };

  return (
    <div className="h-screen w-screen flex font-sans">
      <Sidebar
        sessions={sessions}
        activeId={activeId}
        onSessionSelect={setActiveId}
        onNewSession={newSession}
        width={sidebarWidth}
        onWidthChange={setSidebarWidth}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <ChatArea
        messages={messages}
        onSendMessage={sendMessage}
        sidebarWidth={sidebarCollapsed ? 50 : sidebarWidth}
      />
    </div>
  );
}

export default App;
