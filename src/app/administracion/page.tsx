"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ScoringManager from "./ScoringManager";
import FootballMatchesManager from "./FootballMatchesManager";
import ActivityRequestsManager from "./ActivityRequestsManager";
import { promotionBanter, relegationBanter } from "@/lib/football-banter";
import { ArrowLeft, CalendarDays, ShieldCheck, Users, UserRound, RefreshCw, Shield, AlertCircle, UserPlus, UserMinus } from "lucide-react";

type Overview = {
  counts: { participants: number; teams: number; admins: number; events: number | null };
  teams: { id: string; name: string; nickname: string | null; division: string; status: string; firstName: string | null; lastName: string | null }[];
  admins: { firstName: string | null; lastName: string | null; role: string }[];
};
type SuggestionSettings = { champion_enabled: boolean; relegation_enabled: boolean };
type Suggestion = { id: string; category: "champion_prize"|"relegation_penalty"; message: string; created_at: string; first_name: string|null; last_name: string|null; team_name: string|null };
type Participant = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  teamName: string;
  nickname: string | null;
  role: string;
  blocked: boolean;
};

function getClosableTournament() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "numeric",
  }).formatToParts(new Date());
  const year = Number(parts.find(part => part.type === "year")?.value);
  const month = Number(parts.find(part => part.type === "month")?.value) - 1;

  // El Apertura queda habilitado desde julio; el Clausura, desde enero del año siguiente.
  if (month >= 6 && month <= 10) return { tournamentYear: year, tournamentName: "APERTURA" as const };
  if (month <= 5 && year >= 2028) return { tournamentYear: year - 1, tournamentName: "CLAUSURA" as const };
  return null;
}

