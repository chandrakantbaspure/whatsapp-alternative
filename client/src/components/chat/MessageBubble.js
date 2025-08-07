import React from 'react';
import { format } from 'date-fns';
import { Check, CheckCheck } from 'lucide-react';

const MessageBubble = ({ message, isOwnMessage, user }) => {
  const formatTime = (timestamp) => {
    return format(new Date(timestamp), 'HH:mm');
  };

  const getMessageStatus = () => {
    if (isOwnMessage) {
      if (message.readBy && message.readBy.length > 0) {
        return <CheckCheck className="h-4 w-4 text-blue-500" />;
      } else if (message.deliveredTo && message.deliveredTo.length > 0) {
        return <CheckCheck className="h-4 w-4 text-gray-400" />;
      } else {
        return <Check className="h-4 w-4 text-gray-400" />;
      }
    }
    return null;
  };

  const renderMessageContent = () => {
    if (message.isDeleted) {
      return (
        <div className="text-gray-500 italic">
          This message was deleted
        </div>
      );
    }

    switch (message.type) {
      case 'text':
        return (
          <div className="whitespace-pre-wrap break-words">
            {message.content.text}
          </div>
        );
      case 'image':
        return (
          <div className="space-y-2">
            <img
              src={message.content.media.url}
              alt="Shared image"
              className="max-w-xs rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => window.open(message.content.media.url, '_blank')}
            />
            {message.content.text && (
              <div className="text-sm">{message.content.text}</div>
            )}
          </div>
        );
      case 'video':
        return (
          <div className="space-y-2">
            <video
              src={message.content.media.url}
              controls
              className="max-w-xs rounded-lg"
            />
            {message.content.text && (
              <div className="text-sm">{message.content.text}</div>
            )}
          </div>
        );
      case 'audio':
        return (
          <div className="space-y-2">
            <audio
              src={message.content.media.url}
              controls
              className="max-w-xs"
            />
            {message.content.text && (
              <div className="text-sm">{message.content.text}</div>
            )}
          </div>
        );
      case 'file':
      case 'document':
        return (
          <div className="space-y-2">
            <div className="flex items-center space-x-2 p-3 bg-gray-100 rounded-lg">
              <div className="text-2xl">
                {message.type === 'document' ? '📄' : '📎'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">
                  {message.content.media.filename}
                </div>
                <div className="text-sm text-gray-500">
                  {(message.content.media.size / 1024 / 1024).toFixed(2)} MB
                </div>
              </div>
              <button
                onClick={() => window.open(message.content.media.url, '_blank')}
                className="text-blue-500 hover:text-blue-700"
              >
                Download
              </button>
            </div>
            {message.content.text && (
              <div className="text-sm">{message.content.text}</div>
            )}
          </div>
        );
      default:
        return <div>Unsupported message type</div>;
    }
  };

  return (
    <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-xs lg:max-w-md ${isOwnMessage ? 'ml-12' : 'mr-12'}`}>
        {/* Sender name for group chats */}
        {!isOwnMessage && message.chat?.type === 'group' && (
          <div className="text-xs text-gray-500 mb-1 ml-2">
            {message.sender.firstName} {message.sender.lastName}
          </div>
        )}
        
        {/* Message bubble */}
        <div
          className={`chat-bubble ${
            isOwnMessage ? 'chat-bubble-sent' : 'chat-bubble-received'
          }`}
        >
          {renderMessageContent()}
          
          {/* Message metadata */}
          <div className={`flex items-center justify-end space-x-1 mt-1 ${
            isOwnMessage ? 'text-green-100' : 'text-gray-500'
          }`}>
            <span className="text-xs">
              {formatTime(message.createdAt)}
            </span>
            {getMessageStatus()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageBubble; 