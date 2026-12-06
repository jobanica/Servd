import Link from "next/link";
import { notFound } from "next/navigation";
import { requireHrOwnerPage } from "@/server/hr/guard";
import { getPayslip } from "@/server/hr/payroll";
import { PayslipView } from "@/components/hr/PayslipView";
import { manilaDate } from "@/lib/time/manila";

function monthRange(which: "this" | "last") {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() - (which === "last" ? 1 : 0);
  const from = new Date(y, m, 1);
  const to = which === "last" ? new Date(y, m + 1, 0, 23, 59, 59) : now;
  return { from, to };
}

export default async function PayslipPage({
  params,
  searchParams,
}: {
  params: Promise<{ employeeId: string }>;
  searchParams: Promise<{ period?: string; from?: string; to?: string }>;
}) {
  const { restaurantId, eligible } = await requireHrOwnerPage();
  if (!eligible) return <p className="text-sm text-plum-ink/60">HRIS not enabled.</p>;

  const { employeeId } = await params;
  const sp = await searchParams;
  const period = sp.period === "last" ? "last" : "this";
  const preset = monthRange(period);
  // Honour an explicit covered-date range from the payroll page.
  const day = (v: string | undefined, end = false) =>
    v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T${end ? "23:59:59" : "00:00:00"}`) : null;
  const customFrom = day(sp.from);
  const customTo = day(sp.to, true);
  const custom = !!(customFrom || customTo);
  const from = customFrom ?? preset.from;
  const to = customTo ?? preset.to;
  const backQs = custom
    ? `from=${from.toISOString().slice(0, 10)}&to=${to.toISOString().slice(0, 10)}`
    : `period=${period}`;
  const slip = await getPayslip(restaurantId, employeeId, from, to);
  if (!slip) notFound();
  const { row } = slip;

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/admin/hr/payroll?${backQs}`} className="text-sm text-plum-ink/50">← Payroll</Link>
        <h1 className="font-heading text-2xl font-bold">{row.name} — payslip</h1>
        <p className="text-sm text-plum-ink/50">{manilaDate(from)} – {manilaDate(to)}</p>
      </div>

      <PayslipView slip={slip} />
    </div>
  );
}
