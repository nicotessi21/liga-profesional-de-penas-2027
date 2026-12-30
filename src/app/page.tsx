"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowDownRight, ArrowUpRight, CalendarDays, ChartNoAxesCombined, ChevronRight, Clock3, Flame, History, MapPin, Menu, Shield, Trophy, Utensils, Users, X } from "lucide-react";

const primera = [
  { pos: "01", name: "LOS DEL FUEGO", alias: "La vieja escuela", pts: 28, played: 9, status: "stable" },
  { pos: "02", name: "CARBÓN FC", alias: "Siempre al punto", pts: 25, played: 9, status: "stable" },
  { pos: "03", name: "LA 12 DEL HUMO", alias: "Humo y gloria", pts: 23, played: 9, status: "stable" },
  { pos: "04", name: "PARRILLA CENTRAL", alias: "Los del fondo", pts: 21, played: 8, status: "stable" },
  { pos: "05", name: "FUEGO SAGRADO", alias: "Sin apuro", pts: 19, played: 9, status: "down" },
  { pos: "06", name: "LOS TIZONES", alias: "A fuego lento", pts: 17, played: 9, status: "down" },
  { pos: "07", name: "PUNTO Y BRASA", alias: "La banda del patio", pts: 15, played: 8, status: "down" }
];
const segunda = [
  { pos: "01", name: "ASADO DE VISITA", alias: "Los viajeros", pts: 26, played: 9, status: "up" },
  { pos: "02", name: "BANDA DEL CHORI", alias: "Pan y cancha", pts: 22, played: 9, status: "up" },
  { pos: "03", name: "LOS ACHUREROS", alias: "La previa eterna", pts: 20, played: 8, status: "up" },
  { pos: "04", name: "BRASA BRAVA", alias: "Poca charla", pts: 17, played: 9, status: "stable" },
  { pos: "05", name: "TABLA Y VINO", alias: "De ley", pts: 14, played: 9, status: "stable" },
  { pos: "06", name: "LOS PINCHOS", alias: "Siempre juntos", pts: 12, played: 8, status: "stable" },
  { pos: "07", name: "CARNE Y FUEGO", alias: "Sin vueltas", pts: 10, played: 9, status: "stable" }
];
const nav = [
  { label: "Inicio", icon: Flame },
  { label: "Primera División", icon: Trophy },
  { label: "Segunda División", icon: Shield },
  { label: "Fechas", icon: CalendarDays },
  { label: "Historia", icon: History },
  { label: "Estadísticas", icon: ChartNoAxesCombined },
  { label: "Mi equipo", icon: Users }
];
function Crest({name}:{name:string}) { return <span className="team-crest">{name.split(" ").slice(0,2).map(x=>x[0]).join("")}</span>; }

