"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Save, Trophy, History } from "lucide-react";

type Participant = { id: string; name: string; teamId: string; teamName: string; nickname: string | null };
type PlayerDraft = { profileId: string; jerseyColor: "white" | "color" };
type MatchPlayer = { id: string; profile_id: string; jersey_color: "white" | "color"; player_name_snapshot: string; team_name_snapshot: string | null; result: "win" | "loss" | "draw"; points_awarded: number };
type Match = { id: string; played_at: string; white_goals: number; color_goals: number; winner: "white" | "color" | "draw"; notes: string | null; players: MatchPlayer[] };

export default function FootballMatchesManager() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [selected, setSelected] = useState<Record<string, "white" | "color">>({});
  const [playedAt, setPlayedAt] = useState(() => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  });
  const [whiteGoals, setWhiteGoals] = useState("0");
  const [colorGoals, setColorGoals] = useState("0");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/admin/football-matches", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo cargar el historial.");
      setParticipants(result.participants ?? []);
      setMatches(result.matches ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  const whitePlayers = useMemo(() => participants.filter(person => selected[person.id] === "white"), [participants, selected]);
  const colorPlayers = useMemo(() => participants.filter(person => selected[person.id] === "color"), [participants, selected]);

  function togglePlayer(id: string, checked: boolean) {
    setSelected(current => {
      const next = { ...current };
      if (!checked) delete next[id];
      else next[id] = "white";
      return next;
    });
  }
  function setColor(id: string, color: "white" | "color") {
    setSelected(current => ({ ...current, [id]: color }));
  }

  async function saveMatch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/football-matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playedAt,
          whiteGoals: Number(whiteGoals),
          colorGoals: Number(colorGoals),
          notes,
          players: Object.entries(selected).map(([profileId, jerseyColor]) => ({ profileId, jerseyColor })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo guardar el partido.");
      setMatches(current => [result.match, ...current]);
      setSelected({}); setWhiteGoals("0"); setColorGoals("0"); setNotes("");
      setNotice("Partido guardado en el historial permanente. Los puntos individuales quedaron registrados.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error inesperado.");
    } finally { setSaving(false); }
  }

  return (
    <section className="admin-section">
      <div className="admin-section-title"><div><span>04 / FÚTBOL</span><h2>PARTIDOS <em>E HISTORIAL.</em></h2></div><small>REGISTRO HISTÓRICO INDIVIDUAL</small></div>
      <div className="score-layout">
        <div className="score-panel">
          <div className="score-panel-title"><Trophy size={18}/><h3>CARGAR PARTIDO</h3></div>
          <form className="score-form" onSubmit={saveMatch}>
            <label>Fecha y hora<input required type="datetime-local" value={playedAt} onChange={event => setPlayedAt(event.target.value)}/></label>
            <div className="score-form-grid">
              <label>Goles · CAMISETA BLANCA<input required min="0" step="1" type="number" value={whiteGoals} onChange={event => setWhiteGoals(event.target.value)}/></label>
              <label>Goles · CAMISETA COLOR<input required min="0" step="1" type="number" value={colorGoals} onChange={event => setColorGoals(event.target.value)}/></label>
            </div>
            <label>Notas (opcional)<textarea rows={2} maxLength={500} value={notes} onChange={event => setNotes(event.target.value)} placeholder="Cancha, contexto, observaciones..."/></label>
            <div className="score-panel-title"><h3>ASIGNACIÓN MANUAL DE JUGADORES</h3></div>
            <p className="admin-note">Marcá quién jugó y elegí su camiseta. No hay sorteo ni balance automático.</p>
            {participants.length ? <div className="admin-table-wrap"><table className="admin-table">
              <thead><tr><th>JUGADOR / PEÑA</th><th>JUGÓ</th><th>CAMISETA</th></tr></thead>
              <tbody>{participants.map(person => <tr key={person.id}>
                <td><b>{person.name}</b><small>{person.teamName}{person.nickname ? " · " + person.nickname : ""}</small></td>
                <td><input aria-label={"Incluir a " + person.name} type="checkbox" checked={Boolean(selected[person.id])} onChange={event => togglePlayer(person.id, event.target.checked)}/></td>
                <td><select aria-label={"Camiseta de " + person.name} value={selected[person.id] ?? "white"} disabled={!selected[person.id]} onChange={event => setColor(person.id, event.target.value as "white" | "color")}><option value="white">CAMISETA BLANCA</option><option value="color">CAMISETA COLOR</option></select></td>
              </tr>)}</tbody>
            </table></div> : <div className="admin-empty">NO HAY PARTICIPANTES CON PEÑA ACTIVA.</div>}
            <p className="admin-note">Seleccionados: {whitePlayers.length} camiseta blanca · {colorPlayers.length} camiseta color.</p>
            <button className="score-primary" disabled={saving || whitePlayers.length === 0 || colorPlayers.length === 0}>{saving ? "GUARDANDO PARTIDO..." : "GUARDAR PARTIDO E HISTORIAL"}</button>
          </form>
        </div>
        <div className="score-panel score-rules">
          <div className="score-panel-title"><Trophy size={18}/><h3>PUNTAJE POR PARTIDO</h3></div>
          <div><b>+1 PT</b><span>Por jugar</span></div>
          <div><b>+1 PT</b><span>Extra por ganar (2 en total)</span></div>
          <div><b>+1 PT</b><span>Por jugar en un empate</span></div>
          <p>El administrador carga el marcador y los participantes. El sistema guarda el resultado individual de cada jugador.</p>
        </div>
      </div>
      {error ? <div className="admin-error score-message">{error}</div> : null}
      {notice ? <div className="admin-role-success score-message">{notice}</div> : null}
      <div className="score-list-heading">
        <div><span><History size={14}/> ARCHIVO PERMANENTE</span><h3>HISTORIAL DE PARTIDOS</h3></div>
        <button className="admin-refresh" type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={14}/> ACTUALIZAR</button>
      </div>
      {loading ? <div className="admin-empty">CARGANDO HISTORIAL...</div> : matches.length === 0 ? <div className="admin-empty">TODAVÍA NO HAY PARTIDOS REGISTRADOS.</div> : (
        <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>FECHA</th><th>MARCADOR</th><th>RESULTADO</th><th>JUGADORES</th></tr></thead>
          <tbody>{matches.map(match => <tr key={match.id}>
            <td>{new Date(match.played_at).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}</td>
            <td><b>{match.white_goals} – {match.color_goals}</b><small>BLANCA – COLOR</small></td>
            <td>{match.winner === "draw" ? "EMPATE" : match.winner === "white" ? "GANÓ BLANCA" : "GANÓ COLOR"}</td>
            <td>{match.players.map(player => <small key={player.id}>{player.player_name_snapshot} · {player.jersey_color === "white" ? "BLANCA" : "COLOR"} · +{player.points_awarded} pt</small>)}</td>
          </tr>)}</tbody>
        </table></div>
      )}
    </section>
  );
}
