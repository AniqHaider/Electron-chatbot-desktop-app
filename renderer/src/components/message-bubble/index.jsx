// components/message-bubble/index.jsx
const MessageBubble = ({ message = {} }) => {
  // Extract properties with default values to prevent undefined access
  const role = message?.role || "user";
  const content = message?.content || "";

  // If no content, don't render anything
  if (!content && !message?.role) {
    return null;
  }

  const isAssistant = role === "assistant";

  return (
    <div className={`flex ${isAssistant ? "justify-start" : "justify-end"}`}>
      <div
        className={`px-4 py-2 rounded-2xl max-w-[70%] shadow ${
          isAssistant ? "bg-gray-800 text-gray-200" : "bg-blue-600 text-white"
        }`}
      >
        {content}
      </div>
    </div>
  );
};

export default MessageBubble;
