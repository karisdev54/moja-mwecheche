// Mirrors the database rules, so the screens show the same timings the database enforces
export const canMarkNoShow = (arrivedAtMs: number | null, waitMin: number, nowMs: number) =>
  arrivedAtMs !== null && nowMs >= arrivedAtMs + waitMin * 60000;

// The moment a driver counts as late: the later of the booked time and the payment, plus the limit
export const lateAtMs = (scheduledMs: number, paidAtMs: number | null, lateMin: number) =>
  Math.max(scheduledMs, paidAtMs ?? scheduledMs) + lateMin * 60000;

export const driverIsLate = (scheduledMs: number, paidAtMs: number | null, arrivedAtMs: number | null, lateMin: number, nowMs: number) =>
  arrivedAtMs === null && nowMs >= lateAtMs(scheduledMs, paidAtMs, lateMin);