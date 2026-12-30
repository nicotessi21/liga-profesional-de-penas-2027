"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Save, Shield, RefreshCw } from "lucide-react";

type Team = { id: string; name: string; nickname: string | null; description: string | null; shield_url: string | null; division: string; primary_color: string | null; secondary_color: string | null };

export default function MyTeamPage() {
  const [team,setTeam] = useState<Team | null>(null);
  const [name,setName] = useState("");
  const [nickname,setNickname] = useState("");
  const [description,setDescription] = useState("");
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/team/me",{cache:"no-store"});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo cargar tu peña.");
      setTeam(result.team);
      setName(result.team.name || "");
      setNickname(result.team.nickname || "");
      setDescription(result.team.description || "");
    } catch (err) { setError(err instanceof Error ? err.message : "Ocurrió un error inesperado."); }
    finally { setLoading(false); }
  }

  useEffect(()=>{ void load(); },[]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/team/me",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,nickname,description})});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudieron guardar los cambios.");
      setTeam(result.team); setName(result.team.name || ""); setNickname(result.team.nickname || ""); setDescription(result.team.description || "");
      setNotice("La identidad de tu peña se actualizó correctamente.");
    } catch (err) { setError(err instanceof Error ? err.message : "Ocurrió un error inesperado."); }
    finally { setSaving(false); }
  }

  return <main className="my-team-page">
    <header className="admin-topbar"><Link href="/" className="admin-back"><ArrowLeft size={16}/> VOLVER A LA LIGA</Link><span>LPDP · MI EQUIPO</span></header>
    <div className="my-team-content">
      <div className="my-team-heading"><span className="admin-kicker"><Shield size={15}/> IDENTIDAD DE TU PEÑA</span><h1>MI <em>EQUIPO.</em></h1><p>Tu escudo, tus colores y el nombre que va a quedar en la historia de la Liga.</p></div>
      {loading ? <div className="admin-empty">CARGANDO TU PEÑA...</div> : error && !team ? <div className="admin-error">{error}<Link href="/acceso">INGRESAR</Link></div> : team ? <div className="my-team-layout">
        <section className="my-team-preview">
          {team.shield_url ? <img src={team.shield_url} alt={`Escudo de ${team.name}`}/> : <div className="my-team-no-crest"><Shield size={56}/></div>}
          <span>DIVISIÓN ACTUAL</span><b>{team.division === "Primera" ? "PRIMERA A" : "B NACIONAL"}</b>
          <small>EL FUEGO NOS UNE</small>
        </section>
        <form className="my-team-form" onSubmit={save}>
          <div><span>DATOS DEL EQUIPO</span><h2>EDITAR IDENTIDAD</h2></div>
          <label>NOMBRE DE LA PEÑA<input required maxLength={40} value={name} onChange={e=>setName(e.target.value)} /></label>
          <label>APODO<input maxLength={50} value={nickname} onChange={e=>setNickname(e.target.value)} placeholder="Un apodo para tu peña"/></label>
          <label>LEMA / DESCRIPCIÓN<textarea rows={3} maxLength={160} value={description} onChange={e=>setDescription(e.target.value)} placeholder="La frase que representa a tu equipo"/></label>
          <p>Los cambios se aplican al equipo asociado a tu cuenta. Tu división y tus puntos oficiales no se pueden modificar desde acá.</p>
          {error ? <div className="admin-error">{error}</div> : null}
          {notice ? <div className="admin-role-success">{notice}</div> : null}
          <button className="score-primary" disabled={saving}>{saving ? "GUARDANDO..." : <><Save size={15}/> GUARDAR CAMBIOS</>}</button>
          <button className="admin-refresh" type="button" onClick={()=>void load()} disabled={saving}><RefreshCw size={14}/> RECARGAR DATOS</button>
        </form>
      </div> : null}
    </div>
  </main>;
}
