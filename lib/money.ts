// What the screens tell people about money. The database does the real work and these mirror it,
// so that what a person is TOLD is what they are CHARGED. scripts/money.test.mjs keeps them honest.

export type Pricing = {
  per_km: number;
  min_fare: number;
  cancel_fee: number;
  cancel_free_hours: number;
};

// Rounded the way the database rounds: halves go up. toFixed first removes tiny floating-point errors
// (7.3 km at KES 25 is exactly 182.5, never 182.4999...).
const roundMoney = (n: number) => Math.round(Number(n.toFixed(6)));

export function previewPrice(km: number, perKm: number, minFare = 0): number {
  if (!Number.isFinite(km) || km <= 0 || !Number.isFinite(perKm) || perKm <= 0)
    return 0;
  return Math.max(roundMoney(km * perKm), minFare);
}

// The split of a completed fare. The commission can never be more than the fare.
export function splitFare(price: number, km: number, commissionPerKm: number) {
  const fare = Math.max(price, 0);
  const commission = Math.min(
    Math.max(roundMoney(km * commissionPerKm), 0),
    fare,
  );
  return { commission, earnings: price - commission };
}

export function previewCancelFee(
  b: {
    paid: boolean;
    driverAssigned: boolean;
    scheduledAt: string | number | Date;
    price: number;
  },
  cfg: Pick<Pricing, "cancel_fee" | "cancel_free_hours">,
  nowMs: number,
  byCustomer = true,
): number {
  if (!b.paid || !b.driverAssigned || !byCustomer) return 0;
  const start = new Date(b.scheduledAt).getTime();
  if (!Number.isFinite(start)) return 0;
  return nowMs > start - cfg.cancel_free_hours * 3600000
    ? Math.min(cfg.cancel_fee, b.price)
    : 0;
}
