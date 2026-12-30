"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowDownRight, ArrowUpRight, CalendarDays, ChartNoAxesCombined, ChevronRight, Clock3, Flame, History, MapPin, Menu, Newspaper, Shield, Trophy, Utensils, Users, X } from "lucide-react";

const primera = [
  { pos: "01", name: "LOS DEL FUEGO", alias: "La vieja escuela", pts: 28, played: 9, status: "stable" },
  { pos: "02", name: "CARBÓN FC", alias: "Siempre al punto", pts: 25, played: 9, status: "stable" },
  { pos: "03", name: "LA 12 DEL HUMO", alias: "Humo y gloria", pts: 23, played: 9, status: "stable" },
  { pos: "04", name: "PARRILLA CENTRAL", alias: "Los del fondo", pts: 21, played: 8, status: "stable" },
  { pos: "05", name: "FUEGO SAGRADO", alias: "Sin apuro", pts: 19, played: 9, status: "down" },
  { pos: "06", name: "LOS TIZONES", alias: "A fuego lento", pts: 17, played: 9, status: "down" },
  { pos: "07", name: "PUNTO Y BRASA", alias: "La banda del patio", pts: 15, played: 8, status: "down" }
];
const segunda: typeof primera = [];
const nav = [
  { label: "Inicio", icon: Flame },
  { label: "Primera A", icon: Trophy },
  { label: "B Nacional", icon: Shield },
  { label: "Fechas", icon: CalendarDays },
  { label: "Historia", icon: History },
  { label: "Estadísticas", icon: ChartNoAxesCombined },
  { label: "Noticias", icon: Newspaper },
  { label: "Mi equipo", icon: Users }
];

const getTournament = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  // Durante diciembre de 2026 ya anunciamos el Apertura 2027.
  const isPreLaunch = year === 2026 && month === 11;
  const tournamentYear = isPreLaunch ? 2027 : year;
  const isApertura = isPreLaunch || month < 6;
  return {
    name: isApertura ? "APERTURA" : "CLAUSURA",
    year: tournamentYear,
    period: isApertura
      ? `1 DE ENERO — 30 DE JUNIO DE ${tournamentYear}`
      : `1 DE JULIO — 31 DE DICIEMBRE DE ${tournamentYear}`
  };
};
function Crest({name}:{name:string}) { return <span className="team-crest">{name.split(" ").slice(0,2).map(x=>x[0]).join("")}</span>; }

