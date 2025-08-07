const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Chat = require('../models/Chat');
const Message = require('../models/Message');

const socketHandler = (io) => {
  // Store connected users
  const connectedUsers = new Map();

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
      const user = await User.findById(decoded.userId);
      
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.fullName} (${socket.userId})`);

    // Add user to connected users
    connectedUsers.set(socket.userId, {
      socketId: socket.id,
      user: socket.user
    });

    // Update user's online status
    User.findByIdAndUpdate(socket.userId, {
      isOnline: true,
      lastSeen: new Date()
    }).exec();

    // Join user's personal room
    socket.join(socket.userId);

    // Emit user online status to all connected users
    socket.broadcast.emit('user_online', {
      userId: socket.userId,
      isOnline: true
    });

    // Handle joining chat rooms
    socket.on('join_chat', async (chatId) => {
      try {
        const chat = await Chat.findById(chatId);
        
        if (chat && chat.isParticipant(socket.userId)) {
          socket.join(chatId);
          console.log(`User ${socket.user.fullName} joined chat: ${chatId}`);
        }
      } catch (error) {
        console.error('Error joining chat:', error);
      }
    });

    // Handle leaving chat rooms
    socket.on('leave_chat', (chatId) => {
      socket.leave(chatId);
      console.log(`User ${socket.user.fullName} left chat: ${chatId}`);
    });

    // Handle new message
    socket.on('send_message', async (data) => {
      try {
        const { chatId, content, type = 'text', replyTo, forwardedFrom } = data;

        // Verify user is participant in chat
        const chat = await Chat.findById(chatId);
        if (!chat || !chat.isParticipant(socket.userId)) {
          return socket.emit('error', { message: 'Not authorized to send message to this chat' });
        }

        // Create new message
        const message = new Message({
          chat: chatId,
          sender: socket.userId,
          type,
          content,
          replyTo,
          forwardedFrom
        });

        await message.save();

        // Populate sender info
        await message.populate('sender', 'firstName lastName avatar');

        // Emit to all users in the chat
        io.to(chatId).emit('new_message', {
          message: {
            _id: message._id,
            chat: message.chat,
            sender: message.sender,
            type: message.type,
            content: message.content,
            replyTo: message.replyTo,
            forwardedFrom: message.forwardedFrom,
            createdAt: message.createdAt,
            updatedAt: message.updatedAt
          }
        });

        // Emit message delivered to sender
        socket.emit('message_delivered', {
          messageId: message._id,
          chatId
        });

      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Error sending message' });
      }
    });

    // Handle typing indicator
    socket.on('typing_start', (chatId) => {
      socket.to(chatId).emit('user_typing', {
        userId: socket.userId,
        userName: socket.user.fullName,
        chatId
      });
    });

    socket.on('typing_stop', (chatId) => {
      socket.to(chatId).emit('user_stop_typing', {
        userId: socket.userId,
        chatId
      });
    });

    // Handle message read
    socket.on('mark_read', async (data) => {
      try {
        const { messageId, chatId } = data;

        const message = await Message.findById(messageId);
        if (message) {
          await message.markAsRead(socket.userId);
          
          // Emit read receipt to sender
          const senderSocketId = connectedUsers.get(message.sender.toString())?.socketId;
          if (senderSocketId) {
            io.to(senderSocketId).emit('message_read', {
              messageId,
              readBy: socket.userId,
              readAt: new Date()
            });
          }
        }
      } catch (error) {
        console.error('Error marking message as read:', error);
      }
    });

    // Handle message reaction
    socket.on('add_reaction', async (data) => {
      try {
        const { messageId, emoji } = data;

        const message = await Message.findById(messageId);
        if (message) {
          await message.addReaction(socket.userId, emoji);
          
          // Emit reaction to all users in the chat
          io.to(message.chat.toString()).emit('message_reaction', {
            messageId,
            reaction: {
              user: socket.userId,
              userName: socket.user.fullName,
              emoji,
              createdAt: new Date()
            }
          });
        }
      } catch (error) {
        console.error('Error adding reaction:', error);
      }
    });

    // Handle message deletion
    socket.on('delete_message', async (data) => {
      try {
        const { messageId } = data;

        const message = await Message.findById(messageId);
        if (message && message.sender.toString() === socket.userId) {
          await message.softDelete(socket.userId);
          
          // Emit deletion to all users in the chat
          io.to(message.chat.toString()).emit('message_deleted', {
            messageId,
            deletedBy: socket.userId
          });
        }
      } catch (error) {
        console.error('Error deleting message:', error);
      }
    });

    // Handle user status update
    socket.on('update_status', async (status) => {
      try {
        await User.findByIdAndUpdate(socket.userId, { status });
        
        // Emit status update to all connected users
        socket.broadcast.emit('user_status_update', {
          userId: socket.userId,
          status
        });
      } catch (error) {
        console.error('Error updating status:', error);
      }
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.user.fullName} (${socket.userId})`);

      // Remove from connected users
      connectedUsers.delete(socket.userId);

      // Update user's online status
      await User.findByIdAndUpdate(socket.userId, {
        isOnline: false,
        lastSeen: new Date()
      });

      // Emit user offline status
      socket.broadcast.emit('user_offline', {
        userId: socket.userId,
        isOnline: false,
        lastSeen: new Date()
      });
    });
  });

  return io;
};

module.exports = socketHandler; 