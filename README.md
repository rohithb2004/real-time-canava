# Collaborative Canvas — Submission-ready

## Setup (should work with `npm install && npm start`)

1. Extract or clone repository.
2. From project root run:
   ```bash
   npm install
   npm start
   ```
3. Open browser at `http://localhost:3000/` or `http://localhost:3000/?room=room1`.
   - Open multiple tabs or browsers with the same `room` query param to test multi-user behavior.

## Files included
- `client/` — frontend files (index.html, style.css, canvas.js, websocket logic)
- `server/` — server code (server.js, rooms.js, drawing-state.js)
- `package.json` — scripts and deps
- `README.md`, `ARCHITECTURE.md`

## How to test with multiple users
- Open `http://localhost:3000/?room=testroom` in two browser windows/tabs. Enter different names when prompted.
- Draw in one tab — strokes should appear in the other in real time. Try undo/redo (global).

## Known limitations / bugs
- History stored in memory — server restart clears canvas.
- Redraws are full redraws (not optimized snapshots) — may lag with many strokes.
- No auth — users are identified by a prompt name only.
- Cursor preview uses a simple overlay approach and may occasionally overdraw previews.
- No persistence or rate-limiting — not production-ready.

## Time spent
Estimated: ~4 hours building prototype and preparing documentation.

## Notes
- This submission focuses on clarity, separation of concerns, and a correct global-undo model using a server-controlled history index.
