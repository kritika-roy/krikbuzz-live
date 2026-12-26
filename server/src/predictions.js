import { db } from './db.js';
import { requireAuth } from './auth.js';
import { getCurrent } from './sim.js';

const BUCKETS = ['0-5', '6-10', '11+'];

// The only over open for prediction is the one that has not started yet
function openOver() {
  const b = getCurrent();
  if (!b) return { game: 1, innings: 1, over: 1 };
  if (b.inningsOver || b.over >= 20) return { game: b.innings === 1 ? b.game : b.game + 1, innings: 3 - b.innings, over: 1 };
  return { game: b.game, innings: b.innings, over: b.over + 1 };
}

export function addPredictionRoutes(router) {
  router.post('/:id/predictions', requireAuth, async (req, res) => {
    const { innings, over, bucket } = req.body ?? {};
    if (!BUCKETS.includes(bucket)) return res.status(400).json({ error: 'Bucket must be 0-5, 6-10 or 11+' });
    const open = openOver();
    if (innings !== open.innings || over !== open.over || over > 20)
      return res.status(409).json({ error: 'Predictions are locked for this over' });
    const { rows } = await db.query(
      `INSERT INTO predictions (match_id,user_id,game,innings,over_no,bucket)
       VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING id`,
      [req.params.id, req.user.id, open.game, innings, over, bucket]);
    if (!rows[0]) return res.status(409).json({ error: 'You already predicted this over' });
    res.status(201).json({ prediction: { innings, over, bucket } });
  });

  router.get('/:id/leaderboard', async (req, res) => {
    const { rows } = await db.query(
      `SELECT u.id AS "userId", u.name, COALESCE(SUM(p.points),0)::int AS points
       FROM predictions p JOIN users u ON u.id = p.user_id
       WHERE p.match_id=$1 GROUP BY u.id ORDER BY points DESC, u.name LIMIT 20`, [req.params.id]);
    res.json({ leaderboard: rows });
  });
}

// 10 points for the right bucket, 3 for the neighbouring one
export async function settleOver(b) {
  if (!b.inningsOver && !(b.ball === 6 && !b.extra)) return;
  const key = [b.matchId, b.innings, b.over, b.game];
  const { rows } = await db.query(
    `SELECT SUM((data->>'runs')::int)::int AS runs FROM balls
     WHERE match_id=$1 AND innings=$2 AND over_no=$3 AND (data->>'game')::int=$4`, key);
  const hit = rows[0].runs <= 5 ? 0 : rows[0].runs <= 10 ? 1 : 2;
  const points = BUCKETS.map((_, i) => (i === hit ? 10 : Math.abs(i - hit) === 1 ? 3 : 0));
  await db.query(
    `UPDATE predictions SET points = CASE bucket WHEN '0-5' THEN $5::int WHEN '6-10' THEN $6::int ELSE $7::int END
     WHERE match_id=$1 AND innings=$2 AND over_no=$3 AND game=$4`, [...key, ...points]);
}
