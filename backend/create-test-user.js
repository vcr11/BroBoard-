const Database = require('@replit/database');
const bcrypt = require('bcryptjs');

const db = new Database();
global.db = db;

// Set a timeout to allow the database connection to initialize
setTimeout(async () => {
  try {
    console.log('🔧 Creating test user...');

    // Clean up any existing test data first
    const response = await db.list();
    const keys = response.value || [];

    for (const key of keys) {
      if (key.includes('vchandrashekarreddy2001@gmail.com') || key.includes('test@example.com')) {
        await db.delete(key);
        console.log('Deleted existing key:', key);
      }
    }

    // Create test user data
    const testUser = {
      _id: 'user_test_123',
      name: 'Test User',
      email: 'vchandrashekarreddy2001@gmail.com',
      password: await bcrypt.hash('Chandu*123', 10),
      groupCode: '302',
      createdAt: new Date().toISOString()
    };

    // Save user data
    await db.set(`user:${testUser._id}`, testUser);

    // Create email index
    await db.set(`user:email:${testUser.email}`, testUser._id);

    console.log('✅ Test user created successfully!');
    console.log('📧 Email:', testUser.email);
    console.log('🔑 Password: Chandu*123');
    console.log('👥 Group Code:', testUser.groupCode);

    // Verify the user was created
    const savedUser = await db.get(`user:${testUser._id}`);
    console.log('✅ User verification:', savedUser ? 'SUCCESS' : 'FAILED');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating test user:', error);
    process.exit(1);
  }
}, 1000);