import { Router } from 'express';
import { getBalls, tick } from './sim.js';
import { requireAuth, requireAdmin } from './auth.js';
import { db } from './db.js';
import { addSummaryRoute } from './summary.js';
import { addAskRoute } from './ask.js';
import { addChatRoutes } from './chat.js';
import { addPredictionRoutes } from './predictions.js';

export const matchRouter = Router();
matchRouter.get('/', async (req, res) =>
  {
  const { rows } = await db.query("SELECT COALESCE(MAX(seq),0) AS last FROM balls WHERE match_id='demo'");
  res.json({ matches: [{ id: 'demo', name: 'India vs Australia', status: 'live', lastSeq: rows[0].last }] });
});
matchRouter.param('id', (req, res, next, id) =>
  id === 'demo' ? next() : res.status(404).json({ error: 'Match not found' }));
matchRouter.get('/:id/balls', async (req, res) =>
  res.json({ balls: await getBalls(req.params.id, Number(req.query.since) || 0) }));
matchRouter.post('/:id/simulate', requireAuth, requireAdmin, async (req, res) => {
  const ball = await tick();
  if (!ball) return res.status(409).json({ error: 'Busy, retry' });
  res.json({ ball });
});
addPredictionRoutes(matchRouter);
addChatRoutes(matchRouter);
addAskRoute(matchRouter);
addSummaryRoute(matchRouter);
