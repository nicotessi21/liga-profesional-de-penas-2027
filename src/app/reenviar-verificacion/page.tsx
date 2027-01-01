"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export default function ResendVerificationPage() {
  const [dni, setDni] = useState("");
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
        body: JSON.stringify({ dni }),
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
        <p>Ingresá tu DNI y, si tu cuenta todavía necesita verificación, enviaremos un nuevo enlace al correo registrado.</p>
        <form onSubmit={submit}>
          <label>DNI<input inputMode="numeric" autoComplete="username" value={dni} onChange={event => setDni(event.target.value)} placeholder="Tu DNI" required /></label>
          <button className="access-submit" disabled={busy}>{busy ? "ENVIANDO..." : "REENVIAR VERIFICACIÓN"}</button>
        </form>
        {message && <p role="status">{message}</p>}
        <Link href="/acceso">VOLVER AL INGRESO</Link>
      </section>
    </main>
  );
}
