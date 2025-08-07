const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Message = require('../models/Message');
const Chat = require('../models/Chat');
const auth = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|mp4|avi|mov|mp3|wav|pdf|doc|docx|txt/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// @route   GET /api/messages/:chatId
// @desc    Get messages for a chat
// @access  Private
router.get('/:chatId', auth, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const chatId = req.params.chatId;

    // Verify user is participant in chat
    const chat = await Chat.findById(chatId);
    if (!chat || !chat.isParticipant(req.user.id)) {
      return res.status(403).json({ message: 'Not authorized to access this chat' });
    }

    const messages = await Message.find({ chat: chatId, isDeleted: false })
      .populate('sender', 'firstName lastName username avatar')
      .populate('replyTo')
      .populate('forwardedFrom')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    // Mark messages as read
    const unreadMessages = messages.filter(msg => 
      msg.sender._id.toString() !== req.user.id && 
      !msg.readBy.some(read => read.user.toString() === req.user.id)
    );

    for (const message of unreadMessages) {
      await message.markAsRead(req.user.id);
    }

    // Reset unread count for this chat
    chat.unreadCount.set(req.user.id, 0);
    await chat.save();

    res.json(messages.reverse());

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/messages
// @desc    Send a text message
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const { chatId, content, replyTo, forwardedFrom } = req.body;

    // Verify user is participant in chat
    const chat = await Chat.findById(chatId);
    if (!chat || !chat.isParticipant(req.user.id)) {
      return res.status(403).json({ message: 'Not authorized to send message to this chat' });
    }

    // Check group chat restrictions
    if (chat.type === 'group' && chat.settings.onlyAdminsCanSendMessages) {
      const participant = chat.participants.find(p => p.user.toString() === req.user.id);
      if (participant.role !== 'admin') {
        return res.status(403).json({ message: 'Only admins can send messages in this group' });
      }
    }

    const message = new Message({
      chat: chatId,
      sender: req.user.id,
      type: 'text',
      content: { text: content },
      replyTo,
      forwardedFrom
    });

    await message.save();
    await message.populate('sender', 'firstName lastName username avatar');

    // Update unread count for other participants
    chat.participants.forEach(participant => {
      if (participant.user.toString() !== req.user.id) {
        const currentCount = chat.unreadCount.get(participant.user.toString()) || 0;
        chat.unreadCount.set(participant.user.toString(), currentCount + 1);
      }
    });
    await chat.save();

    res.status(201).json(message);

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/messages/media
// @desc    Send a media message
// @access  Private
router.post('/media', auth, upload.single('media'), async (req, res) => {
  try {
    const { chatId, type, replyTo, forwardedFrom } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Verify user is participant in chat
    const chat = await Chat.findById(chatId);
    if (!chat || !chat.isParticipant(req.user.id)) {
      return res.status(403).json({ message: 'Not authorized to send message to this chat' });
    }

    // Check group chat restrictions
    if (chat.type === 'group' && chat.settings.onlyAdminsCanSendMessages) {
      const participant = chat.participants.find(p => p.user.toString() === req.user.id);
      if (participant.role !== 'admin') {
        return res.status(403).json({ message: 'Only admins can send messages in this group' });
      }
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    const fileSize = req.file.size;
    const mimeType = req.file.mimetype;

    const message = new Message({
      chat: chatId,
      sender: req.user.id,
      type,
      content: {
        media: {
          url: fileUrl,
          filename: req.file.originalname,
          size: fileSize,
          mimeType
        }
      },
      replyTo,
      forwardedFrom
    });

    await message.save();
    await message.populate('sender', 'firstName lastName username avatar');

    // Update unread count for other participants
    chat.participants.forEach(participant => {
      if (participant.user.toString() !== req.user.id) {
        const currentCount = chat.unreadCount.get(participant.user.toString()) || 0;
        chat.unreadCount.set(participant.user.toString(), currentCount + 1);
      }
    });
    await chat.save();

    res.status(201).json(message);

  } catch (error) {
    console.error('Send media message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/messages/:id
// @desc    Delete a message (soft delete)
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (message.sender.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this message' });
    }

    await message.softDelete(req.user.id);

    res.json({ message: 'Message deleted successfully' });

  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/messages/:id/reactions
// @desc    Add reaction to message
// @access  Private
router.post('/:id/reactions', auth, async (req, res) => {
  try {
    const { emoji } = req.body;

    const message = await Message.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    await message.addReaction(req.user.id, emoji);

    res.json({ message: 'Reaction added successfully' });

  } catch (error) {
    console.error('Add reaction error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/messages/:id/reactions
// @desc    Remove reaction from message
// @access  Private
router.delete('/:id/reactions', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    await message.removeReaction(req.user.id);

    res.json({ message: 'Reaction removed successfully' });

  } catch (error) {
    console.error('Remove reaction error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/messages/:id/forward
// @desc    Forward message to another chat
// @access  Private
router.post('/:id/forward', auth, async (req, res) => {
  try {
    const { targetChatId } = req.body;

    const originalMessage = await Message.findById(req.params.id);
    if (!originalMessage) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Verify user is participant in target chat
    const targetChat = await Chat.findById(targetChatId);
    if (!targetChat || !targetChat.isParticipant(req.user.id)) {
      return res.status(403).json({ message: 'Not authorized to forward to this chat' });
    }

    const forwardedMessage = new Message({
      chat: targetChatId,
      sender: req.user.id,
      type: originalMessage.type,
      content: originalMessage.content,
      forwardedFrom: originalMessage._id
    });

    await forwardedMessage.save();
    await forwardedMessage.populate('sender', 'firstName lastName username avatar');

    res.status(201).json(forwardedMessage);

  } catch (error) {
    console.error('Forward message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router; 