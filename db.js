const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();

function getDbFile() {
  const dbFile = process.env.SQLITE_FILE || './data/player_stats.sqlite';
  const resolved = path.isAbsolute(dbFile) ? dbFile : path.resolve(process.cwd(), dbFile);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  return resolved;
}

const db = new sqlite3.Database(getDbFile());

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function toISO(d = new Date()) {
  return d.toISOString();
}

const ready = (async () => {
  await run(`
    CREATE TABLE IF NOT EXISTS player_stats (
      player_id TEXT PRIMARY KEY,
      gold INTEGER NOT NULL DEFAULT 0,
      diamonds INTEGER NOT NULL DEFAULT 0,
      rank TEXT NOT NULL DEFAULT 'Unranked',
      updated_at TEXT NOT NULL
    );
  `);

  // WAL is optional for sqlite3 async driver.
  try {
    await run(`PRAGMA journal_mode = WAL;`);
  } catch {
    // ignore
  }
})();

async function getPlayerStats(playerId) {
  await ready;
  const row = await get(
    'SELECT player_id AS playerId, gold, diamonds, rank, updated_at AS updatedAt FROM player_stats WHERE player_id = ?',
    [String(playerId)]
  );
  return row || null;
}

async function upsertPlayerStats({ playerId, gold, diamonds, rank }) {
  await ready;

  const fixedGold = Number.isFinite(gold) ? Math.floor(gold) : 0;
  const fixedDiamonds = Number.isFinite(diamonds) ? Math.floor(diamonds) : 0;
  const fixedRank = typeof rank === 'string' && rank.trim() ? rank.trim() : 'Unranked';

  // sqlite3 doesn't support named params in all builds; use positional.
  await run(
    `INSERT INTO player_stats (player_id, gold, diamonds, rank, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(player_id) DO UPDATE SET
       gold = excluded.gold,
       diamonds = excluded.diamonds,
       rank = excluded.rank,
       updated_at = excluded.updated_at;`,
    [String(playerId), fixedGold, fixedDiamonds, fixedRank, toISO(new Date())]
  );

  return getPlayerStats(String(playerId));
}

module.exports = {
  getPlayerStats,
  upsertPlayerStats
};


