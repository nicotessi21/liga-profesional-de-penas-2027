import "server-only";
import nodemailer from "nodemailer";

export async function sendLpdpEmail(to: string, subject: string, html: string) {
  const gmailUser = process.env.GMAIL_USER;
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

  if (!gmailUser || !gmailAppPassword) {
    throw new Error("Falta configurar GMAIL_USER y GMAIL_APP_PASSWORD.");
  }

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: gmailAppPassword.replace(/\\s/g, ""),
    },
  });

  await transporter.sendMail({
    from: { name: "Liga Profesional de Peñas", address: gmailUser },
    to,
    subject,
    html,
  });
}
