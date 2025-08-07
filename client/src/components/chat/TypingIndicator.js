import React from 'react';

const TypingIndicator = ({ users }) => {
  if (!users || users.length === 0) return null;

  const getUserNames = () => {
    if (users.length === 1) {
      return users[0];
    } else if (users.length === 2) {
      return `${users[0]} and ${users[1]}`;
    } else {
      return `${users[0]} and ${users.length - 1} others`;
    }
  };

  return (
    <div className="flex justify-start">
      <div className="max-w-xs lg:max-w-md mr-12">
        <div className="chat-bubble-received">
          <div className="flex items-center space-x-2">
            <div className="typing-indicator">
              <div className="typing-dot" style={{ animationDelay: '0ms' }}></div>
              <div className="typing-dot" style={{ animationDelay: '150ms' }}></div>
              <div className="typing-dot" style={{ animationDelay: '300ms' }}></div>
            </div>
            <span className="text-xs text-gray-500">
              {getUserNames()} {users.length === 1 ? 'is' : 'are'} typing...
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TypingIndicator; 