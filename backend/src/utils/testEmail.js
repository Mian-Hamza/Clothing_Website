import dotenv from "dotenv";
dotenv.config();

import { mailEnabled, sendMail, fromAddress } from "../services/mail.service.js";
import { renderOrderEmail } from "../services/emailTemplates.js";

const to = process.argv[2];
const sample = process.argv.includes("--order");

if (!to) {
  console.log("Usage: node src/utils/testEmail.js you@example.com [--order]");
  process.exit(1);
}
if (!mailEnabled()) {
  console.log("Email is not configured. Check EMAIL_DRIVER and the SMTP_* (or GMAIL_*) values in backend/.env");
  process.exit(1);
}

const order = {
  order_number: "FN-20261231-ABC123", created_at: new Date().toISOString(), payment_method: "cod",
  subtotal: 9000, shipping_fee: 250, total: 9250,
  ship_full_name: "Test Customer", ship_phone: "03001234567", ship_line1: "House 12, Street 4, Gulberg",
  ship_city: "Lahore", ship_state: "Punjab",
  items: [{ product_name: "Classic Linen Shirt", size: "M", color: "Sand", quantity: 2, unit_price: 4500, line_total: 9000, image_url: null, product_slug: "classic-linen-shirt" }],
};

try {
  if (sample) {
    for (const event of ["placed", "shipped", "delivered"]) {
      const mail = renderOrderEmail({ order, name: "Test", event, siteUrl: process.env.SITE_URL || "http://localhost:5173", supportEmail: fromAddress() });
      await sendMail({ to, ...mail });
      console.log(`Sent sample "${event}" email`);
    }
  } else {
    await sendMail({ to, subject: "Funoon test email", html: "<p>It works!</p>", text: "It works!" });
    console.log("Sent. Check the inbox (and spam folder).");
  }
} catch (err) {
  console.error("FAILED:", err.message || err);
  process.exit(1);
}