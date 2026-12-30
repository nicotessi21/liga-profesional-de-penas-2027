"use client";

import { useState, type FormEvent } from "react";

export default function EmailTestPage() {
  const [secret, setSecret] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendTest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setStatus("");
    try {
      const response = await fetch("/api/health/email-test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-email-test-secret": secret,
        },
      });
      const result = await response.json();
      setStatus(result.message || "No se pudo completar la prueba.");
    } catch {
      setStatus("No se pudo conectar con la aplicación. Intentá nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#101820] px-6 py-16 text-white">
      <section className="mx-auto max-w-lg rounded-2xl border border-white/10 bg-white/5 p-8">
        <p className="text-sm font-bold tracking-[0.2em] text-amber-400">LPDP 2027</p>
        <h1 className="mt-3 text-3xl font-black">Prueba de correo</h1>
        <p className="mt-3 text-sm leading-6 text-white/70">
          Esta herramienta envía un único correo de prueba a la dirección configurada en Gmail.
          Ingresá la clave de prueba configurada en Vercel.
        </p>
        <form onSubmit={sendTest} className="mt-8 space-y-4">
          <label htmlFor="secret" className="block text-sm font-semibold">Clave privada de prueba</label>
          <input
            id="secret"
            type="password"
            autoComplete="off"
            value={secret}
            onChange={(event) => setSecret(event.target.value)}
            required
            className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-white outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={loading || !secret}
            className="w-full rounded-xl bg-amber-400 px-5 py-3 font-extrabold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "ENVIANDO..." : "ENVIAR CORREO DE PRUEBA"}
          </button>
        </form>
        {status && <p role="status" className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4 text-sm">{status}</p>}
      </section>
    </main>
  );
}
