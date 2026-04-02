const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const bcrypt = require('bcryptjs');

async function check() {
  try {
    const db = await open({
      filename: './ecotrack_africa.db',
      driver: sqlite3.Database,
    });

    // Get all admin users
    const users = await db.all('SELECT id, email, display_name, role, password_hash FROM users WHERE role = ?', ['admin']);
    console.log('Admin users found:', users.length);

    if (users.length > 0) {
      console.log('\nAdmin accounts:');
      users.forEach(user => {
        console.log(`- Email: ${user.email}`);
        console.log(`  Display Name: ${user.display_name}`);
        console.log(`  Password Hash: ${user.password_hash ? 'Set' : 'NOT SET'}`);
        console.log('');
      });

      // Test specific passwords
      console.log('Testing passwords...');
      const testPasswords = ['admin123', 'AdminPassword123', 'admin', 'password'];

      for (const user of users) {
        console.log(`\nTesting ${user.email}:`);
        for (const testPass of testPasswords) {
          try {
            const isValid = await bcrypt.compare(testPass, user.password_hash);
            console.log(`  "${testPass}": ${isValid ? '✅ MATCH' : '❌ No match'}`);
            if (isValid) {
              console.log(`  🎉 LOGIN CREDENTIALS FOUND:`);
              console.log(`     Email: ${user.email}`);
              console.log(`     Password: ${testPass}`);
              break;
            }
          } catch (error) {
            console.log(`  "${testPass}": Error - ${error.message}`);
          }
        }
      }
    } else {
      console.log('❌ No admin users found in database');
    }

    await db.close();
  } catch (error) {
    console.error('Error:', error.message);
  }
}

check();
  } catch (error) {
    console.error('Database error:', error.message);
  }

