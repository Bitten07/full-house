// Conexão em tempo real com a mesa (Socket.IO).
// Autentica com o mesmo JWT da API (socket.handshake.auth.token no servidor).
// Os eventos da mesa ficam em services/sync.js.
import { io } from 'socket.io-client';
import { ref } from 'vue';
import { API_URL, getToken } from './api';

export const connection = ref('offline'); // 'offline' | 'connecting' | 'online'

let socket = null;

export function connect(extraAuth = {}) {
  if (socket) return socket;
  connection.value = 'connecting';
  socket = io(API_URL, {
    // Função: a cada reconexão o token é lido de novo.
    auth: (cb) => cb({ token: getToken(), ...extraAuth }),
    transports: ['websocket', 'polling'],
  });
  socket.on('connect', () => { connection.value = 'online'; });
  socket.on('disconnect', () => { connection.value = 'offline'; });
  socket.on('connect_error', () => { connection.value = 'offline'; });
  socket.io.on('reconnect_attempt', () => { connection.value = 'connecting'; });
  return socket;
}

export function disconnect() {
  socket?.disconnect();
  socket = null;
  connection.value = 'offline';
}

export function emit(event, payload) {
  if (socket?.connected) socket.emit(event, payload);
}

export function on(event, handler) {
  connect().on(event, handler);
  return () => socket?.off(event, handler);
}
