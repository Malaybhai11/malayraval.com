import { strict as assert } from "node:assert";
import { test } from "node:test";
import { punchCases, reviewPunches, routingTrace } from "../app/labs/model.ts";

test("primary success never calls the fallback", () => {
  const trace = routingTrace("healthy");
  assert.deepEqual(trace.map((step) => step.code), ["01", "200"]);
});

test("a rate limit falls back once and the original caller receives the response", () => {
  const trace = routingTrace("limited");
  assert.deepEqual(trace.map((step) => step.code), ["01", "429", "02", "200"]);
  assert.match(trace.at(-1).detail, /original caller/);
});

test("two provider failures terminate", () => {
  const trace = routingTrace("unavailable");
  assert.deepEqual(trace.map((step) => step.code), ["01", "429", "02", "503"]);
  assert.equal(trace.at(-1).state, "stop");
});

test("paired and late punches are distinguished without guessing incomplete days", () => {
  assert.deepEqual(punchCases.map(({ punches }) => reviewPunches(punches).code), ["P", "LC", "Review", "Review"]);
  assert.equal(reviewPunches(["09:10", "17:00"]).code, "P");
  assert.equal(reviewPunches(["09:11", "17:00"]).code, "LC");
  assert.match(reviewPunches(["09:11", "17:00"]).detail, /^09:11/);
  assert.equal(reviewPunches([]).code, "Review");
});
