"use client";

import { useState } from "react";
import { CalendarPlus, X, Send, Trophy } from "lucide-react";

type Kind = "gathering" | "football";

export default function ActivityRequestButtons() {
  const [kind, setKind] = useState<Kind | null>(null);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("20:00");
  const [location, setLocation] = useState("");
  const [host, setHost] = useState("");
  const [menu, setMenu] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function close() {
    if (busy) return;
    setKind(null); setMessage(""); setName(""); setDate(""); setTime("20:00");
    setLocation(""); setHost(""); setMenu(""); setDescription("");
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!kind || busy) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/activity-requests", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, name, eventDate: date, eventTime: time, location, host, menu, description }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo enviar la propuesta.");
      setMessage("¡Propuesta enviada! Quedó pendiente de la aprobación del superadministrador.");
      setName(""); setDate(""); setTime("20:00"); setLocation(""); setHost(""); setMenu(""); setDescription("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo enviar la propuesta.");
    } finally { setBusy(false); }
  }

  return <>
    <div className="activity-request-actions">
      <button type="button" className="activity-request-button gathering" onClick={() => { setKind("gathering"); setMessage(""); }}>
        <CalendarPlus size={19}/><span><b>CREAR JUNTADA</b><small>Proponé una nueva fecha para las peñas</small></span>
      </button>
      <button type="button" className="activity-request-button football" onClick={() => { setKind("football"); setMessage(""); }}>
        <Trophy size={19}/><span><b>CREAR PARTIDO</b><small>Organizá un encuentro de fútbol</small></span>
      </button>
    </div>
    {kind ? <div className="activity-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) close(); }}>
      <section className="activity-modal" role="dialog" aria-modal="true" aria-labelledby="activity-modal-title">
        <button className="activity-modal-close" type="button" onClick={close} aria-label="Cerrar"><X size={19}/></button>
        <span className="activity-modal-kicker">PROPUESTA PARA LA LPDP · SUJETA A APROBACIÓN</span>
        <h2 id="activity-modal-title">{kind === "gathering" ? "CREAR JUNTADA." : "CREAR PARTIDO."}</h2>
        <p>Completá los datos. La propuesta se publicará en el calendario únicamente cuando sea aprobada.</p>
        <form className="activity-modal-form" onSubmit={submit}>
          <label>{kind === "gathering" ? "Nombre de la juntada" : "Nombre del partido"}<input required minLength={3} maxLength={120} value={name} onChange={event => setName(event.target.value)} placeholder={kind === "gathering" ? "Ej. Asado de verano" : "Ej. Blanco vs. Color"}/></label>
          <div className="activity-modal-grid">
            <label>Fecha<input type="date" required min={new Date().toLocaleDateString("en-CA")} value={date} onChange={event => setDate(event.target.value)}/></label>
            <label>Hora<input type="time" required value={time} onChange={event => setTime(event.target.value)}/></label>
          </div>
          <label>Lugar<input maxLength={160} value={location} onChange={event => setLocation(event.target.value)} placeholder="Cancha, quincho, dirección..."/></label>
          <label>Organizador / anfitrión<input maxLength={120} value={host} onChange={event => setHost(event.target.value)} placeholder="Tu peña o nombre"/></label>
          {kind === "gathering" ? <label>Menú (opcional)<input maxLength={300} value={menu} onChange={event => setMenu(event.target.value)} placeholder="Asado, pizza, etc."/></label> : null}
          <label>Detalles (opcional)<textarea rows={3} maxLength={1000} value={description} onChange={event => setDescription(event.target.value)} placeholder={kind === "football" ? "Formato, duración, convocatoria..." : "Información adicional..."}/></label>
          {message ? <p className="activity-modal-message" role="status">{message}</p> : null}
          <button className="activity-modal-submit" disabled={busy}>{busy ? "ENVIANDO..." : "ENVIAR PARA APROBACIÓN"} <Send size={15}/></button>
        </form>
      </section>
    </div> : null}
  </>;
}
