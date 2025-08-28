
import bcrypt from 'bcryptjs';
import User from './models/User.js';

async function createTestUser() {
  try {
    console.log('🔄 Creating test user...');
    
    const email = 'vchandrashekarreddy2001@gmail.com';
    const password = 'Chandu*123';
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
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
    const user = await User.create({
      name: 'Chandra',
      email: email,
      password: hashedPassword,
      groupCode: '302',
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

// Initialize database connection first
import('./models/database.js').then(() => {
  setTimeout(createTestUser, 1000);
});
