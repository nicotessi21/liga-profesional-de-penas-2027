import "server-only";
import nodemailer from "nodemailer";

function createGmailTransporter() {
  const gmailUser = process.env.GMAIL_USER;
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

  if (!gmailUser || !gmailAppPassword) {
    throw new Error("Falta configurar GMAIL_USER y GMAIL_APP_PASSWORD.");
  }

  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: gmailAppPassword.replace(/\\s/g, ""),
    },
  });
}

export async function verifyLpdpEmailConnection() {
  const transporter = createGmailTransporter();
  await transporter.verify();
}

export async function sendLpdpEmail(to: string, subject: string, html: string) {
  const gmailUser = process.env.GMAIL_USER;
  if (!gmailUser) throw new Error("Falta configurar GMAIL_USER.");

  const transporter = createGmailTransporter();
  await transporter.sendMail({
    from: { name: "Liga Profesional de Peñas", address: gmailUser },
    to,
    subject,
    html,
  });
}