export default function Home() {
  const [active,setActive] = useState("Inicio");
  const [division,setDivision] = useState<"Primera"|"Segunda">("Primera");
  const [mobileOpen,setMobileOpen] = useState(false);
  const [news,setNews] = useState<{title:string;url:string;source:string;publishedAt:string}[]>([]);
  const [newsLoading,setNewsLoading] = useState(true);
  const [newsError,setNewsError] = useState(false);
  const [activeNewsIndex,setActiveNewsIndex] = useState(0);
  const [account,setAccount] = useState<{firstName:string;teamName:string|null;role:string}|null>(null);
  const [accountChecked,setAccountChecked] = useState(false);
  useEffect(()=>{
    let alive = true;
    const loadNews = async () => {
      try {
        const response = await fetch("/api/news", { cache: "no-store" });
        if (!response.ok) throw new Error("No se pudieron cargar las noticias");
        const data = await response.json();
        if (alive) { setNews(data.items ?? []); setNewsError(false); }
      } catch { if (alive) setNewsError(true); }
      finally { if (alive) setNewsLoading(false); }
    };
    loadNews();
    const interval = setInterval(loadNews, 5 * 60 * 1000);
    return () => { alive = false; clearInterval(interval); };
  },[]);
  useEffect(()=>{
    let alive = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async response => response.ok ? response.json() : null)
      .then(data => { if (alive && data?.authenticated) setAccount({ firstName: data.profile.firstName, teamName: data.team?.name ?? null, role: data.role }); })
      .catch(()=>{})
      .finally(()=>{ if (alive) setAccountChecked(true); });
    return ()=>{ alive = false; };
  },[]);
  const logout = async () => {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (response.ok) window.location.reload();
  };
  useEffect(()=>{
    if (news.length < 2) return;
    const timer = setInterval(()=>setActiveNewsIndex(current=>(current+1)%Math.min(news.length,10)),7000);
    return ()=>clearInterval(timer);
  },[news.length]);
  const tournament = getTournament();
  const rows = division === "Primera" ? primera : segunda;
  return <main className="lpdp-app">
    <aside className={mobileOpen ? "sidebar sidebar-open" : "sidebar"}>
      <a className="brand-lockup" href="#" onClick={()=>setActive("Inicio")}><Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="Escudo LPDP" width={62} height={70} priority/><span><small>LIGA PROFESIONAL</small><b>DE PEÑAS</b><i>TEMPORADA {tournament.year}</i></span></a>
      <div className="sidebar-label">COMPETENCIA</div>
      <nav>{nav.map(item=>{const Icon=item.icon;return <button key={item.label} className={active===item.label?"nav-item active":"nav-item"} onClick={()=>{setActive(item.label);setMobileOpen(false);if(item.label==="Noticias") document.getElementById("news")?.scrollIntoView({behavior:"smooth"})}}><Icon size={17}/>{item.label}{active===item.label&&<span className="nav-marker"/>}</button>})}</nav>
      <div className="sidebar-bottom"><div className="sidebar-label">GESTIÓN</div><button className="nav-item" disabled={!account || account.role === "participant"} onClick={()=>{window.location.href="/administracion"}}><Shield size={17}/>Administración</button><div className="sidebar-season"><span>TORNEO ACTUAL</span><b>{tournament.name} <em>{tournament.year}</em></b><small><i/> Inscripciones y calendario</small></div><div className="sidebar-foot"><Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="" width={27} height={31}/><span>EL FUEGO NOS UNE</span></div></div>
    </aside>
    {mobileOpen&&<button className="backdrop" onClick={()=>setMobileOpen(false)} aria-label="Cerrar menú"/>}
    <section className="main-column">
      <header className="topbar"><button className="mobile-toggle" onClick={()=>setMobileOpen(!mobileOpen)} aria-label={mobileOpen?"Cerrar menú":"Abrir menú"}>{mobileOpen?<X/>:<Menu/>}</button><div className="breadcrumb">LPDP <span>/</span> {active.toUpperCase()}</div><div className="top-meta"><span>ARGENTINA · {tournament.year}</span>{account ? <><span className="home-access-link">{account.teamName || account.firstName}</span><button className="home-access-link" type="button" onClick={logout}>CERRAR SESIÓN</button></> : <a className="home-access-link" href="/acceso">{accountChecked ? "INGRESAR" : "CUENTA"} <span>↗</span></a>}<b>LPDP</b></div></header>
      <div className="page-content">
        <div className="preview-banner"><span>VISTA PREVIA</span> · SITIO EN DESARROLLO · REGISTRO DE PARTICIPANTES DESHABILITADO</div>
        <div className="main-brand"><Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="Logo oficial de la Liga Profesional de Peñas" width={260} height={260} priority/><span>LIGA PROFESIONAL DE PEÑAS</span><small>TEMPORADA {tournament.year}</small></div>
        <div className="edition-line"><span>LA LIGA DE LAS PEÑAS</span><b>{tournament.name} {tournament.year}</b><span className="status"><i/> {tournament.period}</span></div>
        <section className="standings-section" id="standings">
          <div className="section-heading"><div><div className="overline">01 <span/> EL CAMPEONATO</div><h2>LA TABLA <em>DE POSICIONES</em></h2></div><span className="issue-number">TABLA OFICIAL / {tournament.name} {tournament.year}</span></div>
          <div className="division-tabs"><button className={division==="Primera"?"chosen":""} onClick={()=>setDivision("Primera")}>01 <span>PRIMERA A</span></button><button className={division==="Segunda"?"chosen":""} onClick={()=>setDivision("Segunda")}>02 <span>B NACIONAL</span></button><small>DATOS ILUSTRATIVOS · DEMO</small></div>
          {rows.length === 0 ? <div className="empty-division"><Shield size={30}/><b>LA B NACIONAL TODAVÍA ESTÁ VACÍA</b><p>Todos los equipos arrancan en Primera A. Los primeros descensos llegarán al cierre del Apertura.</p></div> : <div className="standings-table"><div className="table-head"><span>POS.</span><span>ESCUDO / PEÑA</span><span>PTS</span><span>J</span><span>CLASIFICACIÓN</span></div>{rows.map((team,i)=><div className={"table-row "+(team.status==="up"?"promotion":team.status==="down"?"relegation":"")} key={team.name}><span className="position">{team.pos}</span><span className="team"><Crest name={team.name}/><span><b>{team.name}</b><small>{team.alias}</small></span></span><b className="points">{team.pts}<small>PTS</small></b><span className="played">{team.played}</span><span className="classification">{team.status==="up"?<><ArrowUpRight/> ZONA DE ASCENSO</>:team.status==="down"?<><ArrowDownRight/> ZONA DE DESCENSO</>:<i>—</i>}</span></div>)}<div className="legend"><span><i className="up-key"/> ASCENSO</span><span><i className="down-key"/> DESCENSO</span><small>Las posiciones se actualizarán con resultados oficiales.</small></div></div>}
        </section>
        <div className="headline-strip"><span>COMPETENCIA</span><b>·</b><span>COMUNIDAD</span><b>·</b><span>TRADICIÓN</span><b>·</b><span>PASIÓN</span><small>EDICIÓN 01 / 2027</small></div>
        <section className="quick-facts"><div><small>DIVISIONES</small><b>02 <i>PRIMERA A / B NACIONAL</i></b></div><div><small>ASCENSOS</small><b>03 <i>POR TORNEO</i></b></div><div><small>DESCENSOS</small><b>03 <i>POR TORNEO</i></b></div><div><small>PRÓXIMA JUNTADA</small><b className="pending">A CONFIRMAR</b></div></section>
        <section className="editorial-grid">
          <article className="agenda"><div className="card-top"><span>03 / AGENDA OFICIAL</span><CalendarDays size={17}/></div><div className="overline">PRÓXIMO ENCUENTRO</div><h3>LA PRÓXIMA<br/><em>JUNTADA.</em></h3><div className="event-placeholder"><Flame size={32}/><b>FECHA A CONFIRMAR</b></div><div className="event-meta"><span><MapPin/> Lugar a confirmar</span><span><Utensils/> Menú a confirmar</span><span><Clock3/> Horario a confirmar</span></div><button onClick={()=>setActive("Fechas")}>VER CALENDARIO <ChevronRight size={15}/></button></article>
          <article className="rules"><div className="card-top"><span>04 / REGLAMENTO</span><Shield size={17}/></div><div className="overline">EL SISTEMA DE PUNTOS</div><h3>CADA PUNTO<br/>HACE <em>HISTORIA.</em></h3><p>La tabla se define con compromiso, presencia y ese punto extra para quien se pone al frente de la parrilla.</p><div className="points-guide"><b>+3</b><span>ASISTENCIA COMPLETA</span><b>+1</b><span>ASISTENCIA PARCIAL</span><b>+1</b><span>POR COCINAR</span></div><button onClick={()=>setActive("Historia")}>CONOCER LA LIGA <ChevronRight size={15}/></button></article>
          <article className="honours"><div className="card-top"><span>05 / PALMARÉS</span><Trophy size={17}/></div><Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="" width={90} height={102}/><div className="overline">UNA HISTORIA POR ESCRIBIR</div><h3>EL PRÓXIMO<br/><em>CAMPEÓN.</em></h3><p>El primer nombre que quedará grabado en la historia de la LPDP.</p><button onClick={()=>setActive("Historia")}>VER PALMARÉS <ChevronRight size={15}/></button></article>
        </section>
        <section className="news-section" id="news">
          <div className="section-heading"><div><div className="overline">06 <span/> EL FÚTBOL, AL DÍA</div><h2>NOTICIAS <em>ARGENTINAS.</em></h2></div><span className="issue-number">ACTUALIZACIÓN AUTOMÁTICA · CADA 5 MINUTOS</span></div>
          <div className="news-toolbar"><span><i/> ÚLTIMAS NOVEDADES DE DISTINTOS MEDIOS</span><small>10 NOTICIAS · FUENTES EXTERNAS</small></div>
          {newsLoading && news.length===0 ? <div className="news-state">CARGANDO LAS ÚLTIMAS NOTICIAS...</div> : news.length===0 ? <div className="news-state">{newsError ? "NO SE PUDIERON ACTUALIZAR LAS NOTICIAS. VOLVÉ A INTENTAR EN UNOS MINUTOS." : "NO HAY NOTICIAS DISPONIBLES EN ESTE MOMENTO."}</div> : <><a className="news-card news-featured" href={news[activeNewsIndex]?.url} target="_blank" rel="noopener noreferrer" key={news[activeNewsIndex]?.url}><span className="news-number">{String(activeNewsIndex+1).padStart(2,"0")}</span><div className="news-copy"><span className="news-source">{news[activeNewsIndex]?.source || "FÚTBOL ARGENTINO"} · {news[activeNewsIndex]?.publishedAt ? new Date(news[activeNewsIndex].publishedAt).toLocaleString("es-AR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}) : "ÚLTIMA HORA"}</span><h3>{news[activeNewsIndex]?.title}</h3><span className="news-read">LEER NOTA <ChevronRight size={14}/></span></div></a><div className="news-dots" aria-label="Seleccionar noticia">{news.slice(0,10).map((item,index)=><button key={item.url} type="button" className={index===activeNewsIndex?"active":""} onClick={()=>setActiveNewsIndex(index)} aria-label={`Ver noticia ${index+1}`} aria-current={index===activeNewsIndex?"true":undefined}/>)}</div></>}
          <p className="news-disclaimer">Titulares recopilados automáticamente desde medios y fuentes deportivas. Cada enlace abre la publicación original. La disponibilidad depende de los sitios de origen.</p>
        </section>
        <footer><span>© {tournament.year} LIGA PROFESIONAL DE PEÑAS</span><span>EL FUEGO NOS UNE</span><small>VISTA PREVIA · REGISTRO DESHABILITADO · DATOS DE TABLA ILUSTRATIVOS</small></footer>
      </div>
    </section>
  </main>;
}
