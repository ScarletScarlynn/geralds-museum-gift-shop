import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createShop,
  spawnNextParcel,
  updateParcel,
  catchParcel,
  getParcelWobble,
  getNextPendingOrder,
  isDayComplete,
  getOrderSummary
} from '../src/shop-rules.js';

test('catch before the wobble timer expires completes the current order', () => {
  const state = createShop(['museum mug']);
  const parcel = spawnNextParcel(state);

  assert.ok(parcel);
  assert.equal(parcel.item, 'museum mug');

  updateParcel(state, 1200);
  assert.ok(getParcelWobble(state) > 0);
  assert.ok(getParcelWobble(state) < 1);

  const result = catchParcel(state);
  assert.equal(result.outcome, 'caught');
  assert.equal(state.activeParcel, null);
  assert.equal(state.orders[0].status, 'completed');
  assert.deepEqual(state.completedOrders, ['museum mug']);
  assert.equal(state.spills, 0);
  assert.equal(state.jarTotal, 0);
  assert.equal(state.jarEntries.length, 0);
});

test('letting the wobble timer expire spills the parcel and logs a jar entry', () => {
  const state = createShop(['canvas tote']);
  spawnNextParcel(state);

  const spill = updateParcel(state, 3000);
  assert.ok(spill);
  assert.equal(spill.item, 'canvas tote');
  assert.equal(spill.reason, 'wobble-timer-expired');
  assert.equal(state.activeParcel, null);
  assert.equal(state.orders[0].status, 'spilled');
  assert.equal(state.spills, 1);
  assert.equal(state.jarTotal, 1);
  assert.equal(state.jarEntries.length, 1);
  assert.deepEqual(state.jarEntries[0], {
    item: 'canvas tote',
    reason: 'wobble-timer-expired',
    index: 1
  });
});

test('catch attempt on a stale parcel spills instead of catching', () => {
  const state = createShop(['dino plush']);
  spawnNextParcel(state);

  state.activeParcel.elapsed = 3000;
  state.activeParcel.wobble = 1;

  const result = catchParcel(state);
  assert.equal(result.outcome, 'spilled');
  assert.equal(state.orders[0].status, 'spilled');
  assert.equal(state.spills, 1);
  assert.equal(state.jarTotal, 1);
});

test('catching every parcel completes the order list and closes the day', () => {
  const state = createShop(['snow globe', 'canvas tote', 'dino plush']);
  assert.equal(isDayComplete(state), false);

  for (const item of ['snow globe', 'canvas tote', 'dino plush']) {
    const next = getNextPendingOrder(state);
    assert.ok(next);
    assert.equal(next.item, item);

    const parcel = spawnNextParcel(state);
    assert.ok(parcel);

    updateParcel(state, 500);
    const result = catchParcel(state);
    assert.equal(result.outcome, 'caught');
  }

  assert.equal(getNextPendingOrder(state), null);
  assert.equal(isDayComplete(state), true);
  assert.deepEqual(state.completedOrders, ['snow globe', 'canvas tote', 'dino plush']);
  assert.equal(state.spills, 0);
  assert.equal(state.jarTotal, 0);

  const summary = getOrderSummary(state);
  assert.equal(summary.total, 3);
  assert.equal(summary.completed, 3);
  assert.equal(summary.spilled, 0);
});
