"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setToken(new URLSearchParams(window.location.search).get("token") || ""); }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo cambiar la contraseña.");
      setDone(true);
      setMessage("Tu contraseña se actualizó correctamente. Ya podés ingresar.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo cambiar la contraseña.");
    } finally { setBusy(false); }
  }

  return <main className="account-flow-page"><section className="account-flow-card"><span className="access-eyebrow">LPDP · SEGURIDAD</span><h1>NUEVA CONTRASEÑA</h1>{done ? <p>{message}</p> : <form onSubmit={submit}><label>NUEVA CONTRASEÑA<input type="password" autoComplete="new-password" minLength={10} maxLength={72} value={password} onChange={e=>setPassword(e.target.value)} required /></label><label>REPETIR CONTRASEÑA<input type="password" autoComplete="new-password" minLength={10} maxLength={72} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} required /></label><button className="access-submit" disabled={busy || !token}>{busy ? "GUARDANDO..." : "CAMBIAR CONTRASEÑA"}</button>{message && <p role="alert">{message}</p>}</form>}{done && <Link href="/acceso">IR AL INGRESO</Link>}{!done && <Link href="/recuperar">SOLICITAR OTRO ENLACE</Link>}</section></main>;
}
