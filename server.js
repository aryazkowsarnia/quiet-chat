'use strict';

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 10_000 });
const PORT = Number(process.env.PORT) || 3000;
const rooms = new Map();
const MAX_ROOM_SIZE = 2;
const MAX_MESSAGE_LENGTH = 1000;

app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.json({ ok: true }));

function cleanCode(value) {
  return typeof value === 'string' ? value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) : '';
}
function makeCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = Array.from(crypto.randomBytes(6), b => alphabet[b % alphabet.length]).join('');
  } while (rooms.has(code));
  return code;
}

io.on('connection', socket => {
  let currentRoom = null;
  let lastMessageAt = 0;

  socket.on('create-room', ack => {
    if (currentRoom) return ack?.({ ok: false, error: 'Leave your current room first.' });
    const code = makeCode();
    rooms.set(code, new Set());
    joinRoom(code, ack);
  });

  socket.on('join-room', (rawCode, ack) => {
    if (currentRoom) return ack?.({ ok: false, error: 'Leave your current room first.' });
    const code = cleanCode(rawCode);
    if (!code) return ack?.({ ok: false, error: 'Enter a room code.' });
    if (!rooms.has(code)) return ack?.({ ok: false, error: 'Room not found. Check the code and try again.' });
    if (rooms.get(code).size >= MAX_ROOM_SIZE) return ack?.({ ok: false, error: 'This room already has two people.' });
    joinRoom(code, ack);
  });

  function joinRoom(code, ack) {
    const members = rooms.get(code);
    if (!members || members.size >= MAX_ROOM_SIZE) return ack?.({ ok: false, error: 'This room is full.' });
    members.add(socket.id);
    currentRoom = code;
    socket.join(code);
    ack?.({ ok: true, code, count: members.size });
    io.to(code).emit('room-status', { count: members.size, message: members.size === 2 ? 'Your friend joined. You can chat now!' : 'Room created. Waiting for your friend…' });
  }

  socket.on('send-message', (rawText, ack) => {
    if (!currentRoom) return ack?.({ ok: false, error: 'Join a room before sending messages.' });
    const text = typeof rawText === 'string' ? rawText.trim() : '';
    if (!text) return ack?.({ ok: false, error: 'Write a message first.' });
    if (text.length > MAX_MESSAGE_LENGTH) return ack?.({ ok: false, error: `Messages can be up to ${MAX_MESSAGE_LENGTH} characters.` });
    const now = Date.now();
    if (now - lastMessageAt < 350) return ack?.({ ok: false, error: 'Please slow down a little.' });
    lastMessageAt = now;
    io.to(currentRoom).emit('new-message', { id: crypto.randomUUID(), text, sender: socket.id, time: now });
    ack?.({ ok: true });
  });

  socket.on('leave-room', () => leaveRoom());
  socket.on('disconnect', () => leaveRoom());

  function leaveRoom() {
    if (!currentRoom) return;
    const code = currentRoom;
    currentRoom = null;
    socket.leave(code);
    const members = rooms.get(code);
    if (members) {
      members.delete(socket.id);
      if (members.size === 0) rooms.delete(code);
      else io.to(code).emit('room-status', { count: members.size, message: 'Your friend left the room.' });
    }
  }
});

server.listen(PORT, () => console.log(`Quiet Chat is running on http://localhost:${PORT}`));
