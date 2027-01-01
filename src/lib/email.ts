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
    html: `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:24px 12px;background:#eef0f3;font-family:Arial,sans-serif"><div style="max-width:620px;margin:0 auto"><div style="background:#14213d;padding:22px 28px;border-radius:12px 12px 0 0;color:#fff"><div style="font-size:11px;letter-spacing:2px;color:#d9ad48;font-weight:700">LIGA PROFESIONAL DE PEÑAS</div><div style="font-size:22px;font-weight:800;margin-top:8px">EL FUEGO NOS UNE.</div><div style="font-size:10px;letter-spacing:1.5px;color:#cbd5e1;margin-top:6px">COMUNICACIÓN OFICIAL · TEMPORADA 2027</div></div><div style="background:#fff;padding:26px;border:1px solid #e5e7eb;border-top:0;border-bottom:0">${html}</div><div style="background:#14213d;color:#cbd5e1;text-align:center;padding:16px;border-radius:0 0 12px 12px;font-size:10px;letter-spacing:1.5px">© 2027 LIGA PROFESIONAL DE PEÑAS</div></div></body></html>`,
  });
}
