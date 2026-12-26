# Architecture

## Components
React client → Express REST API and WebSocket hub (Render) → PostgreSQL (Supabase). Redis pub/sub links instances. Groq provides the language model.

## Ball flow
1. The instance holding the Redis lock generates a ball.
2. It is stored with the next sequence number.
3. It is published through Redis, and each instance sends it to its WebSocket clients.
4. Commentary, prediction scoring, summaries and alerts run afterwards without blocking the feed.

## Reconnection
The client sends `since=<seq>`. Live messages are queued while missed balls are read from the database, then sent in order.

## Data
Tables: users, balls, predictions, chat_messages, summaries, push_subs. The latest 10,000 or so balls are kept to stay within storage limits.

## AI guardrails
- Match Q&A figures are computed in code; the model only classifies the question.
- Commentary is checked against the ball data, with a templated fallback.
- Chat moderation combines a word list with the model.

## Scaling
At around 100,000 users, WebSocket fan-out breaks first. Next steps: more instances behind a load balancer, a single leaderboard cache and queued background jobs.
