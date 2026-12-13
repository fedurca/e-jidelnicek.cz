import assert from "node:assert/strict";
import test from "node:test";
import { onRequestGet as shell } from "../functions/index.js";
import { onRequestGet as part } from "../functions/cast/[sekce].js";

test("the home page does not fetch the canteen or the school", async () => {
  const response = await shell({ request: new Request("https://zs.fedurca.net/") });
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /id="slot-rozvrhy"/);
  assert.match(html, /\/cast\//);
  assert.doesNotMatch(html, /Fedurca Nikola/);
});

test("debug is a light fragment and an unknown part is refused", async () => {
  const debug = await part({
    request: new Request("https://zs.fedurca.net/cast/debug"),
    env: {},
    data: { runtimeCalls: [] },
    params: { sekce: "debug" },
  });
  assert.equal(debug.status, 200);
  assert.match(await debug.text(), /Nasazení/);
  const unknown = await part({
    request: new Request("https://zs.fedurca.net/cast/jine"),
    env: {},
    data: {},
    params: { sekce: "jine" },
  });
  assert.equal(unknown.status, 404);
});
