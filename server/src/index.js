import 'dotenv/config';
import express from 'express';
import { initDb } from './db.js';
import { authRouter, seedAdmin } from './auth.js';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
app.use(express.static(dist));
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
  res.sendFile(path.join(dist, 'index.html'));
});

const server = http.createServer(app);
const port = process.env.PORT || 3000;
await initDb();
await seedAdmin();
server.listen(port, () => console.log(`Listening on ${port}`));
