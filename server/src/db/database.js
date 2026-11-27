/**
 * database.js — SQLite database connection helper using better-sqlite3
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const SERVER_ROOT = path.resolve(__dirname, '../..');
const rawDbPath = process.env.DB_PATH || './data/valenzo.db';
const DB_PATH = path.isAbsolute(rawDbPath)
  ? rawDbPath
  : path.resolve(SERVER_ROOT, rawDbPath);

let dbInstance = null;

/**
 * Get or initialize the singleton SQLite database connection
 * @returns {import('better-sqlite3').Database}
 */
function getDb() {
  if (dbInstance) {
    return dbInstance;
  }

  const dbDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  dbInstance = new Database(DB_PATH);
  dbInstance.pragma('journal_mode = WAL');
  dbInstance.pragma('foreign_keys = ON');

  return dbInstance;
}

module.exports = {
  getDb,
  DB_PATH
};
