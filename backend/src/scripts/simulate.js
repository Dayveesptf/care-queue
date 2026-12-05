/**
 * Queue simulation: compares FCFS, STATIC_PRIORITY and AGING_PRIORITY.
 *
 * Usage:  npm run simulate
 *         node src/scripts/simulate.js --doctors=1 --arrivals=4.2 --hours=8 --runs=500
 *
 * Model (state these assumptions in Chapter 3 / 4 of your report):
 *  - One clinic session of `hours` hours with `doctors` identical doctors sharing one queue.
 *  - Patients arrive as a Poisson process (`arrivals` per hour). Arrivals stop at the end of
 *    the session; the queue is then drained so every patient gets a measured wait.
 *  - Priority mix: 10% EMERGENCY, 25% HIGH, 65% NORMAL (change MIX below to match your data).
 *  - Consultation length is exponential with a mean per priority class (MEAN_SERVICE_MIN).
 *  - Scheduling is non-preemptive: a doctor finishes the current patient before calling the next.
 *  - Every strategy is run on the SAME generated patients (common random numbers), so differences
 *    come from the strategy alone, not from luck.
 *
 * Output: a table in the terminal plus simulation-results.json and simulation-results.csv.
 */
import fs from "node:fs";
import { orderQueue, STRATEGIES, DEFAULT_AGING_POINTS_PER_MINUTE } from "../services/scheduling.service.js";

export const MIX = [
  { priority: "EMERGENCY", share: 0.10 },
  { priority: "HIGH", share: 0.25 },
  { priority: "NORMAL", share: 0.65 }
];
export const MEAN_SERVICE_MIN = { EMERGENCY: 20, HIGH: 15, NORMAL: 10 };
const CLASSES = ["EMERGENCY", "HIGH", "NORMAL"];
const STARVATION_THRESHOLD_MIN = 60;

// Small seeded PRNG so results are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const exponential = (rand, mean) => -Math.log(1 - rand()) * mean;

function pickPriority(rand) {
  let r = rand();
  for (const { priority, share } of MIX) {
    if (r < share) return priority;
    r -= share;
  }
  return "NORMAL";
}

/** Generate one session's patients. Times are in minutes from session start. */
export function generatePatients({ arrivalsPerHour, hours, seed }) {
  const rand = mulberry32(seed);
  const patients = [];
  const meanGap = 60 / arrivalsPerHour;
  let t = exponential(rand, meanGap);
  let n = 0;
  while (t < hours * 60) {
    const priority = pickPriority(rand);
    patients.push({
      id: n,
      queueNumber: ++n,
      priority,
      arrival: t,
      service: Math.max(2, exponential(rand, MEAN_SERVICE_MIN[priority]))
    });
    t += exponential(rand, meanGap);
  }
  return patients;
}

