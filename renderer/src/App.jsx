// App.jsx
import { useEffect, useState } from "react";
import Sidebar from "./components/sidebar";
import ChatArea from "./components/chat-area";
import Modal from "./components/modal";

/**
 * Main Chatbot UI with sessions and history
 */
function App() {
  const [sessions, setSessions] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState(null);

  // Load sessions
  useEffect(() => {
    const load = async () => {
      const s = await fetch("/api/sessions").then((r) => r.json());
      setSessions(s);

      if (s.length && !activeId) {
        setActiveId(s[0]._id);
      } else if (!s.length) {
        const created = await fetch("/api/sessions", { method: "POST" }).then(
          (r) => r.json()
        );
        setSessions([created]);
        setActiveId(created._id);
      }
    };
    load();
  }, [activeId]);

  // Load messages for active session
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

    const userMessage = {
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    const optimistic = [...messages, userMessage];
    setMessages(optimistic);

    try {
      const updated = await fetch(`/api/sessions/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userMessage),
      }).then((r) => r.json());

      const validMessages = (updated.messages ?? optimistic).filter(
        (msg) =>
          msg &&
          typeof msg === "object" &&
          msg.role &&
          msg.content !== undefined
      );
      setMessages(validMessages);

      const s = await fetch("/api/sessions").then((r) => r.json());
      setSessions(s);
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  // Open delete confirmation modal
  const openDeleteModal = (sessionId) => {
    const session = sessions.find((s) => s._id === sessionId);
    if (session) {
      setSessionToDelete(session);
      setDeleteModalOpen(true);
    }
  };

  // Confirm and delete session
  const handleDeleteSession = async () => {
    if (!sessionToDelete) return;

    try {
      await fetch(`/api/sessions/${sessionToDelete._id}`, {
        method: "DELETE",
      });

      // Remove from state
      setSessions((prev) => prev.filter((s) => s._id !== sessionToDelete._id));

      // If active session was deleted, switch to another
      if (activeId === sessionToDelete._id) {
        if (sessions.length > 1) {
          const next = sessions.find((s) => s._id !== sessionToDelete._id);
          setActiveId(next._id);
        } else {
          const created = await fetch("/api/sessions", { method: "POST" }).then(
            (r) => r.json()
          );
          setSessions([created]);
          setActiveId(created._id);
        }
      }

      setDeleteModalOpen(false);
      setSessionToDelete(null);
    } catch (error) {
      console.error("Failed to delete session:", error);
    }
  };

  return (
    <div className="h-screen w-screen flex font-sans">
      <Sidebar
        sessions={sessions}
        activeId={activeId}
        onSessionSelect={setActiveId}
        onNewSession={newSession}
        onDeleteSession={openDeleteModal} // Pass modal opener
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

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Session"
        onConfirm={handleDeleteSession}
        confirmText="Delete"
        cancelText="Cancel"
      >
        Are you sure you want to delete the session "
        <strong>{sessionToDelete?.title || "Untitled"}</strong>"?
        <br />
        <span className="text-red-400 text-sm">
          This action cannot be undone.
        </span>
      </Modal>
    </div>
  );
}

export default App;
