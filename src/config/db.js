// db.js
const Database = require('better-sqlite3');
const path = require('path');

const dbFile = path.join(__dirname, 'database.sqlite');
const db = new Database(dbFile);

// Create table if not exists
db.prepare(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE COLLATE NOCASE NOT NULL,
    password TEXT NOT NULL,
    name TEXT,
    createdAt TEXT NOT NULL
  )
`).run();

 db.prepare(`CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    token TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`).run();

module.exports = db;
