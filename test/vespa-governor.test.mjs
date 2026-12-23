// Adaptive resolution governor of Vespa Pride 3D (vespa-src/js/quality-governor.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createQualityGovernor } from '../vespa-src/js/quality-governor.js';

const WARMUP = 20;
const WINDOW = 45;

function setup(options = {}) {
  const changes = [];
  const governor = createQualityGovernor({ onChange: (level, reason) => changes.push([level, reason]), ...options });
  const feed = (ms, frames) => {
    for (let i = 0; i < frames; i++) governor.sample(ms);
  };
  return { governor, changes, feed };
}

test('smooth frames never change the resolution', () => {
  const { governor, changes, feed } = setup();
  feed(16.7, 5000);
  assert.equal(governor.getLevel(), 0);
  assert.equal(governor.getPhase(), 'steady');
  assert.deepEqual(changes, []);
});

test('one slow window (start-up jank) is not enough to step down', () => {
  const { governor, changes, feed } = setup();
  feed(30, WARMUP + WINDOW);
  feed(16.7, WINDOW * 6);
  assert.equal(governor.getLevel(), 0);
  assert.deepEqual(changes, []);
});

test('sustained slow frames step down once and wait for proof that it helped', () => {
  const { governor, changes, feed } = setup();
  feed(30, WARMUP + WINDOW * 2);
  assert.deepEqual(changes, [[1, 'slow']]);
  assert.equal(governor.getPhase(), 'probing');
  // the step made frames fast again: keep it and settle
  feed(17, WARMUP + WINDOW);
  assert.equal(governor.getLevel(), 1);
  assert.equal(governor.getPhase(), 'steady');
  feed(17, WINDOW * 10);
  assert.deepEqual(changes, [[1, 'slow']]);
});

test('keeps stepping while each step helps and frames are still slow, then locks at the lowest level', () => {
  const { governor, changes, feed } = setup({ levelCount: 3 });
  feed(40, WARMUP + WINDOW * 2);   // -> level 1
  feed(32, WARMUP + WINDOW);       // 20% faster but still slow -> level 2 straight away
  assert.deepEqual(changes, [[1, 'slow'], [2, 'slow']]);
  feed(26, WARMUP + WINDOW);       // helped again, still slow, no level left
  assert.equal(governor.getLevel(), 2);
  assert.equal(governor.getPhase(), 'locked');
  feed(60, WINDOW * 10);
  assert.deepEqual(changes, [[1, 'slow'], [2, 'slow']]);
});

test('a frame-rate cap (iOS Low Power Mode at 30 fps) is detected: the step is undone and never retried', () => {
  const { governor, changes, feed } = setup();
  feed(33.3, WARMUP + WINDOW * 2);
  assert.deepEqual(changes, [[1, 'slow']]);
  feed(33.3, WARMUP + WINDOW);     // lower resolution did not make frames faster
  assert.deepEqual(changes, [[1, 'slow'], [0, 'revert']]);
  assert.equal(governor.getLevel(), 0);
  assert.equal(governor.getPhase(), 'locked');
  feed(33.3, WINDOW * 20);
  assert.equal(changes.length, 2);
});

test('hitches, zero and negative intervals are ignored', () => {
  const { governor, changes, feed } = setup();
  feed(16.7, WARMUP);
  for (let i = 0; i < WINDOW * 4; i++) {
    governor.sample(16.7);
    governor.sample(900);  // tab switch / GC pause
    governor.sample(0);
    governor.sample(-5);
    governor.sample(NaN);
  }
  assert.equal(governor.getLevel(), 0);
  assert.deepEqual(changes, []);
});

test('interrupt() keeps the evidence gathered so far but distrusts the first frames after a gap', () => {
  const { governor, changes, feed } = setup({ resumeFrames: 4 });
  feed(30, WARMUP);
  // short bursts of interaction: 15 slow frames, then idle
  for (let burst = 0; burst < 12; burst++) {
    governor.interrupt();
    feed(500, 4);          // would be ignored anyway (spikes), proves the skip does not count them
    feed(30, 4);           // skipped: first frames after the gap
    feed(30, 15);
  }
  // 12 bursts x 15 counted frames = 180 frames = 4 windows of slow frames -> stepped down
  assert.deepEqual(changes[0], [1, 'slow']);
});

test('reset() starts measuring from scratch (after a resize the old numbers mean nothing)', () => {
  const { governor, changes, feed } = setup();
  feed(30, WARMUP + WINDOW + WINDOW - 1);  // one frame short of the second slow window
  governor.reset();
  feed(30, WARMUP + WINDOW);               // only one slow window since the reset
  assert.deepEqual(changes, []);
  feed(30, WINDOW);
  assert.deepEqual(changes, [[1, 'slow']]);
});

test('a single level never changes anything', () => {
  const { governor, changes, feed } = setup({ levelCount: 1 });
  feed(50, 2000);
  assert.equal(governor.getLevel(), 0);
  assert.equal(governor.getPhase(), 'locked');
  assert.deepEqual(changes, []);
});
