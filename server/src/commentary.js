import { db } from './db.js';
import { askLLM } from './llm.js';
import { broadcast, viewers } from './hub.js';

let pending = [], day = '', used = 0;

function template(b) {
  if (b.wicket) return `OUT! ${b.bowler} gets the wicket of ${b.batter}.`;
  if (b.extra) return `${b.extra === 'wide' ? 'Wide' : 'No-ball'} from ${b.bowler}.`;
  if (b.runs === 6) return `SIX! ${b.batter} clears the rope.`;
  if (b.runs === 4) return `FOUR! ${b.batter} finds the boundary.`;
  if (b.runs === 0) return `Dot ball, ${b.bowler} keeps ${b.batter} quiet.`;
  return `${b.batter} takes ${b.runs}.`;
}

// Reject lines that contradict the ball data
function grounded(text, b) {
  if ((text.match(/\d+/g) ?? []).some((n) => Number(n) !== b.runs)) return false;
  if (/\bsix\b/i.test(text) && b.runs !== 6) return false;
  if (/\bfour\b|boundary/i.test(text) && b.runs !== 4 && b.runs !== 6) return false;
  if (!b.wicket && /wicket|bowled|caught|\bout\b/i.test(text)) return false;
  return true;
}

async function save(seq, text) {
  await db.query("UPDATE balls SET commentary=$2 WHERE match_id='demo' AND seq=$1", [seq, text]);
  broadcast({ type: 'commentary', matchId: 'demo', seq, text });
}

async function rewrite(balls) {
  const data = balls.map(({ seq, batter, bowler, runs, extra, wicket }) => ({ seq, batter, bowler, runs, extra, wicket }));
  const reply = await askLLM(
    'You are a cricket commentator. For each ball write one lively line under 15 words, using only that ball\'s data. No scores, totals or invented shot details. Reply only as lines: seq|line',
    JSON.stringify(data), 1200, 'openai/gpt-oss-120b', 10000);
  for (const line of reply.split('\n')) {
    const [seq, text] = line.split('|');
    const ball = balls.find((b) => b.seq === Number(seq));
    if (ball && text && grounded(text, ball)) await save(ball.seq, text.trim());
  }
}

// Never awaited by the live feed
export function addCommentary(ball) {
  save(ball.seq, template(ball)).catch((e) => console.error('commentary:', e.message));
  if (!viewers()) { pending = []; return; }
  pending.push(ball);
  if (pending.length < 8) return;
  const batch = pending.splice(0);
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; used = 0; }
  if (used >= 60) return;
  used++;
  rewrite(batch).catch((e) => console.error('commentary AI:', e.message));
}
