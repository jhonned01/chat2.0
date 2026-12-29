import { Entrada } from "@/components/Entrada";
import { Logo } from "@/components/Logo";

export default function Inicio() {
  return (
    <Entrada>
      <p className="flex items-center gap-3">
        <Logo className="size-11" />
        <span className="font-display text-2xl font-bold tracking-tight">Tertulia</span>
      </p>
      <h1 className="font-display mt-8 text-5xl leading-[1.02] font-bold tracking-tight text-balance sm:text-6xl">Charlas que se sienten cerca</h1>
      <p className="mt-5 max-w-md text-lg text-lila-suave">
        Mensajes al instante, con reacciones, aviso de lectura y “escribiendo…”. Solo tú y la otra persona pueden leerlos desde la app.
      </p>
    </Entrada>
  );
}
