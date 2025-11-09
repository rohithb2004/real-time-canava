# ARCHITECTURE.md

## Data Flow Diagram (textual)
1. User interacts with canvas (pointer events) -> client collects points for current stroke (local preview).
2. Client streams `pointerStream` messages to server for low-latency preview broadcast to peers.
3. On stroke end, client sends `commitStroke` to server containing full stroke data.
4. Server appends stroke to room history (server authoritative) and broadcasts `strokeCommitted` to all clients in room.
5. Clients receive `strokeCommitted` and append to their local visible ops and redraw canvas from the provided visible ops.

## WebSocket Protocol (messages)
- Client -> Server:
  - `pointerStream`: { tempId, userId, color, width, type, points }
  - `commitStroke`: { id, userId, userName, color, width, type, points, time }
  - `undo`, `redo`
  - `cursor`: { x, y }
- Server -> Client:
  - `init`: { visible, historyLength, user }
  - `users`: [ { userId, name, color } ]
  - `pointerStream`: partial stroke preview from other users
  - `strokeCommitted`: { stroke, historyLength }
  - `historyUpdate`: { visible }
  - `cursor`: { x, y, sender }

## Undo/Redo Strategy
- Server maintains per-room `history` array and `historyIndex` (visible count).
- `commitStroke` pushes a stroke and sets `historyIndex = history.length`.
- `undo` decrements `historyIndex` (if > 0). `redo` increments (if < history.length).
- After undo/redo, server emits `historyUpdate` with `visible = history.slice(0, historyIndex)` and clients redraw canvas from `visible` list.
- This authoritative model ensures consistent canvas across users; tradeoff is redraw cost for long histories.

## Performance Decisions
- Pointer streaming throttled client-side to ~30ms.
- Batching points and sending arrays per stream event to reduce overhead.
- Server-side in-memory history for simplicity; production should snapshot and persist to DB.
- Eraser implemented via `destination-out`; layering alternatives may be needed for advanced blending.

## Conflict Resolution
- Server serializes committed strokes in arrival order. Undo removes the most recent visible stroke across all users.
- Per-user undo would require tagging and reversing operations and is out-of-scope for this submission.
