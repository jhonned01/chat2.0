export interface Persona {
  uid: string;
  nombre: string;
  foto: string;
}

export interface Charla {
  id: string;
  otro: string;
  ultimo: { texto: string; de: string; en: number } | null;
  /** Hasta cuándo leyó cada quien (ms). */
  leido: Record<string, number>;
  /** Última pulsación de cada quien (ms). */
  escribiendo: Record<string, number>;
  creada: number;
}

export interface Mensaje {
  id: string;
  de: string;
  texto: string;
  en: number;
  reacciones: Record<string, string>;
  pendiente?: boolean;
}

export const REACCIONES = ["❤️", "😂", "👍", "😮", "🙏"] as const;
export const MAX_TEXTO = 2000;

/** De dónde salen los mensajes: Firebase o la demo local. La interfaz no sabe cuál es. */
export interface Fuente {
  yo: Persona;
  demo: boolean;
  charlas(cb: (c: Charla[]) => void, fallo: (e: Error) => void): () => void;
  mensajes(charla: string, cb: (m: Mensaje[]) => void, fallo: (e: Error) => void): () => void;
  persona(uid: string): Promise<Persona>;
  enviar(charla: Charla, texto: string): Promise<void>;
  reaccionar(charla: string, mensaje: string, emoji: string | null): Promise<void>;
  /** `ultimo`: era el más reciente, así que también se borra de la lista de charlas. */
  borrar(charla: string, mensaje: string, ultimo: boolean): Promise<void>;
  leer(charla: string): Promise<void>;
  escribir(charla: string): Promise<void>;
  /** Abre (o crea) la charla y devuelve su id. */
  abrirCon(uid: string): Promise<string>;
  abrirPorCorreo(correo: string): Promise<string>;
  salir(): Promise<void>;
}

/** Error con un mensaje listo para mostrar a la persona. */
export class Aviso extends Error {}
