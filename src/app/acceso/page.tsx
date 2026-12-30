"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Flame, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";

type Mode = "login" | "register";

export default function AccesoPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [dni, setDni] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [nickname, setNickname] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#E63946");
  const [secondaryColor, setSecondaryColor] = useState("#14213D");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload = mode === "login"
        ? { dni, password }
        : { dni, password, firstName, lastName, teamName, nickname, primaryColor, secondaryColor };
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "No se pudo completar la operación.");
        return;
      }
      window.location.href = "/";
    } catch {
      setMessage("No pudimos comunicarnos con el servidor. Intentá nuevamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="access-page">
      <div className="access-topline">
        <Link href="/" className="access-back"><ArrowLeft size={16}/> VOLVER A LA LIGA</Link>
        <span>LPDP · TEMPORADA 2027</span>
      </div>
      <section className="access-layout">
        <div className="access-brand-panel">
          <Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="Escudo de la Liga Profesional de Peñas" width={190} height={190} priority />
          <span className="access-kicker">LIGA PROFESIONAL DE PEÑAS</span>
          <h1>EL FUEGO<br/><em>NOS UNE.</em></h1>
          <p>La competencia se vive en la mesa, se define en cada juntada y queda en la historia.</p>
          <div className="access-brand-foot"><Flame size={15}/> COMPETENCIA · COMUNIDAD · TRADICIÓN</div>
        </div>
        <div className="access-card">
          <div className="access-card-heading">
            <span className="access-eyebrow"><ShieldCheck size={14}/> ÁREA DE PARTICIPANTES</span>
            <h2>{mode === "login" ? "BIENVENIDO DE NUEVO." : "SUMATE A LA LIGA."}</h2>
            <p>{mode === "login" ? "Ingresá con tu DNI y contraseña para continuar." : "Registrá tus datos y empezá a crear la identidad de tu peña."}</p>
          </div>
          <div className="access-tabs">
            <button type="button" className={mode === "login" ? "selected" : ""} onClick={() => { setMode("login"); setMessage(""); }}>INGRESAR</button>
            <button type="button" className={mode === "register" ? "selected" : ""} onClick={() => { setMode("register"); setMessage(""); }}>REGISTRARME</button>
          </div>
          {mode === "register" && (
            <div className="registration-notice">
              <LockKeyhole size={16}/>
              <span><b>INSCRIPCIONES EN PREPARACIÓN</b> El registro todavía está cerrado mientras terminamos las pruebas. Podés conocer el formulario, pero aún no crear una cuenta.</span>
            </div>
          )}
          <form className="access-form" onSubmit={handleSubmit}>
            {mode === "register" && (
              <>
                <div className="access-form-grid">
                  <label>NOMBRE<input value={firstName} onChange={e=>setFirstName(e.target.value)} placeholder="Tu nombre" autoComplete="given-name" required disabled /></label>
                  <label>APELLIDO<input value={lastName} onChange={e=>setLastName(e.target.value)} placeholder="Tu apellido" autoComplete="family-name" required disabled /></label>
                </div>
                <label>NOMBRE DE LA PEÑA<input value={teamName} onChange={e=>setTeamName(e.target.value)} placeholder="Ej. Los del Fuego" required disabled /></label>
                <label>APODO / LEMA (OPCIONAL)<input value={nickname} onChange={e=>setNickname(e.target.value)} placeholder="Ej. Siempre al punto" disabled /></label>
                <div className="access-color-row">
                  <label>COLOR PRINCIPAL<input type="color" value={primaryColor} onChange={e=>setPrimaryColor(e.target.value)} disabled /></label>
                  <label>COLOR SECUNDARIO<input type="color" value={secondaryColor} onChange={e=>setSecondaryColor(e.target.value)} disabled /></label>
                  <div className="access-crest-preview" style={{background:primaryColor,color:secondaryColor,borderColor:secondaryColor}}><span>{(teamName.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("") || "LP").toUpperCase()}</span></div>
                </div>
              </>
            )}
            <label>DNI<input inputMode="numeric" autoComplete="username" value={dni} onChange={e=>setDni(e.target.value)} placeholder="Ingresá tu DNI" required /></label>
            <label>CONTRASEÑA
              <span className="password-wrap"><input type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode === "login" ? "Tu contraseña" : "Mínimo 10 caracteres"} minLength={mode === "login" ? 1 : 10} required /><button type="button" onClick={()=>setShowPassword(!showPassword)} aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span>
            </label>
            {message && <div className="access-message" role="alert">{message}</div>}
            <button className="access-submit" type="submit" disabled={busy || mode === "register"}>{busy ? "PROCESANDO..." : mode === "login" ? "INGRESAR A LA LIGA" : "REGISTRO PRÓXIMAMENTE"}</button>
          </form>
          <div className="access-security"><LockKeyhole size={13}/> ACCESO PROTEGIDO · DATOS PERSONALES PRIVADOS</div>
          <div className="access-foot"><UserRound size={13}/> ¿Todavía no tenés cuenta? <button type="button" onClick={()=>{setMode(mode === "login" ? "register" : "login");setMessage("");}}>{mode === "login" ? "Conocé el registro" : "Volver al ingreso"}</button></div>
        </div>
      </section>
      <footer className="access-footer">© 2027 LIGA PROFESIONAL DE PEÑAS <span>EL FUEGO NOS UNE</span></footer>
    </main>
  );
}
