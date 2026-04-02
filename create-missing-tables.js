const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

async function createMissingTables() {
  try {
    const db = await open({
      filename: './ecotrack_africa.db',
      driver: sqlite3.Database,
    });

    // Create garbage_collection_activities table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS garbage_collection_activities (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        report_id INTEGER NOT NULL,
        authority_id INTEGER NOT NULL,
        notes TEXT,
        collection_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        status TEXT DEFAULT 'scheduled',
        FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
        FOREIGN KEY (authority_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);
    console.log('garbage_collection_activities table created');

    // Create rewards table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS rewards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        points INTEGER DEFAULT 0,
        reason TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('rewards table created');

    // Verify the tables were created
    const tables = await db.all("SELECT name FROM sqlite_master WHERE type='table'");
    console.log('Tables in database:', tables.map(t => t.name));

    await db.close();
  } catch (error) {
    console.error('Error:', error.message);
  }
}

createMissingTables();
