import { Server as SocketIOServer } from 'socket.io';

let ioInstance: SocketIOServer | null = null;

export function setSocketIO(io: SocketIOServer) {
  ioInstance = io;
}

export function getSocketIO(): SocketIOServer | null {
  return ioInstance;
}

export function emitContestStandings(contestId: string, standings: unknown) {
  if (ioInstance) {
    ioInstance.to(`contest:${contestId}`).emit('contest:standings', {
      contestId,
      standings,
      updatedAt: new Date().toISOString(),
    });
  }
}
