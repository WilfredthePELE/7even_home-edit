import crypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { sbFetch, rows, rA, verify, verifiedSupabaseUser, secret } from './runtime.js';

const socketsByUser = new Map(); // userId -> Set<WebSocket>

function addUserSocket(userId, ws) {
  let set = socketsByUser.get(userId);
  if (!set) {
    set = new Set();
    socketsByUser.set(userId, set);
  }
  set.add(ws);
}

function removeUserSocket(userId, ws) {
  const set = socketsByUser.get(userId);
  if (!set) return;
  set.delete(ws);
  if (set.size === 0) socketsByUser.delete(userId);
}

export function broadcastToUsers(userIds, payload) {
  const frame = JSON.stringify(payload);
  for (const uid of new Set(userIds.filter(Boolean))) {
    const set = socketsByUser.get(uid);
    if (!set) continue;
    for (const ws of set) {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(frame);
        } catch {
          /* socket closing */
        }
      }
    }
  }
}

async function authenticateToken(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    secret();
  } catch {
    return null;
  }
  let payload = verify(token);
  if (!payload) {
    const identity = await verifiedSupabaseUser(token).catch(() => null);
    if (!identity) return null;
    let linked = await rows(`users?google_id=eq.${encodeURIComponent(identity.id)}&select=id,email,role&limit=1`).catch(() => []);
    if (!linked?.length) {
      const email = identity.email.toLowerCase();
      linked = await rows(`users?email=eq.${encodeURIComponent(email)}&select=id,email,role&limit=1`).catch(() => []);
    }
    if (!linked?.length) return null;
    payload = { userId: linked[0].id };
  }
  const users = await rows(`users?id=eq.${encodeURIComponent(payload.userId)}&select=id,email,role&limit=1`).catch(() => []);
  if (!users?.length) return null;
  return { userId: users[0].id, email: users[0].email, role: users[0].role };
}

export function attachMessagingWebSocket(httpServer) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });

  httpServer.on('upgrade', (req, socket, head) => {
    let pathname = '/';
    try {
      pathname = new URL(req.url || '/', 'http://localhost').pathname;
    } catch {
      return;
    }
    if (pathname !== '/ws/messages') return;

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);
  heartbeat.unref?.();

  httpServer.on('close', () => {
    clearInterval(heartbeat);
    wss.close();
  });
  wss.on('close', () => clearInterval(heartbeat));

  wss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.user = null;

    const authTimeout = setTimeout(() => {
      if (!ws.user && ws.readyState === WebSocket.OPEN) {
        ws.close(4001, 'Authentication timeout');
      }
    }, 10000);

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', async (raw) => {
      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'auth') {
        const user = await authenticateToken(msg.token);
        if (!user) {
          ws.send(JSON.stringify({ type: 'auth:error', error: 'Invalid session' }));
          ws.close(4003, 'Unauthorized');
          return;
        }
        clearTimeout(authTimeout);
        if (ws.user?.userId && ws.user.userId !== user.userId) {
          removeUserSocket(ws.user.userId, ws);
        }
        ws.user = user;
        addUserSocket(user.userId, ws);
        ws.send(JSON.stringify({ type: 'auth:ok', userId: user.userId }));
        return;
      }

      if (msg.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong' }));
        return;
      }

      if (!ws.user) return;
    });

    ws.on('close', () => {
      clearTimeout(authTimeout);
      if (ws.user?.userId) removeUserSocket(ws.user.userId, ws);
    });
  });

  return wss;
}

export async function resolvePropertyRepresentative(property) {
  if (property?.created_by) {
    const repRows = await rows(
      `users?id=eq.${encodeURIComponent(property.created_by)}&select=id,full_name,avatar_url&limit=1`
    ).catch(() => []);
    if (Array.isArray(repRows) && repRows[0]) return repRows[0];
  }
  const fallbackRows = await rows(
    'users?role=in.(host,admin)&select=id,full_name,avatar_url&order=created_at.asc&limit=1'
  ).catch(() => []);
  return Array.isArray(fallbackRows) && fallbackRows[0] ? fallbackRows[0] : null;
}

