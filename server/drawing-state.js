// server/drawing-state.js
// Manage per-room drawing history with global undo/redo
const states = {}; // room -> { history: [], historyIndex: number }

function ensure(room) {
  if (!states[room]) states[room] = { history: [], historyIndex: 0 };
  return states[room];
}

function commitStroke(room, stroke) {
  const s = ensure(room);
  if (s.historyIndex < s.history.length) s.history.splice(s.historyIndex);
  s.history.push(stroke);
  s.historyIndex = s.history.length;
}

function undo(room) {
  const s = ensure(room);
  if (s.historyIndex === 0) return;
  s.historyIndex -= 1;
}

function redo(room) {
  const s = ensure(room);
  if (s.historyIndex >= s.history.length) return;
  s.historyIndex += 1;
}

function getState(room) {
  const s = ensure(room);
  return { visible: s.history.slice(0, s.historyIndex), historyLength: s.history.length };
}

module.exports = { commitStroke, undo, redo, getState };