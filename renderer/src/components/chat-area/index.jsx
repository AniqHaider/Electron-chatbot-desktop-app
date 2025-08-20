// components/chat-area/index.jsx
import ChatHeader from "../chat-header";
import MessageList from "../message-list";
import MessageInput from "../message-input";

const ChatArea = ({ messages, onSendMessage, sidebarWidth }) => {
  return (
    <main
      className="flex flex-col bg-[#0b0f17] text-gray-100 flex-1"
      style={{ width: `calc(100vw - ${sidebarWidth}px)` }}
    >
      <ChatHeader />
      <MessageList messages={messages} />
      <MessageInput onSendMessage={onSendMessage} />
    </main>
  );
};

export default ChatArea;
