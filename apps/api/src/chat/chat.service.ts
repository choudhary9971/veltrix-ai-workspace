import { Injectable } from '@nestjs/common';

export type RealtimeUser = {
  id: string;
  workspaceId: string;
  name: string;
  email?: string;
  socketId: string;
  connectedAt: string;
};

@Injectable()
export class ChatService {
  private readonly usersBySocket = new Map<string, RealtimeUser>();

  trackConnection(user: RealtimeUser) {
    this.usersBySocket.set(user.socketId, user);

    return user;
  }

  removeConnection(socketId: string) {
    const user = this.usersBySocket.get(socketId);

    this.usersBySocket.delete(socketId);

    return user;
  }

  getUserBySocket(socketId: string) {
    return this.usersBySocket.get(socketId);
  }

  getOnlineUsers(workspaceId: string) {
    const usersById = new Map<string, RealtimeUser>();

    for (const user of this.usersBySocket.values()) {
      if (user.workspaceId !== workspaceId) {
        continue;
      }

      usersById.set(user.id, user);
    }

    return Array.from(usersById.values());
  }

  getSocketsForUser(userId: string) {
    return Array.from(this.usersBySocket.values()).filter(
      (user) => user.id === userId,
    );
  }
}
