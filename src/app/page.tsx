"use client";

import { useState } from "react";
import {
  Trophy, Flame, CalendarDays, Users, ChartNoAxesCombined, History,
  Shield, ChevronRight, MapPin, Clock3, Utensils, Menu, X,
  ArrowUpRight, ArrowDownRight, Star, Medal, CircleDot
} from "lucide-react";

type Division = "Primera" | "Segunda";

const primera = [
  { pos: 1, name: "LOS DEL FUEGO", alias: "La vieja escuela", pts: 28, played: 9, trend: "up" },
  { pos: 2, name: "CARBÓN FC", alias: "Siempre al punto", pts: 25, played: 9, trend: "up" },
  { pos: 3, name: "LA 12 DEL HUMO", alias: "Humo y gloria", pts: 23, played: 9, trend: "same" },
  { pos: 4, name: "PARRILLA CENTRAL", alias: "Los del fondo", pts: 21, played: 8, trend: "up" },
  { pos: 5, name: "FUEGO SAGRADO", alias: "Sin apuro", pts: 19, played: 9, trend: "down" }
];
const segunda = [
  { pos: 1, name: "ASADO DE VISITA", alias: "Los viajeros", pts: 26, played: 9, trend: "up" },
  { pos: 2, name: "BANDA DEL CHORI", alias: "Pan y cancha", pts: 22, played: 9, trend: "up" },
  { pos: 3, name: "LOS ACHUREROS", alias: "La previa eterna", pts: 20, played: 8, trend: "same" },
  { pos: 4, name: "BRASA BRAVA", alias: "Poca charla", pts: 17, played: 9, trend: "down" },
  { pos: 5, name: "TABLA Y VINO", alias: "De ley", pts: 14, played: 9, trend: "same" }
];

const nav = [
  { label: "Inicio", icon: Flame },
  { label: "Primera División", icon: Trophy },
  { label: "Segunda División", icon: Shield },
  { label: "Fechas", icon: CalendarDays },
  { label: "Historia", icon: History },
  { label: "Estadísticas", icon: ChartNoAxesCombined }
];

function Crest({ name, size = "normal" }: { name: string; size?: "normal" | "small" }) {
  const initials = name.split(" ").slice(0, 2).map(s => s[0]).join("");
  return <div className={`crest ${size === "small" ? "crest-small" : ""}`}>{initials}</div>;
}

