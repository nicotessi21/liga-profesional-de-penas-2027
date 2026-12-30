"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [dni, setDni] = useState("");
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
        body: JSON.stringify({ dni }),
      });
      const data = await response.json();
      setMessage(data.message || "Si la cuenta tiene un correo verificado, recibirás un enlace.");
    } catch {
      setMessage("No pudimos procesar el pedido. Intentá nuevamente.");
    } finally { setBusy(false); }
  }

  return <main className="account-flow-page"><section className="account-flow-card"><span className="access-eyebrow">LPDP · RECUPERACIÓN DE CUENTA</span><h1>¿OLVIDASTE TU CONTRASEÑA?</h1><p>Ingresá el DNI de tu cuenta. Si tiene un correo de recuperación verificado, te enviaremos un enlace.</p><form onSubmit={submit}><label>DNI<input inputMode="numeric" autoComplete="username" value={dni} onChange={e=>setDni(e.target.value)} placeholder="Tu DNI" required /></label><button className="access-submit" disabled={busy}>{busy ? "ENVIANDO..." : "ENVIAR ENLACE"}</button></form>{message && <p role="status">{message}</p>}<Link href="/acceso">VOLVER AL INGRESO</Link></section></main>;
}
