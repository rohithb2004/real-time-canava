// client/websocket.js
export function connect(room, name) {
  const socket = io({ query: { room } });
  return { socket };
}