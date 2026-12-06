import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parsePayslipPeriod, payslipRange } from "@/lib/hr/payslip-period";

/**
 * Employees see their own payslip on their screen (/employee), with the same
 * figures the owner sees on Payroll; the owner can open it from the employee's
 * profile too. Times are Manila time.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
// Mon Dec 7 2026, 10:00 AM Manila.
const NOW = new Date("2026-12-07T02:00:00.000Z");

describe("pay periods, in Manila", () => {
  it("this week runs from Monday's start to now", () => {
    const r = payslipRange("this-week", NOW);
    expect(r.from.toISOString()).toBe("2026-12-06T16:00:00.000Z"); // Mon Dec 7, 00:00 Manila
    expect(r.to).toBe(NOW);
  });

  it("last week is the whole Monday to Sunday before", () => {
    const r = payslipRange("last-week", NOW);
    expect(r.from.toISOString()).toBe("2026-11-29T16:00:00.000Z"); // Mon Nov 30
    expect(r.to.toISOString()).toBe("2026-12-06T15:59:59.999Z"); // end of Sun Dec 6
  });

  it("a Sunday still belongs to the week that began on Monday", () => {
    const sunday = new Date("2026-12-06T04:00:00.000Z"); // Sun Dec 6, noon Manila
    expect(payslipRange("this-week", sunday).from.toISOString()).toBe("2026-11-29T16:00:00.000Z");
  });

  it("this month and last month", () => {
    expect(payslipRange("this-month", NOW).from.toISOString()).toBe("2026-11-30T16:00:00.000Z"); // Dec 1
    const last = payslipRange("last-month", NOW);
    expect(last.from.toISOString()).toBe("2026-10-31T16:00:00.000Z"); // Nov 1
    expect(last.to.toISOString()).toBe("2026-11-30T15:59:59.999Z"); // end of Nov 30
    // January's "last month" is December of the year before.
    expect(payslipRange("last-month", new Date("2027-01-10T02:00:00Z")).from.toISOString()).toBe("2026-11-30T16:00:00.000Z");
  });

  it("anything unknown means this week", () => {
    expect(parsePayslipPeriod("last-month")).toBe("last-month");
    expect(parsePayslipPeriod("everyone")).toBe("this-week");
    expect(parsePayslipPeriod(undefined)).toBe("this-week");
  });
});

describe("the employee's own payslip", () => {
  const portal = read("src/server/hr/employee-portal.ts");
  const fn = portal.slice(portal.indexOf("export async function getMyPayslip"));

  it("is only ever their own: the employee comes from the session", () => {
    expect(fn).toMatch(/const s = await getEmployeeSession\(\);\s*if \(!s\) return null;/);
    expect(fn).toMatch(/getPayslip\(s\.restaurantId, s\.employeeId, from, to\)/);
  });

  it("is on the employee screen, with the four periods", () => {
    const page = read("src/app/employee/page.tsx");
    expect(page).toMatch(/getMyPayslip\(payPeriod\)/);
    expect(page).toMatch(/<PayslipView slip=\{payslip\.slip\} \/>/);
    expect(page).toMatch(/PAYSLIP_PERIODS\.map/);
  });

  it("shows the same figures as the owner's payslip page — one shared view", () => {
    expect(read("src/app/(platform)/admin/hr/payroll/[employeeId]/page.tsx")).toMatch(/<PayslipView slip=\{slip\} \/>/);
  });

  it("formats clock times in Manila, not server time", () => {
    const view = read("src/components/hr/PayslipView.tsx");
    expect(view).toMatch(/manilaTime\(iso\)/);
    expect(view).not.toMatch(/toLocaleTimeString\(\[\]/);
  });
});

describe("the owner's employee profile", () => {
  it("links to the payslip, for those who may see pay", () => {
    const page = read("src/app/(platform)/admin/hr/[id]/page.tsx");
    expect(page).toMatch(/canAccessPayroll\(role\) && \(/);
    expect(page).toMatch(/href=\{`\/admin\/hr\/payroll\/\$\{employee\.id\}\?period=this`\}/);
  });
});
