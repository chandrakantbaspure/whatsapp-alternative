import React, { useState } from 'react';
import { 
  MessageCircle, 
  Plus, 
  Search, 
  MoreVertical, 
  LogOut, 
  User,
  Users,
  Settings
} from 'lucide-react';
import { format } from 'date-fns';

const Sidebar = ({ 
  chats, 
  selectedChat, 
  onChatSelect, 
  onNewChat, 
  onUserProfile, 
  onLogout, 
  user 
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredChats = chats.filter(chat => {
    const searchLower = searchTerm.toLowerCase();
    const chatName = chat.name || chat.participants
      .find(p => p.user._id !== user._id)?.user.fullName || 'Unknown';
    
    return chatName.toLowerCase().includes(searchLower);
  });

  const getChatName = (chat) => {
    if (chat.type === 'group') {
      return chat.name;
    }
    const otherParticipant = chat.participants.find(p => p.user._id !== user._id);
    return otherParticipant ? otherParticipant.user.fullName : 'Unknown User';
  };

  const getChatAvatar = (chat) => {
    if (chat.type === 'group') {
      return chat.avatar || '👥';
    }
    const otherParticipant = chat.participants.find(p => p.user._id !== user._id);
    return otherParticipant?.user.avatar || otherParticipant?.user.firstName?.charAt(0) || '?';
  };

  const getLastMessagePreview = (chat) => {
    if (!chat.lastMessage) return 'No messages yet';
    
    if (chat.lastMessage.isDeleted) {
      return 'This message was deleted';
    }

    switch (chat.lastMessage.type) {
      case 'text':
        return chat.lastMessage.content.text;
      case 'image':
        return '📷 Image';
      case 'video':
        return '🎥 Video';
      case 'audio':
        return '🎵 Audio';
      case 'file':
        return '📎 File';
      case 'document':
        return '📄 Document';
      default:
        return 'Message';
    }
  };

  const formatLastMessageTime = (timestamp) => {
    if (!timestamp) return '';
    
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return format(date, 'HH:mm');
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return format(date, 'MMM dd');
    }
  };

  return (
    <div className="w-80 bg-gray-50 border-r border-gray-200 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
              <MessageCircle className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">Chats</h1>
              <p className="text-sm text-gray-500">WhatsApp Alternative</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={onNewChat}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Plus className="h-5 w-5" />
            </button>
            <button
              onClick={onUserProfile}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <User className="h-5 w-5" />
            </button>
            <button
              onClick={onLogout}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-gray-200 bg-white">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search chats..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto">
        {filteredChats.length === 0 ? (
          <div className="p-8 text-center">
            <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No chats found</p>
            <button
              onClick={onNewChat}
              className="mt-4 text-green-600 hover:text-green-700 font-medium"
            >
              Start a new chat
            </button>
          </div>
        ) : (
          filteredChats.map((chat) => (
            <div
              key={chat._id}
              onClick={() => onChatSelect(chat)}
              className={`sidebar-item ${selectedChat?._id === chat._id ? 'active' : ''}`}
            >
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 font-semibold">
                  {getChatAvatar(chat)}
                </div>
                {chat.type === 'group' && (
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                    <Users className="h-3 w-3 text-white" />
                  </div>
                )}
                {chat.participants.some(p => p.user._id !== user._id && p.user.isOnline) && (
                  <div className="online-indicator"></div>
                )}
              </div>
              
              <div className="flex-1 ml-3 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-gray-900 truncate">
                    {getChatName(chat)}
                  </h3>
                  <span className="text-xs text-gray-500">
                    {formatLastMessageTime(chat.lastMessageAt)}
                  </span>
                </div>
                
                <div className="flex items-center justify-between mt-1">
                  <p className="text-sm text-gray-500 truncate">
                    {getLastMessagePreview(chat)}
                  </p>
                  {chat.unreadCount > 0 && (
                    <span className="ml-2 bg-green-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {chat.unreadCount > 99 ? '99+' : chat.unreadCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* User Status */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white font-semibold">
              {user.avatar || user.firstName?.charAt(0) || 'U'}
            </div>
            <div className="online-indicator"></div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {user.fullName}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {user.status || 'Hey there! I am using WhatsApp Alternative'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar; 