export function isPaidActiveBooking(booking) {
  if (!booking) return false;
  return booking.payment_status === 'paid' && ['confirmed', 'active'].includes(booking.status);
}

export function isDealEnded(booking) {
  if (!booking) return false;
  if (['completed', 'cancelled'].includes(booking.status)) return true;
  if (booking.payment_status === 'paid' && booking.check_out_date) {
    const todayIso = new Date().toISOString().slice(0, 10);
    if (String(booking.check_out_date) < todayIso) return true;
  }
  return false;
}

/**
 * Deletes all stored messages, notifications, and conversations for a completed/ended booking
 * and notifies active WebSocket clients immediately.
 */
export async function cleanupBookingConversation(bookingId) {
  if (!bookingId) return { cleared: false, conversationIds: [] };
  const convRows =
    (await rows(`conversations?booking_id=eq.${encodeURIComponent(bookingId)}&select=id,guest_id,host_id,booking_id`).catch(
      () => []
    )) || [];
  if (!convRows.length) return { cleared: false, conversationIds: [] };

  const convIds = [];
  const notifyUsers = new Set();

  for (const conv of convRows) {
    convIds.push(conv.id);
    if (conv.guest_id) notifyUsers.add(conv.guest_id);
    if (conv.host_id) notifyUsers.add(conv.host_id);

    await sbFetch(`messages?conversation_id=eq.${encodeURIComponent(conv.id)}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=minimal' },
    }).catch(() => {});

    await sbFetch(
      `notifications?reference_type=eq.conversation&reference_id=eq.${encodeURIComponent(conv.id)}`,
      {
        method: 'DELETE',
        headers: { Prefer: 'return=minimal' },
      }
    ).catch(() => {});

    await sbFetch(`conversations?id=eq.${encodeURIComponent(conv.id)}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=minimal' },
    }).catch(() => {});
  }

  for (const convId of convIds) {
    broadcastToUsers([...notifyUsers], {
      type: 'conversation:cleared',
      bookingId,
      conversationId: convId,
    });
  }

  return { cleared: true, conversationIds: convIds };
}

/**
 * Finalizes any paid bookings whose check_out_date has strictly passed and clears their chat history.
 */
