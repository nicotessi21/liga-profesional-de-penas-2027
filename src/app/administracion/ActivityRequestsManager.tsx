"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, Check, Clock3, RefreshCw, Trophy, X } from "lucide-react";

type RequestItem = {
  id: string; kind: "gathering" | "football"; name: string; event_date: string; event_time: string;
  location: string | null; host: string | null; menu: string | null; description: string | null;
  status: "pending" | "approved" | "rejected"; created_at: string; requester_name: string; team_name: string;
};

export default function ActivityRequestsManager() {
  const [items, setItems] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/activity-requests", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudieron cargar las propuestas.");
      setItems(result.requests ?? []);
    } catch (err) { setError(err instanceof Error ? err.message : "Error inesperado."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  async function review(item: RequestItem, decision: "approve" | "reject") {
    const action = decision === "approve" ? "aprobar" : "rechazar";
    if (!window.confirm(`¿Querés ${action} esta propuesta?

${item.name}`)) return;
    setBusy(item.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/activity-requests", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: item.id, decision }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo revisar la propuesta.");
      setNotice(decision === "approve" ? "Propuesta aprobada y publicada en el calendario." : "Propuesta rechazada.");
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Error inesperado."); }
    finally { setBusy(""); }
  }

  const pending = items.filter(item => item.status === "pending");
  return <section className="admin-section activity-approval-section">
    <div className="admin-section-title"><div><span>05 / PROPUESTAS DE LA COMUNIDAD</span><h2>APROBACIÓN <em>DE ACTIVIDADES.</em></h2></div><small>SOLO SUPERADMINISTRADOR</small></div>
    <p className="admin-note">Las juntadas y los partidos propuestos por los participantes aparecen acá. Solo vos podés aprobarlos y publicarlos en el calendario.</p>
    <div className="activity-approval-toolbar"><b>{pending.length} PENDIENTE{pending.length === 1 ? "" : "S"}</b><button className="admin-refresh" type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={14}/> ACTUALIZAR</button></div>
    {error ? <div className="admin-error">{error}</div> : null}
    {notice ? <div className="admin-role-success">{notice}</div> : null}
    {loading ? <div className="admin-empty">CARGANDO PROPUESTAS...</div> : items.length === 0 ? <div className="admin-empty">TODAVÍA NO HAY PROPUESTAS.</div> : <div className="activity-approval-list">
      {items.map(item => <article className="activity-approval-card" key={item.id}>
        <div className="activity-approval-card-head"><span>{item.kind === "football" ? <Trophy size={15}/> : <CalendarCheck size={15}/>} {item.kind === "football" ? "PARTIDO DE FÚTBOL" : "JUNTADA"}</span><b className={`activity-request-status ${item.status}`}>{item.status === "pending" ? "PENDIENTE" : item.status === "approved" ? "APROBADA" : "RECHAZADA"}</b></div>
        <h3>{item.name}</h3>
        <p className="activity-approval-meta"><Clock3 size={14}/> {new Date(item.event_date + "T12:00:00").toLocaleDateString("es-AR")} · {item.event_time.slice(0,5)} hs · {item.location || "Lugar a confirmar"}</p>
        <p className="activity-approval-meta">Solicitó: <b>{item.requester_name}</b> · {item.team_name}</p>
        {item.host ? <p>Organizador: {item.host}</p> : null}
        {item.menu ? <p>Menú: {item.menu}</p> : null}
        {item.description ? <p>{item.description}</p> : null}
        {item.status === "pending" ? <div className="activity-approval-actions">
          <button type="button" onClick={() => void review(item, "approve")} disabled={busy === item.id}><Check size={15}/> {busy === item.id ? "PROCESANDO..." : "APROBAR Y PUBLICAR"}</button>
          <button type="button" className="reject" onClick={() => void review(item, "reject")} disabled={busy === item.id}><X size={15}/> RECHAZAR</button>
        </div> : null}
      </article>)}
    </div>}
  </section>;
}
