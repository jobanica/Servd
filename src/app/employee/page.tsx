import { redirect } from "next/navigation";
import { getEmployeeSession, logoutEmployee } from "@/server/hr/employee-auth";
import Link from "next/link";
import { getMyStatus, getMyAttendance, getMyLeave, getMyPayslip } from "@/server/hr/employee-portal";
import { PayslipView } from "@/components/hr/PayslipView";
import { PAYSLIP_PERIODS, PAYSLIP_PERIOD_LABEL, parsePayslipPeriod } from "@/lib/hr/payslip-period";
import { manilaDate } from "@/lib/time/manila";
import { EmployeeClock } from "@/components/hr/EmployeeClock";
import { EmployeeLeave } from "@/components/hr/EmployeeLeave";
import { EmployeeLogin } from "@/components/hr/EmployeeLogin";
import { manilaShortDateTime } from "@/lib/time/manila";

// This page renders on the server (UTC on Vercel), so formatting without an
// explicit timezone showed every shift 8 hours early — a 5:56 PM clock-in read
// as 9:56 AM, while the admin timesheet (which formats in Manila) was right.
const fmt = manilaShortDateTime;

export default async function EmployeePortal({ searchParams }: { searchParams: Promise<{ pay?: string }> }) {
  const session = await getEmployeeSession();
  const payPeriod = parsePayslipPeriod((await searchParams).pay);

  if (!session) {
    return (
      <div className="min-h-screen bg-cream px-4 py-16">
        <EmployeeLogin />
      </div>
    );
  }

  const [status, attendance, leave, payslip] = await Promise.all([
    getMyStatus(),
    getMyAttendance(),
    getMyLeave(),
    getMyPayslip(payPeriod),
  ]);

  async function signOut() {
    "use server";
    await logoutEmployee();
    redirect("/employee");
  }

  return (
    <div className="mx-auto min-h-screen max-w-md bg-cream px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">{session.fullName}</h1>
          <p className="text-sm text-plum-ink/55">My attendance</p>
        </div>
        <form action={signOut}>
          <button className="rounded-full border border-plum-ink/15 px-4 py-2 text-sm font-semibold">Sign out</button>
        </form>
      </div>

      {status && (
        <div className="mb-4">
          <EmployeeClock initial={status} />
        </div>
      )}

      {leave && (
        <div className="mb-4">
          <EmployeeLeave leave={leave} />
        </div>
      )}

      {/* My payslip — the same figures the owner sees on Payroll. */}
      <section id="payslip" className="mb-4 scroll-mt-4">
        <h2 className="font-heading text-lg font-bold">My payslip</h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {PAYSLIP_PERIODS.map((p) => (
            <Link
              key={p}
              href={`/employee?pay=${p}#payslip`}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                p === payPeriod ? "bg-plum-ink text-cream" : "bg-white text-plum-ink/70 ring-1 ring-plum-ink/10"
              }`}
            >
              {PAYSLIP_PERIOD_LABEL[p]}
            </Link>
          ))}
        </div>
        {payslip ? (
          <div className="mt-3">
            <p className="mb-2 text-xs text-plum-ink/50">
              {manilaDate(payslip.from)} – {manilaDate(payslip.to)}
              {payPeriod.startsWith("this") ? " · so far" : ""}
            </p>
            <PayslipView slip={payslip.slip} />
          </div>
        ) : (
          <p className="mt-3 rounded-tile border border-plum-ink/10 bg-white p-4 text-sm text-plum-ink/50">
            No payslip for this period yet.
          </p>
        )}
      </section>

      <div className="rounded-tile border border-plum-ink/10 bg-white p-5">
        <h2 className="font-heading text-lg font-bold">Recent attendance</h2>
        {attendance.length === 0 ? (
          <p className="mt-2 text-sm text-plum-ink/50">No records yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-plum-ink/5 text-sm">
            {attendance.map((e) => (
              <li key={e.id} className="flex items-center justify-between py-2">
                <span>
                  {fmt(e.clockIn)}
                  {e.clockOut ? ` → ${fmt(e.clockOut)}` : <span className="ml-2 text-mango">on the clock</span>}
                </span>
                <span className="text-xs text-plum-ink/40">{e.source}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