export default function AdministrationPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [roleError, setRoleError] = useState("");
  const [notice, setNotice] = useState("");
  const [closingTournament, setClosingTournament] = useState(false);
  const [closureError, setClosureError] = useState("");
  const [suggestionSettings,setSuggestionSettings] = useState<SuggestionSettings>({champion_enabled:true,relegation_enabled:true});
  const [suggestions,setSuggestions] = useState<Suggestion[]>([]);
  const [suggestionError,setSuggestionError] = useState("");
  const [suggestionBusy,setSuggestionBusy] = useState(false);

  async function loadRoles() {
    setRolesLoading(true);
    setRoleError("");
    try {
      const response = await fetch("/api/admin/roles", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo cargar la lista.");
      setParticipants(result.participants ?? []);
    } catch (err) {
      setRoleError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally {
      setRolesLoading(false);
    }
  }

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [overviewResponse, meResponse] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/auth/me", { cache: "no-store" }),
      ]);
      const result = await overviewResponse.json();
      const me = await meResponse.json();
      if (!overviewResponse.ok) throw new Error(result.error || "No se pudo cargar el panel.");
      setData(result);
      const superAdmin = me?.role === "super_admin";
      setIsSuperAdmin(superAdmin);
      if (superAdmin) await Promise.all([loadRoles(), loadSuggestionSettings()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  async function loadSuggestionSettings() {
    setSuggestionError("");
    try {const response=await fetch("/api/admin/suggestions",{cache:"no-store"});const result=await response.json();if(!response.ok)throw new Error(result.error||"No se pudieron cargar las sugerencias.");setSuggestionSettings(result.settings);setSuggestions(result.suggestions??[]);}
    catch(error){setSuggestionError(error instanceof Error?error.message:"Error inesperado.");}
  }
  async function toggleSuggestion(key:"champion_enabled"|"relegation_enabled") {
    setSuggestionBusy(true);setSuggestionError("");
    try {const response=await fetch("/api/admin/suggestions",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({[key]:!suggestionSettings[key]})});const result=await response.json();if(!response.ok)throw new Error(result.error||"No se pudo actualizar el panel.");setSuggestionSettings(result.settings);}
    catch(error){setSuggestionError(error instanceof Error?error.message:"Error inesperado.");}
    finally{setSuggestionBusy(false);}
  }

  async function changeRole(profileId: string, action: "assign" | "revoke") {
    const participant = participants.find((item) => item.id === profileId);
    const name = [participant?.firstName, participant?.lastName].filter(Boolean).join(" ") || participant?.teamName || "este participante";
    const confirmed = window.confirm(action === "assign" ? `¿Designar a ${name} como administrador?` : `¿Quitarle el rol de administrador a ${name}?`);
    if (!confirmed) return;
    setBusyId(profileId);
    setRoleError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/roles", {
        method: action === "assign" ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo actualizar el rol.");
      setNotice(action === "assign" ? "Administrador designado correctamente." : "Rol de administrador revocado correctamente.");
      await Promise.all([loadRoles(), load()]);
    } catch (err) {
      setRoleError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally {
      setBusyId("");
    }
  }

  async function closeCurrentTournament() {
    const tournament = getClosableTournament();
    if (!tournament) return;
    const { tournamentYear, tournamentName } = tournament;
    const label = `${tournamentName} ${tournamentYear}`;
    if (!window.confirm(`ATENCIÓN: vas a cerrar definitivamente ${label}. Se ascenderán las tres primeras peñas de B Nacional y descenderán las tres últimas de Primera A. Esta operación no se puede repetir. ¿Continuar?`)) return;
    setClosingTournament(true); setClosureError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/league", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "close_tournament", tournamentYear, tournamentName }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo cerrar el torneo.");
      const promoted = (result.closure?.promotedTeams ?? []).map((team: { teamName: string }) => team.teamName).join(", ");
      const relegated = (result.closure?.relegatedTeams ?? []).map((team: { teamName: string }) => team.teamName).join(", ");
      window.alert(`${label} cerrado.\n\nASCENSOS A PRIMERA A: ${promoted || "3 peñas"}\n${promotionBanter[0]}\n\nDESCENSOS A B NACIONAL: ${relegated || "3 peñas"}\n${relegationBanter[0]}`);
      window.location.reload();
    } catch (err) {
      setClosureError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally { setClosingTournament(false); }
  }

  useEffect(() => { void load(); }, []);

  const closableTournament = getClosableTournament();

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
          {isSuperAdmin ? (
            <div className="admin-role-manager">
              <div className="admin-role-heading"><div><span>SOLO SUPERADMINISTRADOR</span><h3>DESIGNAR AUTORIDADES</h3></div><button className="admin-refresh" onClick={() => void loadRoles()} disabled={rolesLoading}><RefreshCw size={14}/> ACTUALIZAR LISTA</button></div>
              <p className="admin-note">Podés designar o revocar administradores comunes. Los superadministradores no se pueden modificar desde esta pantalla.</p>
              {notice ? <div className="admin-role-success">{notice}</div> : null}
              {roleError ? <div className="admin-error"><AlertCircle size={17}/><span>{roleError}</span></div> : null}
              {rolesLoading ? <div className="admin-empty">CARGANDO PARTICIPANTES...</div> : participants.length ? (
                <div className="admin-table-wrap"><table className="admin-table admin-role-table">
                  <thead><tr><th>PARTICIPANTE</th><th>PEÑA</th><th>ROL</th><th>ACCIÓN</th></tr></thead>
                  <tbody>{participants.map((person) => <tr key={person.id}>
                    <td><b>{[person.firstName, person.lastName].filter(Boolean).join(" ") || "Sin nombre"}</b>{person.blocked ? <small>CUENTA BLOQUEADA</small> : null}</td>
                    <td>{person.teamName}{person.nickname ? <small>{person.nickname}</small> : null}</td>
                    <td>{person.role === "super_admin" ? "SUPERADMIN" : person.role === "admin" ? "ADMINISTRADOR" : "PARTICIPANTE"}</td>
                    <td>{person.role === "super_admin" ? <span className="admin-status">PROTEGIDO</span> : person.role === "admin" ? (
                      <button className="admin-role-action revoke" disabled={busyId === person.id} onClick={() => void changeRole(person.id, "revoke")}><UserMinus size={14}/>{busyId === person.id ? "PROCESANDO" : "REVOCAR"}</button>
                    ) : (
                      <button className="admin-role-action" disabled={busyId === person.id || person.blocked} onClick={() => void changeRole(person.id, "assign")}><UserPlus size={14}/>{busyId === person.id ? "PROCESANDO" : "DESIGNAR"}</button>
                    )}</td>
                  </tr>)}</tbody>
                </table></div>
              ) : <div className="admin-empty">TODAVÍA NO HAY PARTICIPANTES.</div>}
            </div>
          ) : <p className="admin-note">La gestión de roles está reservada al superadministrador.</p>}
        </section>

        {isSuperAdmin ? (
          <section className="admin-section">
            <div className="admin-section-title"><div><span>03 / DEFINICIÓN DE TEMPORADA</span><h2>CIERRE <em>DEL TORNEO.</em></h2></div><small>ACCIÓN IRREVERSIBLE · SOLO SUPERADMIN</small></div>
            <p className="admin-note">Al finalizar cada semestre, esta operación registra los movimientos históricos, asciende a las tres mejores peñas de B Nacional y desciende a las tres últimas de Primera A. El sistema impide cerrar antes de la fecha final o repetir un cierre.</p>
            {closureError ? <div className="admin-error"><AlertCircle size={17}/><span>{closureError}</span></div> : null}
            {closableTournament ? <p className="admin-note">Torneo habilitado para cierre: <b>{closableTournament.tournamentName} {closableTournament.tournamentYear}</b>.</p> : <p className="admin-note">No hay un torneo habilitado para cerrar todavía. El Apertura 2027 podrá cerrarse a partir del 1 de julio de 2027.</p>}
            <button className="admin-role-action revoke" type="button" onClick={() => void closeCurrentTournament()} disabled={closingTournament || !closableTournament}>
              {closingTournament ? "CERRANDO TORNEO..." : closableTournament ? "CERRAR TORNEO Y APLICAR ASCENSOS / DESCENSOS" : "CIERRE NO DISPONIBLE"}
            </button>
          </section>
        ) : null}

        {isSuperAdmin ? <section className="admin-section">
          <div className="admin-section-title"><div><span>04 / PARTICIPACIÓN</span><h2>PANEL DE <em>SUGERENCIAS.</em></h2></div><small>VISIBILIDAD EN LA PORTADA</small></div>
          <p className="admin-note">Podés habilitar o deshabilitar cada propuesta por separado. Las sugerencias que ya enviaron los participantes quedan guardadas.</p>
          {suggestionError ? <div className="admin-error"><AlertCircle size={17}/><span>{suggestionError}</span></div> : null}
          <div className="suggestion-admin-list">
            <div><span><b>¿Qué premio se lleva el campeón?</b><small>Propuestas para premiar al ganador del torneo.</small></span><button type="button" className={suggestionSettings.champion_enabled?"admin-role-action":"admin-role-action revoke"} disabled={suggestionBusy} onClick={()=>void toggleSuggestion("champion_enabled")}>{suggestionSettings.champion_enabled?"ACTIVADO":"DESACTIVADO"}</button></div>
            <div><span><b>¿Qué castigo tiene el que desciende?</b><small>Propuestas para el folklore del descenso.</small></span><button type="button" className={suggestionSettings.relegation_enabled?"admin-role-action":"admin-role-action revoke"} disabled={suggestionBusy} onClick={()=>void toggleSuggestion("relegation_enabled")}>{suggestionSettings.relegation_enabled?"ACTIVADO":"DESACTIVADO"}</button></div>
          </div>
          <div className="score-list-heading"><div><span>IDEAS DE LOS PARTICIPANTES</span><h3>SUGERENCIAS RECIBIDAS</h3></div><button className="admin-refresh" onClick={()=>void loadSuggestionSettings()}><RefreshCw size={14}/> ACTUALIZAR</button></div>
          {suggestions.length ? <div className="suggestion-admin-list">{suggestions.map(item=><article key={item.id}><span><b>{item.category==="champion_prize"?"PREMIO DEL CAMPEÓN":"CASTIGO POR DESCENSO"}</b><small>{[item.first_name,item.last_name].filter(Boolean).join(" ")||"Participante"} · {item.team_name||"Sin peña"} · {new Date(item.created_at).toLocaleDateString("es-AR")}</small><p>{item.message}</p></span></article>)}</div> : <div className="admin-empty">TODAVÍA NO HAY PROPUESTAS RECIBIDAS.</div>}
        </section> : null}
        {isSuperAdmin ? <ActivityRequestsManager /> : null}
        <ScoringManager />
        <FootballMatchesManager />
      </div>
    </main>
  );
}
