// components/sidebar/index.jsx
import { useState, useRef } from "react";
import { ChevronLeft, ChevronRight, MessageSquare } from "lucide-react";

const Sidebar = ({
  sessions,
  activeId,
  onSessionSelect,
  onNewSession,
  width,
  onWidthChange,
  collapsed,
  onToggleCollapse,
}) => {
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef(null);

  const handleMouseDown = (e) => {
    setIsResizing(true);
    e.preventDefault();
  };

  const handleMouseMove = (e) => {
    if (!isResizing) return;

    const newWidth = e.clientX;
    if (newWidth >= 200 && newWidth <= 500) {
      onWidthChange(newWidth);
    }
  };

  const handleMouseUp = () => {
    setIsResizing(false);
  };

  // Add global mouse events when resizing
  if (isResizing) {
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  } else {
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
  }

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
              className={`cursor-pointer p-2 rounded border w-full flex justify-center ${
                s._id === activeId
                  ? "bg-blue-600/20 border-blue-500 text-white"
                  : "bg-gray-900 border-gray-800 hover:bg-gray-800"
              }`}
              title={s.title || "Untitled chat"}
            >
              <MessageSquare size={16} />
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
        <h2 className="text-lg font-semibold">💬 Sessions</h2>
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
        {sessions.map((s) => (
          <div
            key={s._id}
            onClick={() => onSessionSelect(s._id)}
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

      {/* Resize handle */}
      <div
        className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-blue-500/50 transition-colors"
        onMouseDown={handleMouseDown}
        style={{ cursor: isResizing ? "col-resize" : "col-resize" }}
      />
    </aside>
  );
};

export default Sidebar;
