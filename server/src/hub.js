import { WebSocketServer } from 'ws';
import { getBalls } from './sim.js';

export let broadcast = () => {};

export let viewers = () => 0;

export function createHub(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });
  const send = (ws, msg) => ws.readyState === 1 && ws.send(JSON.stringify(msg));
  viewers = () => wss.clients.size;

  wss.on('connection', async (ws, req) => {
    const q = new URL(req.url, 'http://x').searchParams;
    ws.matchId = q.get('matchId');
    ws.queue = []; // hold live balls until replay is sent
    ws.on('error', () => {});
    try {
      let last = Number(q.get('since')) || 0;
      if (q.has('since')) {
        for (const msg of await getBalls(ws.matchId, last)) { send(ws, msg); last = msg.seq; }
      }
      ws.queue.filter((m) => m.seq > last).forEach((m) => send(ws, m));
      ws.queue = null;
    } catch { ws.close(1011); }
  });

  broadcast = (msg) => {
    for (const ws of wss.clients) {
      if (ws.matchId !== msg.matchId) continue;
      if (ws.queue) ws.queue.push(msg);
      else send(ws, msg);
    }
  };
  return broadcast;
}
