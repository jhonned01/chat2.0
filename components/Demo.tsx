"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { crearDemo } from "@/lib/demo";
import type { Fuente } from "@/lib/tipos";
import { Chat } from "./Chat";

export function Demo() {
  const router = useRouter();
  const [fuente, setFuente] = useState<Fuente | null>(null);
  useEffect(() => {
    const f = crearDemo();
    const r = requestAnimationFrame(() => setFuente(f));
    return () => {
      cancelAnimationFrame(r);
      void f.salir();
    };
  }, []);
  if (!fuente) return <div className="grid h-dvh place-items-center bg-noche text-lila-suave">Abriendo la demo…</div>;
  return <Chat fuente={fuente} abrir="camila" onSalir={() => router.push("/")} />;
}
