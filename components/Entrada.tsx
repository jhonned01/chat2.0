"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Fuente } from "@/lib/tipos";
import { Chat } from "./Chat";

const MARCA = "tertulia:sesion";
type Fase = "portada" | "abriendo" | "error";

/** Portada para visitantes; chat para quien ya entró. Firebase solo se descarga cuando hace falta. */
export function Entrada({ children }: { children: React.ReactNode }) {
  const [fuente, setFuente] = useState<Fuente | null>(null);
  const [fase, setFase] = useState<Fase>("portada");
  const [error, setError] = useState("");
  const [invita, setInvita] = useState<string>();
  const [vigilar, setVigilar] = useState(false);

  useEffect(() => {
    const r = requestAnimationFrame(() => {
      setInvita(new URLSearchParams(location.search).get("con") ?? undefined);
      if (localStorage.getItem(MARCA)) {
        setFase("abriendo");
        setVigilar(true);
      }
    });
    return () => cancelAnimationFrame(r);
  }, []);

  useEffect(() => {
    if (!vigilar) return;
    let vivo = true;
    let soltar = () => {};
    const fallo = () => {
      if (!vivo) return;
      setFase("error");
      setError("No se pudo abrir tu cuenta. Revisa tu conexión e intenta de nuevo.");
    };
    import("@/lib/firebase").then((f) => {
      if (!vivo) return;
      soltar = f.vigilarSesion((u) => {
        if (!u) {
          localStorage.removeItem(MARCA);
          setFuente(null);
          setFase((x) => (x === "abriendo" ? "portada" : x));
          return;
        }
        localStorage.setItem(MARCA, "1");
        setFase("abriendo");
        f.crearFuente(u).then((x) => vivo && setFuente(x), fallo);
      });
    }, fallo);
    return () => {
      vivo = false;
      soltar();
    };
  }, [vigilar]);

  async function entrar() {
    setError("");
    try {
      const f = await import("@/lib/firebase");
      await f.entrar();
      setVigilar(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo entrar.");
    }
  }

  if (fuente) return <Chat fuente={fuente} abrir={invita} onSalir={() => void fuente.salir().then(() => { setFuente(null); setFase("portada"); })} />;

  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-noche text-hueso">
      <div className="mx-auto grid min-h-dvh max-w-6xl items-center gap-12 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_1.1fr]">
        <div>
          {children}
          {invita && <p className="mt-6 w-fit rounded-2xl bg-ciruela px-4 py-3">Te invitaron a una charla. Entra para abrirla.</p>}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={entrar} disabled={fase === "abriendo"} className="inline-flex h-13 items-center justify-center gap-3 rounded-2xl bg-hueso px-6 font-semibold text-noche transition hover:brightness-95 disabled:opacity-70">
              <svg viewBox="0 0 24 24" aria-hidden className="size-5"><path fill="#4285F4" d="M22.5 12.200c0-.8-.1-1.5-.2-2.200H12v4.300h5.900a5 5 0 0 1-2.2 3.300v2.800h3.600c2.1-2 3.2-4.8 3.2-8.200Z" /><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.600l-3.6-2.800a6.7 6.7 0 0 1-10-3.500H2v2.900A11 11 0 0 0 12 23Z" /><path fill="#FBBC05" d="M5.7 14.100a6.6 6.6 0 0 1 0-4.200V7H2a11 11 0 0 0 0 9.900l3.7-2.800Z" /><path fill="#EA4335" d="M12 5.400c1.6 0 3.1.6 4.2 1.600l3.2-3.100A11 11 0 0 0 2 7l3.7 2.900A6.6 6.6 0 0 1 12 5.400Z" /></svg>
              {fase === "abriendo" ? "Abriendo…" : "Entrar con Google"}
            </button>
            <Link href="/demo" className="inline-flex h-13 items-center justify-center rounded-2xl bg-coral px-6 font-semibold text-noche transition hover:brightness-110">
              Probar sin cuenta
            </Link>
          </div>
          <p role="alert" className="mt-4 text-coral empty:hidden">{error}</p>
        </div>
        <Escena />
      </div>
    </div>
  );
}

/** Charla de ejemplo en capas 3D. Solo decora. */
function Escena() {
  const burbujas = [
    { t: "¿Tinto a las cuatro?", c: "bg-ciruela text-hueso rounded-bl-md", p: "left-0 top-[2%]", z: 40, d: 0 },
    { t: "De una. Yo invito", c: "bg-coral text-noche rounded-br-md", p: "right-[4%] top-[30%]", z: 130, d: 0.5 },
    { t: "Ya le avisé a Marta", c: "bg-[#8b7bff] text-noche rounded-bl-md", p: "left-[8%] top-[55%]", z: 85, d: 1 },
    { t: "Llego en cinco", c: "bg-hueso text-noche rounded-br-md", p: "right-0 top-[78%]", z: 170, d: 1.5 },
  ];
  return (
    <div aria-hidden className="escena relative mx-auto h-88 w-full max-w-lg sm:h-120">
      <div className="mesa absolute inset-0">
        <div className="absolute inset-[4%_10%] rounded-[2.500rem] bg-linear-to-br from-[#3a2450] to-sala ring-1 ring-white/10" />
        {burbujas.map((b) => (
          <div key={b.t} className={`absolute ${b.p}`} style={{ transform: `translateZ(${b.z}px)` }}>
            <p className={`flota rounded-3xl px-5 py-3.5 text-lg font-medium shadow-2xl shadow-black/50 sm:text-2xl ${b.c}`} style={{ animationDelay: `${-b.d * 2}s` }}>{b.t}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
