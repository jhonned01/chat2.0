import type { Persona } from "@/lib/tipos";

const TONOS = ["#ff7a59,#c43d6b", "#8b7bff,#4b3bb8", "#f5b84b,#d1662a", "#3fc7b4,#1e6f8f", "#ff8fb1,#8a3ea8"];

export function Avatar({ persona, className = "size-11" }: { persona?: Persona; className?: string }) {
  const nombre = persona?.nombre ?? "";
  const tono = TONOS[[...(persona?.uid ?? "")].reduce((s, c) => s + c.charCodeAt(0), 0) % TONOS.length];
  const iniciales = nombre.replace(/[^\p{L} ]/gu, "").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  return (
    <span
      aria-hidden
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-[38%] text-sm font-semibold text-white ${className}`}
      style={{ backgroundImage: `linear-gradient(145deg, ${tono})` }}
    >
      {iniciales}
      {persona?.foto && (
        // eslint-disable-next-line @next/next/no-img-element -- foto pequeña de Google, ya viene en su tamaño
        <img src={persona.foto} alt="" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" />
      )}
    </span>
  );
}