export async function sweepExpiredStayConversations() {
  const todayIso = new Date().toISOString().slice(0, 10);
  const expired =
    (await rows(
      `bookings?payment_status=eq.paid&status=in.(confirmed,active)&check_out_date=lt.${encodeURIComponent(todayIso)}&select=id`
    ).catch(() => [])) || [];

  for (const b of expired) {
    await sbFetch(`bookings?id=eq.${encodeURIComponent(b.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'completed', updated_at: new Date().toISOString() }),
      headers: { Prefer: 'return=minimal' },
    }).catch(() => {});
    await cleanupBookingConversation(b.id);
  }

  // Also purge any stray conversations linked to completed or cancelled bookings
  const endedBookings =
    (await rows('bookings?status=in.(completed,cancelled)&select=id').catch(() => [])) || [];
  for (const b of endedBookings) {
    await cleanupBookingConversation(b.id);
  }
}

export async function ensureBookingConversation(booking, property) {
  if (!isPaidActiveBooking(booking) || isDealEnded(booking)) return null;
  const existing =
    (await rows(`conversations?booking_id=eq.${encodeURIComponent(booking.id)}&limit=1`).catch(() => [])) || [];
  if (existing[0]) return existing[0];

  const prop =
    property ||
    ((await rows(`properties?id=eq.${encodeURIComponent(booking.property_id)}&select=id,title,created_by,host_name&limit=1`).catch(
      () => []
    )) || [])[0];
  if (!prop) return null;

  const rep = await resolvePropertyRepresentative(prop);
  if (!rep) return null;

  const now = new Date().toISOString();
  const newConv = {
    id: crypto.randomUUID(),
    booking_id: booking.id,
    guest_id: booking.user_id,
    host_id: rep.id,
    subject: prop.title || 'Residence Stay',
    last_message_at: now,
    created_at: now,
  };
  const inserted = await rows('conversations', {
    method: 'POST',
    body: JSON.stringify(newConv),
    headers: { Prefer: 'return=representation' },
  }).catch(() => null);
  return inserted?.[0] || newConv;
}

function parseFirstImage(images) {
  if (Array.isArray(images)) return images[0] || '';
  if (typeof images === 'string') {
    try {
      const parsed = JSON.parse(images);
      return Array.isArray(parsed) ? parsed[0] || '' : '';
    } catch {
      return '';
    }
  }
  return '';
}

async function enrichConversationForUser(conv, viewerId) {
  const [bookingRows, msgRows, unreadRows, guestRows, hostRows] = await Promise.all([
    conv.booking_id
      ? rows(`bookings?id=eq.${encodeURIComponent(conv.booking_id)}&select=id,user_id,property_id,check_in_date,check_out_date,status,payment_status&limit=1`).catch(() => [])
      : Promise.resolve([]),
    rows(`messages?conversation_id=eq.${encodeURIComponent(conv.id)}&order=created_at.desc&limit=1`).catch(() => []),
    rows(`messages?conversation_id=eq.${encodeURIComponent(conv.id)}&sender_id=neq.${encodeURIComponent(viewerId)}&read=eq.false&select=id`).catch(() => []),
    rows(`users?id=eq.${encodeURIComponent(conv.guest_id)}&select=id,full_name,email,avatar_url&limit=1`).catch(() => []),
    rows(`users?id=eq.${encodeURIComponent(conv.host_id)}&select=id,full_name,email,avatar_url&limit=1`).catch(() => []),
  ]);

  const booking = bookingRows?.[0] || null;
  if (!isPaidActiveBooking(booking) || isDealEnded(booking)) {
    return null;
  }

  const propRows = booking?.property_id
    ? await rows(
        `properties?id=eq.${encodeURIComponent(booking.property_id)}&select=id,title,neighborhood,location,images,host_name,host_avatar&limit=1`
      ).catch(() => [])
    : [];
  const prop = propRows?.[0] || null;
  const guest = guestRows?.[0] || null;
  const repUser = hostRows?.[0] || null;
  const lastMsg = msgRows?.[0] || null;

  const isGuestViewer = viewerId === conv.guest_id;
  const repName = prop?.host_name || repUser?.full_name || 'Apartment Representative';
  const guestName = guest?.full_name || guest?.email?.split('@')[0] || 'Verified Guest';

  return {
    ...conv,
    booking,
    property: prop
      ? {
          id: prop.id,
          title: prop.title,
          neighborhood: prop.neighborhood,
          location: prop.location,
          image: parseFirstImage(prop.images),
        }
      : null,
    representative: {
      id: conv.host_id,
      name: repName,
      roleLabel: 'Apartment Representative',
      avatar: prop?.host_avatar || repUser?.avatar_url || '',
    },
    guest: {
      id: conv.guest_id,
      name: guestName,
      avatar: guest?.avatar_url || '',
    },
    counterpartName: isGuestViewer ? repName : guestName,
    counterpartRole: isGuestViewer ? 'Apartment Representative' : 'Verified Guest',
    last_message: lastMsg?.content || null,
    last_message_at: lastMsg?.created_at || conv.last_message_at,
    unread_count: Array.isArray(unreadRows) ? unreadRows.length : 0,
  };
}

export function mountMessengerRoutes(app) {
  // List all active paid conversations for the authenticated user (guest or representative)
  app.get('/api/messenger/conversations', rA, async (req, res) => {
    try {
      await sweepExpiredStayConversations();

      // Ensure every paid active booking for this user has an initialized conversation
      const guestPaidBookings =
        (await rows(
          `bookings?user_id=eq.${encodeURIComponent(req.user.userId)}&payment_status=eq.paid&status=in.(confirmed,active)&select=*`
        ).catch(() => [])) || [];

      for (const b of guestPaidBookings) {
        if (!isDealEnded(b)) {
          await ensureBookingConversation(b);
        }
      }

      if (['host', 'admin'].includes(req.user.role)) {
        const repProps =
          (await rows(`properties?created_by=eq.${encodeURIComponent(req.user.userId)}&select=id,title,created_by,host_name`).catch(
            () => []
          )) || [];
        for (const p of repProps) {
          const pBookings =
            (await rows(
              `bookings?property_id=eq.${encodeURIComponent(p.id)}&payment_status=eq.paid&status=in.(confirmed,active)&select=*`
            ).catch(() => [])) || [];
          for (const b of pBookings) {
            if (!isDealEnded(b)) {
              await ensureBookingConversation(b, p);
            }
          }
        }
      }

      const uid = encodeURIComponent(req.user.userId);
      const rawConvs =
        (await rows(`conversations?or=(guest_id.eq.${uid},host_id.eq.${uid})&order=last_message_at.desc`).catch(
          () => []
        )) || [];

      const enriched = [];
      for (const c of rawConvs) {
        if (!c.booking_id) continue;
        const item = await enrichConversationForUser(c, req.user.userId);
        if (item) enriched.push(item);
      }

      enriched.sort((a, b) => String(b.last_message_at || '').localeCompare(String(a.last_message_at || '')));
      res.json({ conversations: enriched });
    } catch (err) {
      res.status(err.status || 500).json({ error: 'Unable to load messenger conversations' });
    }
  });

  // Load or unlock a paid booking's conversation thread
  app.get('/api/messenger/bookings/:bookingId', rA, async (req, res) => {
    try {
      await sweepExpiredStayConversations();
      const bRows = await rows(`bookings?id=eq.${encodeURIComponent(req.params.bookingId)}&select=*&limit=1`);
      const booking = bRows?.[0];
      if (!booking) return res.status(404).json({ error: 'Booking not found' });

      const propRows = await rows(
        `properties?id=eq.${encodeURIComponent(booking.property_id)}&select=id,title,neighborhood,location,images,host_name,host_avatar,created_by&limit=1`
      );
      const property = propRows?.[0] || null;
      const rep = await resolvePropertyRepresentative(property);

      const isParticipant =
        booking.user_id === req.user.userId ||
        rep?.id === req.user.userId ||
        property?.created_by === req.user.userId ||
        req.user.role === 'admin';
      if (!isParticipant) return res.status(403).json({ error: 'Not authorized for this booking' });

      if (isDealEnded(booking)) {
        await cleanupBookingConversation(booking.id);
        return res.status(410).json({
          cleared: true,
          error: 'This stay has ended and its chat history has been cleared.',
        });
      }

      if (!isPaidActiveBooking(booking)) {
        return res.status(403).json({
          error: 'In-app messenger unlocks only after payment is confirmed.',
        });
      }

      const conv = await ensureBookingConversation(booking, property);
      if (!conv) {
        return res.status(503).json({ error: 'Representative messaging is unavailable right now.' });
      }

      const messages =
        (await rows(`messages?conversation_id=eq.${encodeURIComponent(conv.id)}&order=created_at.asc`).catch(() => [])) ||
        [];

      await sbFetch(
        `messages?conversation_id=eq.${encodeURIComponent(conv.id)}&sender_id=neq.${encodeURIComponent(req.user.userId)}&read=eq.false`,
        {
          method: 'PATCH',
          body: JSON.stringify({ read: true }),
          headers: { Prefer: 'return=minimal' },
        }
      ).catch(() => {});

      const enriched = await enrichConversationForUser(conv, req.user.userId);
      res.json({ conversation: enriched || conv, messages });
    } catch (err) {
      res.status(err.status || 500).json({ error: 'Unable to open messenger thread' });
    }
  });

  // Load messages for a specific conversation ID
  app.get('/api/messenger/conversations/:conversationId/messages', rA, async (req, res) => {
    try {
      await sweepExpiredStayConversations();
      const convRows = await rows(
        `conversations?id=eq.${encodeURIComponent(req.params.conversationId)}&limit=1`
      );
      const conv = convRows?.[0];
      if (!conv || ![conv.guest_id, conv.host_id].includes(req.user.userId)) {
        return res.status(403).json({ error: 'Not your conversation' });
      }
      if (!conv.booking_id) {
        return res.status(403).json({ error: 'Conversation is not tied to a paid stay' });
      }

      const bRows = await rows(`bookings?id=eq.${encodeURIComponent(conv.booking_id)}&select=*&limit=1`);
      const booking = bRows?.[0];
      if (!booking || isDealEnded(booking)) {
        if (booking) await cleanupBookingConversation(booking.id);
        return res.status(410).json({
          cleared: true,
          error: 'This stay has ended and its chat history has been cleared.',
        });
      }
      if (!isPaidActiveBooking(booking)) {
        return res.status(403).json({ error: 'Payment is required before messaging.' });
      }

      const messages =
        (await rows(`messages?conversation_id=eq.${encodeURIComponent(conv.id)}&order=created_at.asc`).catch(() => [])) ||
        [];

      await sbFetch(
        `messages?conversation_id=eq.${encodeURIComponent(conv.id)}&sender_id=neq.${encodeURIComponent(req.user.userId)}&read=eq.false`,
        {
          method: 'PATCH',
          body: JSON.stringify({ read: true }),
          headers: { Prefer: 'return=minimal' },
        }
      ).catch(() => {});

      broadcastToUsers([conv.guest_id, conv.host_id], {
        type: 'messages:read',
        conversationId: conv.id,
        readerId: req.user.userId,
      });

      const enriched = await enrichConversationForUser(conv, req.user.userId);
      res.json({ conversation: enriched || conv, messages });
    } catch (err) {
      res.status(err.status || 500).json({ error: 'Unable to load conversation messages' });
    }
  });

  // Send a message into an active paid stay conversation (persisted + WebSocket broadcast)
  app.post('/api/messenger/conversations/:conversationId/messages', rA, async (req, res) => {
    try {
      const rawContent = req.body?.content;
      const content = typeof rawContent === 'string' ? rawContent.trim() : '';
      if (!content || content.length > 2000) {
        return res.status(400).json({ error: 'Message must be between 1 and 2000 characters' });
      }

      const convRows = await rows(
        `conversations?id=eq.${encodeURIComponent(req.params.conversationId)}&limit=1`
      );
      const conv = convRows?.[0];
      if (!conv || ![conv.guest_id, conv.host_id].includes(req.user.userId)) {
        return res.status(403).json({ error: 'Not your conversation' });
      }
      if (!conv.booking_id) {
        return res.status(403).json({ error: 'Messaging is only available for paid stays' });
      }

      const bRows = await rows(`bookings?id=eq.${encodeURIComponent(conv.booking_id)}&select=*&limit=1`);
      const booking = bRows?.[0];
      if (!booking || isDealEnded(booking)) {
        if (booking) await cleanupBookingConversation(booking.id);
        return res.status(410).json({
          cleared: true,
          error: 'This stay has ended and its chat history has been cleared.',
        });
      }
      if (!isPaidActiveBooking(booking)) {
        return res.status(403).json({ error: 'Messaging unlocks only after payment is confirmed.' });
      }

      const now = new Date().toISOString();
      const msgPayload = {
        id: crypto.randomUUID(),
        conversation_id: conv.id,
        sender_id: req.user.userId,
        content,
        read: false,
        created_at: now,
      };
      const inserted = await rows('messages', {
        method: 'POST',
        body: JSON.stringify(msgPayload),
        headers: { Prefer: 'return=representation' },
      });
      const message = inserted?.[0] || msgPayload;

      await sbFetch(`conversations?id=eq.${encodeURIComponent(conv.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ last_message_at: now }),
        headers: { Prefer: 'return=minimal' },
      }).catch(() => {});

      const recipientId = req.user.userId === conv.guest_id ? conv.host_id : conv.guest_id;
      await sbFetch('notifications', {
        method: 'POST',
        body: JSON.stringify({
          id: crypto.randomUUID(),
          user_id: recipientId,
          type: 'message',
          title: `New message regarding ${conv.subject || 'your stay'}`,
          body: content.slice(0, 100),
          reference_type: 'conversation',
          reference_id: conv.id,
          read: false,
        }),
        headers: { Prefer: 'return=minimal' },
      }).catch(() => {});

      broadcastToUsers([conv.guest_id, conv.host_id], {
        type: 'message:created',
        conversationId: conv.id,
        bookingId: conv.booking_id,
        message,
      });

      res.status(201).json({ message });
    } catch (err) {
      res.status(err.status || 500).json({ error: 'Could not send message. Please retry.' });
    }
  });

  // Mark messages in a conversation as read
  app.post('/api/messenger/conversations/:conversationId/read', rA, async (req, res) => {
    try {
      const convRows = await rows(
        `conversations?id=eq.${encodeURIComponent(req.params.conversationId)}&limit=1`
      );
      const conv = convRows?.[0];
      if (!conv || ![conv.guest_id, conv.host_id].includes(req.user.userId)) {
        return res.status(403).json({ error: 'Not your conversation' });
      }
      await sbFetch(
        `messages?conversation_id=eq.${encodeURIComponent(conv.id)}&sender_id=neq.${encodeURIComponent(req.user.userId)}&read=eq.false`,
        {
          method: 'PATCH',
          body: JSON.stringify({ read: true }),
          headers: { Prefer: 'return=minimal' },
        }
      ).catch(() => {});
      broadcastToUsers([conv.guest_id, conv.host_id], {
        type: 'messages:read',
        conversationId: conv.id,
        readerId: req.user.userId,
      });
      res.json({ success: true });
    } catch {
      res.status(500).json({ error: 'Unable to update read status' });
    }
  });

  // End deal / stay completion & clear stored chat history
  app.post('/api/messenger/bookings/:bookingId/clear', rA, async (req, res) => {
    try {
      const bRows = await rows(`bookings?id=eq.${encodeURIComponent(req.params.bookingId)}&select=*&limit=1`);
      const booking = bRows?.[0];
      if (!booking) return res.status(404).json({ error: 'Booking not found' });

      const propRows = await rows(
        `properties?id=eq.${encodeURIComponent(booking.property_id)}&select=id,created_by&limit=1`
      ).catch(() => []);
      const prop = propRows?.[0];
      const rep = await resolvePropertyRepresentative(prop);

      const isRepOrAdmin =
        req.user.role === 'admin' ||
        prop?.created_by === req.user.userId ||
        rep?.id === req.user.userId;
      const isGuest = booking.user_id === req.user.userId;
      if (!isRepOrAdmin && !isGuest) {
        return res.status(403).json({ error: 'Not authorized for this stay' });
      }

      if (isRepOrAdmin && ['confirmed', 'active'].includes(booking.status) && booking.payment_status === 'paid') {
        await sbFetch(`bookings?id=eq.${encodeURIComponent(booking.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'completed', updated_at: new Date().toISOString() }),
          headers: { Prefer: 'return=minimal' },
        });
      } else if (!isDealEnded(booking) && isGuest && !isRepOrAdmin) {
        // Guest can confirm deal completion once checkout date arrives or passes
        const todayIso = new Date().toISOString().slice(0, 10);
        if (booking.check_out_date && String(booking.check_out_date) > todayIso) {
          return res.status(409).json({
            error: 'Chat stays open during your paid stay and is cleared once the stay ends.',
          });
        }
        if (booking.payment_status === 'paid') {
          await sbFetch(`bookings?id=eq.${encodeURIComponent(booking.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: 'completed', updated_at: new Date().toISOString() }),
            headers: { Prefer: 'return=minimal' },
          });
        }
      }

      const result = await cleanupBookingConversation(booking.id);
      res.json({ success: true, cleared: true, ...result });
    } catch (err) {
      res.status(err.status || 500).json({ error: 'Unable to clear chat history' });
    }
  });
}
