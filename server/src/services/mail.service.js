// src/services/mail.service.js
import nodemailer from "nodemailer";

let transporter;
const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
    });
  }
  return transporter;
};

export async function sendOtpMail(to, code, purpose) {
  const action = purpose === "signup" ? "verify your email" : "log in";
  await getTransporter().sendMail({
    from: `"Restaurant" <${process.env.GMAIL_USER}>`,
    to,
    subject: `Your OTP: ${code}`,
    text: `Use ${code} to ${action}. It expires in 10 minutes. Do not share it with anyone.`,
  });
}