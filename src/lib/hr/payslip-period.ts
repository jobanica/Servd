/**
 * The pay periods an employee can open their own payslip for, in Manila time:
 * this week and last week (Monday to Sunday), this month and last month.
 * "This" periods run to now, the way the owner's payroll page does.
 */

export const PAYSLIP_PERIODS = ["this-week", "last-week", "this-month", "last-month"] as const;
export type PayslipPeriod = (typeof PAYSLIP_PERIODS)[number];

export const PAYSLIP_PERIOD_LABEL: Record<PayslipPeriod, string> = {
  "this-week": "This week",
  "last-week": "Last week",
  "this-month": "This month",
  "last-month": "Last month",
};

export function parsePayslipPeriod(raw: unknown): PayslipPeriod {
  return (PAYSLIP_PERIODS as readonly string[]).includes(String(raw)) ? (raw as PayslipPeriod) : "this-week";
}

const OFFSET = 8 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

/** Manila midnight starting a "YYYY-MM-DD", as a UTC instant. */
const startOf = (day: string) => new Date(`${day}T00:00:00+08:00`);

/** The covered range: from (inclusive) and to (inclusive), as UTC instants. */
export function payslipRange(period: PayslipPeriod, now: Date = new Date()): { from: Date; to: Date } {
  const today = new Date(now.getTime() + OFFSET).toISOString().slice(0, 10);
  const t = new Date(`${today}T00:00:00Z`);
  if (period === "this-week" || period === "last-week") {
    const sinceMonday = (t.getUTCDay() + 6) % 7; // Monday = 0
    const monday = new Date(t.getTime() - sinceMonday * DAY).toISOString().slice(0, 10);
    if (period === "this-week") return { from: startOf(monday), to: now };
    const lastMonday = new Date(new Date(`${monday}T00:00:00Z`).getTime() - 7 * DAY).toISOString().slice(0, 10);
    return { from: startOf(lastMonday), to: new Date(startOf(monday).getTime() - 1) };
  }
  const y = t.getUTCFullYear();
  const m = t.getUTCMonth();
  const first = (yy: number, mm: number) => new Date(Date.UTC(yy, mm, 1)).toISOString().slice(0, 10);
  if (period === "this-month") return { from: startOf(first(y, m)), to: now };
  return { from: startOf(first(y, m - 1)), to: new Date(startOf(first(y, m)).getTime() - 1) };
}
