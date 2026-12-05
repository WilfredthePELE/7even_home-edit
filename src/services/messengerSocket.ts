export type MessengerSocketEvent =
  | {
      type: 'message:created';
      conversationId: string;
      bookingId?: string;
      message: {
        id: string;
        conversation_id: string;
        sender_id: string;
        content: string;
        read?: boolean;
        created_at: string;
      };
    }
  | {
      type: 'messages:read';
      conversationId: string;
      readerId: string;
    }
  | {
      type: 'conversation:cleared';
      bookingId: string;
      conversationId: string;
    }
  | { type: 'auth:ok'; userId: string }
  | { type: 'auth:error'; error: string };

type EventHandler = (event: MessengerSocketEvent) => void;

const listeners = new Set<EventHandler>();
let socket: WebSocket | null = null;
let reconnectTimer: number | null = null;
let pingTimer: number | null = null;
let reconnectAttempt = 0;
let startedAuthBridge = false;

function getSocketUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/messages`;
}

function clearTimers() {
  if (reconnectTimer !== null) {
    window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (pingTimer !== null) {
    window.clearInterval(pingTimer);
    pingTimer = null;
  }
}

function closeSocket() {
  clearTimers();
  if (socket) {
    try {
      socket.onclose = null;
      socket.onerror = null;
      socket.onmessage = null;
      socket.onopen = null;
      socket.close();
    } catch {
      /* ignore close failure */
    }
    socket = null;
  }
}

function scheduleReconnect() {
  if (reconnectTimer !== null || listeners.size === 0) return;
  const token = localStorage.getItem('7even_token');
  if (!token) return;
  const delay = Math.min(15000, 1000 * Math.pow(1.6, reconnectAttempt));
  reconnectAttempt += 1;
  reconnectTimer = window.setTimeout(() => {
    reconnectTimer = null;
    ensureConnected();
  }, delay);
}

function ensureConnected() {
  if (typeof window === 'undefined' || listeners.size === 0) return;
  const token = localStorage.getItem('7even_token');
  if (!token) {
    closeSocket();
    return;
  }
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return;
  }

  try {
    const ws = new WebSocket(getSocketUrl());
    socket = ws;

    ws.onopen = () => {
      reconnectAttempt = 0;
      try {
        ws.send(JSON.stringify({ type: 'auth', token }));
      } catch {
        /* ignore */
      }
      if (pingTimer !== null) window.clearInterval(pingTimer);
      pingTimer = window.setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(JSON.stringify({ type: 'ping' }));
          } catch {
            /* ignore */
          }
        }
      }, 25000);
    };

    ws.onmessage = (evt) => {
      let parsed: MessengerSocketEvent | null = null;
      try {
        parsed = JSON.parse(String(evt.data));
      } catch {
        return;
      }
      if (!parsed || typeof parsed !== 'object') return;
      for (const fn of listeners) {
        try {
          fn(parsed);
        } catch {
          /* isolate listener errors */
        }
      }
      if (parsed.type === 'message:created' || parsed.type === 'messages:read' || parsed.type === 'conversation:cleared') {
        window.dispatchEvent(new CustomEvent('7even-messenger-event', { detail: parsed }));
      }
    };

    ws.onerror = () => {
      /* handled on close */
    };

    ws.onclose = () => {
      if (socket === ws) socket = null;
      clearTimers();
      scheduleReconnect();
    };
  } catch {
    scheduleReconnect();
  }
}

function ensureAuthBridge() {
  if (startedAuthBridge || typeof window === 'undefined') return;
  startedAuthBridge = true;
  window.addEventListener('7even-auth', () => {
    closeSocket();
    if (localStorage.getItem('7even_token') && listeners.size > 0) {
      reconnectAttempt = 0;
      ensureConnected();
    }
  });
}

export function subscribeMessengerSocket(handler: EventHandler): () => void {
  ensureAuthBridge();
  listeners.add(handler);
  ensureConnected();

  return () => {
    listeners.delete(handler);
    if (listeners.size === 0) {
      closeSocket();
    }
  };
}
