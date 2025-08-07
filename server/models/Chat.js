const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['individual', 'group'],
    required: true
  },
  name: {
    type: String,
    required: function() {
      return this.type === 'group';
    },
    trim: true,
    maxlength: 50
  },
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  lastMessageAt: {
    type: Date,
    default: Date.now
  },
  unreadCount: {
    type: Map,
    of: Number,
    default: new Map()
  },
  isActive: {
    type: Boolean,
    default: true
  },
  avatar: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    maxlength: 200,
    default: ''
  },
  settings: {
    onlyAdminsCanSendMessages: {
      type: Boolean,
      default: false
    },
    onlyAdminsCanEditInfo: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Index for efficient querying
chatSchema.index({ participants: 1, lastMessageAt: -1 });
chatSchema.index({ type: 1, participants: 1 });

// Method to add participant
chatSchema.methods.addParticipant = function(userId, role = 'member') {
  const existingParticipant = this.participants.find(
    p => p.user.toString() === userId.toString()
  );
  
  if (!existingParticipant) {
    this.participants.push({
      user: userId,
      role,
      joinedAt: new Date()
    });
  }
  
  return this.save();
};

// Method to remove participant
chatSchema.methods.removeParticipant = function(userId) {
  this.participants = this.participants.filter(
    p => p.user.toString() !== userId.toString()
  );
  
  return this.save();
};

// Method to check if user is participant
chatSchema.methods.isParticipant = function(userId) {
  return this.participants.some(
    p => p.user.toString() === userId.toString()
  );
};

// Method to get chat name for individual chats
chatSchema.methods.getChatName = function(currentUserId) {
  if (this.type === 'group') {
    return this.name;
  }
  
  // For individual chats, return the other participant's name
  const otherParticipant = this.participants.find(
    p => p.user.toString() !== currentUserId.toString()
  );
  
  return otherParticipant ? otherParticipant.user.fullName : 'Unknown User';
};

// Method to get chat avatar for individual chats
chatSchema.methods.getChatAvatar = function(currentUserId) {
  if (this.type === 'group') {
    return this.avatar;
  }
  
  // For individual chats, return the other participant's avatar
  const otherParticipant = this.participants.find(
    p => p.user.toString() !== currentUserId.toString()
  );
  
  return otherParticipant ? otherParticipant.user.avatar : '';
};

module.exports = mongoose.model('Chat', chatSchema); 