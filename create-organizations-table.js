const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

async function createOrganizationsTable() {
  try {
    const db = await open({
      filename: './ecotrack_africa.db',
      driver: sqlite3.Database,
    });

    await db.exec(`
      CREATE TABLE IF NOT EXISTS organizations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        organization_type TEXT DEFAULT 'other',
        description TEXT,
        location TEXT,
        country TEXT,
        contact_email TEXT,
        contact_phone TEXT,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Organizations table created successfully');

    // Verify the table was created
    const tables = await db.all("SELECT name FROM sqlite_master WHERE type='table'");
    console.log('Tables in database:', tables.map(t => t.name));

    await db.close();
  } catch (error) {
    console.error('Error:', error.message);
  }
}

createOrganizationsTable();
