const A = 'https://krikbuzz-live-wt99.onrender.com';
const B = 'https://krikbuzz-live-2-dbx8.onrender.com';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const check = (name, ok, info = '') => { console.log(ok ? 'PASS' : 'FAIL', name, info); if (!ok) process.exitCode = 1; };
const post = async (url, body, token) => (await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
  body: JSON.stringify(body),
})).json();

await Promise.all([A, B].map((url) => fetch(url + '/api/health')));

const got = [A, B].map(() => ({ balls: new Set(), chats: [] }));
const sockets = [A, B].map((url, i) => {
  const ws = new WebSocket(url.replace('https', 'wss') + '/ws?matchId=demo');
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type === 'ball') got[i].balls.add(m.seq);
    if (m.type === 'chat') got[i].chats.push(m.text);
  };
  return ws;
});
await sleep(3000);

const { token } = await post(`${A}/api/auth/signup`, { email: `scale${Date.now()}@test.com`, password: 'secret123', name: 'Scale' });
const text = `Cross instance ${Date.now() % 10000}`;
await post(`${A}/api/matches/demo/chat`, { text }, token);
await sleep(12000);

const shared = [...got[0].balls].filter((s) => got[1].balls.has(s));
check('both instances get the same balls', shared.length >= 3, `${shared.length} shared, ${got[0].balls.size}/${got[1].balls.size}`);
check('chat crosses instances', got[1].chats.includes(text));
sockets.forEach((ws) => ws.close());
process.exit();
