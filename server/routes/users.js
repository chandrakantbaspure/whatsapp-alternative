const express = require('express');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users
// @desc    Get all users (for contact search)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { search, limit = 20 } = req.query;
    
    let query = { _id: { $ne: req.user.id } };
    
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('firstName lastName username avatar isOnline lastSeen status')
      .limit(parseInt(limit))
      .sort({ isOnline: -1, firstName: 1 });

    res.json(users);

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/users/:id
// @desc    Get specific user profile
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('firstName lastName username avatar isOnline lastSeen status');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/users/contacts
// @desc    Add user to contacts
// @access  Private
router.post('/contacts', auth, async (req, res) => {
  try {
    const { userId } = req.body;

    if (userId === req.user.id) {
      return res.status(400).json({ message: 'Cannot add yourself to contacts' });
    }

    const userToAdd = await User.findById(userId);
    if (!userToAdd) {
      return res.status(404).json({ message: 'User not found' });
    }

    const currentUser = await User.findById(req.user.id);
    
    if (currentUser.contacts.includes(userId)) {
      return res.status(400).json({ message: 'User already in contacts' });
    }

    currentUser.contacts.push(userId);
    await currentUser.save();

    res.json({ message: 'Contact added successfully' });

  } catch (error) {
    console.error('Add contact error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/users/contacts/:userId
// @desc    Remove user from contacts
// @access  Private
router.delete('/contacts/:userId', auth, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.id);
    
    currentUser.contacts = currentUser.contacts.filter(
      contactId => contactId.toString() !== req.params.userId
    );
    
    await currentUser.save();

    res.json({ message: 'Contact removed successfully' });

  } catch (error) {
    console.error('Remove contact error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/users/contacts
// @desc    Get user's contacts
// @access  Private
router.get('/contacts', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('contacts', 'firstName lastName username avatar isOnline lastSeen status')
      .select('contacts');

    res.json(user.contacts);

  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/users/block/:userId
// @desc    Block a user
// @access  Private
router.post('/block/:userId', auth, async (req, res) => {
  try {
    if (req.params.userId === req.user.id) {
      return res.status(400).json({ message: 'Cannot block yourself' });
    }

    const userToBlock = await User.findById(req.params.userId);
    if (!userToBlock) {
      return res.status(404).json({ message: 'User not found' });
    }

    const currentUser = await User.findById(req.user.id);
    
    if (currentUser.blockedUsers.includes(req.params.userId)) {
      return res.status(400).json({ message: 'User already blocked' });
    }

    currentUser.blockedUsers.push(req.params.userId);
    await currentUser.save();

    res.json({ message: 'User blocked successfully' });

  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/users/block/:userId
// @desc    Unblock a user
// @access  Private
router.delete('/block/:userId', auth, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.id);
    
    currentUser.blockedUsers = currentUser.blockedUsers.filter(
      userId => userId.toString() !== req.params.userId
    );
    
    await currentUser.save();

    res.json({ message: 'User unblocked successfully' });

  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/users/blocked
// @desc    Get blocked users
// @access  Private
router.get('/blocked', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('blockedUsers', 'firstName lastName username avatar')
      .select('blockedUsers');

    res.json(user.blockedUsers);

  } catch (error) {
    console.error('Get blocked users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router; 