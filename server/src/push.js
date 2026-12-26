import { Router } from 'express';
import webpush from 'web-push';
import { db } from './db.js';
import { requireAuth } from './auth.js';

const { VAPID_PUBLIC, VAPID_PRIVATE } = process.env;
const ready = Boolean(VAPID_PUBLIC && VAPID_PRIVATE);
if (ready) webpush.setVapidDetails('mailto:admin@krikbuzz.com', VAPID_PUBLIC, VAPID_PRIVATE);

export const pushRouter = Router();
pushRouter.get('/key', (req, res) =>
  ready ? res.json({ key: VAPID_PUBLIC }) : res.status(503).json({ error: 'Alerts are not set up' }));
pushRouter.post('/subscribe', requireAuth, async (req, res) => {
  const { endpoint, keys } = req.body ?? {};
  if (!endpoint?.startsWith('https://') || !keys?.p256dh || !keys?.auth)
    return res.status(400).json({ error: 'Invalid subscription' });
  await db.query('INSERT INTO push_subs (endpoint,data) VALUES ($1,$2) ON CONFLICT (endpoint) DO UPDATE SET data=$2',
    [endpoint, { endpoint, keys }]);
  res.status(201).json({ ok: true });
});

export async function notifyWicket(ball) {
  if (!ready) return;
  const { rows } = await db.query('SELECT endpoint, data FROM push_subs');
  const message = JSON.stringify({
    title: `Wicket! ${ball.team} ${ball.score.runs}/${ball.score.wickets}`,
    body: `${ball.bowler} dismisses ${ball.batter}`,
  });
  await Promise.allSettled(rows.map(async ({ endpoint, data }) => {
    try { await webpush.sendNotification(data, message, { TTL: 60 }); }
    catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await db.query('DELETE FROM push_subs WHERE endpoint=$1', [endpoint]);
    }
  }));
}
