const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const bcrypt = require('bcryptjs');

async function resetAdmin() {
  try {
    const db = await open({
      filename: './ecotrack_africa.db',
      driver: sqlite3.Database,
    });

    // Enable foreign keys
    await db.exec('PRAGMA foreign_keys = ON;');

    // Delete all existing admin users
    await db.run('DELETE FROM users WHERE role = ?', ['admin']);

    // Create new admin with simple password
    const password = 'admin123';
    const password_hash = await bcrypt.hash(password, 12);

    const result = await db.run(
      'INSERT INTO users (email, password_hash, display_name, role) VALUES (?, ?, ?, ?)',
      ['admin@example.com', password_hash, 'Admin User', 'admin']
    );

    console.log('✅ Admin user reset successfully!');
    console.log('');
    console.log('🔑 LOGIN CREDENTIALS:');
    console.log('Email: admin@example.com');
    console.log('Password: admin123');
    console.log('Role: admin');
    console.log('');
    console.log('Use these exact credentials to login as admin.');

    await db.close();
  } catch (error) {
    console.error('Error resetting admin:', error.message);
  }
}

resetAdmin();
