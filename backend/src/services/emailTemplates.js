const C = { charcoal: "#171717", beige: "#F5F0E8", sand: "#C6AD91", sandLight: "#E3D5C3", sandDark: "#A88F72" };
const FLOW = ["Placed", "Confirmed", "Processing", "Shipped", "Delivered"];

const esc = (v) =>
  String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const money = (n) => `Rs. ${Number(n || 0).toLocaleString("en-PK")}`;
const when = (d) =>
  new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

// Email apps handle JPG best, so Cloudinary photos are requested as small JPGs
const emailImage = (url) => {
  if (!/^https:\/\//.test(url || "")) return null;
  if (url.includes("res.cloudinary.com") && url.includes("/image/upload/")) {
    return url.replace("/image/upload/", "/image/upload/f_jpg,q_auto,w_160,c_limit/");
  }
  return url;
};

const EVENTS = {
  placed: {
    step: 0,
    subject: (n, num) => `Thank you, ${n}! We received your order ${num}`,
    headline: (n) => `Thank you, ${n}!`,
    lead: "We've received your order. Our team will call you shortly to confirm it.",
  },
  confirmed: {
    step: 1,
    subject: (n, num) => `Your order ${num} is confirmed`,
    headline: () => "Your order is confirmed",
    lead: "Good news! Your order has been approved and is lined up for packing.",
  },
  processing: {
    step: 2,
    subject: (n, num) => `We're preparing your order ${num}`,
    headline: () => "We're preparing your order",
    lead: "Your items are being carefully checked and packed.",
  },
  shipped: {
    step: 3,
    subject: (n, num) => `Your order ${num} is on its way`,
    headline: () => "Your order is on its way",
    lead: "Your parcel has been handed to the courier. Please keep your phone nearby and have the payment ready.",
  },
  delivered: {
    step: 4,
    subject: (n, num) => `Your order ${num} was delivered`,
    headline: () => "Delivered. Enjoy!",
    lead: "Your order has been delivered. We hope you love it! A quick review means a lot to us.",
  },
  cancelled: {
    step: -1,
    subject: (n, num) => `Your order ${num} was cancelled`,
    headline: () => "Your order was cancelled",
    lead: "Your order has been cancelled and nothing will be charged. If this wasn't expected, just reply to this email.",
  },
  returned: {
    step: -1,
    subject: (n, num) => `Your order ${num} was marked as returned`,
    headline: () => "Your return is recorded",
    lead: "We've recorded this order as returned. If you have any questions, just reply to this email.",
  },
};
export const emailEvents = Object.keys(EVENTS);

const tracker = (step) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:26px 0 6px"><tr>
${FLOW.map((label, i) => {
  const done = i <= step;
  return `<td width="20%" align="center" style="padding:0 3px;vertical-align:top">
    <div style="height:5px;background:${done ? C.charcoal : C.sandLight};border-radius:3px;font-size:0;line-height:0">&nbsp;</div>
    <div style="padding-top:8px;font:${i === step ? "bold" : "normal"} 10px Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:${done ? C.charcoal : "#9a9a9a"}">${done ? "&#10003; " : ""}${label}</div>
  </td>`;
}).join("")}
</tr></table>`;

const itemRow = (i) => {
  const src = emailImage(i.image_url);
  const img = src
    ? `<img src="${esc(src)}" width="64" height="80" alt="" style="display:block;width:64px;height:80px;object-fit:cover;background:${C.sandLight}">`
    : `<div style="width:64px;height:80px;background:${C.sandLight}">&nbsp;</div>`;
  const border = `border-bottom:1px solid ${C.sandLight}`;
  return `<tr>
    <td width="76" style="padding:12px 0;vertical-align:top;${border}">${img}</td>
    <td style="padding:12px;vertical-align:top;${border}">
      <div style="font:18px Georgia,serif;color:${C.charcoal}">${esc(i.product_name)}</div>
      <div style="font:13px Arial,sans-serif;color:#777;padding-top:4px">Size ${esc(i.size)} &middot; ${esc(i.color)} &middot; Qty ${Number(i.quantity)}</div>
    </td>
    <td align="right" style="padding:12px 0;vertical-align:top;font:14px Arial,sans-serif;color:${C.charcoal};${border}">${money(i.line_total)}</td>
  </tr>`;
};

const totalRow = (label, value, strong) =>
  `<tr><td style="padding:4px 0;font:${strong ? "bold 16px" : "14px"} Arial,sans-serif;color:${strong ? C.charcoal : "#555"}">${label}</td>
   <td align="right" style="padding:4px 0;font:${strong ? "bold 16px" : "14px"} Arial,sans-serif;color:${C.charcoal}">${value}</td></tr>`;

export const renderOrderEmail = ({ order, name, event, siteUrl, supportEmail }) => {
  const ev = EVENTS[event];
  const num = order.order_number;
  const subject = ev.subject(name, num);
  const bad = ev.step === -1;
  const freeShip = Number(order.shipping_fee) === 0;
  const payNow = !bad && event !== "delivered" && order.payment_method === "cod";

  const first = (order.items || []).find((i) => i.product_slug);
  const cta =
    event === "delivered" && first
      ? { href: `${siteUrl}/product/${first.product_slug}?review=1#reviews`, label: "Write a review" }
      : { href: `${siteUrl}/account?tab=orders`, label: "Track your order" };

  const status = bad
    ? `<div style="margin-top:22px;padding:14px 18px;background:#FCEBEA;color:#9B2C2C;font:bold 13px Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;text-align:center">Order ${event}</div>`
    : tracker(ev.step);

  const html = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:${C.beige}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.beige}">${esc(ev.lead)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.beige}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff">
  <tr><td align="center" style="background:${C.charcoal};padding:30px 24px">
    <div style="font:28px Georgia,serif;letter-spacing:.32em;color:#ffffff">FUNOON</div>
    <div style="font:11px Arial,sans-serif;letter-spacing:.2em;color:${C.sand};padding-top:8px;text-transform:uppercase">Timeless elegance, tailored for you</div>
  </td></tr>

  <tr><td style="padding:36px 32px 8px" align="center">
    <div style="font:34px Georgia,serif;color:${C.charcoal};line-height:1.2">${esc(ev.headline(name))}</div>
    <div style="font:15px Arial,sans-serif;color:#555;line-height:1.6;padding-top:12px">${esc(ev.lead)}</div>
    <div style="margin-top:20px;display:inline-block;padding:9px 20px;border:1px solid ${C.sand};border-radius:999px;font:13px Arial,sans-serif;color:${C.charcoal}">
      Order <b style="letter-spacing:.04em">${esc(num)}</b> &middot; ${esc(when(order.created_at))}
    </div>
    ${status}
  </td></tr>

  <tr><td style="padding:20px 32px 0">
    <div style="font:11px Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:${C.sandDark};padding-bottom:4px">Order details</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${(order.items || []).map(itemRow).join("")}</table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px">
      ${totalRow("Subtotal", money(order.subtotal))}
      ${totalRow("Shipping", freeShip ? "Free" : money(order.shipping_fee))}
      ${totalRow(payNow ? "Total to pay on delivery" : "Total", money(order.total), true)}
    </table>
  </td></tr>

  <tr><td style="padding:24px 32px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.beige}"><tr><td style="padding:18px 20px;font:14px Arial,sans-serif;color:#444;line-height:1.6">
      <div style="font:11px Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:${C.sandDark};padding-bottom:6px">Delivering to</div>
      <b>${esc(order.ship_full_name)}</b><br>
      ${esc(order.ship_line1)}${order.ship_line2 ? ", " + esc(order.ship_line2) : ""}<br>
      ${esc(order.ship_city)}${order.ship_state ? ", " + esc(order.ship_state) : ""}${order.ship_postal_code ? " " + esc(order.ship_postal_code) : ""}<br>
      Phone: ${esc(order.ship_phone)}<br>
      Payment: ${order.payment_method === "cod" ? "Cash on delivery" : esc(order.payment_method)}
    </td></tr></table>
  </td></tr>

  <tr><td align="center" style="padding:28px 32px 36px">
    <a href="${esc(cta.href)}" style="display:inline-block;background:${C.charcoal};color:#ffffff;padding:15px 34px;font:13px Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;border-radius:999px">${cta.label}</a>
    ${event === "delivered" ? `<div style="padding-top:14px;font:13px Arial,sans-serif"><a href="${esc(siteUrl)}/account?tab=orders" style="color:${C.sandDark}">View your order</a></div>` : ""}
  </td></tr>

  <tr><td align="center" style="background:${C.beige};padding:24px 32px;font:12px Arial,sans-serif;color:#777;line-height:1.7">
    Questions about your order? Just reply to this email or write to <a href="mailto:${esc(supportEmail)}" style="color:${C.sandDark}">${esc(supportEmail)}</a>.<br>
    &copy; ${new Date().getFullYear()} Funoon &middot; Lahore, Pakistan
  </td></tr>
</table>
</td></tr></table></body></html>`;

  const text = [
    ev.headline(name),
    "",
    ev.lead,
    "",
    `Order ${num} (${when(order.created_at)})`,
    !bad ? `Status: ${FLOW[ev.step]} (${FLOW.join(" > ")})` : `Status: ${event}`,
    "",
    ...(order.items || []).map((i) => `- ${i.product_name} | Size ${i.size} | ${i.color} | Qty ${i.quantity} | ${money(i.line_total)}`),
    "",
    `Subtotal: ${money(order.subtotal)}`,
    `Shipping: ${freeShip ? "Free" : money(order.shipping_fee)}`,
    `Total: ${money(order.total)}`,
    "",
    `Delivering to: ${order.ship_full_name}, ${order.ship_line1}, ${order.ship_city}, ${order.ship_phone}`,
    "",
    `${cta.label}: ${cta.href}`,
    `Questions? ${supportEmail}`,
  ].join("\n");

  return { subject, html, text };
};