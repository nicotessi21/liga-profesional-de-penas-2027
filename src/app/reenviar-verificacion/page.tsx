"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export default function ResendVerificationPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo procesar la solicitud.");
      setMessage(data.message || "Si la cuenta necesita verificar su correo, enviaremos un nuevo enlace.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo procesar la solicitud.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="account-flow-page">
      <section className="account-flow-card">
        <span className="access-eyebrow">LPDP · VERIFICACIÓN DE CUENTA</span>
        <h1>¿NO TE LLEGÓ EL CORREO?</h1>
        <p>Ingresá el email con el que te registraste y, si todavía necesita verificación, te enviaremos un nuevo enlace.</p>
        <form onSubmit={submit}>
          <label>EMAIL<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="tunombre@correo.com" required /></label>
          <button className="access-submit" disabled={busy}>{busy ? "ENVIANDO..." : "REENVIAR VERIFICACIÓN"}</button>
        </form>
        {message && <p role="status">{message}</p>}
        <Link href="/acceso">VOLVER AL INGRESO</Link>
      </section>
    </main>
  );
}
