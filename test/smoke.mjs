const BASE = process.env.BASE || 'https://krikbuzz-live-wt99.onrender.com';
const WS = BASE.replace('http', 'ws') + '/ws?matchId=demo';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const check = (name, ok, info = '') => { console.log(ok ? 'PASS' : 'FAIL', name, info); if (!ok) process.exitCode = 1; };

async function call(path, body, token) {
  const res = await fetch(BASE + '/api' + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const match = '/matches/demo';

check('health', (await call('/health')).data.status === 'ok');
const email = `smoke${Date.now()}@test.com`;
const signup = await call('/auth/signup', { email, password: 'secret123', name: 'Smoke' });
check('signup', !!signup.data.token, signup.status);
const login = await call('/auth/login', { email, password: 'secret123' });
const token = login.data.token;
check('login', !!token);
check('fan cannot simulate', (await call(`${match}/simulate`, {}, token)).status === 403);

const last = (await call('/matches')).data.matches[0].lastSeq;
const balls = (await call(`${match}/balls?since=${last - 10}`)).data.balls;
check('balls since seq', balls.length >= 10 && balls.every((b, i) => b.seq === last - 9 + i));

const replay = [];
const ws = new WebSocket(`${WS}&since=${last - 10}`);
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === 'ball') replay.push(m.seq); };
await sleep(6000);
ws.close();
check('reconnect replay in order', replay.length > 10 && replay.every((s, i) => s === last - 9 + i), `${replay.length} balls`);

const seen = new Map();
const clients = Array.from({ length: 50 }, () => new WebSocket(WS));
clients.forEach((c) => { c.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.type === 'ball') seen.set(m.seq, [...(seen.get(m.seq) ?? []), Date.now()]);
}; });
await sleep(10000);
clients.forEach((c) => c.close());
const full = [...seen.values()].slice(1, -1);
const spread = Math.max(...full.map((t) => Math.max(...t) - Math.min(...t)));
check('50 clients get every ball', full.length > 0 && full.every((t) => t.length === 50), `spread ${spread} ms`);
check('spread under 1 s', full.length > 0 && spread < 1000);

let open, first;
for (let i = 0; i < 3; i++) {
  const seq = (await call('/matches')).data.matches[0].lastSeq;
  const b = (await call(`${match}/balls?since=${seq - 1}`)).data.balls.at(-1);
  open = b.inningsOver || b.over >= 20 ? { innings: 3 - b.innings, over: 1 } : { innings: b.innings, over: b.over + 1 };
  first = await call(`${match}/predictions`, { ...open, bucket: '6-10' }, token);
  if (first.status === 201) break;
  await sleep(1000);
}
check('prediction saved', first.status === 201, first.data.error ?? '');
check('no double prediction', (await call(`${match}/predictions`, { ...open, bucket: '0-5' }, token)).status === 409);
check('leaderboard', (await call(`${match}/leaderboard`)).status === 200);

check('abuse blocked (422)', (await call(`${match}/chat`, { text: 'you idiot' }, token)).status === 422);
check('chat sends', (await call(`${match}/chat`, { text: 'Great over!' }, token)).status === 201);
const codes = [];
for (let i = 0; i < 5; i++) codes.push((await call(`${match}/chat`, { text: `Come on ${i}` }, token)).status);
check('rate limit (429)', codes.includes(429), codes.join(','));

for (const question of ['Who is the top scorer?', 'Who will win?']) {
  const r = await call(`${match}/ask`, { question }, token);
  check(`ask: ${question}`, !!r.data.answer, r.data.answer);
}
process.exit();
