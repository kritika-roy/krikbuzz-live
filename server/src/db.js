import pg from 'pg';
export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
export async function initDb() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'fan' CHECK (role IN ('fan','admin')));
    CREATE TABLE IF NOT EXISTS balls (match_id TEXT, seq INT, innings INT, over_no INT, ball_no INT, data JSONB NOT NULL, commentary TEXT, PRIMARY KEY (match_id, seq));
    CREATE TABLE IF NOT EXISTS predictions (id SERIAL PRIMARY KEY, match_id TEXT, user_id INT REFERENCES users(id), innings INT, over_no INT, bucket TEXT, points INT, UNIQUE (match_id, user_id, innings, over_no));
    CREATE TABLE IF NOT EXISTS chat_messages (id SERIAL PRIMARY KEY, match_id TEXT, user_id INT REFERENCES users(id), text TEXT, created_at TIMESTAMPTZ DEFAULT now());
    ALTER TABLE users ENABLE ROW LEVEL SECURITY;
    ALTER TABLE balls ENABLE ROW LEVEL SECURITY;
    ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;
    ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
  `);
}
