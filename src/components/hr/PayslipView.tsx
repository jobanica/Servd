import { formatPeso } from "@/lib/money";
import { manilaDate, manilaTime } from "@/lib/time/manila";
import type { Payslip } from "@/server/hr/payroll";

/**
 * A payslip: pay, every deduction, net pay, then day by day. Shared by the
 * owner's payroll page and the employee's own screen, so both always show the
 * same figures. Times are Manila time — formatted on the server (UTC), they
 * used to read 8 hours early.
 */
export function PayslipView({ slip }: { slip: Payslip }) {
  const { row, days } = slip;
  const totalDed =
    row.absenceDeduction + row.lateDeduction + row.sss + row.philhealth + row.pagibig + row.bir + row.otherDeductions;
  const time = (iso: string | null) => (iso ? manilaTime(iso) : "—");

  return (
    <div className="space-y-4">
      <div className="rounded-tile border border-plum-ink/10 bg-white p-5">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-plum-ink/60">{row.payType === "monthly" ? "Monthly salary" : row.payType === "daily" ? "Daily pay" : `Hours (${row.hours})`}</dt><dd className="font-semibold">{formatPeso(row.base)}</dd></div>
          {row.payType === "monthly" && (
            <>
              <div className="flex justify-between"><dt className="text-plum-ink/60">Absences ({row.absentDays} day{row.absentDays === 1 ? "" : "s"})</dt><dd className="text-guava">−{formatPeso(row.absenceDeduction)}</dd></div>
              <div className="flex justify-between"><dt className="text-plum-ink/60">Late ({row.lateMinutes} min)</dt><dd className="text-guava">−{formatPeso(row.lateDeduction)}</dd></div>
            </>
          )}
          {row.sss > 0 && <div className="flex justify-between"><dt className="text-plum-ink/60">SSS</dt><dd className="text-guava">−{formatPeso(row.sss)}</dd></div>}
          {row.philhealth > 0 && <div className="flex justify-between"><dt className="text-plum-ink/60">PhilHealth</dt><dd className="text-guava">−{formatPeso(row.philhealth)}</dd></div>}
          {row.pagibig > 0 && <div className="flex justify-between"><dt className="text-plum-ink/60">Pag-IBIG</dt><dd className="text-guava">−{formatPeso(row.pagibig)}</dd></div>}
          {row.bir > 0 && <div className="flex justify-between"><dt className="text-plum-ink/60">BIR withholding</dt><dd className="text-guava">−{formatPeso(row.bir)}</dd></div>}
          {row.otherItems.map((item, i) => (
            <div key={i} className="flex justify-between"><dt className="text-plum-ink/60">{item.label}</dt><dd className="text-guava">−{formatPeso(item.amount)}</dd></div>
          ))}
          <div className="flex justify-between border-t border-plum-ink/10 pt-2"><dt className="text-plum-ink/60">Total deductions</dt><dd className="text-guava">−{formatPeso(totalDed)}</dd></div>
          <div className="flex justify-between font-heading text-lg font-bold"><dt>Net pay</dt><dd>{formatPeso(row.net)}</dd></div>
          {row.thirteenthAccrual > 0 && (
            <div className="flex justify-between border-t border-plum-ink/10 pt-2 text-plum-ink/50"><dt>13th-month accrual (this period)</dt><dd>{formatPeso(row.thirteenthAccrual)}</dd></div>
          )}
        </dl>
      </div>

      <div className="overflow-x-auto rounded-tile border border-plum-ink/10 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-plum-ink/50">
            <tr><th className="p-3">Date</th><th>Scheduled start</th><th>Clocked in</th><th className="text-right">Hours</th><th className="p-3 text-right">Status</th></tr>
          </thead>
          <tbody>
            {days.length === 0 && (
              <tr><td className="p-3 text-plum-ink/50" colSpan={5}>No shifts or attendance in this period.</td></tr>
            )}
            {days.map((d) => (
              <tr key={d.date} className="border-t border-plum-ink/10">
                <td className="p-3">{manilaDate(d.date)}</td>
                <td>{time(d.shiftStart)}</td>
                <td>{time(d.clockIn)}</td>
                <td className="text-right">{d.hours > 0 ? d.hours : "—"}</td>
                <td className="p-3 text-right">
                  {d.absent ? <span className="text-guava">Absent</span>
                    : d.lateMinutes > 0 ? <span className="text-guava">Late {d.lateMinutes}m</span>
                    : d.clockIn ? <span className="text-mango">Present</span> : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
