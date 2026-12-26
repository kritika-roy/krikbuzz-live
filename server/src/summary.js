import { db } from './db.js';
import { askLLM } from './llm.js';
import { viewers } from './hub.js';

let day = '', used = 0; // at most 20 AI summaries a day
function takeSlot() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; used = 0; }
  return used++ < 20;
}

function best(balls, key, value) {
  const totals = {};
  for (const b of balls) totals[b[key]] = (totals[b[key]] ?? 0) + value(b);
  return Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
}

export async function makeSummary(last) {
  const { rows } = await db.query(
    "SELECT data FROM balls WHERE match_id=$1 AND innings=$2 AND (data->>'game')::int=$3 ORDER BY seq",
    [last.matchId, last.innings, last.game]);
  const balls = rows.map((r) => r.data);
  const [batter, runs] = best(balls, 'batter', (b) => (b.extra ? 0 : b.runs));
  const [bowler, wickets] = best(balls, 'bowler', (b) => (b.wicket ? 1 : 0));
  const count = (n) => balls.filter((b) => !b.extra && b.runs === n).length;
  const highlights = [
    `${batter} top scored with ${runs} runs`,
    `${bowler} took ${wickets} wicket(s)`,
    `${count(4)} fours and ${count(6)} sixes were hit`,
  ];
  const { score } = last;
  const facts = `${last.team} finished on ${score.runs}/${score.wickets} in ${score.overs} overs. ${highlights.join('. ')}.`;

  let text = facts;
  if (viewers() && takeSlot()) try {
    const reply = await askLLM('Summarise this cricket innings in 2 sentences. Use only these facts and write numbers as digits.', facts, 600, 'openai/gpt-oss-120b', 10000);
    const allowed = facts.match(/\d+/g);
    if (reply && (reply.match(/\d+/g) ?? []).every((n) => allowed.includes(n))) text = reply;
  } catch (e) { console.error('summary AI:', e.message); }

  await db.query(
    'INSERT INTO summaries (match_id,game,innings,data) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
    [last.matchId, last.game, last.innings, { team: last.team, text, highlights }]);
}

export function addSummaryRoute(router) {
  router.get('/:id/summary', async (req, res) => {
    const { rows } = await db.query(
      'SELECT data FROM summaries WHERE match_id=$1 ORDER BY game DESC, innings DESC LIMIT 1', [req.params.id]);
    res.json({ summary: rows[0]?.data ?? null });
  });
}
