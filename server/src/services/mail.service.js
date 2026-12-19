// src/services/mail.service.js
import nodemailer from "nodemailer";

let transporter;
const getTransporter = () => {
  if (!transporter) {
    // Test hook: MAIL_TRANSPORT=json captures mail in-memory instead of
    // sending (used by the smoke test; never set in production).
    transporter =
      process.env.MAIL_TRANSPORT === "json"
        ? nodemailer.createTransport({ jsonTransport: true })
        : nodemailer.createTransport({
            service: "gmail",
            auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
          });
  }
  return transporter;
};

// Populated only under MAIL_TRANSPORT=json, for tests.
export const capturedMail = [];

export async function sendOtpMail(to, code, purpose) {
  const action =
    purpose === "signup"
      ? "verify your email"
      : purpose === "whatsapp_change"
        ? "confirm your WhatsApp number change"
        : "log in";
  const info = await getTransporter().sendMail({
    from: `"WTF — Wow Tasty Food" <${process.env.GMAIL_USER || "no-reply@localhost"}>`,
    to,
    // Code only in the body — subjects show in lock-screen previews.
    subject: "Your WTF verification code",
    text: `Use ${code} to ${action}. It expires in 10 minutes. Do not share it with anyone.`,
  });
  if (process.env.MAIL_TRANSPORT === "json") {
    capturedMail.push({ to, code, purpose, message: info.message });
  }
  return info;
}
