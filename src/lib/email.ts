import "server-only";

export async function sendLpdpEmail(to: string, subject: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.LPDP_FROM_EMAIL;
  if (!apiKey || !from) {
    throw new Error("Falta configurar RESEND_API_KEY y LPDP_FROM_EMAIL.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("El proveedor de correo no pudo enviar el mensaje.");
  }
}
