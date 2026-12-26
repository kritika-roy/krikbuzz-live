# Krikbuzz Live
A real-time cricket match centre with AI. A simulated India vs Australia match runs continuously.

**Live demo:** https://krikbuzz-live-wt99.onrender.com

## Features
- Ball-by-ball scoreboard with commentary and a run-rate chart
- Over-by-over predictions with a live leaderboard
- Moderated, rate-limited fan chat
- Text and voice questions about the match
- Innings summaries, offline scorecard and wicket alerts

## Tech stack
React (Vite), Node.js, Express, WebSockets, PostgreSQL (Supabase), Redis, Groq, Render

## Test logins
| Role | Email | Password |
|---|---|---|
| Fan | fan@krikbuzz.com | KrikFan2026 |
| Admin | admin@krikbuzz.com | KrikAdmin2026 |

## Setup
Copy `server/.env.example` to `server/.env`, fill it in, then run `npm run build && npm start`.

## Testing
- `npm test`: scoring and Q&A logic
- `node test/smoke.mjs`: API and WebSocket checks on the live site
- `node test/scale.mjs`: delivery across two instances

See [ARCHITECTURE.md](ARCHITECTURE.md) for the diagram, data model and trade-offs.

## Feature status
| Feature | Status |
|---|---|
| Auth and roles, live feed, replay | Done |
| Predictions, leaderboard, moderated chat | Done |
| Match Q&A (text and voice) | Done |
| Ball commentary | Partial: every ball has a line; AI rewrites only while viewers are connected and quota remains |
| Redis scale-out, innings summary | Done |
| Offline PWA, wicket alerts | Done |

## AI usage log
Claude was used as a coding assistant for design discussion, code generation, debugging and test scripts. I chose the stack, integrated and deployed each feature, and verified it on the live site.
