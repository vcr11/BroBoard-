
import { userDB } from './models/database.js';
import bcrypt from 'bcryptjs';

async function createTestUser() {
  try {
    console.log('🔄 Creating test user...');
    
    const email = 'vchandrashekarreddy2001@gmail.com';
    const password = 'Chandu*123';
    
    // Check if user already exists
    const existingUser = await userDB.findByEmail(email);
    if (existingUser) {
      console.log('✅ User already exists:', email);
      console.log('📋 Login credentials:');
      console.log('   Email:', email);
      console.log('   Password:', password);
      console.log('   Group Code: 302');
      process.exit(0);
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await userDB.create({
      name: 'Chandra',
      email: email,
      password: hashedPassword,
      groupCode: '302',
      isEmailVerified: true, // Set to true so you can login immediately
      createdAt: new Date(),
    });

    console.log('✅ Test user created successfully!');
    console.log('📋 Login credentials:');
    console.log('   Email:', email);
    console.log('   Password:', password);
    console.log('   Group Code: 302');
    
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error creating test user:', error);
    process.exit(1);
  }
}

// Add a small delay to ensure database is ready
setTimeout(() => {
  createTestUser();
}, 1000);
