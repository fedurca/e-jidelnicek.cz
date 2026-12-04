import assert from "node:assert/strict";
import test from "node:test";
import { readCapped, ResponseTooLarge } from "../functions/_lib/body.js";
import { CanteenError, withCanteen } from "../functions/_lib/canteen.js";

const OPEN = '0{"sid":"abc","upgrades":[],"pingInterval":25000,"pingTimeout":20000}';

function installFetch(handler) {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (url, init) => {
    calls += 1;
    return handler(String(url), init || {}, calls);
  };
  return {
    get calls() {
      return calls;
    },
    restore() {
      globalThis.fetch = original;
    },
  };
}

test("readCapped stops a stream before the whole body is buffered", async () => {
  let sent = 0;
  const total = 8 * 1024 * 1024;
  const stream = new ReadableStream({
    pull(controller) {
      if (sent >= total) {
        controller.close();
        return;
      }
      const size = 64 * 1024;
      controller.enqueue(new Uint8Array(size));
      sent += size;
    },
  });
  await assert.rejects(readCapped(new Response(stream), 1024 * 1024), (error) => error instanceof ResponseTooLarge);
  assert.ok(sent < 2 * 1024 * 1024, `buffered ${sent} bytes`);
});

test("canteen client stops when polls return immediately", async () => {
  const fetchMock = installFetch((url, init) => {
    if (!url.includes("sid=")) return new Response(OPEN);
    if (init.method === "POST") return new Response("ok");
    return new Response("6");
  });
  try {
    const started = Date.now();
    await assert.rejects(withCanteen(async () => "unused"), (error) => error instanceof CanteenError);
    assert.ok(Date.now() - started < 1000, `took ${Date.now() - started}ms`);
    assert.ok(fetchMock.calls <= 12, `fetches ${fetchMock.calls}`);
  } finally {
    fetchMock.restore();
  }
});

test("canteen client still reads an ack after a fast ping", async () => {
  let polls = 0;
  const fetchMock = installFetch((url, init) => {
    if (!url.includes("sid=")) return new Response(OPEN);
    if (init.method === "POST") return new Response("ok");
    polls += 1;
    if (polls === 1) return new Response("40");
    if (polls === 2) return new Response("2");
    const payload = JSON.stringify([{ ok: true, result: { token: "t", user: { id: 7 } } }]);
    return new Response(`431${payload}`);
  });
  try {
    const result = await withCanteen((call) => call(":login", { email: "a", password: "b" }));
    assert.equal(result.ok, true);
    assert.equal(result.result.user.id, 7);
    assert.ok(fetchMock.calls <= 10, `fetches ${fetchMock.calls}`);
  } finally {
    fetchMock.restore();
  }
});

test("an oversized canteen poll does not keep the loop going", async () => {
  const fetchMock = installFetch((url, init) => {
    if (!url.includes("sid=")) return new Response(OPEN);
    if (init.method === "POST") return new Response("ok");
    let sent = 0;
    const stream = new ReadableStream({
      pull(controller) {
        if (sent >= 8 * 1024 * 1024) {
          controller.close();
          return;
        }
        controller.enqueue(new Uint8Array(64 * 1024));
        sent += 64 * 1024;
      },
    });
    return new Response(stream);
  });
  try {
    const started = Date.now();
    await assert.rejects(withCanteen(async () => "unused"), (error) => error instanceof CanteenError);
    assert.ok(Date.now() - started < 1000, `took ${Date.now() - started}ms`);
    assert.ok(fetchMock.calls <= 8, `fetches ${fetchMock.calls}`);
  } finally {
    fetchMock.restore();
  }
});
