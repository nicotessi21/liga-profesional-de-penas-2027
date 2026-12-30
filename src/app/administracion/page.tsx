"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, ShieldCheck, Users, UserRound, RefreshCw, Shield, AlertCircle } from "lucide-react";

type Overview = {
  counts: { participants: number; teams: number; admins: number; events: number | null };
  teams: { id: string; name: string; nickname: string | null; division: string; status: string; firstName: string | null; lastName: string | null }[];
  admins: { firstName: string | null; lastName: string | null; role: string }[];
};

export default function AdministrationPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/overview", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo cargar el panel.");
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <Link href="/" className="admin-back"><ArrowLeft size={16}/> VOLVER A LA LIGA</Link>
        <span>LPDP · TEMPORADA 2027</span>
      </header>
      <div className="admin-content">
        <div className="admin-heading">
          <div>
            <span className="admin-kicker"><ShieldCheck size={15}/> CENTRO DE CONTROL</span>
            <h1>ADMINISTRACIÓN <em>DE LA LIGA.</em></h1>
            <p>Gestión institucional de la Liga Profesional de Peñas.</p>
          </div>
          <button className="admin-refresh" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/> ACTUALIZAR</button>
        </div>

        {error ? <div className="admin-error"><AlertCircle size={18}/><span>{error}</span></div> : null}

        <section className="admin-metrics">
          <article><Users/><span>PARTICIPANTES</span><b>{loading ? "—" : data?.counts.participants ?? 0}</b></article>
          <article><Shield/><span>PEÑAS REGISTRADAS</span><b>{loading ? "—" : data?.counts.teams ?? 0}</b></article>
          <article><UserRound/><span>ADMINISTRADORES</span><b>{loading ? "—" : data?.counts.admins ?? 0}</b></article>
          <article><CalendarDays/><span>ENCUENTROS CARGADOS</span><b>{loading ? "—" : data?.counts.events ?? "—"}</b></article>
        </section>

        <section className="admin-section">
          <div className="admin-section-title"><div><span>01 / ESTRUCTURA</span><h2>PEÑAS <em>INSCRIPTAS.</em></h2></div><small>DATOS ACTUALES DE SUPABASE</small></div>
          {loading ? <div className="admin-empty">CARGANDO INFORMACIÓN...</div> : data?.teams.length ? (
            <div className="admin-table-wrap"><table className="admin-table">
              <thead><tr><th>PEÑA</th><th>RESPONSABLE</th><th>DIVISIÓN</th><th>ESTADO</th></tr></thead>
              <tbody>{data.teams.map(team => <tr key={team.id}>
                <td><b>{team.name}</b>{team.nickname ? <small>{team.nickname}</small> : null}</td>
                <td>{[team.firstName, team.lastName].filter(Boolean).join(" ") || "Sin datos"}</td>
                <td>{team.division === "Primera" ? "Primera A" : "B Nacional"}</td>
                <td><span className={team.status === "active" ? "admin-status active" : "admin-status"}>{team.status === "active" ? "ACTIVA" : team.status.toUpperCase()}</span></td>
              </tr>)}</tbody>
            </table></div>
          ) : <div className="admin-empty">TODAVÍA NO HAY PEÑAS REGISTRADAS.</div>}
        </section>

        <section className="admin-section">
          <div className="admin-section-title"><div><span>02 / AUTORIDADES</span><h2>ROLES <em>ADMINISTRATIVOS.</em></h2></div><small>GESTIÓN DE ACCESOS</small></div>
          {loading ? <div className="admin-empty">CARGANDO ADMINISTRADORES...</div> : data?.admins.length ? (
            <div className="admin-admin-list">{data.admins.map((admin, index) => <div key={index}><ShieldCheck size={18}/><b>{[admin.firstName, admin.lastName].filter(Boolean).join(" ") || "Administrador"}</b><span>{admin.role === "super_admin" ? "SUPERADMINISTRADOR" : "ADMINISTRADOR"}</span></div>)}</div>
          ) : <div className="admin-empty">NO HAY ADMINISTRADORES DESIGNADOS.</div>}
          <p className="admin-note">La asignación y revocación de administradores se habilitará en la siguiente etapa, con permisos exclusivos del superadministrador.</p>
        </section>
      </div>
    </main>
  );
}
