import { allOrders } from "@/lib/console-data";
import { staffState } from "@/lib/staff";

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** All orders as a CSV file, for staff only. */
export async function GET() {
  if ((await staffState()).state !== "staff") return new Response("Staff only", { status: 403 });
  const rows = await allOrders();
  const head = ["Order", "Placed", "Customer", "Phone", "Email", "Items", "Subtotal", "Delivery", "Discount", "Total", "Paid", "Status", "Delivery speed", "Area"];
  const lines = rows.map((o) =>
    [
      o.id,
      o.placedAt.toISOString(),
      o.name,
      o.phone,
      o.email,
      o.items.map((i) => `${i.qty} × ${i.name} ${i.variant}`).join("; "),
      o.subtotal,
      o.delivery,
      o.discount,
      o.total,
      o.paymentVerified ? "yes" : "no",
      o.status,
      o.speed,
      o.area,
    ]
      .map(cell)
      .join(","),
  );
  const day = new Date().toISOString().slice(0, 10);
  return new Response([head.join(","), ...lines].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="volt-orders-${day}.csv"`, "Cache-Control": "no-store" },
  });
}
