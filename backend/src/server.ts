import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app';
import { env } from './config/env';
import { setSocketIO } from './socket';

const app = createApp();
const server = http.createServer(app);

export const io = new SocketIOServer(server, {
  cors: {
    origin: env.FRONTEND_URL.split(',').map((s) => s.trim()),
    credentials: true,
  },
});

setSocketIO(io);

io.on('connection', (socket) => {
  socket.on('contest:join', (contestId: string) => {
    if (typeof contestId === 'string' && contestId.length > 0) {
      socket.join(`contest:${contestId}`);
    }
  });

  socket.on('contest:leave', (contestId: string) => {
    if (typeof contestId === 'string' && contestId.length > 0) {
      socket.leave(`contest:${contestId}`);
    }
  });
});

server.listen(env.PORT, () => {
  console.log(`CPVERSE API & Socket.io server listening on http://localhost:${env.PORT}`);
});
