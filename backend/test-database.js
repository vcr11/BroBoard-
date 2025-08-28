
const { userDB } = require('./models/database.js');

async function testDatabase() {
  try {
    console.log('🔍 Testing database connection...');
    
    // Test finding existing user
    const testUser = await userDB.findByEmail('vchandrashekarreddy2001@gmail.com');
    
    if (testUser) {
      console.log('✅ Found test user:', {
        id: testUser._id,
        name: testUser.name,
        email: testUser.email,
        groupCode: testUser.groupCode,
        isEmailVerified: testUser.isEmailVerified
      });
    } else {
      console.log('❌ Test user not found in database');
    }
    
    // List all users
    console.log('\n📋 All users in database:');
    const allUsers = await userDB.findAll();
    allUsers.forEach(user => {
      console.log(`- ${user.name} (${user.email}) - Group: ${user.groupCode}`);
    });
    
  } catch (error) {
    console.error('❌ Database test failed:', error);
  }
}

testDatabase();
