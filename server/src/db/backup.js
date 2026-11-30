/**
 * backup.js — Safe online SQLite database backup script
 * Uses better-sqlite3's .backup() API to create a consistent snapshot in server/backups/.
 */

const fs = require('fs');
const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const { getDb } = require('./database');

async function runBackup() {
  const backupsDir = path.resolve(__dirname, '../../backups');
  fs.mkdirSync(backupsDir, { recursive: true });

  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    '-',
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0')
  ].join('');

  const dest = path.join(backupsDir, `valenzo-${stamp}.db`);
  const db = getDb();
  await db.backup(dest);
  db.close();
  return dest;
}

if (require.main === module) {
  runBackup()
    .then((dest) => {
      console.log('Backup created:', dest);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Backup failed:', err);
      process.exit(1);
    });
}

module.exports = { runBackup };
