
<old_str>
import bcrypt from 'bcryptjs';
import User from './models/User.js';

async function createTestUser() {
  try {
    const email = 'vchandrashekarreddy2001@gmail.com';
    const password = 'Chandu*123';
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log('✅ User already exists:', email);
      console.log('📋 Login credentials:');
      console.log('Email:', email);
      console.log('Password:', password);
      return;
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      name: 'Chandra',
      email: email,
      password: hashedPassword,
      groupCode: '302',
      createdAt: new Date(),
    });

    console.log('✅ Test user created successfully!');
    console.log('📋 Login credentials:');
    console.log('Email:', email);
    console.log('Password:', password);
    console.log('User ID:', user._id);
    
  } catch (error) {
    console.error('❌ Error creating test user:', error);
  }
}

// Initialize database connection first
import('./models/database.js').then(() => {
  setTimeout(createTestUser, 1000);
});</old_str>
<new_str>
import bcrypt from 'bcryptjs';
import User from './models/User.js';

async function createTestUser() {
  try {
    // Wait for database to be ready
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log('🧹 Cleaning up database...');
    const duplicatesRemoved = await User.cleanupDatabase();
    console.log(`✅ Removed ${duplicatesRemoved} duplicate entries`);
    
    const email = 'vchandrashekarreddy2001@gmail.com';
    const password = 'Chandu*123';
    
    // Delete existing user if exists
    try {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        console.log('🔄 Removing existing user to create fresh one...');
        // Since we don't have a delete method, we'll need to manually remove from database
        if (global.db) {
          await global.db.delete(`user:${existingUser._id}`);
          await global.db.delete(`user:email:${email}`);
        }
      }
    } catch (error) {
      // User doesn't exist, continue
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      name: 'Chandra',
      email: email,
      password: hashedPassword,
      groupCode: '302',
      createdAt: new Date(),
    });

    console.log('✅ Test user created successfully!');
    console.log('📋 Login credentials:');
    console.log('Email:', email);
    console.log('Password:', password);
    console.log('User ID:', user._id);
    console.log('Group Code:', user.groupCode);
    
  } catch (error) {
    console.error('❌ Error creating test user:', error);
  }
}

// Initialize database connection first
import('./models/database.js').then(() => {
  setTimeout(createTestUser, 2000);
});</new_str>
