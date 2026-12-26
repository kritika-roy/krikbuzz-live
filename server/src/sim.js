import { db } from './db.js';
import { isLeader } from './bus.js';
export const setCurrent = (ball) => { current = ball; };

const TEAMS = [
  { name: 'India', players: ['Arjun','Vikram','Rohan','Karan','Dev','Ishan','Ravi','Manav','Sahil','Neel','Yash'] },
  { name: 'Australia', players: ['Jack','Liam','Noah','Cooper','Mason','Ethan','Lucas','Riley','Hudson','Owen','Finn'] },
];
const fresh = (game = 1, innings = 1, target = null) =>
  ({ game, innings, target, runs: 0, wickets: 0, legal: 0, striker: 0, nonStriker: 1, next: 2 });

function randomOutcome() {
  const r = Math.random();
  if (r < 0.03) return { extra: 'wide' };
  if (r < 0.04) return { extra: 'noball' };
  if (r < 0.09) return { wicket: true };
  const x = Math.random();
  return { runs: x < 0.35 ? 0 : x < 0.73 ? 1 : x < 0.82 ? 2 : x < 0.83 ? 3 : x < 0.94 ? 4 : 6 };
}

// Pure function: easy to unit test
export function nextBall(prev, { runs = 0, extra = null, wicket = false } = {}) {
  const s = { ...prev };
  const bat = TEAMS[s.innings - 1], bowl = TEAMS[2 - s.innings];
  const over = Math.floor(s.legal / 6) + 1, ball = (s.legal % 6) + 1;
  const batter = bat.players[s.striker], bowler = bowl.players[10 - ((over - 1) % 5)];
  const scored = extra ? 1 : runs;
  s.runs += scored;
  if (!extra) s.legal++;
  if (wicket) { s.wickets++; if (s.wickets < 10) s.striker = s.next++; }
  else if (!extra && runs % 2) [s.striker, s.nonStriker] = [s.nonStriker, s.striker];
  if (!extra && s.legal % 6 === 0) [s.striker, s.nonStriker] = [s.nonStriker, s.striker];
  const inningsOver = s.legal === 120 || s.wickets === 10 || (s.target !== null && s.runs >= s.target);
  const event = {
    game: s.game, innings: s.innings, over, ball, team: bat.name, batter, bowler,
    runs: scored, extra, wicket, inningsOver,
    score: {
      runs: s.runs, wickets: s.wickets, overs: `${Math.floor(s.legal / 6)}.${s.legal % 6}`,
      runRate: s.legal ? Number(((s.runs * 6) / s.legal).toFixed(2)) : 0, target: s.target,
    },
  };
  const state = !inningsOver ? s : s.innings === 1 ? fresh(s.game, 2, s.runs + 1) : fresh(s.game + 1);
  return { event, state };
}

let seq = 0, state = fresh(), busy = false, publish = () => {};
let current = null;
export const getCurrent = () => current;

export async function getBalls(matchId, since = 0) {
  const { rows } = await db.query(
    'SELECT data, commentary FROM balls WHERE match_id=$1 AND seq>$2 ORDER BY seq', [matchId, since]);
  return rows.map(({ data: { state, ...msg }, commentary }) => ({ ...msg, commentary }));
}

export async function tick() {
  if (busy) return null;
  busy = true;
  try {
    await load(); // another instance may have written the last ball
    const next = nextBall(state, randomOutcome());
    const msg = { type: 'ball', seq: seq + 1, matchId: 'demo', ...next.event };
    current = msg;
    await db.query(
      'INSERT INTO balls (match_id,seq,innings,over_no,ball_no,data) VALUES ($1,$2,$3,$4,$5,$6)',
      ['demo', msg.seq, msg.innings, msg.over, msg.ball, { ...msg, state: next.state }]);
    seq = msg.seq;
    state = next.state;
    if (msg.seq % 500 === 0) db.query("DELETE FROM balls WHERE match_id='demo' AND seq <= $1", [msg.seq - 10000])
      .catch((e) => console.error('cleanup:', e.message));
    publish(msg);
    return msg;
  } catch (e) {
    if (e.code !== '23505') throw e; // another instance already wrote this seq
    await load();
    return null;
  } finally { busy = false; }
}

async function load() {
  const { rows } = await db.query("SELECT seq, data FROM balls WHERE match_id='demo' ORDER BY seq DESC LIMIT 1");
  if (!rows[0]) return;
  seq = rows[0].seq;
  state = rows[0].data.state;
  current = rows[0].data;
}

export async function startSimulator(onBall) {
  publish = onBall;
  await load();
  setInterval(async () => {
    try { if (await isLeader()) await tick(); } catch (e) { console.error('sim:', e.message); }
  }, 2500);
}
