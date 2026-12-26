# Architecture

```mermaid
flowchart LR
  C[React client] -- REST and WebSocket --> A[Express instance 1]
  C -.-> B[Express instance 2]
  A <--> R[(Redis pub/sub)]
  B <--> R
  A --> P[(PostgreSQL)]
  B --> P
  A --> L[Groq]
  B --> L
```

## Ball flow
The instance holding the Redis lock generates a ball, stores it with the next sequence number and publishes it. Every instance forwards it to its clients. Commentary, scoring, summaries and alerts run without blocking the feed.

## Reconnection
The client sends `since=<seq>`. Live balls are queued while missed ones are read from the database, then sent in order.

## Data model
| Table | Key columns |
|---|---|
| users | id, email (unique), name, password_hash, role |
| balls | match_id + seq (primary key), innings, over_no, ball_no, data, commentary |
| predictions | user_id, game, innings, over_no, bucket, points; one per user per over |
| chat_messages | id, match_id, user_id, text, created_at |
| summaries | match_id + game + innings, data |
| push_subs | endpoint, data |

## Trade-offs
- **One service for API, WebSocket and client:** simple and free, but they scale together.
- **Native WebSockets:** small and explicit, but reconnection is handled by hand.
- **Redis lock for the simulator:** automatic failover with a gap of a few seconds.
- **Numbers computed in code for Q&A:** no invented figures, but a limited set of questions.
- **Batched commentary:** respects the free model quota, but AI lines arrive late or not at all.
- **About 10,000 balls retained:** fits free storage, but old history is deleted.

## What breaks first at 100,000 fans
WebSocket fan-out on a single process. Next steps are more instances behind a load balancer, a cached leaderboard and queued background jobs.
