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

    // Add user message optimistically
    const optimisticMessages = [...messages, userMessage];
    setMessages(optimisticMessages);

    try {
      // First, save the user message to the database
      await fetch(`/api/sessions/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userMessage),
      });

      // Add placeholder for assistant response
      const assistantMessage = {
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
        isStreaming: true,
      };
      
      setMessages([...optimisticMessages, assistantMessage]);

      // Start streaming response
      const response = await fetch(`/api/sessions/${activeId}/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });

      if (!response.ok) {
        // Try to get error message from response
        let errorMessage = "Sorry, I encountered an error while processing your request.";
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch {
          // If response is not JSON, use default message
        }
        throw new Error(errorMessage);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let streamedContent = "";

      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;
          
          const chunk = decoder.decode(value, { stream: true });
          if (chunk) {
            streamedContent += chunk;
            
            // Update the assistant message with streamed content
            setMessages(prev => {
              const newMessages = [...prev];
              const lastMessage = newMessages[newMessages.length - 1];
              if (lastMessage && lastMessage.role === "assistant" && lastMessage.isStreaming) {
                lastMessage.content = streamedContent;
              }
              return newMessages;
            });
          }
        }
      } catch (streamError) {
        console.error("Streaming error:", streamError);
        throw new Error("Connection interrupted while receiving response");
      }

      // Mark streaming as complete
      setMessages(prev => {
        const newMessages = [...prev];
        const lastMessage = newMessages[newMessages.length - 1];
        if (lastMessage && lastMessage.role === "assistant" && lastMessage.isStreaming) {
          lastMessage.isStreaming = false;
          // If no content was received, show a default message
          if (!lastMessage.content.trim()) {
            lastMessage.content = "I'm sorry, but I couldn't generate a response. Please try again.";
          }
        }
        return newMessages;
      });

      // Refresh sessions to update titles and reload messages to get proper IDs
      const s = await fetch("/api/sessions").then((r) => r.json());
      setSessions(s);
      
      // Reload messages to get the database IDs for the action buttons
      const updatedSession = await fetch(`/api/sessions/${activeId}`).then((r) => r.json());
      const validMessages = (updatedSession?.messages ?? []).filter(
        (msg) =>
          msg &&
          typeof msg === "object" &&
          msg.role &&
          msg.content !== undefined
      );
      setMessages(validMessages);
    } catch (error) {
      console.error("Error sending message:", error);
      
      // Show error message
      setMessages(prev => {
        const newMessages = [...prev];
        const lastMessage = newMessages[newMessages.length - 1];
        if (lastMessage && lastMessage.role === "assistant" && lastMessage.isStreaming) {
          lastMessage.content = error.message || "Sorry, I encountered an error while processing your request.";
          lastMessage.isStreaming = false;
        }
        return newMessages;
      });
    }
  };

  // Handle message feedback (like/dislike)
  const handleFeedback = async (messageId, feedback) => {
    if (!messageId) {
      console.error('Message ID is undefined');
      return;
    }
    
    try {
      const response = await fetch(`/api/sessions/${activeId}/messages/${messageId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback })
      });
      
      if (response.ok) {
        // Update local state
        setMessages(prev => prev.map(msg =>
          (msg._id || msg.id) === messageId
            ? { ...msg, feedback }
            : msg
        ));
      }
    } catch (error) {
      console.error('Error submitting feedback:', error);
    }
  };

  // Handle try again
  const handleTryAgain = async (message) => {
    // Find the user message that prompted this assistant response
    const messageIndex = messages.findIndex(msg => msg === message);
    if (messageIndex > 0) {
      const userMessage = messages[messageIndex - 1];
      if (userMessage && userMessage.role === 'user') {
        // Resend the user message
        await sendMessage(userMessage.content);
      }
    }
  };

  // Handle copy action
  const handleCopy = async (messageId) => {
    if (!messageId) {
      console.error('Message ID is undefined');
      return;
    }
    
    try {
      await fetch(`/api/sessions/${activeId}/messages/${messageId}/copy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      console.error('Error logging copy action:', error);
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
        onFeedback={handleFeedback}
        onTryAgain={handleTryAgain}
        onCopy={handleCopy}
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
