import { makeCanvas } from './canvas.js';
import { connect } from './websocket.js';

const canvasEl = document.getElementById('canvas');
const toolSelect = document.getElementById('toolSelect');
const colorPicker = document.getElementById('colorPicker');
const widthRange = document.getElementById('widthRange');
const undoBtn = document.getElementById('undoBtn');
const redoBtn = document.getElementById('redoBtn');
const usersDiv = document.getElementById('users');

const room = (new URLSearchParams(window.location.search)).get('room') || 'default';
const name = prompt('Your name') || `User-${Math.random().toString(36).slice(2,6)}`;

const { socket } = connect(room, name);
const c = makeCanvas(canvasEl);
c.resize();
window.addEventListener('resize', c.resize);

let localUser = null;
let drawing = false;
let points = [];
let tempId = null;
let mouse = { x:0, y:0 };
let visibleOps = [];
const cursors = {};

// init from server
socket.on('init', (payload) => {
  localUser = payload.user;
  visibleOps = payload.visible || [];
  c.redrawAll(visibleOps);
  renderUsers([]);
});

socket.on('users', (list) => renderUsers(list));

socket.on('pointerStream', (partial) => {
  c.drawStroke(partial);
});

socket.on('strokeCommitted', ({ stroke }) => {
  visibleOps.push(stroke);
  c.redrawAll(visibleOps);
});

socket.on('historyUpdate', ({ visible }) => {
  visibleOps = visible;
  c.redrawAll(visibleOps);
});

socket.on('cursor', (cmsg) => {
  cursors[cmsg.sender.socketId] = { x: cmsg.x, y: cmsg.y, name: cmsg.sender.name, color: cmsg.sender.color, t: Date.now() };
  renderCursors();
});

function renderUsers(list) {
  usersDiv.innerHTML = '';
  list.forEach(u=>{
    const el = document.createElement('div'); el.style.display='flex'; el.style.alignItems='center'; el.style.gap='6px';
    const dot = document.createElement('div'); dot.className='userDot'; dot.style.background=u.color; el.appendChild(dot);
    const nm = document.createElement('div'); nm.textContent = u.name; el.appendChild(nm);
    usersDiv.appendChild(el);
  });
}

function renderCursors() {
  c.redrawAll(visibleOps);
  const ctx = canvasEl.getContext('2d');
  Object.values(cursors).forEach(cc => {
    if (Date.now() - cc.t > 4000) return;
    ctx.save();
    ctx.beginPath(); ctx.arc(cc.x, cc.y, 6, 0, Math.PI*2); ctx.fillStyle = cc.color || '#000'; ctx.fill();
    ctx.fillStyle = '#111'; ctx.font = '12px sans-serif'; ctx.fillText(cc.name || '', cc.x+8, cc.y+4);
    ctx.restore();
  });
}

function getPos(e) {
  const rect = canvasEl.getBoundingClientRect();
  const x = (e.clientX !== undefined ? e.clientX : e.touches[0].clientX) - rect.left;
  const y = (e.clientY !== undefined ? e.clientY : e.touches[0].clientY) - rect.top;
  return { x, y };
}

function start(e) {
  e.preventDefault();
  drawing = true;
  points = [];
  tempId = Math.random().toString(36).slice(2,9);
  const p = getPos(e);
  points.push(p);
  mouse = p;
  emitPointer();
}
function move(e) {
  if (!drawing) return;
  const p = getPos(e);
  points.push(p);
  mouse = p;
  c.drawStroke({ type: toolSelect.value === 'eraser' ? 'eraser' : 'brush', color: colorPicker.value, width: parseInt(widthRange.value,10), points });
  emitPointer();
}
function end(e) {
  if (!drawing) return;
  drawing = false;
  const stroke = {
    id: tempId, userId: localUser?.userId, userName: localUser?.name, color: colorPicker.value, width: parseInt(widthRange.value,10),
    type: toolSelect.value === 'eraser' ? 'eraser' : 'brush', points, time: Date.now()
  };
  socket.emit('commitStroke', stroke);
  points = [];
}

let pointerThrottleTimer = null;
function emitPointer() {
  if (!localUser) return;
  if (pointerThrottleTimer) return;
  pointerThrottleTimer = setTimeout(()=> pointerThrottleTimer = null, 30);
  socket.emit('pointerStream', { tempId, userId: localUser?.userId, color: colorPicker.value, width: parseInt(widthRange.value,10), type: toolSelect.value === 'eraser' ? 'eraser' : 'brush', points });
  socket.emit('cursor', { x: mouse.x, y: mouse.y });
}

canvasEl.addEventListener('pointerdown', start);
canvasEl.addEventListener('pointermove', move);
window.addEventListener('pointerup', end);

undoBtn.addEventListener('click', ()=> socket.emit('undo'));
redoBtn.addEventListener('click', ()=> socket.emit('redo'));

// periodic cursor heartbeat
setInterval(()=>{ if (localUser) socket.emit('cursor', { x: mouse.x, y: mouse.y }); }, 300);
