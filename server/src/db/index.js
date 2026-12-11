const { Pool } = require('pg');
const { settings, ENV_FILE } = require('../../config');   // server/src/db -> server/config.js

const connectionString = (settings.DATABASE_URL || '')
  .replace(/^postgres:\/\//, 'postgresql://');

const pool = new Pool({ connectionString });

pool.on('error', (err) => {
  console.error('Unexpected database error:', err.message);
});

async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  if (settings.NODE_ENV === 'development') {
    const duration = Date.now() - start;
    console.log(`[db] ${duration}ms — ${text.slice(0, 60).replace(/\s+/g, ' ')}`);
  }
  return res;
}

async function testConnection() {
  try {
    await pool.query('SELECT 1');
    console.log('✅ Database connected');
  } catch (err) {
    const sub = err.errors ? err.errors.map((e) => `${e.address}:${e.port} ${e.code}`).join(', ') : '';
    console.error('❌ Database connection failed:', err.code || '', err.message || '', sub);
    try {
      const u = new URL(settings.DATABASE_URL);
      console.error(`   Trying ${u.hostname}:${u.port || 5432}/${u.pathname.slice(1)} as ${u.username}`);
    } catch {
      console.error('   DATABASE_URL is not a valid URL');
    }
    console.error(`   DATABASE_URL is read from ${ENV_FILE} (or the DATABASE_URL environment variable)`);
    process.exit(1);
  }
}
module.exports = { query, pool, testConnection };