import nodemailer from "nodemailer";

const env = (k, d = "") => process.env[k] || d;
const driver = () => env("EMAIL_DRIVER", "smtp").toLowerCase();

export const fromAddress = () => env("MAIL_FROM_ADDRESS") || env("SMTP_USER");

export const mailEnabled = () => {
  if (driver() === "off") return false;
  if (driver() === "gmail_api") {
    return Boolean(env("GMAIL_CLIENT_ID") && env("GMAIL_CLIENT_SECRET") && env("GMAIL_REFRESH_TOKEN") && fromAddress());
  }
  return Boolean(env("SMTP_USER") && env("SMTP_PASS"));
};

// ---------- SMTP (Gmail app password) ----------
let smtp = null;
const smtpTransport = () => {
  if (!smtp) {
    const port = Number(env("SMTP_PORT", "465"));
    smtp = nodemailer.createTransport({
      host: env("SMTP_HOST", "smtp.gmail.com"),
      port,
      secure: port === 465,
      auth: { user: env("SMTP_USER"), pass: env("SMTP_PASS") },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });
  }
  return smtp;
};

// ---------- Gmail API (HTTPS, works on free hosting) ----------
let token = { value: null, expires: 0 };
const accessToken = async () => {
  if (token.value && Date.now() < token.expires - 60000) return token.value;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env("GMAIL_CLIENT_ID"),
      client_secret: env("GMAIL_CLIENT_SECRET"),
      refresh_token: env("GMAIL_REFRESH_TOKEN"),
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Google token error: ${data.error_description || data.error || res.status}`);
  token = { value: data.access_token, expires: Date.now() + (data.expires_in || 3600) * 1000 };
  return token.value;
};

// nodemailer builds the raw message for us, then we hand it to the Gmail API
const rawBuilder = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "windows" });

const sendViaGmailApi = async (message) => {
  const info = await rawBuilder.sendMail(message);
  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: info.message.toString("base64url") }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Gmail API ${res.status}: ${text.slice(0, 200)}`);
  }
};

export const sendMail = async ({ to, subject, html, text }) => {
  if (!mailEnabled()) return { skipped: true };
  const message = {
    from: { name: env("MAIL_FROM_NAME", "Funoon"), address: fromAddress() },
    to,
    subject,
    html,
    text,
  };
  if (driver() === "gmail_api") await sendViaGmailApi(message);
  else await smtpTransport().sendMail(message);
  return { sent: true };
};