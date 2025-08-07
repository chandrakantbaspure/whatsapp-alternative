import React, { useState, useEffect } from 'react';
import { X, Users, User, Search } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

const NewChatModal = ({ onClose, onCreateChat, user }) => {
  const [chatType, setChatType] = useState('individual');
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/users');
      setUsers(response.data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load users');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = (users || []).filter(user => {
    if (!user) return false;
    
    const fullName = user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : '';
    const username = user.username || '';
    const searchLower = searchTerm.toLowerCase();
    
    return fullName.toLowerCase().includes(searchLower) ||
           username.toLowerCase().includes(searchLower) ||
           (user.email && user.email.toLowerCase().includes(searchLower));
  });

  const handleUserSelect = (selectedUser) => {
    if (chatType === 'individual') {
      onCreateChat({
        type: 'individual',
        participants: [selectedUser._id]
      });
    } else {
      setSelectedUsers(prev => {
        const isSelected = prev.find(u => u._id === selectedUser._id);
        if (isSelected) {
          return prev.filter(u => u._id !== selectedUser._id);
        } else {
          return [...prev, selectedUser];
        }
      });
    }
  };

  const handleCreateGroup = () => {
    if (!groupName.trim()) {
      toast.error('Please enter a group name');
      return;
    }
    if (selectedUsers.length === 0) {
      toast.error('Please select at least one user');
      return;
    }

    onCreateChat({
      type: 'group',
      name: groupName.trim(),
      participants: selectedUsers.map(u => u._id)
    });
  };

  const isUserSelected = (userId) => {
    return selectedUsers.find(u => u._id === userId);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-md mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">New Chat</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Chat Type Selection */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex space-x-2">
            <button
              onClick={() => setChatType('individual')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                chatType === 'individual'
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <User className="h-4 w-4 inline mr-2" />
              Individual
            </button>
            <button
              onClick={() => setChatType('group')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                chatType === 'group'
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Users className="h-4 w-4 inline mr-2" />
              Group
            </button>
          </div>
        </div>

        {/* Group Name Input */}
        {chatType === 'group' && (
          <div className="p-4 border-b border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Group Name
            </label>
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Enter group name"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
        )}

        {/* Selected Users for Group */}
        {chatType === 'group' && selectedUsers.length > 0 && (
          <div className="p-4 border-b border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Selected Users ({selectedUsers.length})
            </label>
            <div className="flex flex-wrap gap-2">
              {selectedUsers.map(user => (
                <div
                  key={user._id}
                  className="flex items-center space-x-2 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm"
                >
                  <span>{user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.username || 'Unknown User'}</span>
                  <button
                    onClick={() => handleUserSelect(user)}
                    className="text-green-600 hover:text-green-800"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Search */}
        <div className="p-4 border-b border-gray-200">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* User List */}
        <div className="max-h-64 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center text-gray-500">
              Loading users...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              No users found
            </div>
          ) : (
            filteredUsers.map(user => (
              <div
                key={user._id}
                onClick={() => handleUserSelect(user)}
                className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                  isUserSelected(user._id) ? 'bg-green-50' : ''
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 font-semibold">
                    {user.avatar || user.firstName?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">
                      {user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.username || 'Unknown User'}
                    </div>
                    <div className="text-sm text-gray-500">
                      @{user.username}
                    </div>
                  </div>
                  {isUserSelected(user._id) && (
                    <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Actions */}
        <div className="p-4 border-t border-gray-200">
          {chatType === 'group' ? (
            <button
              onClick={handleCreateGroup}
              disabled={!groupName.trim() || selectedUsers.length === 0}
              className="w-full py-2 px-4 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Create Group
            </button>
          ) : (
            <p className="text-sm text-gray-500 text-center">
              Click on a user to start a chat
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewChatModal; 