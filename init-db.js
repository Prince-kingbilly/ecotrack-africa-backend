const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const fs = require('fs');
const path = require('path');

async function initDatabase() {
  try {
    // Open database
    const db = await open({
      filename: './ecotrack_africa.db',
      driver: sqlite3.Database,
    });

    // Enable foreign keys
    await db.exec('PRAGMA foreign_keys = ON;');

    // Read and execute schema
    const schemaPath = path.join(process.cwd(), 'db', 'schema.sqlite.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    await db.exec(schema);

    console.log('✅ SQLite database initialized successfully!');
    console.log('📁 Database file: ecotrack_africa.db');

    // Close database
    await db.close();

  } catch (error) {
    console.error('❌ Failed to initialize database:', error);
    process.exit(1);
  }
}

initDatabase();