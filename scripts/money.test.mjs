import test from "node:test";
import assert from "node:assert/strict";
import { previewPrice, splitFare, previewCancelFee } from "../lib/money.ts";

const H = 3600000;
const NOW = Date.UTC(2026, 11, 2, 9, 0, 0);
const CFG = { cancel_fee: 100, cancel_free_hours: 2 };
const trip = (over = {}) => ({ paid: true, driverAssigned: true, scheduledAt: NOW, price: 250, ...over });

test("the price follows the per-km rate", () => {
  assert.equal(previewPrice(10, 25, 0), 250);
  assert.equal(previewPrice(7.3, 25), 183); // exactly 182.5, rounds up, as in the database
  assert.equal(previewPrice(0.5, 25), 13);
  assert.equal(previewPrice(1, 25, 100), 100); // the minimum fare applies
  assert.equal(previewPrice(0, 25), 0);
  assert.equal(previewPrice(-3, 25), 0);
  assert.equal(previewPrice(Number.NaN, 25), 0);
});

test("the fare split always adds up", () => {
  assert.deepEqual(splitFare(250, 10, 6), { commission: 60, earnings: 190 });
  for (const km of [0.5, 1, 2.4, 3.7, 7.3, 10, 24.9, 99.99]) {
    const price = previewPrice(km, 25);
    const s = splitFare(price, km, 6);
    assert.equal(s.commission + s.earnings, price, `${km} km`);
    assert.ok(s.commission >= 0 && s.earnings >= 0, `${km} km`);
  }
  assert.deepEqual(splitFare(100, 50, 6), { commission: 100, earnings: 0 }); // never more than the fare
});

test("the cancellation fee rules", () => {
  assert.equal(previewCancelFee(trip({ paid: false }), CFG, NOW), 0);
  assert.equal(previewCancelFee(trip({ driverAssigned: false }), CFG, NOW), 0);
  assert.equal(previewCancelFee(trip(), CFG, NOW, false), 0); // cancelled by the driver or an admin
  assert.equal(previewCancelFee(trip({ scheduledAt: NOW + 5 * H }), CFG, NOW), 0); // well before the window
  assert.equal(previewCancelFee(trip(), CFG, NOW), 100); // a trip starting now
  assert.equal(previewCancelFee(trip({ scheduledAt: NOW + 2 * H }), CFG, NOW), 0); // exactly at the edge: free
  assert.equal(previewCancelFee(trip({ scheduledAt: NOW + 2 * H }), CFG, NOW + 1000), 100); // one second later: fee
  assert.equal(previewCancelFee(trip({ price: 60 }), CFG, NOW), 60); // never more than the price
  assert.equal(previewCancelFee(trip({ scheduledAt: "not a date" }), CFG, NOW), 0);
});