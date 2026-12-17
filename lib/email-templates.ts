import "server-only";
import { naira } from "./data";

type OrderEmailData = {
  orderId: string;
  name: string;
  items: { name: string; grade: string; variant: string; price: number; qty: number }[];
  subtotal: number;
  delivery: number;
  discount: number;
  total: number;
  speed: string;
  area: string;
};

function layout(title: string, body: string) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#f5f5f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f2;padding:32px 16px">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden">
<tr><td style="padding:32px 32px 24px;background:#121314;color:#fff">
<span style="font-size:24px;font-weight:700;letter-spacing:-0.02em">volt.</span>
</td></tr>
<tr><td style="padding:32px">
${body}
</td></tr>
<tr><td style="padding:24px 32px;border-top:1px solid #e8e8e5;color:#888;font-size:13px">
volt. — Premium phones and laptops, Lagos Nigeria<br>
<a href="https://voltt.store" style="color:#888">voltt.store</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function itemRows(items: OrderEmailData["items"]) {
  return items
    .map(
      (i) =>
        `<tr>
<td style="padding:12px 0;border-bottom:1px solid #f0f0ed">
<strong style="font-size:15px">${i.qty > 1 ? `${i.qty} &times; ` : ""}${i.name}</strong><br>
<span style="color:#666;font-size:13px">${i.grade} &middot; ${i.variant}</span>
</td>
<td style="padding:12px 0;border-bottom:1px solid #f0f0ed;text-align:right;font-weight:700;font-size:15px;white-space:nowrap">
${naira(i.price * i.qty)}
</td>
</tr>`,
    )
    .join("");
}

function totalsBlock(d: OrderEmailData) {
  let rows = `
<tr><td style="padding:6px 0;color:#666">Subtotal</td><td style="text-align:right;font-weight:600">${naira(d.subtotal)}</td></tr>
<tr><td style="padding:6px 0;color:#666">Delivery</td><td style="text-align:right;font-weight:600">${d.delivery ? naira(d.delivery) : "Free"}</td></tr>`;
  if (d.discount > 0) {
    rows += `<tr><td style="padding:6px 0;color:#666">Discount</td><td style="text-align:right;font-weight:600;color:#22863a">&minus;${naira(d.discount)}</td></tr>`;
  }
  rows += `<tr><td style="padding:12px 0 0;font-size:18px;font-weight:700">Total</td><td style="padding:12px 0 0;text-align:right;font-size:18px;font-weight:700">${naira(d.total)}</td></tr>`;
  return rows;
}

export function orderConfirmationEmail(d: OrderEmailData) {
  const speedLabel = d.speed === "express" ? "Express (today)" : d.speed === "pickup" ? "Store pickup" : "Standard delivery";
  const body = `
<h1 style="margin:0 0 8px;font-size:22px;font-weight:700">Order confirmed</h1>
<p style="margin:0 0 24px;color:#555;font-size:15px;line-height:1.5">
Hi ${d.name}, thanks for your order! Here's what we've got.
</p>
<table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">
<tr><td style="padding:8px 0;color:#666">Order</td><td style="text-align:right;font-weight:700;font-family:monospace">${d.orderId}</td></tr>
<tr><td style="padding:8px 0;color:#666">Delivery</td><td style="text-align:right;font-weight:600">${speedLabel}</td></tr>
<tr><td style="padding:8px 0 16px;color:#666">Address</td><td style="text-align:right;font-weight:600">${d.area}</td></tr>
</table>
<table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;border-top:2px solid #121314">
${itemRows(d.items)}
</table>
<table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin-top:16px">
${totalsBlock(d)}
</table>
<div style="margin-top:28px;text-align:center">
<a href="https://voltt.store/order/${d.orderId}" style="display:inline-block;padding:14px 32px;background:#121314;color:#fff;text-decoration:none;border-radius:10px;font-weight:700;font-size:15px">Track your order</a>
</div>`;
  return {
    subject: `Order confirmed — ${d.orderId}`,
    html: layout(`Order ${d.orderId}`, body),
  };
}

export function paymentReceivedEmail(d: OrderEmailData) {
  const body = `
<h1 style="margin:0 0 8px;font-size:22px;font-weight:700">Payment received</h1>
<p style="margin:0 0 24px;color:#555;font-size:15px;line-height:1.5">
Hi ${d.name}, we've received your payment of <strong>${naira(d.total)}</strong> for order <strong style="font-family:monospace">${d.orderId}</strong>. We're preparing your order now.
</p>
<table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;border-top:2px solid #121314">
${itemRows(d.items)}
</table>
<table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin-top:16px">
${totalsBlock(d)}
</table>
<div style="margin-top:28px;text-align:center">
<a href="https://voltt.store/order/${d.orderId}" style="display:inline-block;padding:14px 32px;background:#121314;color:#fff;text-decoration:none;border-radius:10px;font-weight:700;font-size:15px">Track your order</a>
</div>`;
  return {
    subject: `Payment received — ${d.orderId}`,
    html: layout(`Payment ${d.orderId}`, body),
  };
}
