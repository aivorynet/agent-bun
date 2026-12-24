import { expect, test } from 'bun:test';
import { captureException, flush, init, shutdown } from './index';
import { scrub } from './scrub';

test('secrets do not leave the process', () => {
  const out = JSON.stringify(scrub({
    password: 'hunter2hunter2',
    captured: { name: 'api_key', type: 'string', value: 'abcdefgh12345678' },
    nested: [{ url: 'postgres://app:s3cretpw@db/x' }, 'Authorization: Bearer abcdef0123456789'],
    order: 42,
    empty: null,
    big: 10n,
  }));
  for (const secret of ['hunter2hunter2', 'abcdefgh12345678', 's3cretpw', 'abcdef0123456789']) {
    expect(out).not.toContain(secret);
  }
  const back = JSON.parse(out);
  expect(back.order).toBe(42);
  expect(back.empty).toBeNull();
  const loop: Record<string, unknown> = { a: 1 };
  loop.self = loop;
  expect(() => JSON.stringify(scrub(loop))).not.toThrow();
});

test('an error during an outage arrives later', async () => {
  const probe = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => new Response() });
  const port = probe.port;
  await probe.stop(true);
  // The backend is down when the error happens. The error must arrive after the backend is back.
  init({ apiKey: 'test-key', backendUrl: `ws://127.0.0.1:${port}/ws/agent` });
  captureException(new Error('while the backend is down password=hunter2hunter2'));
  expect(await flush(300)).toBe(false);

  const got: any[] = [];
  const server = Bun.serve({
    port, hostname: '127.0.0.1',
    fetch: (req, s) => (s.upgrade(req) ? undefined : new Response('no', { status: 400 })),
    websocket: {
      message(ws, data) {
        const m = JSON.parse(String(data));
        got.push(m);
        if (m.type === 'register') ws.send(JSON.stringify({ type: 'registered', payload: {} }));
      },
    },
  });
  expect(await flush(15000)).toBe(true);
  await Bun.sleep(200);
  shutdown();
  await server.stop(true);

  const errors = got.filter((m) => m.type === 'exception');
  expect(errors).toHaveLength(1);
  expect(errors[0].payload.message).toContain('while the backend is down');
  expect(JSON.stringify(got)).not.toContain('hunter2hunter2');
}, 25000);
