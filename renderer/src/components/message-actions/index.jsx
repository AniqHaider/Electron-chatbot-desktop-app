// components/message-actions/index.jsx
import { useState } from "react";
import { ThumbsUp, ThumbsDown, RotateCcw, Copy, Check } from "lucide-react";

const MessageActions = ({ message, onFeedback, onTryAgain, onCopy }) => {
  const [feedback, setFeedback] = useState(message?.feedback || null);
  const [copied, setCopied] = useState(false);

  const handleFeedback = async (type) => {
    const messageId = message._id || message.id;
    if (!messageId) {
      console.error('Cannot provide feedback: Message ID is missing. Message may not be saved yet.');
      return;
    }
    
    const newFeedback = feedback === type ? null : type;
    setFeedback(newFeedback);
    
    if (onFeedback) {
      await onFeedback(messageId, newFeedback);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      
      const messageId = message._id || message.id;
      if (onCopy && messageId) {
        onCopy(messageId);
      }
    } catch (err) {
      console.error("Failed to copy message:", err);
    }
  };

  const handleTryAgain = () => {
    if (onTryAgain) {
      onTryAgain(message);
    }
  };

  return (
    <div className="flex items-center gap-1">
      {/* Copy button */}
      <button
        onClick={handleCopy}
        className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-700 rounded transition-colors"
        title="Copy message"
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
      </button>

      {/* Like button */}
      <button
        onClick={() => handleFeedback('like')}
        className={`p-1.5 rounded transition-colors ${
          feedback === 'like'
            ? 'text-green-400 bg-green-400/10'
            : 'text-gray-400 hover:text-green-400 hover:bg-gray-700'
        }`}
        title="Like this response"
      >
        <ThumbsUp size={14} />
      </button>

      {/* Dislike button */}
      <button
        onClick={() => handleFeedback('dislike')}
        className={`p-1.5 rounded transition-colors ${
          feedback === 'dislike'
            ? 'text-red-400 bg-red-400/10'
            : 'text-gray-400 hover:text-red-400 hover:bg-gray-700'
        }`}
        title="Dislike this response"
      >
        <ThumbsDown size={14} />
      </button>

      {/* Try again button */}
      <button
        onClick={handleTryAgain}
        className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-gray-700 rounded transition-colors"
        title="Try again"
      >
        <RotateCcw size={14} />
      </button>
    </div>
  );
};

export default MessageActions;