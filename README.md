# WhatsApp Alternative - Messaging App

A modern, real-time messaging application built with React, Node.js, and Socket.IO. Features group chats, media sharing, and a beautiful UI similar to WhatsApp.

## 🚀 Features

### Core Messaging
- **Real-time messaging** with instant message delivery
- **One-on-one chats** with individual users
- **Group chats** with multiple participants
- **Message status** (sent, delivered, read)
- **Typing indicators** to show when someone is typing

### Media Sharing
- **Image sharing** with preview and download
- **Video sharing** with thumbnail previews
- **File sharing** with file type icons
- **Audio messages** with voice recording
- **Document sharing** (PDF, DOC, etc.)

### User Features
- **User authentication** with JWT tokens
- **User profiles** with avatars and status
- **Online/offline status** indicators
- **Contact management** with search functionality
- **Message search** within conversations

### Advanced Features
- **Message encryption** for security
- **Push notifications** for new messages
- **Message reactions** (like, love, etc.)
- **Message forwarding** to other chats
- **Message deletion** (for sender)
- **Dark/Light theme** support

## 🛠️ Tech Stack

### Frontend
- **React 18** with hooks and functional components
- **Socket.IO Client** for real-time communication
- **Tailwind CSS** for styling
- **React Router** for navigation
- **Axios** for HTTP requests

### Backend
- **Node.js** with Express.js
- **Socket.IO** for real-time features
- **MongoDB** with Mongoose for data persistence
- **JWT** for authentication
- **Multer** for file uploads
- **bcryptjs** for password hashing

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd whatsapp-alternative
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Set up environment variables**
   Create a `.env` file in the root directory:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/messaging-app
   JWT_SECRET=your-secret-key-here
   ```

4. **Start the development servers**
   ```bash
   npm run dev
   ```

   This will start both the backend server (port 5000) and frontend development server (port 3000).

## 🏃‍♂️ Running the Application

- **Backend**: http://localhost:5000
- **Frontend**: http://localhost:3000

## 📱 Usage

1. **Register/Login**: Create an account or sign in
2. **Add Contacts**: Search and add other users to your contacts
3. **Start Chatting**: Begin one-on-one or group conversations
4. **Share Media**: Send images, videos, files, and audio messages
5. **Manage Groups**: Create and manage group chats

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get specific user
- `PUT /api/users/:id` - Update user profile

### Messages
- `GET /api/messages/:chatId` - Get messages for a chat
- `POST /api/messages` - Send a new message
- `DELETE /api/messages/:id` - Delete a message

### Chats
- `GET /api/chats` - Get user's chats
- `POST /api/chats` - Create new chat/group
- `PUT /api/chats/:id` - Update chat details

## 🎨 UI Components

The app features a modern, responsive design with:
- **Sidebar navigation** for chats and contacts
- **Chat interface** with message bubbles
- **Media preview** modals
- **User avatars** and status indicators
- **Mobile-responsive** design

## 🔒 Security Features

- **JWT authentication** for secure sessions
- **Password hashing** with bcrypt
- **Input validation** and sanitization
- **File upload restrictions** for security
- **Rate limiting** to prevent abuse

## 🚀 Deployment

### Backend Deployment
1. Set up a MongoDB database (MongoDB Atlas recommended)
2. Configure environment variables
3. Deploy to platforms like Heroku, Railway, or DigitalOcean

### Frontend Deployment
1. Build the React app: `npm run build`
2. Deploy to platforms like Vercel, Netlify, or AWS S3

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions, please open an issue in the repository. 