# Krikbuzz Live
Real-time cricket match centre with AI.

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
| Area | AI contribution (Claude) | My contribution |
|---|---|---|
| Backend and frontend | Generated most of the code | Chose the stack, ran and integrated it |
| Deployment | Gave setup steps | Configured Render, Supabase, Redis and keys |
| Debugging | Diagnosed a missing database URL, duplicate sequence numbers after deploys and a package import error | Reported errors and verified fixes |
| UI | Implemented the styling | Set the design direction and checked it on devices |
| Testing | Wrote the test scripts | Ran them against the live site |
