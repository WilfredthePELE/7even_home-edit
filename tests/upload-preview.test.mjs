import { test, after } from 'node:test';
import assert from 'node:assert/strict';

delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
process.env.JWT_SECRET = 'isolated-upload-preview-test-secret-never-use';

const { default: app } = await import('../api/index.js');
const { sign } = await import('../server/runtime.js');
const server = app.listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = 'http://127.0.0.1:' + server.address().port;

after(async () => {
  await new Promise((r) => server.close(r));
});

test('local preview image upload validates PNG bytes and serves uploaded direct avatar', async () => {
  const token = sign({ userId: 'host-demo-1', email: 'host@7evenhomes.local', role: 'host' });
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
  const res = await fetch(`${base}/api/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'image/png',
    },
    body: png,
  });
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.match(json.url, /^\/api\/uploads\/img-.*\.png$/);

  const imgRes = await fetch(`${base}${json.url}`);
  assert.equal(imgRes.status, 200);
  assert.equal(imgRes.headers.get('content-type'), 'image/png');
  assert.equal(imgRes.headers.get('x-content-type-options'), 'nosniff');
  const bytes = Buffer.from(await imgRes.arrayBuffer());
  assert.deepEqual(bytes, png);

  const badRes = await fetch(`${base}/api/uploads/..%2Fetc%2Fpasswd`);
  assert.equal(badRes.status, 400);
});
