import test from "node:test";
import assert from "node:assert/strict";
import { canMarkNoShow, driverIsLate, lateAtMs } from "../lib/trust.ts";

const M = 60000;
const T0 = Date.UTC(2026, 11, 3, 6, 0, 0);

test("no-show", () => {
  assert.equal(canMarkNoShow(null, 10, T0), false);
  assert.equal(canMarkNoShow(T0, 10, T0 + 10 * M - 1000), false);
  assert.equal(canMarkNoShow(T0, 10, T0 + 10 * M), true);
});

test("late driver", () => {
  assert.equal(driverIsLate(T0, T0, T0 + 5 * M, 15, T0 + 60 * M), false); // arrived
  assert.equal(driverIsLate(T0, T0, null, 15, T0 + 15 * M - 1000), false);
  assert.equal(driverIsLate(T0, T0, null, 15, T0 + 15 * M), true);
  assert.equal(driverIsLate(T0, T0 + 30 * M, null, 15, T0 + 40 * M), false); // paid late: the clock starts at payment
  assert.equal(driverIsLate(T0, T0 + 30 * M, null, 15, T0 + 45 * M), true);
  assert.equal(lateAtMs(T0, null, 15), T0 + 15 * M);
});