"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarPlus, ClipboardList, RefreshCw, Save, ChefHat } from "lucide-react";

type EventItem = { id: string; event_number: number | null; name: string; event_date: string; event_time: string | null; location: string | null; host: string | null; menu: string | null; description: string | null; status: string };
type Team = { id: string; name: string; nickname: string | null; division: string };
type Attendance = { id: string; event_id: string; team_id: string; status: "complete" | "partial" | "absent"; cooked: boolean; points: number };
type Draft = { status: "complete" | "partial" | "absent"; cooked: boolean };

export default function ScoringManager() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [records, setRecords] = useState<Attendance[]>([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [name, setName] = useState("");
  const [date, setDate] = useState("");\n  const [time, setTime] = useState("20:00");
  const [location, setLocation] = useState("");
  const [host, setHost] = useState("");
  const [menu, setMenu] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [editingEvent, setEditingEvent] = useState(false);
  const [eventName, setEventName] = useState("");
  const [eventDate, setEventDate] = useState("");\n  const [eventTime, setEventTime] = useState("20:00");
  const [eventLocation, setEventLocation] = useState("");
  const [eventHost, setEventHost] = useState("");
  const [eventMenu, setEventMenu] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [eventSaving, setEventSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/league", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo cargar la información.");
      setEvents(result.events ?? []);
      setTeams(result.teams ?? []);
      setRecords(result.attendance ?? []);
      setSelected((current: string) => current || result.events?.[0]?.id || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const currentRecords = useMemo(() => records.filter(item => item.event_id === selected), [records, selected]);

  function draftFor(teamId: string): Draft {
    if (drafts[teamId]) return drafts[teamId];
    const existing = currentRecords.find(item => item.team_id === teamId);
    return { status: existing?.status ?? "absent", cooked: existing?.cooked ?? false };
  }

  function updateDraft(teamId: string, patch: Partial<Draft>) {
    setDrafts(current => ({ ...current, [teamId]: { ...draftFor(teamId), ...patch } }));
  }

  async function createEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreating(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/league", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, eventDate: date, eventTime: time, location, host, menu, description }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo crear la juntada.");
      setName(""); setDate(""); setTime("20:00"); setLocation(""); setHost(""); setMenu(""); setDescription("");
      setNotice("Juntada creada. Ya podés cargar las asistencias.");
      await load();
      if (result.event?.id) setSelected(result.event.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally { setCreating(false); }
  }

  function beginEventEdit(event: EventItem) {
    setEventName(event.name);
    setEventDate(event.event_date);\n    setEventTime(event.event_time?.slice(0, 5) || "20:00");
    setEventLocation(event.location || "");
    setEventHost(event.host || "");
    setEventMenu(event.menu || "");
    setEventDescription(event.description || "");
    setEditingEvent(true);
  }

  async function saveEventEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedEvent) return;
    setEventSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/league", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_event", eventId: selectedEvent.id, name: eventName, eventDate, eventTime, location: eventLocation, host: eventHost, menu: eventMenu, description: eventDescription }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo actualizar la juntada.");
      setEvents(current => current.map(item => item.id === result.event.id ? result.event : item));
      setEditingEvent(false);
      setNotice("Juntada actualizada correctamente.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally { setEventSaving(false); }
  }

  async function cancelEvent() {
    if (!selectedEvent || !window.confirm("¿Cancelar esta juntada? Se conservarán los registros de asistencia, pero dejará de aparecer en el calendario público.")) return;
    setEventSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/league", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel_event", eventId: selectedEvent.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo cancelar la juntada.");
      setEvents(current => current.map(item => item.id === result.event.id ? result.event : item));
      setEditingEvent(false);
      setNotice("Juntada cancelada. El historial y las asistencias se conservaron.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally { setEventSaving(false); }
  }

  async function saveAttendance(teamId: string) {
    const draft = draftFor(teamId);
    setSaving(teamId); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/league", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: selected, teamId, status: draft.status, cooked: draft.status === "absent" ? false : draft.cooked }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo guardar.");
      setRecords(current => [...current.filter(item => !(item.event_id === selected && item.team_id === teamId)), result.attendance]);
      setDrafts(current => { const next = { ...current }; delete next[teamId]; return next; });
      setNotice("Puntaje guardado correctamente.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally { setSaving(""); }
  }

  const total = currentRecords.reduce((sum, item) => sum + (item.points ?? 0), 0);
  const selectedEvent = events.find(item => item.id === selected);

  return (
    <section className="admin-section">
      <div className="admin-section-title"><div><span>03 / COMPETENCIA</span><h2>JUNTADAS <em>Y PUNTAJES.</em></h2></div><small>CARGA OFICIAL DE RESULTADOS</small></div>
      <div className="score-layout">
        <div className="score-panel">
          <div className="score-panel-title"><CalendarPlus size={18}/><h3>CREAR UNA JUNTADA</h3></div>
          <form className="score-form" onSubmit={createEvent}>
            <label>Nombre de la juntada<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} placeholder="Ej. Juntada de verano"/></label>
            <div className="score-form-grid">
              <label>Fecha<input required type="date" value={date} onChange={e => setDate(e.target.value)}/></label>
              <label>Hora<input required type="time" value={time} onChange={e => setTime(e.target.value)}/></label>
            </div>
            <label>Lugar<input value={location} onChange={e => setLocation(e.target.value)} placeholder="Ej. San Lorenzo"/></label>
            <div className="score-form-grid">
              <label>Anfitrión / organizador<input value={host} onChange={e => setHost(e.target.value)} placeholder="Nombre o peña"/></label>
              <label>Menú<input value={menu} onChange={e => setMenu(e.target.value)} placeholder="Asado, pizza..."/></label>
            </div>
            <label>Descripción (opcional)<textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} placeholder="Detalles de la juntada"/></label>
            <button className="score-primary" disabled={creating}>{creating ? "CREANDO..." : "CREAR JUNTADA"}</button>
          </form>
        </div>
        <div className="score-panel score-rules">
          <div className="score-panel-title"><ClipboardList size={18}/><h3>REGLAMENTO DE PUNTOS</h3></div>
          <div><b>3 PTS</b><span>Asistencia completa</span></div>
          <div><b>1 PT</b><span>Asistencia parcial</span></div>
          <div><b>+1 PT</b><span>Bonus por cocinar</span></div>
          <div><b>0 PTS</b><span>Ausencia (sin bonus de cocina)</span></div>
          <p>Completa + cocina = 4 puntos. Parcial + cocina = 2 puntos.</p>
        </div>
      </div>

      {error ? <div className="admin-error score-message">{error}</div> : null}
      {notice ? <div className="admin-role-success score-message">{notice}</div> : null}

      <div className="score-list-heading">
        <div><span>PLANILLA DE ASISTENCIA</span><h3>REGISTRAR PUNTAJES</h3></div>
        <button className="admin-refresh" onClick={() => void load()} disabled={loading}><RefreshCw size={14}/> ACTUALIZAR</button>
      </div>
      {loading ? <div className="admin-empty">CARGANDO JUNTADAS Y PEÑAS...</div> : events.length === 0 ? <div className="admin-empty">TODAVÍA NO HAY JUNTADAS. CREÁ LA PRIMERA ARRIBA.</div> : (
        <>
          <div className="score-event-picker">
            <label>SELECCIONAR JUNTADA<select value={selected} onChange={e => { setSelected(e.target.value); setDrafts({}); setEditingEvent(false); }}>
              {events.map(event => <option key={event.id} value={event.id}>#{event.event_number ?? "—"} · {event.name} · {new Date(event.event_date + "T12:00:00").toLocaleDateString("es-AR")}</option>)}
            </select></label>
            {selectedEvent ? <span>{selectedEvent.location || "Lugar a confirmar"} · {currentRecords.length} peñas con registro · {total} puntos asignados</span> : null}
          </div>
          {selectedEvent && selectedEvent.status !== "cancelled" ? <div className="score-event-actions"><button type="button" className="admin-refresh" onClick={() => editingEvent ? setEditingEvent(false) : beginEventEdit(selectedEvent)}>{editingEvent ? "CERRAR EDICIÓN" : "EDITAR JUNTADA"}</button><button type="button" className="admin-role-action revoke" onClick={() => void cancelEvent()} disabled={eventSaving}>{eventSaving ? "PROCESANDO..." : "CANCELAR JUNTADA"}</button></div> : selectedEvent ? <div className="admin-error">JUNTADA CANCELADA · SE CONSERVA EL HISTORIAL DE ASISTENCIAS.</div> : null}
          {editingEvent && selectedEvent ? <form className="score-form score-event-edit" onSubmit={saveEventEdit}>
            <label>Nombre<input required maxLength={120} value={eventName} onChange={e=>setEventName(e.target.value)}/></label>
            <div className="score-form-grid"><label>Fecha<input type="date" required value={eventDate} onChange={e=>setEventDate(e.target.value)}/></label><label>Hora<input type="time" required value={eventTime} onChange={e=>setEventTime(e.target.value)}/></label></div>
            <label>Lugar<input value={eventLocation} onChange={e=>setEventLocation(e.target.value)}/></label>
            <div className="score-form-grid"><label>Anfitrión<input value={eventHost} onChange={e=>setEventHost(e.target.value)}/></label><label>Menú<input value={eventMenu} onChange={e=>setEventMenu(e.target.value)}/></label></div>
            <label>Descripción<textarea rows={2} value={eventDescription} onChange={e=>setEventDescription(e.target.value)}/></label>
            <div className="score-event-actions"><button className="score-primary" disabled={eventSaving}>{eventSaving ? "GUARDANDO..." : "GUARDAR CAMBIOS"}</button><button type="button" className="admin-refresh" onClick={()=>setEditingEvent(false)}>DESCARTAR</button></div>
          </form> : null}
          {teams.length ? <div className="admin-table-wrap"><table className="admin-table score-table">
            <thead><tr><th>PEÑA</th><th>DIVISIÓN</th><th>ASISTENCIA</th><th>COCINÓ</th><th>PUNTOS</th><th>ACCIÓN</th></tr></thead>
            <tbody>{teams.map(team => {
              const draft = draftFor(team.id);
              const saved = currentRecords.find(item => item.team_id === team.id);
              const points = draft.status === "complete" ? 3 : draft.status === "partial" ? 1 : 0;
              const preview = points + (draft.status !== "absent" && draft.cooked ? 1 : 0);
              return <tr key={team.id}>
                <td><b>{team.name}</b>{team.nickname ? <small>{team.nickname}</small> : null}</td>
                <td>{team.division === "Primera" ? "Primera A" : "B Nacional"}</td>
                <td><select className="score-select" value={draft.status} onChange={e => updateDraft(team.id, { status: e.target.value as Draft["status"], ...(e.target.value === "absent" ? { cooked: false } : {}) })}>
                  <option value="complete">Completa · 3 pts</option><option value="partial">Parcial · 1 pt</option><option value="absent">Ausente · 0 pts</option>
                </select></td>
                <td><label className="score-cook"><input type="checkbox" checked={draft.cooked && draft.status !== "absent"} disabled={draft.status === "absent"} onChange={e => updateDraft(team.id, { cooked: e.target.checked })}/><ChefHat size={15}/></label></td>
                <td><b className="score-points">{preview}</b>{saved ? <small>Guardado: {saved.points} pts</small> : null}</td>
                <td><button className="admin-role-action" disabled={saving === team.id} onClick={() => void saveAttendance(team.id)}><Save size={13}/>{saving === team.id ? "GUARDANDO" : "GUARDAR"}</button></td>
              </tr>;
            })}</tbody>
          </table></div> : <div className="admin-empty">NO HAY PEÑAS ACTIVAS PARA CARGAR.</div>}
        </>
      )}
    </section>
  );
}
