const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up WhatsApp Alternative - Messaging App\n');

// Check if .env file exists
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  console.log('📝 Creating .env file...');
  const envContent = `PORT=5000
MONGODB_URI=mongodb://localhost:27017/messaging-app
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
CLIENT_URL=http://localhost:3000`;
  
  fs.writeFileSync(envPath, envContent);
  console.log('✅ .env file created successfully!');
} else {
  console.log('✅ .env file already exists');
}

// Create uploads directory
const uploadsPath = path.join(__dirname, 'server', 'uploads');
if (!fs.existsSync(uploadsPath)) {
  console.log('📁 Creating uploads directory...');
  fs.mkdirSync(uploadsPath, { recursive: true });
  console.log('✅ Uploads directory created successfully!');
} else {
  console.log('✅ Uploads directory already exists');
}

console.log('\n📋 Setup complete! Next steps:');
console.log('1. Install dependencies: npm run install-all');
console.log('2. Start MongoDB (if not already running)');
console.log('3. Start the development servers: npm run dev');
console.log('4. Open http://localhost:3000 in your browser');
console.log('\n🎉 Happy messaging!'); 