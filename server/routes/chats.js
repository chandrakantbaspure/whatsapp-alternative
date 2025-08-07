const express = require('express');
const Chat = require('../models/Chat');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/chats
// @desc    Get user's chats
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const chats = await Chat.find({
      'participants.user': req.user.id,
      isActive: true
    })
    .populate('participants.user', 'firstName lastName username avatar isOnline lastSeen')
    .populate('lastMessage')
    .sort({ lastMessageAt: -1 });

    // Format chat data
    const formattedChats = chats.map(chat => ({
      _id: chat._id,
      type: chat.type,
      name: chat.getChatName(req.user.id),
      avatar: chat.getChatAvatar(req.user.id),
      participants: chat.participants,
      lastMessage: chat.lastMessage,
      lastMessageAt: chat.lastMessageAt,
      unreadCount: chat.unreadCount.get(req.user.id) || 0,
      isActive: chat.isActive
    }));

    res.json(formattedChats);

  } catch (error) {
    console.error('Get chats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/chats
// @desc    Create new chat (individual or group)
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const { type, participants, name, description } = req.body;

    if (type === 'individual') {
      // Check if individual chat already exists
      const existingChat = await Chat.findOne({
        type: 'individual',
        'participants.user': { $all: [req.user.id, participants[0]] }
      });

      if (existingChat) {
        return res.json(existingChat);
      }

      // Verify other participant exists
      const otherUser = await User.findById(participants[0]);
      if (!otherUser) {
        return res.status(404).json({ message: 'User not found' });
      }

      const chat = new Chat({
        type: 'individual',
        participants: [
          { user: req.user.id, role: 'member' },
          { user: participants[0], role: 'member' }
        ]
      });

      await chat.save();
      await chat.populate('participants.user', 'firstName lastName username avatar isOnline lastSeen');

      res.status(201).json(chat);

    } else if (type === 'group') {
      // Verify all participants exist
      const users = await User.find({ _id: { $in: participants } });
      if (users.length !== participants.length) {
        return res.status(400).json({ message: 'Some users not found' });
      }

      const chat = new Chat({
        type: 'group',
        name,
        description,
        participants: [
          { user: req.user.id, role: 'admin' },
          ...participants.map(userId => ({ user: userId, role: 'member' }))
        ]
      });

      await chat.save();
      await chat.populate('participants.user', 'firstName lastName username avatar isOnline lastSeen');

      res.status(201).json(chat);

    } else {
      res.status(400).json({ message: 'Invalid chat type' });
    }

  } catch (error) {
    console.error('Create chat error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/chats/:id
// @desc    Get specific chat
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id)
      .populate('participants.user', 'firstName lastName username avatar isOnline lastSeen')
      .populate('lastMessage');

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (!chat.isParticipant(req.user.id)) {
      return res.status(403).json({ message: 'Not authorized to access this chat' });
    }

    res.json(chat);

  } catch (error) {
    console.error('Get chat error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/chats/:id
// @desc    Update chat (group only)
// @access  Private
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, description, avatar } = req.body;

    const chat = await Chat.findById(req.params.id);
    
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (!chat.isParticipant(req.user.id)) {
      return res.status(403).json({ message: 'Not authorized to update this chat' });
    }

    // Only group chats can be updated
    if (chat.type !== 'group') {
      return res.status(400).json({ message: 'Only group chats can be updated' });
    }

    // Check if user is admin (for certain updates)
    const participant = chat.participants.find(p => p.user.toString() === req.user.id);
    if (chat.settings.onlyAdminsCanEditInfo && participant.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can edit group info' });
    }

    if (name) chat.name = name;
    if (description !== undefined) chat.description = description;
    if (avatar !== undefined) chat.avatar = avatar;

    await chat.save();
    await chat.populate('participants.user', 'firstName lastName username avatar isOnline lastSeen');

    res.json(chat);

  } catch (error) {
    console.error('Update chat error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/chats/:id/participants
// @desc    Add participant to group chat
// @access  Private
router.post('/:id/participants', auth, async (req, res) => {
  try {
    const { userId } = req.body;

    const chat = await Chat.findById(req.params.id);
    
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (chat.type !== 'group') {
      return res.status(400).json({ message: 'Can only add participants to group chats' });
    }

    if (!chat.isParticipant(req.user.id)) {
      return res.status(403).json({ message: 'Not authorized to modify this chat' });
    }

    // Check if user is admin
    const participant = chat.participants.find(p => p.user.toString() === req.user.id);
    if (participant.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can add participants' });
    }

    // Verify user exists
    const userToAdd = await User.findById(userId);
    if (!userToAdd) {
      return res.status(404).json({ message: 'User not found' });
    }

    await chat.addParticipant(userId);
    await chat.populate('participants.user', 'firstName lastName username avatar isOnline lastSeen');

    res.json(chat);

  } catch (error) {
    console.error('Add participant error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/chats/:id/participants/:userId
// @desc    Remove participant from group chat
// @access  Private
router.delete('/:id/participants/:userId', auth, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id);
    
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (chat.type !== 'group') {
      return res.status(400).json({ message: 'Can only remove participants from group chats' });
    }

    if (!chat.isParticipant(req.user.id)) {
      return res.status(403).json({ message: 'Not authorized to modify this chat' });
    }

    // Check if user is admin or removing themselves
    const participant = chat.participants.find(p => p.user.toString() === req.user.id);
    if (participant.role !== 'admin' && req.user.id !== req.params.userId) {
      return res.status(403).json({ message: 'Only admins can remove other participants' });
    }

    await chat.removeParticipant(req.params.userId);
    await chat.populate('participants.user', 'firstName lastName username avatar isOnline lastSeen');

    res.json(chat);

  } catch (error) {
    console.error('Remove participant error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/chats/:id/leave
// @desc    Leave group chat
// @access  Private
router.post('/:id/leave', auth, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id);
    
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (!chat.isParticipant(req.user.id)) {
      return res.status(403).json({ message: 'Not a participant in this chat' });
    }

    await chat.removeParticipant(req.user.id);

    res.json({ message: 'Left chat successfully' });

  } catch (error) {
    console.error('Leave chat error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router; 