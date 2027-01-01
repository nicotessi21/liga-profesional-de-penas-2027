"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, Shield, RefreshCw } from "lucide-react";
import { makeShieldDataUrl, type ShieldShape, type ShieldStyle, type ShieldSymbol } from "@/lib/shield";

type Team = {
  id: string;
  name: string;
  nickname: string | null;
  description: string | null;
  shield_url: string | null;
  division: string;
  primary_color: string | null;
  secondary_color: string | null;
  shield_shape: ShieldShape;
  shield_style: ShieldStyle;
  shield_symbol: ShieldSymbol;
};

const shapeOptions: { value: ShieldShape; label: string }[] = [
  { value: "classic", label: "Escudo clásico" },
  { value: "round", label: "Circular" },
  { value: "diamond", label: "Diamante" },
  { value: "square", label: "Cuadrado" },
  { value: "oval", label: "Ovalado" },
  { value: "hexagon", label: "Hexagonal" },
  { value: "triangle", label: "Triangular" },
  { value: "pennant", label: "Estandarte" },
];
const styleOptions: { value: ShieldStyle; label: string }[] = [
  { value: "vertical-stripes", label: "Franjas verticales" },
  { value: "horizontal-band", label: "Una franja horizontal" },
  { value: "horizontal-stripes", label: "Franjas horizontales" },
  { value: "split", label: "Dos mitades verticales" },
  { value: "center-band", label: "Banda central vertical" },
  { value: "diagonal", label: "Corte diagonal" },
  { value: "chevron", label: "V / Chevron" },
  { value: "cross", label: "Cruz" },
  { value: "quarters", label: "Cuatro cuarteles" },
  { value: "solid", label: "Color pleno" },
];
const symbolOptions: { value: ShieldSymbol; label: string }[] = [
  { value: "flame", label: "Llama" },
  { value: "star", label: "Estrella" },
  { value: "trophy", label: "Copa / Trofeo" },
  { value: "laurel", label: "Laurel" },
  { value: "lightning", label: "Rayo" },
  { value: "skull", label: "Calavera" },
  { value: "fist", label: "Puño" },
  { value: "eagle", label: "Águila" },
  { value: "crown", label: "Corona" },
  { value: "ball", label: "Pelota" },
  { value: "grill", label: "Parrilla" },
  { value: "monogram", label: "Siglas de la peña" },
];

export default function MyTeamPage() {
  const [team, setTeam] = useState<Team | null>(null);
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [description, setDescription] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#E63946");
  const [secondaryColor, setSecondaryColor] = useState("#14213D");
  const [shieldShape, setShieldShape] = useState<ShieldShape>("classic");
  const [shieldStyle, setShieldStyle] = useState<ShieldStyle>("vertical-stripes");
  const [shieldSymbol, setShieldSymbol] = useState<ShieldSymbol>("flame");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const initials = name.trim().split(/\\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase() || "LP";
  const previewShield = makeShieldDataUrl(shieldShape, shieldStyle, shieldSymbol, primaryColor, secondaryColor, initials);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/team/me", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo cargar tu peña.");
      const current = result.team as Team;
      setTeam(current);
      setName(current.name || "");
      setNickname(current.nickname || "");
      setDescription(current.description || "");
      setPrimaryColor(current.primary_color || "#E63946");
      setSecondaryColor(current.secondary_color || "#14213D");
      setShieldShape(current.shield_shape || "classic");
      setShieldStyle(current.shield_style || "vertical-stripes");
      setShieldSymbol(current.shield_symbol || "flame");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/team/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, nickname, description, primaryColor, secondaryColor, shieldShape, shieldStyle, shieldSymbol }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudieron guardar los cambios.");
      setTeam(result.team);
      setName(result.team.name || "");
      setNickname(result.team.nickname || "");
      setDescription(result.team.description || "");
      setPrimaryColor(result.team.primary_color || "#E63946");
      setSecondaryColor(result.team.secondary_color || "#14213D");
      setShieldShape(result.team.shield_shape || "classic");
      setShieldStyle(result.team.shield_style || "vertical-stripes");
      setShieldSymbol(result.team.shield_symbol || "flame");
      setNotice("La identidad de tu peña se actualizó correctamente.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="my-team-page">
      <header className="admin-topbar">
        <Link href="/" className="admin-back"><ArrowLeft size={16}/> VOLVER A LA LIGA</Link>
        <span>LPDP · MI EQUIPO</span>
      </header>
      <div className="my-team-content">
        <div className="my-team-heading">
          <span className="admin-kicker"><Shield size={15}/> IDENTIDAD DE TU PEÑA</span>
          <h1>MI <em>EQUIPO.</em></h1>
          <p>Tu escudo, tus colores y el nombre que va a quedar en la historia de la Liga.</p>
        </div>
        {loading ? <div className="admin-empty">CARGANDO TU PEÑA...</div> : error && !team ? (
          <div className="admin-error">{error}<Link href="/acceso">INGRESAR</Link></div>
        ) : team ? (
          <div className="my-team-layout">
            <section className="my-team-preview">
              <img src={previewShield} alt={`Escudo de ${name || team.name}`} />
              <span>DIVISIÓN ACTUAL</span>
              <b>{team.division === "Primera" ? "PRIMERA A" : "B NACIONAL"}</b>
              <small>EL FUEGO NOS UNE</small>
            </section>
            <form className="my-team-form" onSubmit={save}>
              <div><span>DATOS DEL EQUIPO</span><h2>EDITAR IDENTIDAD</h2></div>
              <label>NOMBRE DE LA PEÑA<input required maxLength={40} value={name} onChange={e => setName(e.target.value)} /></label>
              <label>APODO<input maxLength={50} value={nickname} onChange={e => setNickname(e.target.value)} placeholder="Un apodo para tu peña" /></label>
              <label>LEMA / DESCRIPCIÓN<textarea rows={3} maxLength={160} value={description} onChange={e => setDescription(e.target.value)} placeholder="La frase que representa a tu equipo" /></label>

              <div className="my-team-editor-heading"><span>DISEÑÁ TU ESCUDO</span><small>La vista previa se actualiza al instante.</small></div>
              <div className="my-team-form-grid">
                <label>FORMA<select value={shieldShape} onChange={e => setShieldShape(e.target.value as ShieldShape)}>{shapeOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
                <label>DISEÑO<select value={shieldStyle} onChange={e => setShieldStyle(e.target.value as ShieldStyle)}>{styleOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
              </div>
              <label>SÍMBOLO O INSIGNIA<select value={shieldSymbol} onChange={e => setShieldSymbol(e.target.value as ShieldSymbol)}>{symbolOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
              <div className="my-team-color-grid">
                <label>COLOR PRINCIPAL<input type="color" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} /></label>
                <label>COLOR SECUNDARIO<input type="color" value={secondaryColor} onChange={e => setSecondaryColor(e.target.value)} /></label>
              </div>

              <p>Los cambios se aplican únicamente a tu peña. Tu división y tus puntos oficiales no se pueden modificar desde acá.</p>
              {error ? <div className="admin-error">{error}</div> : null}
              {notice ? <div className="admin-role-success">{notice}</div> : null}
              <button className="score-primary" disabled={saving}>{saving ? "GUARDANDO..." : <><Save size={15}/> GUARDAR CAMBIOS</>}</button>
              <button className="admin-refresh" type="button" onClick={() => void load()} disabled={saving}><RefreshCw size={14}/> RECARGAR DATOS</button>
            </form>
          </div>
        ) : null}
      </div>
    </main>
  );
}
