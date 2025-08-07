import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import Sidebar from './Sidebar';
import ChatArea from './ChatArea';
import UserProfile from './UserProfile';
import NewChatModal from './NewChatModal';
import axios from 'axios';
import toast from 'react-hot-toast';

const ChatApp = () => {
  const { user, logout } = useAuth();
  const { socket } = useSocket();
  
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});

  // Fetch user's chats
  useEffect(() => {
    fetchChats();
  }, []);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    socket.on('new_message', (data) => {
      const { message } = data;
      
      // Add new message to the current chat
      if (selectedChat && message.chat === selectedChat._id) {
        setMessages(prev => [...prev, message]);
      }
      
      // Update chat list with new message
      setChats(prev => prev.map(chat => {
        if (chat._id === message.chat) {
          return {
            ...chat,
            lastMessage: message,
            lastMessageAt: message.createdAt,
            unreadCount: chat.unreadCount + (message.sender._id !== user._id ? 1 : 0)
          };
        }
        return chat;
      }));
    });

    socket.on('user_typing', (data) => {
      if (data.chatId === selectedChat?._id) {
        setTypingUsers(prev => ({
          ...prev,
          [data.userId]: data.userName
        }));
      }
    });

    socket.on('user_stop_typing', (data) => {
      if (data.chatId === selectedChat?._id) {
        setTypingUsers(prev => {
          const newTypingUsers = { ...prev };
          delete newTypingUsers[data.userId];
          return newTypingUsers;
        });
      }
    });

    socket.on('message_delivered', (data) => {
      // Update message status
      setMessages(prev => prev.map(msg => 
        msg._id === data.messageId 
          ? { ...msg, status: 'delivered' }
          : msg
      ));
    });

    socket.on('message_read', (data) => {
      // Update message status
      setMessages(prev => prev.map(msg => 
        msg._id === data.messageId 
          ? { ...msg, status: 'read' }
          : msg
      ));
    });

    socket.on('user_online', (data) => {
      // Update user online status in chats
      setChats(prev => prev.map(chat => ({
        ...chat,
        participants: chat.participants.map(participant => 
          participant.user._id === data.userId
            ? { ...participant, user: { ...participant.user, isOnline: true } }
            : participant
        )
      })));
    });

    socket.on('user_offline', (data) => {
      // Update user offline status in chats
      setChats(prev => prev.map(chat => ({
        ...chat,
        participants: chat.participants.map(participant => 
          participant.user._id === data.userId
            ? { ...participant, user: { ...participant.user, isOnline: false, lastSeen: data.lastSeen } }
            : participant
        )
      })));
    });

    return () => {
      socket.off('new_message');
      socket.off('user_typing');
      socket.off('user_stop_typing');
      socket.off('message_delivered');
      socket.off('message_read');
      socket.off('user_online');
      socket.off('user_offline');
    };
  }, [socket, selectedChat, user._id]);

  const fetchChats = async () => {
    try {
      const response = await axios.get('/api/chats');
      setChats(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching chats:', error);
      toast.error('Failed to load chats');
      setLoading(false);
    }
  };

  const fetchMessages = async (chatId) => {
    try {
      const response = await axios.get(`/api/messages/${chatId}`);
      setMessages(response.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast.error('Failed to load messages');
    }
  };

  const handleChatSelect = async (chat) => {
    setSelectedChat(chat);
    await fetchMessages(chat._id);
    
    // Join chat room
    if (socket) {
      socket.emit('join_chat', chat._id);
    }
  };

  const handleSendMessage = async (messageData) => {
    try {
      const response = await axios.post('/api/messages', {
        chatId: selectedChat._id,
        content: messageData.content,
        replyTo: messageData.replyTo,
        forwardedFrom: messageData.forwardedFrom
      });

      // Add message to local state
      setMessages(prev => [...prev, response.data]);
      
      // Update chat's last message
      setChats(prev => prev.map(chat => 
        chat._id === selectedChat._id
          ? { ...chat, lastMessage: response.data, lastMessageAt: response.data.createdAt }
          : chat
      ));

      // Send via socket for real-time delivery
      if (socket) {
        socket.emit('send_message', {
          chatId: selectedChat._id,
          content: messageData.content,
          type: 'text',
          replyTo: messageData.replyTo,
          forwardedFrom: messageData.forwardedFrom
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    }
  };

  const handleNewChat = async (chatData) => {
    try {
      const response = await axios.post('/api/chats', chatData);
      const newChat = response.data;
      
      setChats(prev => [newChat, ...prev]);
      setSelectedChat(newChat);
      setShowNewChatModal(false);
      
      toast.success(chatData.type === 'individual' ? 'Chat created!' : 'Group created!');
    } catch (error) {
      console.error('Error creating chat:', error);
      toast.error('Failed to create chat');
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-white">
      {/* Sidebar */}
      <Sidebar
        chats={chats}
        selectedChat={selectedChat}
        onChatSelect={handleChatSelect}
        onNewChat={() => setShowNewChatModal(true)}
        onUserProfile={() => setShowUserProfile(true)}
        onLogout={handleLogout}
        user={user}
      />

      {/* Chat Area */}
      <ChatArea
        selectedChat={selectedChat}
        messages={messages}
        onSendMessage={handleSendMessage}
        typingUsers={typingUsers}
        user={user}
      />

      {/* New Chat Modal */}
      {showNewChatModal && (
        <NewChatModal
          onClose={() => setShowNewChatModal(false)}
          onCreateChat={handleNewChat}
          user={user}
        />
      )}

      {/* User Profile Modal */}
      {showUserProfile && (
        <UserProfile
          user={user}
          onClose={() => setShowUserProfile(false)}
        />
      )}
    </div>
  );
};

export default ChatApp; 