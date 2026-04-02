const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const bcrypt = require('bcryptjs');

async function verify() {
  try {
    const db = await open({
      filename: './ecotrack_africa.db',
      driver: sqlite3.Database,
    });

    // Get admin user
    const user = await db.get(
      'SELECT id, email, display_name, role, password_hash FROM users WHERE email = ?',
      ['admin@example.com']
    );

    if (!user) {
      console.log('❌ Admin user NOT found in database');
    } else {
      console.log('✅ Admin user found:');
      console.log(`   Email: ${user.email}`);
      console.log(`   Display Name: ${user.display_name}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   Password Hash: ${user.password_hash ? 'Set' : 'NOT SET'}`);
      
      // Test password
      const testPassword = 'admin123';
      const isValid = await bcrypt.compare(testPassword, user.password_hash);
      console.log('');
      console.log(`Testing password "${testPassword}": ${isValid ? '✅ CORRECT' : '❌ WRONG'}`);
      
      if (isValid) {
        console.log('');
        console.log('🎉 Admin login should work!');
        console.log('   Email: admin@example.com');
        console.log('   Password: admin123');
      }
    }

    await db.close();
  } catch (error) {
    console.error('Error:', error.message);
  }
}

verify();
