import test from 'node:test';
import assert from 'node:assert/strict';

function computeSavingsMxn(billMxn, tipMxn) {
  return Number(((billMxn + tipMxn) * 0.0406).toFixed(2));
}

function createIdempotentTracker() {
  const seen = new Set();
  let blocked = 0;
  return {
    accept(webhookId) {
      if (seen.has(webhookId)) {
        blocked += 1;
        return { accepted: false, blocked };
      }
      seen.add(webhookId);
      return { accepted: true, blocked };
    },
  };
}

test('MesaYa calculates 4.06% terminal savings on subtotal + tip', () => {
  assert.equal(computeSavingsMxn(174, 26.1), 8.12);
  assert.equal(computeSavingsMxn(50, 5), 2.23);
});

test('MesaYa deduplicates repeated webhooks cleanly', () => {
  const tracker = createIdempotentTracker();
  assert.deepEqual(tracker.accept('wh_mesa_01'), { accepted: true, blocked: 0 });
  assert.deepEqual(tracker.accept('wh_mesa_01'), { accepted: false, blocked: 1 });
  assert.deepEqual(tracker.accept('wh_mesa_01'), { accepted: false, blocked: 2 });
});
