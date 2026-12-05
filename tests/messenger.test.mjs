import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { WebSocket } from 'ws';

process.env.JWT_SECRET = 'isolated-test-secret-for-messenger-lifecycle-checks';
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.PAYSTACK_SECRET_KEY;

const { mockSbFetch } = await import('../server/mock-supabase.js');
const { default: app } = await import('../api/index.js');
const { sign } = await import('../server/runtime.js');
const { attachMessagingWebSocket, ensureBookingConversation, sweepExpiredStayConversations } = await import('../server/messaging.js');

const guestId = 'guest-msg-test-1';
const repId = 'host-demo-1';

const sbInsert = (table, row) =>
  mockSbFetch(table, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(row),
  });

const sbGet = async (query) => (await mockSbFetch(query)).json();

let server;
let wss;
let base;
let wsBase;

before(async () => {
  await sbInsert('users', {
    id: guestId,
    email: 'paidguest@example.test',
    full_name: 'Amaka Okafor',
    role: 'user',
    created_at: new Date().toISOString(),
  });

  server = http.createServer(app);
  wss = attachMessagingWebSocket(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  base = `http://127.0.0.1:${port}`;
  wsBase = `ws://127.0.0.1:${port}/ws/messages`;
});

after(async () => {
  if (wss) {
    for (const client of wss.clients) client.terminate();
    wss.close();
  }
  if (server) {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
});

const req = (path, { method = 'GET', body, token } = {}) =>
  fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

test('messenger is strictly hidden before payment, unlocks on paid stay with Apartment Representative, streams over WS, and clears up after deal ends', async () => {
  const guestToken = sign({ userId: guestId, email: 'paidguest@example.test', role: 'user' });
  const repToken = sign({ userId: repId, email: 'host@7evenhomes.ng', role: 'host' });

  const futureIn = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const futureOut = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const unpaidBookingId = 'booking-unpaid-test-1';
  const paidBookingId = 'booking-paid-test-1';

  await sbInsert('bookings', {
    id: unpaidBookingId,
    user_id: guestId,
    property_id: '1',
    check_in_date: futureIn,
    check_out_date: futureOut,
    tenure_months: 1,
    status: 'pending',
    payment_status: 'unpaid',
    total_amount: 8500000,
  });

  // 1. Unpaid booking must NOT show or unlock messenger
  const emptyListRes = await req('/api/messenger/conversations', { token: guestToken });
  assert.equal(emptyListRes.status, 200);
  assert.equal((await emptyListRes.json()).conversations.length, 0);

  const unpaidOpen = await req(`/api/messenger/bookings/${unpaidBookingId}`, { token: guestToken });
  assert.equal(unpaidOpen.status, 403);

  const unpaidPropMsg = await req('/api/messages/property/1', { token: guestToken });
  assert.equal(unpaidPropMsg.status, 403);

  // 2. Paid active stay unlocks Apartment Representative chat
  const paidBooking = {
    id: paidBookingId,
    user_id: guestId,
    property_id: '1',
    check_in_date: futureIn,
    check_out_date: futureOut,
    tenure_months: 1,
    status: 'confirmed',
    payment_status: 'paid',
    total_amount: 8500000,
  };
  await sbInsert('bookings', paidBooking);
  await ensureBookingConversation(paidBooking);

  const guestListRes = await req('/api/messenger/conversations', { token: guestToken });
  assert.equal(guestListRes.status, 200);
  const guestList = await guestListRes.json();
  assert.equal(guestList.conversations.length, 1);
  assert.equal(guestList.conversations[0].counterpartRole, 'Apartment Representative');
  const convId = guestList.conversations[0].id;

  // Connect WebSocket for guest and rep to verify real-time broadcast + clear-up event
  const guestEvents = [];
  const repEvents = [];
  const connectWs = (token, sink) =>
    new Promise((resolve, reject) => {
      const ws = new WebSocket(wsBase);
      ws.on('open', () => ws.send(JSON.stringify({ type: 'auth', token })));
      ws.on('message', (raw) => {
        const msg = JSON.parse(String(raw));
        sink.push(msg);
        if (msg.type === 'auth:ok') resolve(ws);
      });
      ws.on('error', reject);
    });

  const guestWs = await connectWs(guestToken, guestEvents);
  const repWs = await connectWs(repToken, repEvents);

  try {
    // Guest sends message -> persisted + pushed over WS to representative
    const sendRes = await req(`/api/messenger/conversations/${convId}/messages`, {
      method: 'POST',
      token: guestToken,
      body: { content: 'Hello, checking in around 3 PM tomorrow.' },
    });
    assert.equal(sendRes.status, 201);

    await new Promise((r) => setTimeout(r, 80));
    assert.ok(repEvents.some((e) => e.type === 'message:created' && e.conversationId === convId));

    // Representative sends reply & verifies stored history persists
    const repSend = await req(`/api/messenger/conversations/${convId}/messages`, {
      method: 'POST',
      token: repToken,
      body: { content: 'Welcome! Access code is 7741.' },
    });
    assert.equal(repSend.status, 201);

    const threadRes = await req(`/api/messenger/conversations/${convId}/messages`, { token: guestToken });
    assert.equal(threadRes.status, 200);
    const threadData = await threadRes.json();
    assert.equal(threadData.messages.length, 2);

    // 3. Deal ends -> chat history + notifications + conversation are completely cleared
    const clearRes = await req(`/api/messenger/bookings/${paidBookingId}/clear`, {
      method: 'POST',
      token: repToken,
    });
    assert.equal(clearRes.status, 200);
    const clearData = await clearRes.json();
    assert.equal(clearData.cleared, true);

    await new Promise((r) => setTimeout(r, 80));
    assert.ok(guestEvents.some((e) => e.type === 'conversation:cleared' && e.bookingId === paidBookingId));

    assert.equal((await sbGet(`messages?conversation_id=eq.${convId}`)).length, 0);
    assert.equal((await sbGet(`conversations?id=eq.${convId}`)).length, 0);

    const afterClearList = await req('/api/messenger/conversations', { token: guestToken });
    assert.equal((await afterClearList.json()).conversations.length, 0);

    const afterClearThread = await req(`/api/messenger/bookings/${paidBookingId}`, { token: guestToken });
    assert.equal(afterClearThread.status, 410);
  } finally {
    guestWs.terminate();
    repWs.terminate();
  }
});

test('expired paid stays automatically finalize and clear stored chat history', async () => {
  const pastIn = '2024-01-01';
  const pastOut = '2024-02-01';
  const expiredBookingId = 'booking-expired-test-1';

  await sbInsert('bookings', {
    id: expiredBookingId,
    user_id: guestId,
    property_id: '2',
    check_in_date: pastIn,
    check_out_date: pastOut,
    tenure_months: 1,
    status: 'confirmed',
    payment_status: 'paid',
    total_amount: 15000000,
  });
  await sbInsert('conversations', {
    id: 'conv-expired-1',
    booking_id: expiredBookingId,
    guest_id: guestId,
    host_id: repId,
    subject: 'Riviera Lagoon Manor',
    last_message_at: new Date().toISOString(),
  });
  await sbInsert('messages', {
    id: 'msg-expired-1',
    conversation_id: 'conv-expired-1',
    sender_id: guestId,
    content: 'Old stay message that should be purged',
    read: true,
  });

  await sweepExpiredStayConversations();

  const bookings = await sbGet(`bookings?id=eq.${expiredBookingId}`);
  assert.equal(bookings[0].status, 'completed');
  assert.equal((await sbGet(`conversations?booking_id=eq.${expiredBookingId}`)).length, 0);
  assert.equal((await sbGet(`messages?conversation_id=eq.conv-expired-1`)).length, 0);
});
