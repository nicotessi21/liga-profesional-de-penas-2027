"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { googleCalendarUrl, calendarIcsUrl } from "@/lib/calendar-links";
import { CalendarDays, ChevronRight, Flame, History, Menu, Newspaper, Send, Shield, Trophy, Utensils, Users, X } from "lucide-react";
import ActivityRequestButtons from "@/components/ActivityRequestButtons";

type PublicEvent = { id: string; event_number: number | null; event_type?: "gathering" | "football"; name: string; event_date: string; event_time?: string | null; location: string | null; host: string | null; menu: string | null; description: string | null; status: string };
type StandingTeam = { id: string; name: string; nickname: string | null; division: string; shieldUrl: string | null; primaryColor: string | null; secondaryColor: string | null; points: number; played: number };
type HistoryMovement = { id: string; team_id: string; team_name: string; from_division: string; to_division: string; final_points: number; final_position: number };
type TournamentClosure = { id: string; tournament_year: number; tournament_name: string; start_date: string; end_date: string; closed_at: string; promotions: HistoryMovement[]; relegations: HistoryMovement[] };
type SuggestionSettings = { champion_enabled: boolean; relegation_enabled: boolean };
const nav = [
  { label: "Inicio", icon: Flame },
  { label: "Primera A", icon: Trophy },
  { label: "B Nacional", icon: Shield },
  { label: "Fechas", icon: CalendarDays },
  { label: "Historia", icon: History },
  { label: "Noticias", icon: Newspaper },
  { label: "Mi equipo", icon: Users }
];

const getTournament = () => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const year = Number(parts.find(part => part.type === "year")?.value);
  const month = Number(parts.find(part => part.type === "month")?.value) - 1;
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
function Crest({team}:{team:StandingTeam}) {
  return team.shieldUrl
    ? <img className="team-crest team-crest-image" src={team.shieldUrl} alt={`Escudo de ${team.name}`} />
    : <span className="team-crest" style={{ background: team.primaryColor || "#243b4c", color: "#fff" }}>{team.name.split(" ").slice(0,2).map(x=>x[0]).join("")}</span>;
}

