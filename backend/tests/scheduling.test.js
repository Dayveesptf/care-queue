import test from "node:test";
import assert from "node:assert/strict";
import {
  orderQueue,
  agingScore,
  configuredStrategy,
  configuredAgingRate,
  STRATEGIES,
  DEFAULT_STRATEGY,
  DEFAULT_AGING_POINTS_PER_MINUTE
} from "../src/services/scheduling.service.js";
import { simulate, generatePatients, runSession } from "../src/scripts/simulate.js";

const NOW = new Date("2026-01-01T12:00:00Z");
const minutesAgo = (m) => new Date(NOW.getTime() - m * 60000);
const entry = (id, priority, waitedMin) => ({ id, priority, checkedInAt: minutesAgo(waitedMin), queueNumber: id });
const ids = (list) => list.map((e) => e.id);

test("FCFS ignores priority and serves by arrival time", () => {
  const q = [entry(1, "NORMAL", 30), entry(2, "EMERGENCY", 5), entry(3, "HIGH", 20)];
  assert.deepEqual(ids(orderQueue(q, { strategy: STRATEGIES.FCFS, now: NOW })), [1, 3, 2]);
});

test("static priority orders EMERGENCY > HIGH > NORMAL, then arrival time", () => {
  const q = [entry(1, "NORMAL", 60), entry(2, "HIGH", 10), entry(3, "EMERGENCY", 1), entry(4, "HIGH", 25)];
  assert.deepEqual(ids(orderQueue(q, { strategy: STRATEGIES.STATIC_PRIORITY, now: NOW })), [3, 4, 2, 1]);
});

test("static priority lets a long-waiting NORMAL patient be overtaken indefinitely (starvation)", () => {
  const q = [entry(1, "NORMAL", 300), entry(2, "HIGH", 0)];
  assert.deepEqual(ids(orderQueue(q, { strategy: STRATEGIES.STATIC_PRIORITY, now: NOW })), [2, 1]);
});

test("aging priority fixes that starvation case: the long-waiting NORMAL patient goes first", () => {
  const q = [entry(1, "NORMAL", 300), entry(2, "HIGH", 0)];
  assert.deepEqual(ids(orderQueue(q, { strategy: STRATEGIES.AGING_PRIORITY, now: NOW })), [1, 2]);
});

test("aging priority behaves like static priority when waits are short", () => {
  const q = [entry(1, "NORMAL", 5), entry(2, "HIGH", 4), entry(3, "EMERGENCY", 3)];
  assert.deepEqual(ids(orderQueue(q, { strategy: STRATEGIES.AGING_PRIORITY, now: NOW })), [3, 2, 1]);
});

test("an EMERGENCY patient is never overtaken, however long others have waited", () => {
  const q = [entry(1, "NORMAL", 10000), entry(2, "HIGH", 10000), entry(3, "EMERGENCY", 0)];
  assert.equal(orderQueue(q, { strategy: STRATEGIES.AGING_PRIORITY, now: NOW })[0].id, 3);
});

test("aging score drops with waiting time but never reaches the emergency score", () => {
  const fresh = agingScore(entry(1, "NORMAL", 0), NOW);
  const old = agingScore(entry(1, "NORMAL", 100000), NOW);
  assert.ok(old < fresh);
  assert.ok(old > agingScore(entry(2, "EMERGENCY", 0), NOW));
});

test("ties are broken by arrival time, then queue number", () => {
  const same = new Date("2026-01-01T11:00:00Z");
  const q = [
    { id: 2, priority: "NORMAL", checkedInAt: same, queueNumber: 2 },
    { id: 1, priority: "NORMAL", checkedInAt: same, queueNumber: 1 }
  ];
  assert.deepEqual(ids(orderQueue(q, { strategy: STRATEGIES.STATIC_PRIORITY, now: NOW })), [1, 2]);
});

test("orderQueue does not mutate its input and rejects unknown strategies", () => {
  const q = [entry(1, "NORMAL", 30), entry(2, "EMERGENCY", 5)];
  const snapshot = ids(q);
  orderQueue(q, { strategy: STRATEGIES.STATIC_PRIORITY, now: NOW });
  assert.deepEqual(ids(q), snapshot);
  assert.throws(() => orderQueue(q, { strategy: "MAGIC" }), /Unknown scheduling strategy/);
});

test("configuration falls back to safe defaults for bad environment values", () => {
  assert.equal(configuredStrategy({}), DEFAULT_STRATEGY);
  assert.equal(configuredStrategy({ QUEUE_STRATEGY: "nonsense" }), DEFAULT_STRATEGY);
  assert.equal(configuredStrategy({ QUEUE_STRATEGY: "fcfs" }), STRATEGIES.FCFS);
  assert.equal(configuredAgingRate({ AGING_POINTS_PER_MINUTE: "-3" }), DEFAULT_AGING_POINTS_PER_MINUTE);
  assert.equal(configuredAgingRate({ AGING_POINTS_PER_MINUTE: "0.4" }), 0.4);
});

test("simulation is reproducible for the same seed", () => {
  const a = generatePatients({ arrivalsPerHour: 4, hours: 8, seed: 7 });
  const b = generatePatients({ arrivalsPerHour: 4, hours: 8, seed: 7 });
  assert.deepEqual(a, b);
});

test("simulation serves every patient exactly once", () => {
  const patients = generatePatients({ arrivalsPerHour: 6, hours: 8, seed: 11 });
  for (const strategy of Object.values(STRATEGIES)) {
    const waits = runSession(patients, { strategy, doctors: 1 });
    assert.equal(waits.length, patients.length);
    assert.ok(waits.every((w) => w.wait >= 0));
  }
});

test("simulation: priority scheduling cuts emergency waits, aging protects NORMAL patients", () => {
  const { summary } = simulate({ runs: 100, seed: 2026 });
  const fcfs = summary.FCFS;
  const stat = summary.STATIC_PRIORITY;
  const aging = summary.AGING_PRIORITY;
  assert.ok(stat.avgWaitEmergency < fcfs.avgWaitEmergency / 2);
  assert.ok(aging.avgWaitEmergency < fcfs.avgWaitEmergency / 2);
  assert.ok(aging.avgWaitNormal < stat.avgWaitNormal);
  assert.ok(aging.p95WaitNormal < stat.p95WaitNormal);
  assert.ok(aging.maxWaitAll < stat.maxWaitAll);
});
