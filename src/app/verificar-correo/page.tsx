"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function VerifyEmailPage() {
  const [message, setMessage] = useState("Verificando tu correo...");
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token") || "";
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo verificar el correo.");
      setOk(true);
      setMessage("¡Correo verificado! Ya podés ingresar con tu email y contraseña.");
    }).catch(error => setMessage(error instanceof Error ? error.message : "No se pudo verificar el correo."));
  }, []);

  return <main className="account-flow-page"><section className="account-flow-card"><span className="access-eyebrow">LIGA PROFESIONAL DE PEÑAS</span><h1>VERIFICACIÓN DE CORREO</h1><p>{message}</p>{ok && <Link href="/acceso">IR AL INGRESO</Link>}{!ok && <Link href="/acceso">VOLVER AL ACCESO</Link>}</section></main>;
}
