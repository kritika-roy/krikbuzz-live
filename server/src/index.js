import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDb } from './db.js';
import { authRouter, seedAdmin } from './auth.js';
import { matchRouter } from './matches.js';
import { pushRouter, notifyWicket } from './push.js';
import { createHub } from './hub.js';
import { startSimulator } from './sim.js';
import { settleOver } from './predictions.js';
import { addCommentary } from './commentary.js';
import { makeSummary } from './summary.js';

const app = express();
app.use(express.json());
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);
app.use('/api/matches', matchRouter);
app.use('/api/push', pushRouter);

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
app.use(express.static(dist));
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
  res.sendFile(path.join(dist, 'index.html'));
});

const server = http.createServer(app);
await initDb();
await seedAdmin();
const broadcast = await createHub(server);
await startSimulator((ball) => {
  broadcast(ball);
  addCommentary(ball);
  if (ball.wicket) notifyWicket(ball).catch((e) => console.error('push:', e.message));
  if (ball.inningsOver) makeSummary(ball).catch((e) => console.error('summary:', e.message));
  settleOver(ball).catch((e) => console.error('settle:', e.message));
});
const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`Listening on ${port}`));
