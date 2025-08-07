import React, { createContext, useContext, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);

  useEffect(() => {
    if (user) {
      const token = localStorage.getItem('token');
      if (token) {
        socketRef.current = io('http://localhost:5000', {
          auth: { token }
        });

        socketRef.current.on('connect', () => {
          console.log('Connected to server');
        });

        socketRef.current.on('disconnect', () => {
          console.log('Disconnected from server');
        });

        socketRef.current.on('error', (error) => {
          console.error('Socket error:', error);
          toast.error('Connection error');
        });

        socketRef.current.on('new_message', (data) => {
          // Handle new message - this will be handled by chat components
          console.log('New message received:', data);
        });

        socketRef.current.on('user_typing', (data) => {
          // Handle typing indicator
          console.log('User typing:', data);
        });

        socketRef.current.on('user_stop_typing', (data) => {
          // Handle stop typing
          console.log('User stopped typing:', data);
        });

        socketRef.current.on('message_delivered', (data) => {
          // Handle message delivered
          console.log('Message delivered:', data);
        });

        socketRef.current.on('message_read', (data) => {
          // Handle message read
          console.log('Message read:', data);
        });

        socketRef.current.on('user_online', (data) => {
          // Handle user online
          console.log('User online:', data);
        });

        socketRef.current.on('user_offline', (data) => {
          // Handle user offline
          console.log('User offline:', data);
        });
      }
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user]);

  const joinChat = (chatId) => {
    if (socketRef.current) {
      socketRef.current.emit('join_chat', chatId);
    }
  };

  const leaveChat = (chatId) => {
    if (socketRef.current) {
      socketRef.current.emit('leave_chat', chatId);
    }
  };

  const sendMessage = (messageData) => {
    if (socketRef.current) {
      socketRef.current.emit('send_message', messageData);
    }
  };

  const startTyping = (chatId) => {
    if (socketRef.current) {
      socketRef.current.emit('typing_start', chatId);
    }
  };

  const stopTyping = (chatId) => {
    if (socketRef.current) {
      socketRef.current.emit('typing_stop', chatId);
    }
  };

  const markMessageAsRead = (messageId, chatId) => {
    if (socketRef.current) {
      socketRef.current.emit('mark_read', { messageId, chatId });
    }
  };

  const addReaction = (messageId, emoji) => {
    if (socketRef.current) {
      socketRef.current.emit('add_reaction', { messageId, emoji });
    }
  };

  const deleteMessage = (messageId) => {
    if (socketRef.current) {
      socketRef.current.emit('delete_message', { messageId });
    }
  };

  const updateStatus = (status) => {
    if (socketRef.current) {
      socketRef.current.emit('update_status', status);
    }
  };

  const value = {
    socket: socketRef.current,
    joinChat,
    leaveChat,
    sendMessage,
    startTyping,
    stopTyping,
    markMessageAsRead,
    addReaction,
    deleteMessage,
    updateStatus
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}; 