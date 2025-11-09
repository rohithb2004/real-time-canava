// server/rooms.js
// Simple in-memory room user management
const rooms = {}; // roomName -> { users: {} }

function addUserToRoom(room, socket, user) {
  if (!rooms[room]) rooms[room] = { users: {} };
  rooms[room].users[socket.id] = user;
  socket.join(room);
}

function removeUserFromRoom(room, socketId) {
  if (!rooms[room]) return;
  delete rooms[room].users[socketId];
  if (Object.keys(rooms[room].users).length === 0) delete rooms[room];
}

function getUsersInRoom(room) {
  if (!rooms[room]) return [];
  return Object.values(rooms[room].users).map(u => ({ userId: u.userId, name: u.name, color: u.color }));
}

module.exports = { addUserToRoom, removeUserFromRoom, getUsersInRoom };