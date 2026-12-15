import { env } from "../config/env.js";

export async function sendPasswordResetEmail(to, link) {
  if (env.NODE_ENV !== "production") {
    console.log(`[DEV EMAIL] Password reset for ${to}: ${link}`);
    return;
  }
  // Production: connect a real provider here (Resend, SendGrid, Postmark, or nodemailer + SMTP).
  throw new Error("Email provider not configured");
}