export default function Home() {
  const [active, setActive] = useState("Inicio");
  const [division, setDivision] = useState<Division>("Primera");
  const [mobileOpen, setMobileOpen] = useState(false);
  const teams = division === "Primera" ? primera : segunda;

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Flame size={25} fill="currentColor" /></div>
          <div><div className="brand-kicker">LIGA PROFESIONAL</div><div className="brand-name">DE PEÑAS <span>’27</span></div></div>
          <button className="mobile-close" onClick={() => setMobileOpen(false)} aria-label="Cerrar menú"><X /></button>
        </div>
        <div className="season-chip"><span className="live-dot" /> TEMPORADA 2027</div>
        <div className="nav-caption">COMPETENCIA</div>
        <nav className="main-nav">
          {nav.map(item => {
            const Icon = item.icon;
            return <button key={item.label} onClick={() => { setActive(item.label); setMobileOpen(false); }} className={`nav-link ${active === item.label ? "nav-active" : ""}`}><Icon size={18} /><span>{item.label}</span>{active === item.label && <span className="nav-indicator" />}</button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-rule" />
          <button className="nav-link"><Users size={18} /><span>Mi equipo</span></button>
          <button className="nav-link"><Shield size={18} /><span>Administración</span><span className="admin-lock">ADMIN</span></button>
          <div className="profile-mini"><div className="avatar">NT</div><div><strong>Invitado</strong><small>Vista de demostración</small></div><CircleDot size={15} className="profile-status" /></div>
        </div>
      </aside>

      {mobileOpen && <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Cerrar menú" />}
      <section className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Abrir menú"><Menu /></button>
          <div className="breadcrumb">LIGA <span>/</span> {active.toUpperCase()}</div>
          <div className="topbar-right"><span className="topbar-season">APERTURA 2027</span><div className="topbar-avatar">LP</div></div>
        </header>

        <div className="content">
          <div className="hero">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line" /> EL FUEGO YA ESTÁ ENCENDIDO</div>
              <h1>ACÁ SE JUEGA<br /><em>CON EL CORAZÓN.</em></h1>
              <p>Una pasión. Muchas peñas. Una sola liga.</p>
              <div className="hero-actions"><button className="btn-primary" onClick={() => setActive("Primera División")}>VER TABLA <ChevronRight size={16} /></button><span className="hero-season">01 ENE — 30 JUN 2027</span></div>
            </div>
            <div className="hero-art">
              <div className="hero-ring ring-one" /><div className="hero-ring ring-two" />
              <div className="hero-flame"><Flame size={112} strokeWidth={1.15} /></div>
              <div className="hero-art-label">PASIÓN<br /><b>DE PEÑA</b></div>
              <div className="hero-art-year">2027</div>
            </div>
            <div className="hero-vertical">TEMPORADA OFICIAL · ARGENTINA</div>
          </div>

          <div className="stats-strip">
            <div className="stat-block"><span className="stat-label">EQUIPOS INSCRIPTOS</span><strong>24</strong><small>12 por división</small></div>
            <div className="stat-block"><span className="stat-label">FECHAS JUGADAS</span><strong>09</strong><small>En el Apertura</small></div>
            <div className="stat-block"><span className="stat-label">PUNTOS EN JUEGO</span><strong>216</strong><small>Esta temporada</small></div>
            <div className="stat-block stat-highlight"><span className="stat-label">PRÓXIMA FECHA</span><strong>04 <small>ENE</small></strong><small><span className="live-dot" /> Domingo · 13:00 hs</small></div>
          </div>

          <div className="section-heading">
            <div><div className="eyebrow"><span className="eyebrow-line" /> EL CAMPEONATO</div><h2>LA TABLA <em>DE POSICIONES</em></h2></div>
            <button className="text-link" onClick={() => setActive(division === "Primera" ? "Segunda División" : "Primera División")}>VER OTRA DIVISIÓN <ArrowUpRight size={15} /></button>
          </div>

          <div className="league-layout">
            <div className="table-panel">
              <div className="table-tabs">
                <button className={division === "Primera" ? "tab-active" : ""} onClick={() => setDivision("Primera")}>PRIMERA DIVISIÓN</button>
                <button className={division === "Segunda" ? "tab-active" : ""} onClick={() => setDivision("Segunda")}>SEGUNDA DIVISIÓN</button>
                <span className="table-updated">ACTUALIZADO · DEMO</span>
              </div>
              <div className="table-head"><span>POS</span><span>PEÑA</span><span>PTS</span><span>FECHAS</span><span>FORMA</span></div>
              {teams.map((team, i) => <div className={`team-row ${i < 3 && division === "Segunda" ? "promotion-row" : i >= 2 && division === "Primera" ? "relegation-row" : ""}`} key={team.name}>
                <span className="position">{String(team.pos).padStart(2, "0")}</span><Crest name={team.name} size="small" /><div className="team-info"><strong>{team.name}</strong><small>{team.alias}</small></div><strong className="team-points">{team.pts}</strong><span className="team-played">{team.played}</span><span className={`trend trend-${team.trend}`}>{team.trend === "up" ? <ArrowUpRight size={16} /> : team.trend === "down" ? <ArrowDownRight size={16} /> : "—"}</span>
              </div>)}
              <div className="table-legend"><span><i className="legend-up" /> Zona de ascenso</span><span><i className="legend-down" /> Zona de descenso</span><small>Datos ilustrativos de demostración</small></div>
            </div>

            <aside className="event-panel">
              <div className="panel-topline"><span>AGENDA OFICIAL</span><CalendarDays size={17} /></div>
              <div className="event-date"><span>PRÓXIMA JUNTADA</span><strong>04<span>ENE</span></strong><small>DOMINGO · 13:00 HS</small></div>
              <div className="event-image"><div className="event-image-overlay" /><div className="event-stamp"><Flame size={25} /><span>FECHA<br />10</span></div><div className="event-image-title">EL FUEGO<br /><em>NOS UNE.</em></div></div>
              <div className="event-details"><div><MapPin size={16} /><span><b>Quincho a confirmar</b><small>San Lorenzo, Santa Fe</small></span></div><div><Utensils size={16} /><span><b>Menú de la fecha</b><small>Asado tradicional</small></span></div><div><Clock3 size={16} /><span><b>Organiza la liga</b><small>Encuentro oficial</small></span></div></div>
              <button className="event-button" onClick={() => setActive("Fechas")}>VER TODAS LAS FECHAS <ChevronRight size={16} /></button>
            </aside>
          </div>

          <div className="bottom-grid">
            <div className="bottom-card champion-card"><div className="bottom-icon"><Trophy /></div><div><span>DEFENSA DEL TÍTULO</span><strong>EL PRIMER CAMPEÓN<br />SE ESCRIBE EN 2027.</strong><small>El Apertura está por comenzar.</small></div><Star className="bottom-watermark" /></div>
            <div className="bottom-card promotion-card"><div className="bottom-icon"><Medal /></div><div><span>EL OBJETIVO</span><strong>3 ASCENSOS.<br />3 DESCENSOS.</strong><small>Cada punto puede cambiarlo todo.</small></div><div className="promotion-arrows"><ArrowUpRight /><ArrowDownRight /></div></div>
          </div>

          <footer><span>© 2027 LIGA PROFESIONAL DE PEÑAS</span><span>HECHA CON <Flame size={13} fill="currentColor" /> Y PASIÓN ARGENTINA</span><span className="demo-label">ENTORNO DE DEMOSTRACIÓN</span></footer>
        </div>
      </section>
    </main>
  );
}