/** Run one strategy over a fixed list of patients. Returns each patient's wait in minutes. */
export function runSession(patients, { strategy, doctors, agingPointsPerMinute = DEFAULT_AGING_POINTS_PER_MINUTE }) {
  const origin = Date.UTC(2026, 0, 1);
  const doctorFreeAt = Array(doctors).fill(0);
  const waiting = [];
  const waits = [];
  let next = 0;
  let served = 0;

  while (served < patients.length) {
    // The doctor who frees up first takes the next decision.
    let d = 0;
    for (let i = 1; i < doctors; i++) if (doctorFreeAt[i] < doctorFreeAt[d]) d = i;
    let now = doctorFreeAt[d];

    // Admit everyone who has arrived by `now`.
    while (next < patients.length && patients[next].arrival <= now) waiting.push(patients[next++]);

    // If nobody is waiting, the doctor idles until the next arrival.
    if (waiting.length === 0) {
      now = patients[next].arrival;
      doctorFreeAt[d] = now;
      continue;
    }

    const view = waiting.map((p) => ({ ...p, checkedInAt: new Date(origin + p.arrival * 60000) }));
    const [chosen] = orderQueue(view, {
      strategy,
      now: new Date(origin + now * 60000),
      agingPointsPerMinute
    });
    const patient = waiting.splice(waiting.findIndex((p) => p.id === chosen.id), 1)[0];

    waits.push({ priority: patient.priority, wait: now - patient.arrival });
    doctorFreeAt[d] = now + patient.service;
    served++;
  }
  return waits;
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

export function simulate({ doctors = 1, arrivalsPerHour = 4.2, hours = 8, runs = 500, seed = 2026, agingPointsPerMinute = DEFAULT_AGING_POINTS_PER_MINUTE } = {}) {
  const strategies = Object.values(STRATEGIES);
  const pooled = Object.fromEntries(strategies.map((s) => [s, { all: [], EMERGENCY: [], HIGH: [], NORMAL: [] }]));

  for (let run = 0; run < runs; run++) {
    const patients = generatePatients({ arrivalsPerHour, hours, seed: seed + run });
    if (patients.length === 0) continue;
    for (const strategy of strategies) {
      for (const { priority, wait } of runSession(patients, { strategy, doctors, agingPointsPerMinute })) {
        pooled[strategy].all.push(wait);
        pooled[strategy][priority].push(wait);
      }
    }
  }

  const summary = {};
  for (const strategy of strategies) {
    const p = pooled[strategy];
    const sortedAll = [...p.all].sort((a, b) => a - b);
    const sortedNormal = [...p.NORMAL].sort((a, b) => a - b);
    summary[strategy] = {
      patients: p.all.length,
      avgWaitAll: mean(p.all),
      avgWaitEmergency: mean(p.EMERGENCY),
      avgWaitHigh: mean(p.HIGH),
      avgWaitNormal: mean(p.NORMAL),
      p95WaitNormal: percentile(sortedNormal, 95),
      p95WaitAll: percentile(sortedAll, 95),
      maxWaitAll: sortedAll.at(-1) ?? 0,
      starvedPercent: (p.all.filter((w) => w > STARVATION_THRESHOLD_MIN).length / Math.max(1, p.all.length)) * 100
    };
  }
  return { config: { doctors, arrivalsPerHour, hours, runs, seed, agingPointsPerMinute, mix: MIX, meanServiceMinutes: MEAN_SERVICE_MIN, starvationThresholdMin: STARVATION_THRESHOLD_MIN }, summary };
}

function parseArgs(argv) {
  const out = {};
  for (const arg of argv) {
    const m = /^--([a-zA-Z]+)=(.+)$/.exec(arg);
    if (m) out[m[1]] = Number(m[2]);
  }
  return out;
}

function report(result) {
  const { config, summary } = result;
  const f = (n) => n.toFixed(1).padStart(7);
  console.log(`\nSimulation: ${config.doctors} doctor(s), ${config.arrivalsPerHour} arrivals/hour, ${config.hours}h session, ${config.runs} runs, aging ${config.agingPointsPerMinute} pts/min`);
  console.log("All waits in minutes. 'Starved' = waited more than " + config.starvationThresholdMin + " minutes.\n");
  console.log("Strategy          | Avg all | Emerg.  | High    | Normal  | P95 Norm | Max     | Starved %");
  console.log("------------------|---------|---------|---------|---------|----------|---------|----------");
  for (const [name, s] of Object.entries(summary)) {
    console.log(`${name.padEnd(17)} | ${f(s.avgWaitAll)} | ${f(s.avgWaitEmergency)} | ${f(s.avgWaitHigh)} | ${f(s.avgWaitNormal)} | ${f(s.p95WaitNormal)}  | ${f(s.maxWaitAll)} | ${s.starvedPercent.toFixed(1).padStart(7)}`);
  }
  console.log();
}

function writeFiles(result) {
  fs.writeFileSync("simulation-results.json", JSON.stringify(result, null, 2));
  const header = "strategy,patients,avgWaitAll,avgWaitEmergency,avgWaitHigh,avgWaitNormal,p95WaitNormal,p95WaitAll,maxWaitAll,starvedPercent";
  const rows = Object.entries(result.summary).map(([name, s]) =>
    [name, s.patients, ...["avgWaitAll", "avgWaitEmergency", "avgWaitHigh", "avgWaitNormal", "p95WaitNormal", "p95WaitAll", "maxWaitAll", "starvedPercent"].map((k) => s[k].toFixed(2))].join(",")
  );
  fs.writeFileSync("simulation-results.csv", [header, ...rows].join("\n") + "\n");
  console.log("Wrote simulation-results.json and simulation-results.csv");
}

// Run only when executed directly (not when imported by tests).
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("simulate.js")) {
  const args = parseArgs(process.argv.slice(2));
  const result = simulate({
    doctors: args.doctors,
    arrivalsPerHour: args.arrivals,
    hours: args.hours,
    runs: args.runs,
    seed: args.seed,
    agingPointsPerMinute: args.aging
  });
  report(result);
  writeFiles(result);
}
