"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      setMessage(data.message || "Si la cuenta tiene un correo verificado, recibirás un enlace.");
    } catch {
      setMessage("No pudimos procesar el pedido. Intentá nuevamente.");
    } finally { setBusy(false); }
  }

  return <main className="account-flow-page"><section className="account-flow-card"><span className="access-eyebrow">LPDP · RECUPERACIÓN DE CUENTA</span><h1>¿OLVIDASTE TU CONTRASEÑA?</h1><p>Ingresá el email con el que te registraste y te enviaremos un enlace para cambiar tu contraseña.</p><form onSubmit={submit}><label>EMAIL<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tunombre@correo.com" required /></label><button className="access-submit" disabled={busy}>{busy ? "ENVIANDO..." : "ENVIAR ENLACE"}</button></form>{message && <p role="status">{message}</p>}<Link href="/acceso">VOLVER AL INGRESO</Link></section></main>;
}
