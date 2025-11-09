// server/server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const rooms = require('./rooms');
const drawingState = require('./drawing-state');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve client static files
app.use(express.static(path.join(__dirname, '..', 'client')));

// Basic room handling via query param ?room=ROOM_NAME
io.on('connection', socket => {
  const { room = 'default' } = socket.handshake.query || {};
  const userId = uuidv4();
  const user = { socketId: socket.id, userId, name: socket.handshake.headers['x-user-name'] || `User-${userId.slice(0,6)}`, color: `hsl(${Math.floor(Math.random()*360)},75%,50%)` };
  rooms.addUserToRoom(room, socket, user);

  // send initial state for the room
  const state = drawingState.getState(room);
  socket.emit('init', { visible: state.visible, historyLength: state.historyLength, user });

  // Broadcast user list for room
  io.to(room).emit('users', rooms.getUsersInRoom(room));

  // Relay pointer stream (low-latency preview)
  socket.on('pointerStream', (partial) => {
    // Attach sender info for cursors
    socket.to(room).emit('pointerStream', { ...partial, sender: user });
  });

  socket.on('commitStroke', (stroke) => {
    // Commit stroke into room's drawing state
    drawingState.commitStroke(room, stroke);
    // Broadcast to room
    io.to(room).emit('strokeCommitted', { stroke, historyLength: drawingState.getState(room).historyLength });
  });

  socket.on('undo', () => {
    drawingState.undo(room);
    io.to(room).emit('historyUpdate', { visible: drawingState.getState(room).visible });
  });

  socket.on('redo', () => {
    drawingState.redo(room);
    io.to(room).emit('historyUpdate', { visible: drawingState.getState(room).visible });
  });

  socket.on('cursor', (c) => {
    socket.to(room).emit('cursor', { ...c, sender: user });
  });

  socket.on('disconnect', () => {
    rooms.removeUserFromRoom(room, socket.id);
    io.to(room).emit('users', rooms.getUsersInRoom(room));
  });

});

const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=> console.log('Server listening on', PORT));