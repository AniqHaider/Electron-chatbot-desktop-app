// components/message-bubble/index.jsx
import CodeBlock from "../code-block";
import MessageActions from "../message-actions";

const MessageBubble = ({ message = {}, onFeedback, onTryAgain, onCopy }) => {
  // Extract properties with default values to prevent undefined access
  const role = message?.role || "user";
  const content = message?.content || "";
  const isStreaming = message?.isStreaming || false;

  // If no content and not streaming, don't render anything
  if (!content && !message?.role && !isStreaming) {
    return null;
  }

  const isAssistant = role === "assistant";

  // Function to detect and parse code blocks
  const parseContent = (text) => {
    if (!text) return [];
    
    // Regex to match code blocks with optional language
    const codeBlockRegex = /```(\w+)?\n?([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = codeBlockRegex.exec(text)) !== null) {
      // Add text before code block
      if (match.index > lastIndex) {
        const textBefore = text.slice(lastIndex, match.index);
        if (textBefore.trim()) {
          parts.push({ type: 'text', content: textBefore });
        }
      }

      // Add code block
      parts.push({
        type: 'code',
        language: match[1] || '',
        content: match[2].trim()
      });

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      const remainingText = text.slice(lastIndex);
      if (remainingText.trim()) {
        parts.push({ type: 'text', content: remainingText });
      }
    }

    // If no code blocks found, return the entire text as one part
    if (parts.length === 0) {
      parts.push({ type: 'text', content: text });
    }

    return parts;
  };

  // Streaming indicator component
  const StreamingIndicator = () => (
    <div className="flex items-center space-x-1 mt-1">
      <div className="flex space-x-1">
        <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
        <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
        <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
      </div>
      <span className="text-xs text-gray-400 ml-2">generating response...</span>
    </div>
  );

  const contentParts = parseContent(content);

  return (
    <div className={`flex ${isAssistant ? "justify-start" : "justify-end"} group`}>
      <div className={`flex flex-col ${isAssistant ? "items-start" : "items-end"} max-w-[70%]`}>
        {/* Message bubble */}
        <div
          className={`px-4 py-2 rounded-2xl shadow ${
            isAssistant ? "bg-gray-800 text-gray-200" : "bg-blue-600 text-white"
          }`}
        >
          {/* Render parsed content */}
          <div>
            {contentParts.map((part, index) => {
              if (part.type === 'code') {
                return (
                  <CodeBlock
                    key={index}
                    code={part.content}
                    language={part.language}
                  />
                );
              } else {
                return (
                  <div key={index} className="whitespace-pre-wrap">
                    {part.content}
                  </div>
                );
              }
            })}
            
            {/* Show streaming indicator if still generating */}
            {isStreaming && isAssistant && <StreamingIndicator />}
          </div>
        </div>

        {/* Show action buttons outside the message bubble for assistant messages */}
        {isAssistant && !isStreaming && content && (message._id || message.id) && (
          <div className="mt-1 ml-2">
            <MessageActions
              message={message}
              onFeedback={onFeedback}
              onTryAgain={onTryAgain}
              onCopy={onCopy}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;
