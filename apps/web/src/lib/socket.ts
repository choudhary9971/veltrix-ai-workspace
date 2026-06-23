import { io, type Socket } from "socket.io-client";

export type RealtimeUser = {
  id: string;
  name: string;
  email?: string;
  socketId?: string;
  connectedAt?: string;
};

export type ChatMessage = {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  isRead: boolean;
  createdAt: string;
  updatedAt?: string;
  sender: {
    id: string;
    name?: string | null;
    email: string;
    avatar?: string | null;
  };
  receiver: {
    id: string;
    name?: string | null;
    email: string;
    avatar?: string | null;
  };
};

export type RealtimeNotification = {
  id: string;
  title: string;
  description: string;
  type:
    | "Task"
    | "Message"
    | "Mention"
    | "System";
  workspaceId?: string;
  recipientId?: string;
  createdAt: string;
  read: boolean;
};

type TypingPayload = {
  receiverId: string;
  userId: string;
  name: string;
};

type ServerToClientEvents = {
  "receive-message": (
    message: ChatMessage,
  ) => void;
  notification: (
    notification: RealtimeNotification,
  ) => void;
  "online-users": (
    users: RealtimeUser[],
  ) => void;
  "typing-start": (
    payload: TypingPayload,
  ) => void;
  "typing-stop": (
    payload: TypingPayload,
  ) => void;
  "unread-notification-count": (
    payload: { count: number },
  ) => void;
  "message-unread-counts": (
    payload: { counts: Record<string, number> },
  ) => void;
};

type ClientToServerEvents = {
  join: () => void;
  "send-message": (payload: {
    content: string;
    receiverId: string;
  }) => void;
  "typing-start": (payload: {
    receiverId: string;
  }) => void;
  "typing-stop": (payload: {
    receiverId: string;
  }) => void;
  "send-notification": (payload: {
    title: string;
    description: string;
    type: RealtimeNotification["type"];
    recipientId?: string;
  }) => void;
  "mark-notifications-read": () => void;
  "mark-read": (payload: {
    userId: string;
  }) => void;
};

export type VeltrixSocket = Socket<
  ServerToClientEvents,
  ClientToServerEvents
>;

let socket: VeltrixSocket | null = null;

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:3001";

export function getSocket(token?: string) {
  if (typeof window === "undefined") {
    return null;
  }

  const authToken =
    token ?? localStorage.getItem("token") ?? undefined;

  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 4000,
      auth: {
        token: authToken,
      },
    });
  } else if (authToken) {
    const currentAuth = socket.auth as
      | { token?: string }
      | undefined;
    const tokenChanged =
      currentAuth?.token !== authToken;

    socket.auth = {
      token: authToken,
    };

    if (socket.connected && tokenChanged) {
      socket.disconnect();
      socket.connect();
    } else if (!socket.connected) {
      socket.connect();
    }
  }

  return socket;
}

export function disconnectSocket() {
  if (!socket) {
    return;
  }

  socket.disconnect();
  socket = null;
}
