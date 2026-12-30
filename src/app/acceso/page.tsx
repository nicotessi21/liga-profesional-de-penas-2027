"use client";

import { FormEvent, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Flame, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";

type Mode = "login" | "register";
type ShieldShape = "classic" | "round" | "diamond";
type ShieldStyle = "split" | "diagonal" | "solid";
type ShieldSymbol = "flame" | "star" | "grill" | "ball" | "crown";

const symbols: Record<ShieldSymbol, string> = {
  flame: "🔥",
  star: "★",
  grill: "♨",
  ball: "⚽",
  crown: "♛",
};

export default function AccesoPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [dni, setDni] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [nickname, setNickname] = useState("");
  const [motto, setMotto] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#E63946");
  const [secondaryColor, setSecondaryColor] = useState("#14213D");
  const [shieldShape, setShieldShape] = useState<ShieldShape>("classic");
  const [shieldStyle, setShieldStyle] = useState<ShieldStyle>("split");
  const [shieldSymbol, setShieldSymbol] = useState<ShieldSymbol>("flame");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const initials = useMemo(
    () => (teamName.trim().split(/\\s+/).slice(0, 2).map((word) => word[0]).join("") || "LP").toUpperCase(),
    [teamName]
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (mode === "register" && password !== confirmPassword) {
      setMessage("Las contraseñas no coinciden.");
      return;
    }
    setBusy(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload = mode === "login"
        ? { dni, password }
        : { dni, password, confirmPassword, firstName, lastName, teamName, nickname, motto, primaryColor, secondaryColor, shieldShape, shieldStyle, shieldSymbol };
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
            <p>{mode === "login" ? "Ingresá con tu DNI y contraseña para continuar." : "Registrá tus datos y diseñá la identidad de tu peña."}</p>
          </div>
          <div className="access-tabs">
            <button type="button" className={mode === "login" ? "selected" : ""} onClick={() => { setMode("login"); setMessage(""); }}>INGRESAR</button>
            <button type="button" className={mode === "register" ? "selected" : ""} onClick={() => { setMode("register"); setMessage(""); }}>REGISTRARME</button>
          </div>
          {mode === "register" && (
            <div className="registration-notice">
              <LockKeyhole size={16}/>
              <span><b>INSCRIPCIONES EN PREPARACIÓN</b> El registro todavía está cerrado mientras terminamos las pruebas. Podés diseñar tu peña, pero aún no crear una cuenta.</span>
            </div>
          )}
          <form className="access-form" onSubmit={handleSubmit}>
            {mode === "register" && (
              <>
                <div className="access-form-grid">
                  <label>NOMBRE<input value={firstName} onChange={e=>setFirstName(e.target.value)} placeholder="Tu nombre" autoComplete="given-name" required /></label>
                  <label>APELLIDO<input value={lastName} onChange={e=>setLastName(e.target.value)} placeholder="Tu apellido" autoComplete="family-name" required /></label>
                </div>
                <label>NOMBRE DE LA PEÑA<input value={teamName} onChange={e=>setTeamName(e.target.value)} placeholder="Ej. Los del Fuego" maxLength={40} required /></label>
                <label>APODO DE LA PEÑA (OPCIONAL)<input value={nickname} onChange={e=>setNickname(e.target.value)} placeholder="Ej. La banda del asado" maxLength={50} /></label>
                <label>LEMA (OPCIONAL)<input value={motto} onChange={e=>setMotto(e.target.value)} placeholder="Ej. Siempre al punto" maxLength={160} /></label>
                <div className="access-card-heading"><span className="access-eyebrow">DISEÑÁ TU ESCUDO</span></div>
                <div className="access-form-grid">
                  <label>FORMA<select value={shieldShape} onChange={e=>setShieldShape(e.target.value as ShieldShape)}><option value="classic">Clásico</option><option value="round">Circular</option><option value="diamond">Diamante</option></select></label>
                  <label>ESTILO<select value={shieldStyle} onChange={e=>setShieldStyle(e.target.value as ShieldStyle)}><option value="split">Dos mitades</option><option value="diagonal">Diagonal</option><option value="solid">Color pleno</option></select></label>
                </div>
                <label>SÍMBOLO<select value={shieldSymbol} onChange={e=>setShieldSymbol(e.target.value as ShieldSymbol)}><option value="flame">🔥 Fuego</option><option value="star">★ Estrella</option><option value="grill">♨ Parrilla</option><option value="ball">⚽ Fútbol</option><option value="crown">♛ Corona</option></select></label>
                <div className="access-color-row">
                  <label>COLOR PRINCIPAL<input type="color" value={primaryColor} onChange={e=>setPrimaryColor(e.target.value)} /></label>
                  <label>COLOR SECUNDARIO<input type="color" value={secondaryColor} onChange={e=>setSecondaryColor(e.target.value)} /></label>
                  <div className="access-crest-preview" style={{
                    background: shieldStyle === "solid" ? primaryColor : shieldStyle === "diagonal" ? `linear-gradient(135deg, ${primaryColor} 50%, ${secondaryColor} 50%)` : `linear-gradient(90deg, ${primaryColor} 50%, ${secondaryColor} 50%)`,
                    color: "#FFFFFF",
                    borderColor: "#FFFFFF",
                    clipPath: shieldShape === "round" ? "circle(50%)" : shieldShape === "diamond" ? "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)" : "polygon(8% 0, 92% 0, 92% 68%, 50% 100%, 8% 68%)",
                    borderRadius: shieldShape === "round" ? "50%" : "0",
                  }}>
                    <span style={{textShadow:"0 1px 5px #000"}}>{symbols[shieldSymbol]}</span>
                    <small>{initials}</small>
                  </div>
                </div>
              </>
            )}
            <label>DNI<input inputMode="numeric" autoComplete="username" value={dni} onChange={e=>setDni(e.target.value)} placeholder="Ingresá tu DNI" required /></label>
            <label>CONTRASEÑA
              <span className="password-wrap"><input type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode === "login" ? "Tu contraseña" : "Mínimo 10 caracteres"} minLength={mode === "login" ? 1 : 10} required /><button type="button" onClick={()=>setShowPassword(!showPassword)} aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span>
            </label>
            {mode === "register" && <label>REPETIR CONTRASEÑA<input type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Volvé a escribir tu contraseña" minLength={10} required /></label>}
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
