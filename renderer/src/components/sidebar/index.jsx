// components/sidebar/index.jsx
import { useState, useRef, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Trash2,
  X,
} from "lucide-react";

const Sidebar = ({
  sessions,
  activeId,
  onSessionSelect,
  onNewSession,
  onDeleteSession,
  width,
  onWidthChange,
  collapsed,
  onToggleCollapse,
}) => {
  const [isResizing, setIsResizing] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const sidebarRef = useRef(null);

  // Handle mousedown to start resizing
  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsResizing(true);
  };

  // Handle mousemove during resize
  const handleMouseMove = (e) => {
    if (!isResizing) return;
    const newWidth = e.clientX;
    if (newWidth >= 200 && newWidth <= 700) {
      onWidthChange(newWidth);
    }
  };

  // Handle mouseup to stop resizing
  const handleMouseUp = () => {
    setIsResizing(false);
  };

  // Add global event listeners when resizing
  useEffect(() => {
    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isResizing]);

  const handleDeleteSession = async (sessionId, e) => {
    e.stopPropagation(); // Prevent session selection

    if (sessions.length === 1) {
      // Don't allow deleting the last session
      return;
    }

    setDeletingId(sessionId);

    try {
      await onDeleteSession(sessionId);
    } catch (error) {
      console.error("Failed to delete session:", error);
    } finally {
      setDeletingId(null);
    }
  };

  // Collapsed sidebar (icon-only)
  if (collapsed) {
    return (
      <aside className="bg-[#111] text-gray-200 border-r border-gray-800 flex flex-col w-[50px]">
        <div className="p-3 border-b border-gray-800 flex justify-center">
          <button
            onClick={onToggleCollapse}
            className="p-1 hover:bg-gray-800 rounded"
            title="Expand sidebar"
          >
            <ChevronRight size={20} />
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center p-2 space-y-2">
          <button
            onClick={onNewSession}
            className="p-2 bg-blue-600 hover:bg-blue-500 rounded text-sm"
            title="New session"
          >
            +
          </button>
          {sessions.slice(0, 10).map((s) => (
            <div
              key={s._id}
              onClick={() => onSessionSelect(s._id)}
              className={`cursor-pointer p-2 rounded border w-full flex justify-center relative group ${
                s._id === activeId
                  ? "bg-blue-600/20 border-blue-500 text-white"
                  : "bg-gray-900 border-gray-800 hover:bg-gray-800"
              }`}
              title={s.title || "Untitled chat"}
            >
              <MessageSquare size={16} />
              {sessions.length > 1 && (
                <button
                  onClick={(e) => handleDeleteSession(s._id, e)}
                  disabled={deletingId === s._id}
                  className="absolute -top-1 -right-1 bg-red-600 hover:bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                  title="Delete session"
                >
                  {deletingId === s._id ? (
                    <div className="w-3 h-3 animate-spin rounded-full border border-white border-t-transparent" />
                  ) : (
                    <X size={10} />
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside
      ref={sidebarRef}
      className="bg-[#111] text-gray-200 border-r border-gray-800 flex flex-col relative"
      style={{ width: `${width}px` }}
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-800 flex justify-between items-center">
        <h2 className="text-lg font-semibold">💬 Chats</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={onNewSession}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-500 rounded text-sm"
          >
            + New
          </button>
          <button
            onClick={onToggleCollapse}
            className="p-1 hover:bg-gray-800 rounded"
            title="Collapse sidebar"
          >
            <ChevronLeft size={20} />
          </button>
        </div>
      </div>

      {/* Sessions list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {sessions.length > 0 ? (
          sessions.map((s) => (
            <div
              key={s._id}
              onClick={() => onSessionSelect(s._id)}
              className={`cursor-pointer p-3 rounded-lg border group relative ${
                s._id === activeId
                  ? "bg-blue-600/20 border-blue-500 text-white"
                  : "bg-gray-900 border-gray-800 hover:bg-gray-800"
              }`}
            >
              <div className="font-medium truncate pr-8">
                {s.title || "Untitled chat"}
              </div>
              <div className="text-xs opacity-70">
                {new Date(s.updatedAt || s.createdAt).toLocaleString()}
              </div>
              {sessions.length > 1 && (
                <button
                  onClick={(e) => handleDeleteSession(s._id, e)}
                  disabled={deletingId === s._id}
                  className="absolute size-6 top-2.5 right-2.5 p-1 bg-red-600 hover:bg-red-500 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                  title="Delete session"
                >
                  {deletingId === s._id ? (
                    <div className="w-4 h-4 animate-spin rounded-full border border-white border-t-transparent" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="text-gray-500 text-center py-4">No sessions yet</div>
        )}
      </div>

      {/* Resize handle */}
      <div
        className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-blue-500/50 transition-colors ${
          isResizing ? "bg-blue-500/70" : ""
        }`}
        onMouseDown={handleMouseDown}
      />
    </aside>
  );
};

export default Sidebar;
