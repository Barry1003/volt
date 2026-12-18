import { PageHead } from "@/components/console/PageHead";
import { staffState } from "@/lib/staff";
import { listCustomers } from "@/lib/console-data";
import { naira } from "@/lib/data";
import { localPhone } from "@/lib/validate";

export default async function ConsoleCustomers() {
  if ((await staffState()).state !== "staff") return null;
  const customers = await listCustomers();

  return (
    <>
      <PageHead title="Customers" sub={`${customers.length} signed-up customer${customers.length !== 1 ? "s" : ""}`} />
      <main className="flex flex-col gap-4 px-4 py-4 lg:px-6 lg:py-5">
        <div className="card hidden overflow-hidden lg:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-ground/50">
            <tr>
              <th className="px-4 py-3 text-xs font-medium text-muted">Customer</th>
              <th className="px-4 py-3 text-xs font-medium text-muted">Phone</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted">Orders</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted">Total spent</th>
              <th className="px-4 py-3 text-xs font-medium text-muted">Joined</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="border-t border-line first:border-0 transition-colors hover:bg-ground/50">
                <td className="px-4 py-3">
                  <span className="flex flex-col">
                    <span className="font-semibold">{c.name || "—"}</span>
                    <span className="text-xs text-muted">{c.email.endsWith("@phone.volt.invalid") ? "" : c.email}</span>
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-[13px]">{c.phone ? localPhone(c.phone) : "—"}</td>
                <td className="num px-4 py-3 text-right font-bold">{c.orders}</td>
                <td className="num px-4 py-3 text-right">{c.spent > 0 ? naira(c.spent) : "—"}</td>
                <td className="px-4 py-3 text-[13px] text-muted">
                  {c.createdAt.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>

        <ul className="flex flex-col gap-2.5 lg:hidden">
          {customers.map((c) => (
            <li key={c.id} className="card flex flex-col gap-1 px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-bold">{c.name || "—"}</span>
                <span className="num text-sm font-bold">{c.spent > 0 ? naira(c.spent) : "—"}</span>
              </div>
              <div className="flex items-center justify-between text-[13px] text-muted">
                <span>{c.phone ? localPhone(c.phone) : c.email.endsWith("@phone.volt.invalid") ? "—" : c.email}</span>
                <span>{c.orders} order{c.orders !== 1 ? "s" : ""}</span>
              </div>
            </li>
          ))}
        </ul>

        {customers.length === 0 && (
          <div className="card flex flex-col items-center gap-2 px-6 py-10 text-center">
            <p className="text-[15px] font-bold">No customers yet</p>
            <p className="text-sm font-medium text-muted">Customers will appear here once they sign up.</p>
          </div>
        )}
      </main>
    </>
  );
}
