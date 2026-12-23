import { query } from "../config/db.js";
import { sendMail, mailEnabled, fromAddress } from "./mail.service.js";
import { renderOrderEmail, emailEvents } from "./emailTemplates.js";

const siteUrl = () =>
  (process.env.SITE_URL || (process.env.CLIENT_URL || "").split(",")[0] || "http://localhost:5173").trim().replace(/\/$/, "");

// Fire and forget: never slows down or breaks the order itself
export const notifyOrder = (order, event) => {
  if (!order || !mailEnabled() || !emailEvents.includes(event)) return;
  (async () => {
    const { rows } = await query("SELECT full_name, email FROM users WHERE id = $1", [order.user_id]);
    const customer = rows[0];
    if (!customer?.email) return;
    const name = (customer.full_name || order.ship_full_name || "there").trim().split(/\s+/)[0];
    const mail = renderOrderEmail({ order, name, event, siteUrl: siteUrl(), supportEmail: fromAddress() });
    await sendMail({ to: customer.email, ...mail });
    console.log(`Email "${event}" sent for ${order.order_number}`);
  })().catch((err) => console.error(`Email "${event}" failed for ${order.order_number}:`, err.message || err));
};