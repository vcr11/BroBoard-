
const User = require('./models/User.js');

async function testDatabase() {
  try {
    console.log('🔍 Testing PostgreSQL database connection...');
    
    // Test finding existing user
    const testUser = await User.findByEmail('vchandrashekarreddy2001@gmail.com');
    
    if (testUser) {
      console.log('✅ Found test user:', {
        id: testUser._id || testUser.id,
        name: testUser.name,
        email: testUser.email,
        groupCode: testUser.group_code,
        isEmailVerified: testUser.is_email_verified
      });
    } else {
      console.log('❌ Test user not found in database');
    }
    
    // List all users in group 302
    console.log('\n📋 All users in group 302:');
    const groupUsers = await User.find({ group_code: '302' });
    groupUsers.forEach(user => {
      console.log(`- ${user.name} (${user.email}) - Group: ${user.group_code}`);
    });
    
  } catch (error) {
    console.error('❌ Database test failed:', error);
  } finally {
    process.exit(0);
  }
}

testDatabase();
