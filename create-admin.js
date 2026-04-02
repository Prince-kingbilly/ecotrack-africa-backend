const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const bcrypt = require('bcryptjs');

async function createAdmin() {
  try {
    const db = await open({
      filename: './ecotrack_africa.db',
      driver: sqlite3.Database,
    });

    // Enable foreign keys
    await db.exec('PRAGMA foreign_keys = ON;');

    // Delete existing admin@example.com if it exists
    await db.run('DELETE FROM users WHERE email = ?', ['admin@example.com']);

    // Create new admin with known password
    const password = 'admin123';
    const password_hash = await bcrypt.hash(password, 12);

    const result = await db.run(
      'INSERT INTO users (email, password_hash, display_name, role) VALUES (?, ?, ?, ?)',
      ['admin@example.com', password_hash, 'Admin User', 'admin']
    );

    console.log('✅ Admin user created successfully!');
    console.log('Email: admin@example.com');
    console.log('Password: admin123');
    console.log('Role: admin');
    console.log('');
    console.log('You can now login with these credentials.');

    await db.close();
  } catch (error) {
    console.error('Error creating admin:', error.message);
  }
}

createAdmin();
