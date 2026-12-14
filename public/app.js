'use strict';

(() => {
  const socket = io();
  const $ = id => document.getElementById(id);
  const createBtn = $('createBtn');
  const joinBtn = $('joinBtn');
  const roomCode = $('roomCode');
  const notice = $('notice');
  const sharePanel = $('sharePanel');
  const shareCode = $('shareCode');
  const copyBtn = $('copyBtn');
  const leaveBtn = $('leaveBtn');
  const messages = $('messages');
  const emptyState = $('emptyState');
  const chatTitle = $('chatTitle');
  const chatSubtitle = $('chatSubtitle');
  const messageForm = $('messageForm');
  const messageInput = $('messageInput');
  const sendBtn = $('sendBtn');
  const toast = $('toast');
  let joined = false;
  let activeCode = '';
  let toastTimer;

  function setNotice(message, kind = '') {
    notice.textContent = message;
    notice.className = `notice ${kind}`.trim();
  }
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1900);
  }
  function setJoined(code) {
    joined = true;
    activeCode = code;
    messageInput.disabled = false;
    sendBtn.disabled = false;
    messageInput.placeholder = 'Write a message…';
    leaveBtn.hidden = false;
    chatTitle.textContent = `Room ${code}`;
    chatSubtitle.textContent = 'Connected · private room';
    sharePanel.hidden = false;
    shareCode.textContent = code;
    setNotice('You are in! Share the code with your friend.', 'success');
    emptyState.hidden = true;
    messageInput.focus();
  }
  function addMessage(item) {
    emptyState.hidden = true;
    const wrap = document.createElement('article');
    const mine = item.sender === socket.id;
    wrap.className = `message${mine ? ' mine' : ''}`;
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.textContent = item.text;
    const meta = document.createElement('div');
    meta.className = 'message-meta';
    meta.textContent = `${mine ? 'You' : 'Friend'} · ${new Date(item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    wrap.append(bubble, meta);
    messages.appendChild(wrap);
    messages.scrollTop = messages.scrollHeight;
  }
  function roomError(result) {
    if (!result || !result.ok) setNotice(result?.error || 'Something went wrong. Please try again.', 'error');
    return Boolean(result && result.ok);
  }

  createBtn.addEventListener('click', () => {
    createBtn.disabled = true;
    socket.emit('create-room', result => {
      createBtn.disabled = false;
      if (roomError(result)) setJoined(result.code);
    });
  });
  joinBtn.addEventListener('click', () => {
    const code = roomCode.value.trim().toUpperCase();
    if (!code) return setNotice('Enter your friend’s room code first.', 'error');
    joinBtn.disabled = true;
    socket.emit('join-room', code, result => {
      joinBtn.disabled = false;
      if (roomError(result)) setJoined(result.code);
    });
  });
  roomCode.addEventListener('input', () => {
    roomCode.value = roomCode.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  });
  roomCode.addEventListener('keydown', event => {
    if (event.key === 'Enter') joinBtn.click();
  });
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      showToast('Room code copied!');
    } catch {
      roomCode.value = activeCode;
      roomCode.focus();
      roomCode.select();
      showToast('Select and copy the code.');
    }
  });
  messageForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!joined) return;
    const text = messageInput.value.trim();
    if (!text) return;
    sendBtn.disabled = true;
    socket.emit('send-message', text, result => {
      sendBtn.disabled = !joined;
      if (result?.ok) messageInput.value = '';
      else setNotice(result?.error || 'Message could not be sent.', 'error');
      messageInput.focus();
    });
  });
  leaveBtn.addEventListener('click', () => {
    socket.emit('leave-room');
    joined = false;
    activeCode = '';
    messageInput.disabled = true;
    sendBtn.disabled = true;
    messageInput.value = '';
    messageInput.placeholder = 'Join a room to start typing…';
    leaveBtn.hidden = true;
    sharePanel.hidden = true;
    chatTitle.textContent = 'Your conversation';
    chatSubtitle.textContent = 'No room selected';
    messages.querySelectorAll('.message').forEach(node => node.remove());
    emptyState.hidden = false;
    setNotice('You left the room. Create or join another one.');
  });
  socket.on('new-message', addMessage);
  socket.on('room-status', status => {
    if (!joined) return;
    chatSubtitle.textContent = status.count === 2 ? '2 people · connected' : '1 person · waiting for friend';
    setNotice(status.message, status.count === 2 ? 'success' : '');
  });
  socket.on('connect', () => {
    if (joined) {
      joined = false;
      activeCode = '';
      messageInput.disabled = true;
      sendBtn.disabled = true;
      leaveBtn.hidden = true;
      sharePanel.hidden = true;
      chatTitle.textContent = 'Connection restored';
      chatSubtitle.textContent = 'Please rejoin your room';
      setNotice('Your connection changed. Please join the room again.', 'error');
    }
  });
  socket.on('connect_error', () => setNotice('Could not connect to the chat server. Refresh and try again.', 'error'));
})();
