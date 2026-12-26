import { createClient } from 'redis';
import { randomUUID } from 'node:crypto';

const id = randomUUID();
let redis = null;

// Without REDIS_URL everything stays in this one process
export async function startBus(deliver) {
  if (!process.env.REDIS_URL) return deliver;
  redis = createClient({ url: process.env.REDIS_URL });
  const sub = redis.duplicate();
  for (const client of [redis, sub]) client.on('error', (e) => console.error('redis:', e.message));
  await Promise.all([redis.connect(), sub.connect()]);
  await sub.subscribe('match', (text) => deliver(JSON.parse(text)));
  return (msg) => redis.publish('match', JSON.stringify(msg)).catch((e) => console.error('redis:', e.message));
}

// Only the lock holder runs the simulator; another takes over if it stops
export async function isLeader() {
  if (!redis) return true;
  if (await redis.set('sim:leader', id, { NX: true, PX: 7000 })) return true;
  if ((await redis.get('sim:leader')) !== id) return false;
  await redis.pExpire('sim:leader', 7000);
  return true;
}

// Shared chat limit; returns null without Redis
export async function countMessage(userId) {
  if (!redis) return null;
  const key = `chat:${userId}`;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, 10);
  return count;
}
