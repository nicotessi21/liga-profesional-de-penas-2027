"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Flame, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";

type Mode = "login" | "register";
type ShieldShape = "classic" | "round" | "diamond" | "square" | "oval" | "hexagon" | "triangle" | "pennant";
type ShieldStyle = "split" | "diagonal" | "solid" | "vertical-stripes" | "horizontal-band" | "horizontal-stripes" | "chevron" | "cross" | "quarters" | "center-band";
type ShieldSymbol = "flame" | "star" | "grill" | "ball" | "crown" | "trophy" | "laurel" | "lightning" | "skull" | "fist" | "eagle" | "monogram";

const symbols: Record<ShieldSymbol, string> = {
  flame: "🔥", star: "★", grill: "♨", ball: "⚽", crown: "♛",
  trophy: "🏆", laurel: "❧", lightning: "⚡", skull: "☠",
  fist: "✊", eagle: "🦅", monogram: "AB",
};

const shapeClips: Record<ShieldShape, string> = {
  classic: "polygon(8% 0, 92% 0, 92% 68%, 50% 100%, 8% 68%)",
  round: "circle(50%)",
  diamond: "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)",
  square: "inset(0 round 5px)",
  oval: "ellipse(50% 50% at 50% 50%)",
  hexagon: "polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)",
  triangle: "polygon(50% 0, 100% 100%, 0 100%)",
  pennant: "polygon(5% 0, 95% 0, 95% 65%, 50% 100%, 5% 65%)",
};