export default function Home() {
  const [active,setActive] = useState("Inicio");
  const [division,setDivision] = useState<"Primera"|"Segunda">("Primera");
  const [mobileOpen,setMobileOpen] = useState(false);
  const rows = division === "Primera" ? primera : segunda;
  return <main className="lpdp-app">
    <aside className={mobileOpen ? "sidebar sidebar-open" : "sidebar"}>
      <a className="brand-lockup" href="#" onClick={()=>setActive("Inicio")}><Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="Escudo LPDP" width={62} height={70} priority/><span><small>LIGA PROFESIONAL</small><b>DE PEÑAS</b><i>TEMPORADA 2027</i></span></a>
      <div className="sidebar-label">COMPETENCIA</div>
      <nav>{nav.map(item=>{const Icon=item.icon;return <button key={item.label} className={active===item.label?"nav-item active":"nav-item"} onClick={()=>{setActive(item.label);setMobileOpen(false)}}><Icon size={17}/>{item.label}{active===item.label&&<span className="nav-marker"/>}</button>})}</nav>
      <div className="sidebar-bottom"><div className="sidebar-label">GESTIÓN</div><button className="nav-item"><Shield size={17}/>Administración</button><div className="sidebar-season"><span>TORNEO ACTUAL</span><b>APERTURA <em>2027</em></b><small><i/> Inscripciones y calendario</small></div><div className="sidebar-foot"><Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="" width={27} height={31}/><span>EL FUEGO NOS UNE</span></div></div>
    </aside>
    {mobileOpen&&<button className="backdrop" onClick={()=>setMobileOpen(false)} aria-label="Cerrar menú"/>}
    <section className="main-column">
      <header className="topbar"><button className="mobile-toggle" onClick={()=>setMobileOpen(true)} aria-label="Abrir menú"><Menu/></button><div className="breadcrumb">LPDP <span>/</span> {active.toUpperCase()}</div><div className="top-meta"><span>ARGENTINA · 2027</span><b>LPDP</b></div></header>
      <div className="page-content">
        <div className="edition-line"><span>LA LIGA DE LAS PEÑAS</span><b>APERTURA 2027</b><span className="status"><i/> TEMPORADA POR COMENZAR</span></div>
        <section className="standings-section" id="standings">
          <div className="section-heading"><div><div className="overline">01 <span/> EL CAMPEONATO</div><h2>LA TABLA <em>DE POSICIONES</em></h2></div><span className="issue-number">TABLA OFICIAL / APERTURA 2027</span></div>
          <div className="division-tabs"><button className={division==="Primera"?"chosen":""} onClick={()=>setDivision("Primera")}>01 <span>PRIMERA DIVISIÓN</span></button><button className={division==="Segunda"?"chosen":""} onClick={()=>setDivision("Segunda")}>02 <span>SEGUNDA DIVISIÓN</span></button><small>DATOS ILUSTRATIVOS · DEMO</small></div>
          <div className="standings-table"><div className="table-head"><span>POS.</span><span>ESCUDO / PEÑA</span><span>PTS</span><span>J</span><span>CLASIFICACIÓN</span></div>{rows.map((team,i)=><div className={"table-row "+(team.status==="up"?"promotion":team.status==="down"?"relegation":"")} key={team.name}><span className="position">{team.pos}</span><span className="team"><Crest name={team.name}/><span><b>{team.name}</b><small>{team.alias}</small></span></span><b className="points">{team.pts}<small>PTS</small></b><span className="played">{team.played}</span><span className="classification">{team.status==="up"?<><ArrowUpRight/> ZONA DE ASCENSO</>:team.status==="down"?<><ArrowDownRight/> ZONA DE DESCENSO</>:<i>—</i>}</span></div>)}<div className="legend"><span><i className="up-key"/> ASCENSO</span><span><i className="down-key"/> DESCENSO</span><small>Las posiciones se actualizarán con resultados oficiales.</small></div></div>
        </section>
        <section className="cover">
          <div className="cover-copy"><div className="overline">01 <span/> CRÓNICA DE UNA PASIÓN</div><h1>EL FUEGO<br/><em>NOS UNE.</em></h1><p>Una liga. Dos divisiones. Una historia que se escribe encuentro a encuentro.</p><button onClick={()=>document.getElementById("standings")?.scrollIntoView({behavior:"smooth"})}>VER TABLAS <ChevronRight size={16}/></button></div>
          <div className="cover-mark"><Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="Escudo oficial LPDP" width={208} height={234} priority/><span>IDENTIDAD OFICIAL<br/>LIGA PROFESIONAL DE PEÑAS</span></div>
          <div className="cover-index">LPDP — DOS MIL VEINTISIETE</div>
        </section>
        <div className="headline-strip"><span>COMPETENCIA</span><b>·</b><span>COMUNIDAD</span><b>·</b><span>TRADICIÓN</span><b>·</b><span>PASIÓN</span><small>EDICIÓN 01 / 2027</small></div>
        <section className="quick-facts"><div><small>DIVISIONES</small><b>02 <i>PRIMERA / SEGUNDA</i></b></div><div><small>ASCENSOS</small><b>03 <i>POR TORNEO</i></b></div><div><small>DESCENSOS</small><b>03 <i>POR TORNEO</i></b></div><div><small>PRÓXIMA JUNTADA</small><b className="pending">A CONFIRMAR</b></div></section>
        <section className="editorial-grid">
          <article className="agenda"><div className="card-top"><span>03 / AGENDA OFICIAL</span><CalendarDays size={17}/></div><div className="overline">PRÓXIMO ENCUENTRO</div><h3>LA PRÓXIMA<br/><em>JUNTADA.</em></h3><div className="event-placeholder"><Flame size={32}/><b>FECHA A CONFIRMAR</b></div><div className="event-meta"><span><MapPin/> Lugar a confirmar</span><span><Utensils/> Menú a confirmar</span><span><Clock3/> Horario a confirmar</span></div><button onClick={()=>setActive("Fechas")}>VER CALENDARIO <ChevronRight size={15}/></button></article>
          <article className="rules"><div className="card-top"><span>04 / REGLAMENTO</span><Shield size={17}/></div><div className="overline">EL SISTEMA DE PUNTOS</div><h3>CADA PUNTO<br/>HACE <em>HISTORIA.</em></h3><p>La tabla se define con compromiso, presencia y ese punto extra para quien se pone al frente de la parrilla.</p><div className="points-guide"><b>+3</b><span>ASISTENCIA COMPLETA</span><b>+1</b><span>ASISTENCIA PARCIAL</span><b>+1</b><span>POR COCINAR</span></div><button onClick={()=>setActive("Historia")}>CONOCER LA LIGA <ChevronRight size={15}/></button></article>
          <article className="honours"><div className="card-top"><span>05 / PALMARÉS</span><Trophy size={17}/></div><Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="" width={90} height={102}/><div className="overline">UNA HISTORIA POR ESCRIBIR</div><h3>EL PRÓXIMO<br/><em>CAMPEÓN.</em></h3><p>El primer nombre que quedará grabado en la historia de la LPDP.</p><button onClick={()=>setActive("Historia")}>VER PALMARÉS <ChevronRight size={15}/></button></article>
        </section>
        <footer><span>© 2027 LIGA PROFESIONAL DE PEÑAS</span><span>EL FUEGO NOS UNE</span><small>INTERFAZ DE DEMOSTRACIÓN · DATOS NO OFICIALES</small></footer>
      </div>
    </section>
  </main>;
}
