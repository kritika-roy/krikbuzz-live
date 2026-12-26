import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from './db.js';

export const authRouter = Router();
const session = ({ id, email, name, role }) => ({
  token: jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' }),
  user: { id, email, name, role },
});

authRouter.post('/signup', async (req, res) => {
  const { email, password, name } = req.body ?? {};
  if (!email?.includes('@') || !name || !(password?.length >= 6))
    return res.status(400).json({ error: 'Valid email, name and 6+ character password required' });
  const { rows } = await db.query(
    'INSERT INTO users (email,name,password_hash) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING *',
    [email.toLowerCase(), name, await bcrypt.hash(password, 10)]);
  if (!rows[0]) return res.status(409).json({ error: 'Email already registered' });
  res.status(201).json(session(rows[0]));
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  const { rows } = await db.query('SELECT * FROM users WHERE email=$1', [String(email).toLowerCase()]);
  if (!rows[0] || !(await bcrypt.compare(String(password), rows[0].password_hash)))
    return res.status(401).json({ error: 'Invalid email or password' });
  res.json(session(rows[0]));
});

export function requireAuth(req, res, next) {
  try {
    req.user = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch { res.status(401).json({ error: 'Login required' }); }
}
export const requireAdmin = (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Admin only' });

export async function seedAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;
  await db.query(
    "INSERT INTO users (email,name,password_hash,role) VALUES ($1,'Admin',$2,'admin') ON CONFLICT (email) DO UPDATE SET role='admin', password_hash=$2",
    [ADMIN_EMAIL.toLowerCase(), await bcrypt.hash(ADMIN_PASSWORD, 10)]);
}