export default function AccesoPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [dni, setDni] = useState("");
  const [recoveryEmail, setRecoveryEmail] = useState("");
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
  const [shieldStyle, setShieldStyle] = useState<ShieldStyle>("vertical-stripes");
  const [shieldSymbol, setShieldSymbol] = useState<ShieldSymbol>("flame");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const initials = useMemo(
    () => (teamName.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("") || "LP").toUpperCase(),
    [teamName]
  );

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("registro") === "1") {
      setMode("register");
    }
  }, []);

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
        : { dni, password, confirmPassword, recoveryEmail, firstName, lastName, teamName, nickname, motto, primaryColor, secondaryColor, shieldShape, shieldStyle, shieldSymbol };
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
      if (mode === "register") {
        setMessage("Te enviamos un correo para verificar tu dirección. Revisá tu bandeja de entrada y spam antes de ingresar.");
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
              <ShieldCheck size={16}/>
              <span><b>REGISTRO DE PARTICIPANTES</b> Completá tus datos, creá tu peña y diseñá su escudo. Tu información personal es privada.</span>
            </div>
          )}
          <form className="access-form" onSubmit={handleSubmit}>
            {mode === "register" && (
              <>
                <div className="access-form-grid">
                  <label>NOMBRE<input value={firstName} onChange={e=>setFirstName(e.target.value)} placeholder="Tu nombre" autoComplete="given-name" required /></label>
                  <label>APELLIDO<input value={lastName} onChange={e=>setLastName(e.target.value)} placeholder="Tu apellido" autoComplete="family-name" required /></label>
                </div>
                <label>MAIL DE RECUPERACIÓN<input type="email" value={recoveryEmail} onChange={e=>setRecoveryEmail(e.target.value)} placeholder="tunombre@correo.com" autoComplete="email" maxLength={254} required /><small className="access-field-help">Es privado. Lo usaremos para verificar tu cuenta y recuperar tu contraseña.</small></label>
                <label>NOMBRE DE LA PEÑA<input value={teamName} onChange={e=>setTeamName(e.target.value)} placeholder="Ej. Los del Fuego" maxLength={40} required /></label>
                <label>APODO DE LA PEÑA (OPCIONAL)<input value={nickname} onChange={e=>setNickname(e.target.value)} placeholder="Ej. La banda del asado" maxLength={50} /></label>
                <label>LEMA (OPCIONAL)<input value={motto} onChange={e=>setMotto(e.target.value)} placeholder="Ej. Siempre al punto" maxLength={160} /></label>
                <div className="access-card-heading"><span className="access-eyebrow">DISEÑÁ TU ESCUDO</span></div>
                <div className="access-form-grid">
                  <label>FORMA<select value={shieldShape} onChange={e=>setShieldShape(e.target.value as ShieldShape)}>
                    <option value="classic">Escudo clásico</option><option value="round">Circular</option><option value="diamond">Diamante</option><option value="square">Cuadrado</option><option value="oval">Ovalado</option><option value="hexagon">Hexagonal</option><option value="triangle">Triangular</option><option value="pennant">Estandarte</option>
                  </select></label>
                  <label>DISEÑO DE FRANJAS<select value={shieldStyle} onChange={e=>setShieldStyle(e.target.value as ShieldStyle)}>
                    <option value="vertical-stripes">Franjas verticales</option><option value="horizontal-band">Una franja horizontal</option><option value="horizontal-stripes">Franjas horizontales</option><option value="split">Dos mitades verticales</option><option value="center-band">Banda central vertical</option><option value="diagonal">Corte diagonal</option><option value="chevron">V / Chevron</option><option value="cross">Cruz</option><option value="quarters">Cuatro cuarteles</option><option value="solid">Color pleno</option>
                  </select></label>
                </div>
                <label>SÍMBOLO O INSIGNIA<select value={shieldSymbol} onChange={e=>setShieldSymbol(e.target.value as ShieldSymbol)}>
                  <option value="flame">🔥 Llama</option><option value="star">★ Estrella</option><option value="trophy">🏆 Copa / Trofeo</option><option value="laurel">❧ Laurel</option><option value="lightning">⚡ Rayo</option><option value="skull">☠ Calavera</option><option value="fist">✊ Puño</option><option value="eagle">🦅 Águila</option><option value="crown">♛ Corona</option><option value="ball">⚽ Pelota</option><option value="grill">♨ Parrilla</option><option value="monogram">AB Siglas de la peña</option>
                </select></label>
                <div className="access-color-row">
                  <label>COLOR PRINCIPAL<input type="color" value={primaryColor} onChange={e=>setPrimaryColor(e.target.value)} /></label>
                  <label>COLOR SECUNDARIO<input type="color" value={secondaryColor} onChange={e=>setSecondaryColor(e.target.value)} /></label>
                  <div className="access-crest-preview" style={{
                    background:
                      shieldStyle === "solid" ? primaryColor :
                      shieldStyle === "diagonal" ? `linear-gradient(135deg, ${primaryColor} 50%, ${secondaryColor} 50%)` :
                      shieldStyle === "vertical-stripes" ? `repeating-linear-gradient(90deg, ${primaryColor} 0 18%, ${secondaryColor} 18% 36%)` :
                      shieldStyle === "horizontal-band" ? `linear-gradient(180deg, ${primaryColor} 0 35%, ${secondaryColor} 35% 65%, ${primaryColor} 65% 100%)` :
                      shieldStyle === "horizontal-stripes" ? `repeating-linear-gradient(180deg, ${primaryColor} 0 18%, ${secondaryColor} 18% 36%)` :
                      shieldStyle === "center-band" ? `linear-gradient(90deg, ${primaryColor} 0 35%, ${secondaryColor} 35% 65%, ${primaryColor} 65% 100%)` :
                      shieldStyle === "chevron" ? `linear-gradient(135deg, ${primaryColor} 0 50%, ${secondaryColor} 50% 100%)` :
                      shieldStyle === "cross" ? `linear-gradient(180deg, transparent 0 35%, ${secondaryColor} 35% 65%, transparent 65%), linear-gradient(90deg, ${primaryColor} 0 35%, ${secondaryColor} 35% 65%, ${primaryColor} 65%)` :
                      shieldStyle === "quarters" ? `conic-gradient(${primaryColor} 0 25%, ${secondaryColor} 0 50%, ${primaryColor} 0 75%, ${secondaryColor} 0)` :
                      `linear-gradient(90deg, ${primaryColor} 50%, ${secondaryColor} 50%)`,
                    color: "#FFFFFF",
                    borderColor: "#FFFFFF",
                    clipPath: shapeClips[shieldShape],
                    borderRadius: shieldShape === "round" || shieldShape === "oval" ? "50%" : "0",
                  }}>
                    <span style={{textShadow:"0 1px 5px #000"}}>{shieldSymbol === "monogram" ? initials : symbols[shieldSymbol]}</span>
                    {shieldSymbol !== "monogram" && <small>{initials}</small>}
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
            <button className="access-submit" type="submit" disabled={busy}>{busy ? "PROCESANDO..." : mode === "login" ? "INGRESAR A LA LIGA" : "CREAR CUENTA"}</button>
          </form>
          {mode === "login" && <div className="access-forgot"><Link href="/recuperar">¿OLVIDASTE TU CONTRASEÑA?</Link><Link href="/reenviar-verificacion">¿NO TE LLEGÓ EL CORREO DE VERIFICACIÓN?</Link></div>}
          <div className="access-security"><LockKeyhole size={13}/> ACCESO PROTEGIDO · DATOS PERSONALES PRIVADOS</div>
          <div className="access-foot"><UserRound size={13}/> ¿Todavía no tenés cuenta? <button type="button" onClick={()=>{setMode(mode === "login" ? "register" : "login");setMessage("");}}>{mode === "login" ? "Conocé el registro" : "Volver al ingreso"}</button></div>
        </div>
      </section>
      <footer className="access-footer">© 2027 LIGA PROFESIONAL DE PEÑAS <span>EL FUEGO NOS UNE</span></footer>
    </main>
  );
}
