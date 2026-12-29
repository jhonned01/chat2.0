import type { Charla, Fuente, Mensaje, Persona } from "./tipos";

/** Demo local: personas inventadas que responden solas. No usa Firebase ni guarda nada. */
const YO: Persona = { uid: "yo", nombre: "Tú", foto: "" };
const PERSONAS: Persona[] = [
  { uid: "camila", nombre: "Camila Rojas", foto: "" },
  { uid: "espiga", nombre: "Panadería La Espiga", foto: "" },
  { uid: "andres", nombre: "Andrés (primo)", foto: "" },
];
const RESPUESTAS: Record<string, string[]> = {
  camila: ["¡De una! Me encanta la idea 🙌", "Jajaja, tal cual", "Listo, te confirmo en un ratico", "¿Y si invitamos a Laura también?"],
  espiga: ["¡Claro que sí! Se lo dejamos listo 🥐", "Hoy cerramos a las 8 p. m.", "Con mucho gusto, ¿algo más?", "Le guardamos los más calienticos ☕"],
  andres: ["Severo plan 🔥", "Yo llevo el parlante", "Primo, ¿a qué hora llego?", "Hágale, allá nos vemos"],
};

export function crearDemo(): Fuente {
  const min = 60_000;
  const base = Date.now();
  let n = 0;
  const msj = (de: string, texto: string, hace: number, reacciones = {}): Mensaje => ({ id: `d${n++}`, de, texto, en: base - hace * min, reacciones });
  const mensajes: Record<string, Mensaje[]> = {
    camila: [
      msj("camila", "¡Hola! ¿Viste el mensaje del sábado?", 1500),
      msj("yo", "Sí, apenas lo leo. ¿Cuántos vamos?", 1496),
      msj("camila", "Somos seis, reservé la mesa del balcón", 26),
      msj("yo", "Perfecto, yo llevo el postre 🍰", 24, { camila: "❤️" }),
      msj("camila", "Eres lo máximo", 23),
      msj("camila", "¿Nos vemos a las 7?", 22),
    ],
    espiga: [
      msj("yo", "Buenas, ¿todavía tienen pandebono?", 190),
      msj("espiga", "Sí señor, sale una tanda en diez minutos", 188, { yo: "🙏" }),
      msj("yo", "Me guarda una docena, por favor", 187),
      msj("espiga", "Listo, quedan a su nombre", 186),
    ],
    andres: [msj("andres", "Primo, mire este video", 2900), msj("yo", "Jajaja no puede ser", 2890, { andres: "😂" }), msj("andres", "Le dije 😂", 2888)],
  };
  const leido: Record<string, Record<string, number>> = {
    camila: { yo: base - 24 * min, camila: base - 22 * min },
    espiga: { yo: base, espiga: base },
    andres: { yo: base, andres: base },
  };
  const escribiendo: Record<string, Record<string, number>> = { camila: {}, espiga: {}, andres: {} };
  const turno: Record<string, number> = {};
  const relojes = new Set<ReturnType<typeof setTimeout>>();
  const oyCharlas = new Set<(c: Charla[]) => void>();
  const oyMensajes = new Set<{ id: string; cb: (m: Mensaje[]) => void }>();

  const lista = (): Charla[] =>
    PERSONAS.map((p) => {
      const u = mensajes[p.uid].at(-1);
      return {
        id: p.uid, otro: p.uid, creada: base,
        ultimo: u ? { texto: u.texto, de: u.de, en: u.en } : null,
        leido: { ...leido[p.uid] }, escribiendo: { ...escribiendo[p.uid] },
      };
    }).sort((a, b) => (b.ultimo?.en ?? 0) - (a.ultimo?.en ?? 0));
  const avisar = () => {
    oyCharlas.forEach((cb) => cb(lista()));
    oyMensajes.forEach((o) => o.cb([...mensajes[o.id]]));
  };
  const luego = (t: number, f: () => void) => {
    const r = setTimeout(() => {
      relojes.delete(r);
      f();
      avisar();
    }, t);
    relojes.add(r);
  };

  return {
    yo: YO,
    demo: true,
    persona: async (uid) => PERSONAS.find((p) => p.uid === uid) ?? YO,
    charlas(cb) {
      oyCharlas.add(cb);
      cb(lista());
      return () => void oyCharlas.delete(cb);
    },
    mensajes(id, cb) {
      const o = { id, cb };
      oyMensajes.add(o);
      cb([...mensajes[id]]);
      return () => void oyMensajes.delete(o);
    },
    async enviar({ id }, texto) {
      mensajes[id].push({ id: `d${n++}`, de: "yo", texto, en: Date.now(), reacciones: {} });
      leido[id].yo = Date.now();
      avisar();
      luego(700, () => (leido[id][id] = Date.now()));
      luego(1200, () => (escribiendo[id][id] = Date.now()));
      luego(3000, () => {
        delete escribiendo[id][id];
        turno[id] = (turno[id] ?? -1) + 1;
        mensajes[id].push({ id: `d${n++}`, de: id, texto: RESPUESTAS[id][turno[id] % RESPUESTAS[id].length], en: Date.now(), reacciones: {} });
      });
    },
    async reaccionar(id, m, emoji) {
      mensajes[id] = mensajes[id].map((x) => {
        if (x.id !== m) return x;
        const r = { ...x.reacciones };
        if (emoji) r.yo = emoji;
        else delete r.yo;
        return { ...x, reacciones: r };
      });
      avisar();
    },
    async borrar(id, m) {
      mensajes[id] = mensajes[id].filter((x) => x.id !== m);
      avisar();
    },
    async leer(id) {
      leido[id].yo = Date.now();
      avisar();
    },
    escribir: async () => {},
    abrirCon: async (uid) => uid,
    abrirPorCorreo: async () => "camila",
    async salir() {
      relojes.forEach(clearTimeout);
      relojes.clear();
    },
  };
}