export default function Home() {
  const [active,setActive] = useState("Inicio");
  const [division,setDivision] = useState<"Primera"|"Segunda">("Primera");
  const [standings,setStandings] = useState<StandingTeam[]>([]);
  const [events,setEvents] = useState<PublicEvent[]>([]);
  const [eventsLoading,setEventsLoading] = useState(true);
  const [eventsError,setEventsError] = useState(false);
  const [standingsLoading,setStandingsLoading] = useState(true);
  const [standingsError,setStandingsError] = useState(false);
  const [mobileOpen,setMobileOpen] = useState(false);
  const [news,setNews] = useState<{title:string;url:string;source:string;publishedAt:string}[]>([]);
  const [newsLoading,setNewsLoading] = useState(true);
  const [newsError,setNewsError] = useState(false);
  const [activeNewsIndex,setActiveNewsIndex] = useState(0);
  const [history,setHistory] = useState<TournamentClosure[]>([]);
  const [historyLoading,setHistoryLoading] = useState(true);
  const [historyError,setHistoryError] = useState(false);
  const [account,setAccount] = useState<{firstName:string;teamName:string|null;role:string}|null>(null);
  const [accountChecked,setAccountChecked] = useState(false);
  const [suggestionSettings,setSuggestionSettings] = useState<SuggestionSettings>({champion_enabled:false,relegation_enabled:false});
  const [championSuggestion,setChampionSuggestion] = useState("");
  const [relegationSuggestion,setRelegationSuggestion] = useState("");
  const [suggestionNotice,setSuggestionNotice] = useState("");
  const [suggestionBusy,setSuggestionBusy] = useState("");
  useEffect(() => {
    let alive = true;
    const loadStandings = async () => {
      try {
        const response = await fetch("/api/league/standings", { cache: "no-store" });
        if (!response.ok) throw new Error("No se pudo cargar la tabla");
        const data = await response.json();
        if (alive) { setStandings(data.teams ?? []); setStandingsError(false); }
      } catch {
        if (alive) setStandingsError(true);
      } finally {
        if (alive) setStandingsLoading(false);
      }
    };
    void loadStandings();
    const interval = setInterval(loadStandings, 60 * 1000);
    return () => { alive = false; clearInterval(interval); };
  }, []);
  useEffect(()=>{
    let alive = true;
    const loadEvents = async () => {
      try {
        const response = await fetch("/api/league/events", { cache: "no-store" });
        if (!response.ok) throw new Error("No se pudo cargar el calendario");
        const data = await response.json();
        if (alive) { setEvents(data.events ?? []); setEventsError(false); }
      } catch { if (alive) setEventsError(true); }
      finally { if (alive) setEventsLoading(false); }
    };
    void loadEvents();
    const interval = setInterval(loadEvents, 5 * 60 * 1000);
    return () => { alive = false; clearInterval(interval); };
  },[]);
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
      .then(data => {
        if (!alive) return;
        if (data?.authenticated) {
          setAccount({ firstName: data.profile.firstName, teamName: data.team?.name ?? null, role: data.role });
        } else {
          window.location.replace("/acceso");
        }
      })
      .catch(()=>{ if (alive) window.location.replace("/acceso"); })
      .finally(()=>{ if (alive) setAccountChecked(true); });
    return ()=>{ alive = false; };
  },[]);
  const logout = async () => {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (response.ok) window.location.reload();
  };
  useEffect(()=>{
    let alive = true;
    fetch("/api/league/history", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("No se pudo cargar el historial");
        return response.json();
      })
      .then(data => { if (alive) { setHistory(data.closures ?? []); setHistoryError(false); } })
      .catch(() => { if (alive) setHistoryError(true); })
      .finally(() => { if (alive) setHistoryLoading(false); });
    return () => { alive = false; };
  },[]);
  useEffect(()=>{
    let alive = true;
    fetch("/api/suggestions", { cache: "no-store" }).then(async response => response.ok ? response.json() : null).then(data => {
      if (alive && data?.settings) setSuggestionSettings(data.settings);
    }).catch(()=>{});
    return ()=>{alive=false;};
  },[]);
  async function submitSuggestion(category:"champion_prize"|"relegation_penalty", message:string) {
    if (message.trim().length < 3 || suggestionBusy) return;
    setSuggestionBusy(category); setSuggestionNotice("");
    try {
      const response=await fetch("/api/suggestions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({category,message:message.trim()})});
      const result=await response.json();
      if(!response.ok) throw new Error(result.error || "No se pudo enviar la sugerencia.");
      if(category==="champion_prize") setChampionSuggestion(""); else setRelegationSuggestion("");
      setSuggestionNotice("¡Sugerencia enviada! Gracias por aportar a la Liga.");
    } catch(error) { setSuggestionNotice(error instanceof Error?error.message:"No se pudo enviar la sugerencia."); }
    finally { setSuggestionBusy(""); }
  }
  useEffect(()=>{
    if (news.length < 2) return;
    const timer = setInterval(()=>setActiveNewsIndex(current=>(current+1)%Math.min(news.length,10)),7000);
    return ()=>clearInterval(timer);
  },[news.length]);
  const tournament = getTournament();
  const rows = standings.filter(team => team.division === division).sort((a,b) => b.points - a.points || a.name.localeCompare(b.name, "es"));
  if (!accountChecked || !account) {
    return <main className="lpdp-auth-gate" aria-live="polite"><span>VERIFICANDO ACCESO A LA LIGA...</span></main>;
  }
  return <main className="lpdp-app">
    <aside className={mobileOpen ? "sidebar sidebar-open" : "sidebar"}>
      <a className="brand-lockup" href="#" onClick={()=>setActive("Inicio")}><Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="Escudo LPDP" width={62} height={70} priority/><span><small>LIGA PROFESIONAL</small><b>DE PEÑAS</b><i>TEMPORADA {tournament.year}</i></span></a>
      <div className="sidebar-label">COMPETENCIA</div>
      <nav>{nav.map(item=>{const Icon=item.icon;return <button key={item.label} className={active===item.label?"nav-item active":"nav-item"} onClick={()=>{setActive(item.label);setMobileOpen(false);if(item.label==="Noticias") document.getElementById("news")?.scrollIntoView({behavior:"smooth"});if(item.label==="Historia") document.getElementById("history")?.scrollIntoView({behavior:"smooth"});if(item.label==="Fechas") document.getElementById("agenda")?.scrollIntoView({behavior:"smooth"});if(item.label==="Mi equipo") window.location.href="/mi-equipo";if(item.label==="Primera A"||item.label==="B Nacional"){setDivision(item.label==="Primera A"?"Primera":"Segunda");document.getElementById("standings")?.scrollIntoView({behavior:"smooth"})};if(item.label==="Inicio") window.scrollTo({top:0,behavior:"smooth"})}}><Icon size={17}/>{item.label}{active===item.label&&<span className="nav-marker"/>}</button>})}</nav>
      <div className="sidebar-bottom"><div className="sidebar-label">GESTIÓN</div><button className="nav-item" disabled={!account || account.role === "participant"} onClick={()=>{window.location.href="/administracion"}}><Shield size={17}/>Administración</button><div className="sidebar-season"><span>TORNEO ACTUAL</span><b>{tournament.name} <em>{tournament.year}</em></b><small><i/> Inscripciones y calendario</small></div><div className="sidebar-foot"><Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="" width={27} height={31}/><span>EL FUEGO NOS UNE</span></div></div>
    </aside>
    {mobileOpen&&<button className="backdrop" onClick={()=>setMobileOpen(false)} aria-label="Cerrar menú"/>}
    <section className="main-column">
      <header className="topbar"><button className="mobile-toggle" onClick={()=>setMobileOpen(!mobileOpen)} aria-label={mobileOpen?"Cerrar menú":"Abrir menú"}>{mobileOpen?<X/>:<Menu/>}</button><div className="breadcrumb">LPDP <span>/</span> {active.toUpperCase()}</div><div className="top-meta"><span>ARGENTINA · {tournament.year}</span>{account ? <><span className="home-access-link">{account.teamName || account.firstName}</span><button className="home-access-link" type="button" onClick={logout}>CERRAR SESIÓN</button></> : <a className="home-access-link" href="/acceso">{accountChecked ? "INGRESAR" : "CUENTA"} <span>↗</span></a>}<b>LPDP</b></div></header>
      <div className="page-content">
        <div className="preview-banner"><span>INSCRIPCIONES ABIERTAS</span> · TEMPORADA 2027 · <a href="/acceso?registro=1">SUMÁ TU PEÑA A LA LIGA ↗</a></div>
        <ActivityRequestButtons />
        <div className="main-brand"><Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="Logo oficial de la Liga Profesional de Peñas" width={260} height={260} priority/><span>LIGA PROFESIONAL DE PEÑAS</span><small>TEMPORADA {tournament.year}</small></div>
        <div className="edition-line"><b>{tournament.name} {tournament.year}</b><span className="status"><i/> {tournament.period}</span></div>
        <section className="standings-section" id="standings">
          <div className="section-heading"><div><div className="overline">01 EL CAMPEONATO</div><h2>LA TABLA <em>DE POSICIONES</em></h2></div><span className="issue-number">TABLA OFICIAL / {tournament.name} {tournament.year}</span></div>
          <div className="division-tabs"><button className={division==="Primera"?"chosen":""} onClick={()=>setDivision("Primera")}>01 <span>PRIMERA A</span></button><button className={division==="Segunda"?"chosen":""} onClick={()=>setDivision("Segunda")}>02 <span>B NACIONAL</span></button><small>{standingsLoading ? "CARGANDO TABLA OFICIAL..." : "PUNTAJES OFICIALES · ACTUALIZACIÓN AUTOMÁTICA"}</small></div>
          {standingsLoading ? <div className="empty-division"><Shield size={30}/><b>CARGANDO LA TABLA OFICIAL</b><p>Consultando equipos y puntajes registrados.</p></div> : standingsError ? <div className="empty-division"><Shield size={30}/><b>NO SE PUDO CARGAR LA TABLA</b><p>Intentá actualizar la página dentro de unos minutos.</p></div> : rows.length === 0 ? <div className="empty-division"><Shield size={30}/><b>{division === "Primera" ? "TODAVÍA NO HAY PEÑAS EN PRIMERA A" : "LA B NACIONAL TODAVÍA ESTÁ VACÍA"}</b><p>{division === "Primera" ? "Cuando se registren equipos activos, aparecerán en esta tabla." : "Los equipos que asciendan al cierre del torneo ocuparán esta división."}</p></div> : <div className="standings-table"><div className="table-head"><span>POS.</span><span>ESCUDO / PEÑA</span><span>PTS</span><span>J</span><span>CLASIFICACIÓN</span></div>{rows.map((team,i)=><div className={`table-row stable ${division === "Segunda" && rows.length >= 3 && i < 3 ? "promotion" : division === "Primera" && rows.length >= 3 && i >= rows.length - 3 ? "relegation" : ""}`} key={team.id}><span className="position">{String(i+1).padStart(2,"0")}</span><span className="team"><Crest team={team}/><span><b>{team.name}</b><small>{team.nickname || "Peña participante"}</small></span></span><b className="points">{team.points}<small>PTS</small></b><span className="played">{team.played}</span><span className="classification">{division === "Segunda" && rows.length >= 3 && i < 3 ? <b>ASCENSO</b> : division === "Primera" && rows.length >= 3 && i >= rows.length - 3 ? <b>DESCENSO</b> : <i>—</i>}</span></div>)}<div className="legend"><span><i className="up-key"/> ASCENSO</span><span><i className="down-key"/> DESCENSO</span><small>Puntajes acumulados en el torneo actual.</small></div></div>}
        </section>
<section className="editorial-grid">
          <article className="agenda" id="agenda"><div className="card-top"><span>03 / AGENDA OFICIAL</span><CalendarDays size={17}/></div><div className="overline">PRÓXIMAS JUNTADAS</div><h3>LA PRÓXIMA<br/><em>JUNTADA.</em></h3><div className="public-events-list">{eventsLoading ? <div className="public-events-state">CARGANDO PRÓXIMAS JUNTADAS...</div> : eventsError ? <div className="public-events-state">NO SE PUDO ACTUALIZAR EL CALENDARIO.</div> : events.length === 0 ? <div className="event-placeholder"><Flame size={28}/><b>PRÓXIMA FECHA A CONFIRMAR</b></div> : events.slice(0,3).map(event=><div className="public-event" key={event.id}><div className="public-event-date"><b>{new Date(event.event_date + "T12:00:00").toLocaleDateString("es-AR",{day:"2-digit"})}</b><small>{new Date(event.event_date + "T12:00:00").toLocaleDateString("es-AR",{month:"short"}).replace(".","").toUpperCase()}</small></div><div className="public-event-info"><small className="public-event-kind">{event.event_type === "football" ? "⚽ PARTIDO DE FÚTBOL" : "🔥 JUNTADA"}</small><b>{event.name}</b><small>{event.location || "Lugar a confirmar"}{event.host ? ` · ${event.host}` : ""}</small><small>{event.event_time ? event.event_time.slice(0,5) + " hs" : "Horario a confirmar"}</small>{event.menu ? <small className="public-event-menu"><Utensils/> {event.menu}</small> : null}<div className="event-calendar-actions"><a href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer"><Image src="/google-calendar.svg" alt="" width={22} height={22} /> Google Calendar</a><a href={calendarIcsUrl(event.id)}><Image src="/apple-calendar.svg" alt="" width={22} height={22} /> Apple Calendar</a></div></div></div>)}</div><button onClick={()=>{setActive("Fechas");document.getElementById("agenda")?.scrollIntoView({behavior:"smooth"})}}>VER PRÓXIMAS FECHAS <ChevronRight size={15}/></button></article>
          <article className="rules"><div className="card-top"><span>04 / REGLAMENTO</span><Shield size={17}/></div><div className="overline">EL SISTEMA DE PUNTOS</div><h3>CADA PUNTO<br/>HACE <em>HISTORIA.</em></h3><p>La tabla se define con compromiso, presencia y ese punto extra para quien se pone al frente de la parrilla.</p><div className="points-guide"><b>+3</b><span>ASISTENCIA COMPLETA</span><b>+1</b><span>ASISTENCIA PARCIAL</span><b>+1</b><span>POR COCINAR</span></div><button onClick={()=>{setActive("Historia");document.getElementById("history")?.scrollIntoView({behavior:"smooth"})}}>CONOCER LA LIGA <ChevronRight size={15}/></button></article>
          <article className="honours"><div className="card-top"><span>05 / PALMARÉS</span><Trophy size={17}/></div><Image src="/Gemini_Generated_Image_2f0cb617e8b3c8c7.png" alt="" width={90} height={102}/><div className="overline">UNA HISTORIA POR ESCRIBIR</div><h3>EL PRÓXIMO<br/><em>CAMPEÓN.</em></h3><p>El primer nombre que quedará grabado en la historia de la LPDP.</p><button onClick={()=>{setActive("Historia");document.getElementById("history")?.scrollIntoView({behavior:"smooth"})}}>VER PALMARÉS <ChevronRight size={15}/></button></article>
        </section>
        <section className="news-section" id="news">
          <div className="section-heading"><div><div className="overline">06 EL FÚTBOL, AL DÍA</div><h2>NOTICIAS <em>ARGENTINAS.</em></h2></div><span className="issue-number">ACTUALIZACIÓN AUTOMÁTICA · CADA 5 MINUTOS</span></div>
          <div className="news-toolbar"><span><i/> ÚLTIMAS NOVEDADES DE DISTINTOS MEDIOS</span><small>10 NOTICIAS · FUENTES EXTERNAS</small></div>
          {newsLoading && news.length===0 ? <div className="news-state">CARGANDO LAS ÚLTIMAS NOTICIAS...</div> : news.length===0 ? <div className="news-state">{newsError ? "NO SE PUDIERON ACTUALIZAR LAS NOTICIAS. VOLVÉ A INTENTAR EN UNOS MINUTOS." : "NO HAY NOTICIAS DISPONIBLES EN ESTE MOMENTO."}</div> : <><a className="news-card news-featured" href={news[activeNewsIndex]?.url} target="_blank" rel="noopener noreferrer" key={news[activeNewsIndex]?.url}><span className="news-number">{String(activeNewsIndex+1).padStart(2,"0")}</span><div className="news-copy"><span className="news-source">{news[activeNewsIndex]?.source || "FÚTBOL ARGENTINO"} · {news[activeNewsIndex]?.publishedAt ? new Date(news[activeNewsIndex].publishedAt).toLocaleString("es-AR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}) : "ÚLTIMA HORA"}</span><h3>{news[activeNewsIndex]?.title}</h3><span className="news-read">LEER NOTA <ChevronRight size={14}/></span></div></a><div className="news-dots" aria-label="Seleccionar noticia">{news.slice(0,10).map((item,index)=><button key={item.url} type="button" className={index===activeNewsIndex?"active":""} onClick={()=>setActiveNewsIndex(index)} aria-label={`Ver noticia ${index+1}`} aria-current={index===activeNewsIndex?"true":undefined}/>)}</div></>}
          <p className="news-disclaimer">Titulares recopilados automáticamente desde medios y fuentes deportivas. Cada enlace abre la publicación original. La disponibilidad depende de los sitios de origen.</p>
        </section>
        <section className="history-section" id="history">
          <div className="section-heading"><div><div className="overline">07 IDENTIDAD Y REGLAMENTO</div><h2>LA HISTORIA <em>SE HACE EN LA PARRILLA.</em></h2></div><span className="issue-number">FUNDADA PARA COMPETIR · TEMPORADA 2027</span></div>
          <p className="history-intro">Dos divisiones, una misma pasión y una tabla que se gana juntada a juntada. Acá no alcanza con aparecer en la foto: hay que estar, sumar y hacerse cargo del fuego.</p>
          <div className="history-grid">
            <article><span>01 / EL SISTEMA</span><b>PRIMERA A<br/>Y B NACIONAL.</b><p>Las peñas compiten en dos divisiones. Cada torneo tiene su propia tabla y los puntos se acumulan según la asistencia y el compromiso.</p></article>
            <article><span>02 / LOS PUNTOS</span><b>3 + 1<br/>POR EL FUEGO.</b><p>Asistencia completa: 3 puntos. Parcial: 1 punto. Cocinar suma 1 adicional si hubo asistencia. La ausencia suma cero.</p></article>
            <article><span>03 / LA PROMOCIÓN</span><b>TRES SUBEN.<br/>TRES BAJAN.</b><p>Al cierre de cada Apertura y Clausura, las tres mejores de B Nacional ascienden y las tres últimas de Primera A descienden automáticamente.</p></article>
          </div>
          <div className="history-archive">
            <div className="history-archive-heading"><span>08 / ARCHIVO OFICIAL</span><b>ASCENSOS Y DESCENSOS</b></div>
            {historyLoading ? <p className="history-archive-empty">CARGANDO EL HISTORIAL...</p> : historyError ? <p className="history-archive-empty">NO SE PUDO CARGAR EL HISTORIAL. INTENTÁ NUEVAMENTE MÁS TARDE.</p> : history.length === 0 ? (
              <p className="history-archive-empty">TODAVÍA NO HAY TORNEOS CERRADOS. EL PRIMER REGISTRO OFICIAL SE GENERARÁ AL FINALIZAR EL APERTURA 2027.</p>
            ) : history.map(closure => (
              <article className="history-season" key={closure.id}>
                <div className="history-season-title"><b>{closure.tournament_name} {closure.tournament_year}</b><span>{new Date(closure.closed_at).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" })}</span></div>
                <div className="history-movements">
                  <div><strong>▲ ASCENDIERON A PRIMERA A</strong>{closure.promotions.map(team => <p key={team.id}><span>{team.final_position}° · {team.team_name}</span><b>{team.final_points} pts</b></p>)}</div>
                  <div><strong>▼ DESCENDIERON A B NACIONAL</strong>{closure.relegations.map(team => <p key={team.id}><span>{team.final_position}° · {team.team_name}</span><b>{team.final_points} pts</b></p>)}</div>
                </div>
              </article>
            ))}
          </div>
          <div className="history-motto"><span>EL FUEGO NOS UNE</span><b>La gloria se cocina en equipo.</b><small>EL PRÓXIMO CAPÍTULO LO ESCRIBEN LAS PEÑAS.</small></div>
        </section>
        {(suggestionSettings.champion_enabled || suggestionSettings.relegation_enabled) ? <section className="suggestion-panel" id="suggestions">
          <div className="suggestion-heading"><span>LA VOZ DE LAS PEÑAS</span><h2>LAS IDEAS <em>TAMBIÉN SUMAN.</em></h2><p>Dejá tu propuesta para que el campeonato tenga más folklore.</p></div>
          <div className="suggestion-grid">
            {suggestionSettings.champion_enabled ? <form className="suggestion-card" onSubmit={event=>{event.preventDefault();void submitSuggestion("champion_prize",championSuggestion);}}><label htmlFor="champion-suggestion">¿QUÉ PREMIO SE LLEVA EL CAMPEÓN DEL TORNEO?</label><textarea id="champion-suggestion" value={championSuggestion} onChange={event=>setChampionSuggestion(event.target.value)} maxLength={500} placeholder="Proponé un premio para el campeón..." required minLength={3}/><button type="submit" disabled={suggestionBusy==="champion_prize"||championSuggestion.trim().length<3}><Send size={14}/>{suggestionBusy==="champion_prize"?"ENVIANDO...":"ENVIAR PROPUESTA"}</button></form> : null}
            {suggestionSettings.relegation_enabled ? <form className="suggestion-card" onSubmit={event=>{event.preventDefault();void submitSuggestion("relegation_penalty",relegationSuggestion);}}><label htmlFor="relegation-suggestion">¿QUÉ CASTIGO TIENE EL QUE DESCIENDE?</label><textarea id="relegation-suggestion" value={relegationSuggestion} onChange={event=>setRelegationSuggestion(event.target.value)} maxLength={500} placeholder="Que el descenso tenga consecuencias..." required minLength={3}/><button type="submit" disabled={suggestionBusy==="relegation_penalty"||relegationSuggestion.trim().length<3}><Send size={14}/>{suggestionBusy==="relegation_penalty"?"ENVIANDO...":"ENVIAR PROPUESTA"}</button></form> : null}
          </div>
          {suggestionNotice ? <p className="suggestion-notice" role="status">{suggestionNotice}</p> : null}
        </section> : null}
        <footer><span>© {tournament.year} LIGA PROFESIONAL DE PEÑAS</span><span>EL FUEGO NOS UNE</span><small>INSCRIPCIONES ABIERTAS · COMPETENCIA OFICIAL · PUNTAJES OFICIALES</small></footer>
      </div>
    </section>
  </main>;
}
