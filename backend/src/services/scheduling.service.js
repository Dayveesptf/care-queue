/**
 * Scheduling strategies for the hospital queue.
 *
 * Every strategy is a pure function: it takes the waiting entries and the
 * current time and returns a NEW array ordered from "serve first" to "serve last".
 * Keeping them pure makes them easy to unit-test and lets the simulation
 * script (src/scripts/simulate.js) reuse exactly the same code that runs in production.
 *
 * Strategies
 *  - FCFS             : First-Come-First-Served. Baseline, ignores priority.
 *  - STATIC_PRIORITY  : EMERGENCY > HIGH > NORMAL, arrival time breaks ties.
 *                       Can starve low-priority patients.
 *  - AGING_PRIORITY   : Static priority + aging. A waiting patient gains
 *                       urgency over time so NORMAL/HIGH patients cannot wait
 *                       forever. EMERGENCY is never overtaken.
 *
 * NOTE: priority is assigned by authorised clinical staff. These algorithms only
 * order the queue; they do not diagnose or triage patients.
 */

export const STRATEGIES = Object.freeze({
  FCFS: "FCFS",
  STATIC_PRIORITY: "STATIC_PRIORITY",
  AGING_PRIORITY: "AGING_PRIORITY"
});

export const DEFAULT_STRATEGY = STRATEGIES.AGING_PRIORITY;

// Lower score = served earlier.
export const BASE_SCORE = Object.freeze({ EMERGENCY: 0, HIGH: 10, NORMAL: 20 });

// Aging: points removed from a waiting patient's score per minute waited.
// With the default a NORMAL patient overtakes a freshly arrived HIGH patient
// after 50 minutes of waiting ((20 - 10) / 0.2). Tune with AGING_POINTS_PER_MINUTE;
// run `npm run simulate -- --aging=<value>` to see the trade-off before changing it.
export const DEFAULT_AGING_POINTS_PER_MINUTE = 0.2;

// Aged patients can never reach the EMERGENCY score (0), so emergencies always go first.
const MIN_AGED_SCORE = 1;

const UNKNOWN_PRIORITY_SCORE = 99;

function waitedMinutes(entry, now) {
  const arrived = new Date(entry.checkedInAt).getTime();
  return Math.max(0, (now.getTime() - arrived) / 60000);
}

function arrivalOrder(a, b) {
  return (
    new Date(a.checkedInAt) - new Date(b.checkedInAt) ||
    (a.queueNumber ?? 0) - (b.queueNumber ?? 0)
  );
}

/** Score used by AGING_PRIORITY (exported so the UI/reports/tests can explain an ordering). */
export function agingScore(entry, now = new Date(), agingPointsPerMinute = DEFAULT_AGING_POINTS_PER_MINUTE) {
  const base = BASE_SCORE[entry.priority] ?? UNKNOWN_PRIORITY_SCORE;
  if (entry.priority === "EMERGENCY") return base; // emergencies are never aged
  return Math.max(MIN_AGED_SCORE, base - waitedMinutes(entry, now) * agingPointsPerMinute);
}

function fcfs(entries) {
  return [...entries].sort(arrivalOrder);
}

function staticPriority(entries) {
  return [...entries].sort(
    (a, b) =>
      (BASE_SCORE[a.priority] ?? UNKNOWN_PRIORITY_SCORE) - (BASE_SCORE[b.priority] ?? UNKNOWN_PRIORITY_SCORE) ||
      arrivalOrder(a, b)
  );
}

function agingPriority(entries, now, agingPointsPerMinute) {
  return [...entries].sort(
    (a, b) =>
      agingScore(a, now, agingPointsPerMinute) - agingScore(b, now, agingPointsPerMinute) ||
      arrivalOrder(a, b)
  );
}

/**
 * Order queue entries using the chosen strategy.
 * @param {Array} entries   objects with { priority, checkedInAt, queueNumber }
 * @param {object} options  { strategy, now, agingPointsPerMinute }
 * @returns {Array} new ordered array (input is not mutated)
 */
export function orderQueue(entries, options = {}) {
  const {
    strategy = DEFAULT_STRATEGY,
    now = new Date(),
    agingPointsPerMinute = DEFAULT_AGING_POINTS_PER_MINUTE
  } = options;

  switch (strategy) {
    case STRATEGIES.FCFS:
      return fcfs(entries);
    case STRATEGIES.STATIC_PRIORITY:
      return staticPriority(entries);
    case STRATEGIES.AGING_PRIORITY:
      return agingPriority(entries, now, agingPointsPerMinute);
    default:
      throw new Error(`Unknown scheduling strategy: ${strategy}`);
  }
}

/** Read the strategy configured for this deployment (QUEUE_STRATEGY in .env). */
export function configuredStrategy(env = process.env) {
  const value = String(env.QUEUE_STRATEGY || "").trim().toUpperCase();
  return STRATEGIES[value] ? value : DEFAULT_STRATEGY;
}

export function configuredAgingRate(env = process.env) {
  const value = Number(env.AGING_POINTS_PER_MINUTE);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_AGING_POINTS_PER_MINUTE;
}
