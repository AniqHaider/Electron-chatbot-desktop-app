// components/message-list/index.jsx
import { useEffect, useRef } from "react";
import MessageBubble from "../message-bubble";

const MessageList = ({ messages, onFeedback, onTryAgain, onCopy }) => {
  const scrollRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
      {messages.length === 0 && (
        <div className="text-center text-gray-400 mt-20">
          Start the conversation…
        </div>
      )}
      {Array.isArray(messages) &&
        messages.map((message, index) => {
          // Generate a more unique key
          const key = message?.createdAt
            ? `${message.createdAt}-${index}`
            : `msg-${index}`;
          return (
            <MessageBubble
              key={key}
              message={message || {}}
              onFeedback={onFeedback}
              onTryAgain={onTryAgain}
              onCopy={onCopy}
            />
          );
        })}
    </div>
  );
};

export default MessageList;
