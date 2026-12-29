"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Aviso, type Charla, type Fuente, MAX_TEXTO, type Mensaje, type Persona, REACCIONES } from "@/lib/tipos";
import { Avatar } from "./Avatar";
import { Logo } from "./Logo";

const hora = new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit" });
const fecha = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" });
const corta = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short" });
const ESCRIBE = 6000;

function dia(t: number) {
  const d = new Date(t);
  const hoy = new Date();
  const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1);
  if (d.toDateString() === hoy.toDateString()) return "Hoy";
  if (d.toDateString() === ayer.toDateString()) return "Ayer";
  return fecha.format(d);
}
const cuando = (t: number) => {
  const d = dia(t);
  return d === "Hoy" ? hora.format(t) : d === "Ayer" ? d : corta.format(t);
};
const normal = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const mensajeDe = (e: unknown) => (e instanceof Aviso ? e.message : "Algo falló. Revisa tu conexión e intenta de nuevo.");

function Icono({ d, className = "size-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export function Chat({ fuente, abrir, onSalir }: { fuente: Fuente; /** uid que llega en un enlace de invitación */ abrir?: string; onSalir: () => void }) {
  const [charlas, setCharlas] = useState<Charla[] | null>(null);
  const [gente, setGente] = useState<Record<string, Persona>>({});
  const [activa, setActiva] = useState<string | null>(null);
  const [filtro, setFiltro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ahora, setAhora] = useState(() => Date.now());
  const nueva = useRef<HTMLDialogElement>(null);
  const yo = fuente.yo.uid;

  useEffect(() => {
    const pedidas = new Set<string>();
    return fuente.charlas(
      (lista) => {
        setCharlas(lista);
        setAhora(Date.now());
        for (const c of lista) {
          if (pedidas.has(c.otro)) continue;
          pedidas.add(c.otro);
          fuente.persona(c.otro).then((p) => setGente((g) => ({ ...g, [p.uid]: p })), () => pedidas.delete(c.otro));
        }
      },
      () => setAviso("No se pudieron cargar tus charlas. Recarga la página."),
    );
  }, [fuente]);

  useEffect(() => {
    if (!abrir) return;
    let vivo = true;
    fuente.abrirCon(abrir).then((id) => vivo && setActiva(id), (e) => vivo && setAviso(mensajeDe(e)));
    return () => {
      vivo = false;
    };
  }, [fuente, abrir]);

  // “Escribiendo…” se apaga solo si la otra persona deja de teclear.
  const alguien = charlas?.some((c) => ahora - (c.escribiendo[c.otro] ?? 0) < ESCRIBE);
  useEffect(() => {
    if (!alguien) return;
    const r = setInterval(() => setAhora(Date.now()), 1500);
    return () => clearInterval(r);
  }, [alguien]);

  useEffect(() => {
    if (!aviso) return;
    const r = setTimeout(() => setAviso(""), 6000);
    return () => clearTimeout(r);
  }, [aviso]);

  const visibles = charlas?.filter((c) => normal(gente[c.otro]?.nombre ?? "").includes(normal(filtro.trim())));
  const charla = charlas?.find((c) => c.id === activa);
  const escribe = (c: Charla) => ahora - (c.escribiendo[c.otro] ?? 0) < ESCRIBE;

  return (
    <div className="flex h-dvh overflow-hidden bg-noche text-hueso md:p-3">
      <aside className={`flex w-full flex-col md:w-88 md:shrink-0 ${activa ? "max-md:hidden" : ""}`}>
        <header className="flex items-center gap-3 px-4 pt-4 pb-3">
          <Logo />
          <h1 className="font-display text-2xl font-bold tracking-tight">Tertulia</h1>
          <button type="button" onClick={onSalir} className="ml-auto min-h-11 rounded-full px-3 text-sm text-lila-suave hover:bg-white/5 hover:text-hueso">
            {fuente.demo ? "Salir de la demo" : "Cerrar sesión"}
          </button>
        </header>
        <div className="flex gap-2 px-4 pb-3">
          <label className="relative flex-1">
            <span className="sr-only">Buscar en tus charlas</span>
            <Icono d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4" className="absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-lila-suave" />
            <input value={filtro} onChange={(e) => setFiltro(e.target.value)} type="search" placeholder="Buscar" className="campo h-11 pl-10" />
          </label>
          {!fuente.demo && (
            <button type="button" onClick={() => nueva.current?.showModal()} aria-label="Nueva charla" className="grid size-11 place-items-center rounded-2xl bg-coral text-noche transition hover:brightness-110">
              <Icono d="M12 5v14M5 12h14" />
            </button>
          )}
        </div>
        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-4">
          {visibles?.map((c) => {
            const p = gente[c.otro];
            const sinLeer = !!c.ultimo && c.ultimo.de !== yo && c.ultimo.en > (c.leido[yo] ?? 0) && c.id !== activa;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setActiva(c.id)}
                  aria-current={c.id === activa || undefined}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-white/5 aria-[current]:bg-white/10"
                >
                  <Avatar persona={p} className="size-12" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="truncate font-semibold">{p?.nombre ?? "…"}</span>
                      {c.ultimo && <time className="ml-auto shrink-0 text-xs text-lila-suave">{cuando(c.ultimo.en)}</time>}
                    </span>
                    <span className="flex items-center gap-2 text-sm text-lila-suave">
                      <span className={`truncate ${sinLeer ? "font-medium text-hueso" : ""} ${escribe(c) ? "text-coral" : ""}`}>
                        {escribe(c) ? "Escribiendo…" : c.ultimo ? `${c.ultimo.de === yo ? "Tú: " : ""}${c.ultimo.texto}` : "Saluda 👋"}
                      </span>
                      {sinLeer && <span className="ml-auto size-2.5 shrink-0 rounded-full bg-coral"><span className="sr-only">Sin leer</span></span>}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          {!charlas && <li className="px-4 py-6 text-lila-suave">Cargando tus charlas…</li>}
          {charlas && visibles?.length === 0 && (
            <li className="px-4 py-6 text-lila-suave">{filtro ? "Nadie con ese nombre." : "Aún no tienes charlas. Toca + para empezar una."}</li>
          )}
        </ul>
      </aside>

      <main className={`min-w-0 flex-1 flex-col overflow-hidden bg-sala md:flex md:rounded-3xl md:ring-1 md:ring-white/8 ${activa ? "flex" : "hidden"}`}>
        {charla ? (
          <Sala key={charla.id} fuente={fuente} charla={charla} otro={gente[charla.otro]} escribe={escribe(charla)} onVolver={() => setActiva(null)} onAviso={setAviso} />
        ) : (
          <div className="m-auto max-w-xs p-8 text-center">
            <Logo className="mx-auto size-20" />
            <p className="font-display mt-5 text-2xl font-semibold">Elige una charla</p>
            <p className="mt-2 text-lila-suave">Tus mensajes llegan al instante, sin recargar.</p>
          </div>
        )}
      </main>

      {!fuente.demo && <Nueva ref={nueva} fuente={fuente} onAbrir={setActiva} />}
      <p role="status" className={aviso ? "fixed inset-x-4 bottom-6 z-20 mx-auto w-fit max-w-md rounded-2xl bg-hueso px-5 py-3 text-noche shadow-xl" : "sr-only"}>{aviso}</p>
    </div>
  );
}

function Nueva({ ref, fuente, onAbrir }: { ref: React.RefObject<HTMLDialogElement | null>; fuente: Fuente; onAbrir: (id: string) => void }) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [copiado, setCopiado] = useState(false);

  async function buscar(datos: FormData) {
    setOcupado(true);
    setError("");
    try {
      onAbrir(await fuente.abrirPorCorreo(String(datos.get("correo"))));
      ref.current?.close();
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setOcupado(false);
    }
  }
  async function compartir() {
    const url = `${location.origin}/?con=${fuente.yo.uid}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) return await navigator.share({ title: "Hablemos por Tertulia", url });
      await navigator.clipboard.writeText(url);
      setCopiado(true);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError(`Copia este enlace: ${url}`);
    }
  }
  return (
    <dialog ref={ref} aria-labelledby="nueva-titulo" onClick={(e) => e.target === e.currentTarget && ref.current?.close()} onClose={() => { setError(""); setCopiado(false); }} className="m-auto w-[min(92vw,26rem)] rounded-3xl bg-sala p-0 text-hueso ring-1 ring-white/10 backdrop:bg-black/70 backdrop:backdrop-blur-sm">
      <div className="p-6">
        <div className="flex items-center justify-between">
          <h2 id="nueva-titulo" className="font-display text-2xl font-bold">Nueva charla</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Cerrar" className="grid size-11 place-items-center rounded-full hover:bg-white/5">
            <Icono d="M6 6l12 12M18 6 6 18" />
          </button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void buscar(new FormData(e.currentTarget)); }} className="mt-3">
          <label htmlFor="correo" className="text-sm text-lila-suave">Correo de Google de la otra persona</label>
          <input id="correo" name="correo" type="email" required autoComplete="off" placeholder="nombre@gmail.com" className="campo mt-1.5 h-12 px-4" />
          <button disabled={ocupado} className="mt-3 h-12 w-full rounded-2xl bg-coral font-semibold text-noche transition hover:brightness-110 disabled:opacity-60">
            {ocupado ? "Buscando…" : "Empezar"}
          </button>
        </form>
        <p role="alert" className="mt-3 text-sm break-words text-coral empty:hidden">{error}</p>
        <button type="button" onClick={compartir} className="mt-3 h-12 w-full rounded-2xl border border-white/15 font-medium transition hover:bg-white/5">
          {copiado ? "Enlace copiado ✓" : "Compartir mi enlace"}
        </button>
      </div>
    </dialog>
  );
}

function Sala({ fuente, charla, otro, escribe, onVolver, onAviso }: { fuente: Fuente; charla: Charla; otro?: Persona; escribe: boolean; onVolver: () => void; onAviso: (t: string) => void }) {
  const [mensajes, setMensajes] = useState<Mensaje[] | null>(null);
  const [texto, setTexto] = useState("");
  const [menu, setMenu] = useState<string | null>(null);
  const fin = useRef<HTMLDivElement>(null);
  const tecleo = useRef(0);
  const yo = fuente.yo.uid;

  useEffect(() => fuente.mensajes(charla.id, setMensajes, () => onAviso("No se pudo cargar esta charla.")), [fuente, charla.id, onAviso]);

  // Marcar leído lo que llega mientras la charla está a la vista.
  const pendienteDeLeer = !!charla.ultimo && charla.ultimo.de !== yo && charla.ultimo.en > (charla.leido[yo] ?? 0);
  useEffect(() => {
    if (!pendienteDeLeer) return;
    const leer = () => document.visibilityState === "visible" && void fuente.leer(charla.id).catch(() => {});
    leer();
    document.addEventListener("visibilitychange", leer);
    return () => document.removeEventListener("visibilitychange", leer);
  }, [fuente, charla.id, pendienteDeLeer]);

  const cuantos = mensajes?.length ?? 0;
  useEffect(() => {
    fin.current?.scrollIntoView({ block: "end" });
  }, [cuantos, escribe]);

  const grupos = useMemo(() => {
    const g: { dia: string; lista: Mensaje[] }[] = [];
    for (const m of mensajes ?? []) {
      const d = dia(m.en);
      if (g.at(-1)?.dia === d) g.at(-1)!.lista.push(m);
      else g.push({ dia: d, lista: [m] });
    }
    return g;
  }, [mensajes]);

  function enviar() {
    const t = texto.trim();
    if (!t) return;
    setTexto("");
    tecleo.current = 0;
    fuente.enviar(charla, t).catch(() => {
      setTexto((actual) => actual || t);
      onAviso("No se envió tu mensaje. Intenta de nuevo.");
    });
  }
  function escribir(v: string) {
    setTexto(v);
    const t = Date.now();
    if (v && t - tecleo.current > 4000) {
      tecleo.current = t;
      fuente.escribir(charla.id).catch(() => {});
    }
  }
  const accion = (p: Promise<void>) => {
    setMenu(null);
    p.catch((e) => onAviso(mensajeDe(e)));
  };

  return (
    <>
      <header className="flex items-center gap-3 border-b border-white/8 px-3 py-3 md:px-5">
        <button type="button" onClick={onVolver} aria-label="Volver a las charlas" className="grid size-11 place-items-center rounded-full hover:bg-white/5 md:hidden">
          <Icono d="M15 5l-7 7 7 7" />
        </button>
        <Avatar persona={otro} />
        <div className="min-w-0">
          <h2 className="font-display truncate text-lg leading-tight font-semibold">{otro?.nombre ?? "…"}</h2>
          <p className="h-5 text-sm text-coral" aria-live="polite">{escribe ? "Escribiendo…" : fuente.demo ? <span className="text-lila-suave">Personaje de la demo</span> : ""}</p>
        </div>
      </header>

      <div className="tejido min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-8" onClick={() => setMenu(null)}>
        {!mensajes && <p className="text-center text-lila-suave">Cargando mensajes…</p>}
        {mensajes?.length === 0 && <p className="mt-10 text-center text-lila-suave">Aún no hay mensajes. Di hola 👋</p>}
        {grupos.map((g) => (
          <section key={g.dia + g.lista[0].id} aria-label={g.dia}>
            <p className="mx-auto my-4 w-fit rounded-full bg-noche/70 px-3.5 py-1 text-xs text-lila-suave first-letter:uppercase">{g.dia}</p>
            <ol>
              {g.lista.map((m, i) => {
                const mio = m.de === yo;
                const sigue = g.lista[i + 1]?.de === m.de;
                const visto = mio && m.en <= (charla.leido[charla.otro] ?? 0);
                const emojis = Object.values(m.reacciones);
                return (
                  <li key={m.id} className={`llega group flex items-center gap-1.5 ${mio ? "flex-row-reverse" : ""} ${emojis.length ? "mb-5" : sigue ? "mb-1" : "mb-3"}`}>
                    <div className={`relative max-w-[82%] rounded-3xl px-4 py-2.5 md:max-w-[65%] ${mio ? "bg-coral text-noche" : "bg-ciruela"} ${sigue ? "" : mio ? "rounded-br-md" : "rounded-bl-md"}`}>
                      <p className="break-words whitespace-pre-wrap">{m.texto}</p>
                      <p className={`mt-0.5 flex items-center justify-end gap-1 text-[11px] ${mio ? "text-noche/75" : "text-lila-suave"}`}>
                        {hora.format(m.en)}
                        {mio && (
                          <span className={visto ? "font-bold text-[#3b1fa8]" : ""}>
                            <span aria-hidden>{m.pendiente ? "◷" : visto ? "✓✓" : "✓"}</span>
                            <span className="sr-only">{m.pendiente ? "Enviando" : visto ? "Leído" : "Enviado"}</span>
                          </span>
                        )}
                      </p>
                      {emojis.length > 0 && (
                        <span className={`absolute -bottom-3.5 rounded-full bg-noche px-2 py-0.5 text-sm ring-1 ring-white/10 ${mio ? "right-3" : "left-3"}`}>{[...new Set(emojis)].join("")}</span>
                      )}
                      {menu === m.id && (
                        <div onClick={(e) => e.stopPropagation()} className={`absolute bottom-full z-10 mb-1 flex items-center rounded-full bg-noche p-1 shadow-xl ring-1 ring-white/15 ${mio ? "right-0" : "left-0"}`}>
                          {REACCIONES.map((r) => (
                            <button key={r} type="button" aria-pressed={m.reacciones[yo] === r} onClick={() => accion(fuente.reaccionar(charla.id, m.id, m.reacciones[yo] === r ? null : r))} className="grid size-10 place-items-center rounded-full text-lg transition hover:scale-120 aria-pressed:bg-white/15">
                              {r}
                            </button>
                          ))}
                          {mio && (
                            <button type="button" aria-label="Borrar mensaje" onClick={() => accion(fuente.borrar(charla.id, m.id, m.id === mensajes?.at(-1)?.id))} className="grid size-10 place-items-center rounded-full text-hueso hover:bg-white/10">
                              <Icono d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" className="size-4.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <button type="button" aria-label="Reaccionar o borrar" aria-expanded={menu === m.id} onClick={(e) => { e.stopPropagation(); setMenu(menu === m.id ? null : m.id); }} className="grid size-9 shrink-0 place-items-center rounded-full text-lila-suave transition hover:bg-white/10 hover:text-hueso focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:aria-expanded:opacity-100">
                      <Icono d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8.5 14.500c1 1.2 2.2 1.8 3.5 1.800s2.5-.6 3.5-1.800M9 9.500v.1M15 9.500v.1" className="size-4.5" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
        {escribe && (
          <div className="llega flex w-fit gap-1.5 rounded-3xl rounded-bl-md bg-ciruela px-4 py-4" aria-hidden>
            {[0, 1, 2].map((i) => <i key={i} className="punto size-2 rounded-full bg-lila-suave" style={{ animationDelay: `${i * 0.15}s` }} />)}
          </div>
        )}
        <div ref={fin} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); enviar(); }} className="flex items-end gap-2 border-t border-white/8 p-3 md:px-5 md:py-4">
        <label htmlFor="mensaje" className="sr-only">Mensaje</label>
        <textarea
          id="mensaje"
          rows={1}
          value={texto}
          maxLength={MAX_TEXTO}
          onChange={(e) => escribir(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              enviar();
            }
          }}
          placeholder="Escribe un mensaje"
          className="campo field-sizing-content max-h-36 min-h-12 resize-none px-4 py-3"
        />
        <button disabled={!texto.trim()} aria-label="Enviar" className="grid size-12 shrink-0 place-items-center rounded-2xl bg-coral text-noche transition hover:brightness-110 active:scale-95 disabled:bg-white/10 disabled:text-lila-suave">
          <Icono d="M5 12h13M12 5l7 7-7 7" />
        </button>
      </form>
    </>
  );
}
