import { type FirebaseOptions, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import {
  collection, connectFirestoreEmulator, deleteField, doc, getDoc, getFirestore, limitToLast, onSnapshot, orderBy, query,
  serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch,
} from "firebase/firestore";
import { Aviso, type Charla, type Fuente, type Mensaje, type Persona } from "./tipos";

// La configuración web de Firebase es pública por diseño: quien protege los datos es firestore.rules.
const EMULADOR = process.env.NEXT_PUBLIC_EMULADOR === "1";
const config: FirebaseOptions = EMULADOR
  ? { apiKey: "demo", projectId: "demo-tertulia", authDomain: "localhost" }
  : {
      apiKey: "AIzaSyDoOk2gMkZ-3z4Z1y-JXQEH6w0jTv199Rw",
      authDomain: "whatsapp2-de6f4.firebaseapp.com",
      projectId: "whatsapp2-de6f4",
      appId: "1:470698609646:web:16a34499ea30682bef1cff",
    };

const nueva = getApps().length === 0;
const app = nueva ? initializeApp(config) : getApps()[0];
const auth = getAuth(app);
const db = getFirestore(app);
if (EMULADOR && nueva) {
  connectAuthEmulator(auth, "http://127.0.0.1:9791", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8791);
}

export function vigilarSesion(cb: (u: User | null) => void) {
  return onAuthStateChanged(auth, cb);
}

export async function entrar() {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (e) {
    const codigo = (e as { code?: string }).code;
    if (codigo === "auth/popup-closed-by-user" || codigo === "auth/cancelled-popup-request") return;
    if (codigo === "auth/popup-blocked") throw new Aviso("Tu navegador bloqueó la ventana de Google. Permítela e intenta otra vez.");
    throw new Aviso("No se pudo entrar con Google. Intenta de nuevo.");
  }
}

async function huella(correo: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(correo.trim().toLowerCase()));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const ms = (t: unknown) => (t instanceof Timestamp ? t.toMillis() : 0);
const mapaMs = (m: Record<string, unknown> | undefined) => Object.fromEntries(Object.entries(m ?? {}).map(([k, v]) => [k, ms(v)]));

export async function crearFuente(u: User): Promise<Fuente> {
  const yo: Persona = { uid: u.uid, nombre: (u.displayName || "Sin nombre").slice(0, 60), foto: (u.photoURL ?? "").slice(0, 600) };
  await setDoc(doc(db, "usuarios", yo.uid), { nombre: yo.nombre, foto: yo.foto });
  if (u.email && u.emailVerified) await setDoc(doc(db, "directorio", await huella(u.email)), { uid: yo.uid });

  const personas = new Map<string, Promise<Persona>>();
  const conocidas = new Set<string>();

  const persona = (uid: string) => {
    let p = personas.get(uid);
    if (!p) {
      p = getDoc(doc(db, "usuarios", uid)).then((d) => ({ uid, nombre: d.get("nombre") ?? "Alguien", foto: d.get("foto") ?? "" }));
      p.catch(() => personas.delete(uid));
      personas.set(uid, p);
    }
    return p;
  };

  async function abrirCon(uid: string) {
    if (uid === yo.uid) throw new Aviso("Ese enlace es el tuyo: compártelo con otra persona.");
    const miembros = [yo.uid, uid].sort();
    const id = miembros.join("_");
    if (conocidas.has(id)) return id;
    if (!(await getDoc(doc(db, "usuarios", uid))).exists()) throw new Aviso("Esa persona ya no está en Tertulia.");
    try {
      await setDoc(doc(db, "charlas", id), { miembros, ultimo: null, leido: {}, escribiendo: {}, creada: serverTimestamp() });
    } catch (e) {
      // Si ya existía, las reglas no dejan volver a crearla: basta con abrirla.
      if (!(await getDoc(doc(db, "charlas", id)).then((d) => d.exists(), () => false))) throw e;
    }
    return id;
  }

  return {
    yo,
    demo: false,
    persona,
    abrirCon,
    async abrirPorCorreo(correo) {
      const d = await getDoc(doc(db, "directorio", await huella(correo)));
      if (!d.exists()) throw new Aviso("Esa persona aún no usa Tertulia. Envíale tu enlace.");
      return abrirCon(d.get("uid"));
    },
    charlas(cb, fallo) {
      return onSnapshot(
        query(collection(db, "charlas"), where("miembros", "array-contains", yo.uid)),
        (s) => {
          conocidas.clear();
          const lista = s.docs.map((d): Charla => {
            conocidas.add(d.id);
            const x = d.data({ serverTimestamps: "estimate" });
            return {
              id: d.id,
              otro: (x.miembros as string[]).find((m) => m !== yo.uid) ?? "",
              ultimo: x.ultimo ? { texto: x.ultimo.texto, de: x.ultimo.de, en: ms(x.ultimo.en) } : null,
              leido: mapaMs(x.leido),
              escribiendo: mapaMs(x.escribiendo),
              creada: ms(x.creada),
            };
          });
          cb(lista.sort((a, b) => (b.ultimo?.en ?? b.creada) - (a.ultimo?.en ?? a.creada)));
        },
        fallo,
      );
    },
    mensajes(id, cb, fallo) {
      return onSnapshot(
        query(collection(db, "charlas", id, "mensajes"), orderBy("en"), limitToLast(150)),
        { includeMetadataChanges: true },
        (s) =>
          cb(
            s.docs.map((d): Mensaje => {
              const x = d.data({ serverTimestamps: "estimate" });
              return { id: d.id, de: x.de, texto: x.texto, en: ms(x.en), reacciones: x.reacciones ?? {}, pendiente: d.metadata.hasPendingWrites };
            }),
          ),
        fallo,
      );
    },
    async enviar(charla, texto) {
      const lote = writeBatch(db);
      const c = doc(db, "charlas", charla.id);
      lote.set(doc(collection(c, "mensajes")), { de: yo.uid, texto, en: serverTimestamp(), reacciones: {} });
      lote.update(c, {
        ultimo: { texto: [...texto].slice(0, 70).join(""), de: yo.uid, en: serverTimestamp() },
        [`leido.${yo.uid}`]: serverTimestamp(),
        [`escribiendo.${yo.uid}`]: deleteField(),
      });
      await lote.commit();
    },
    reaccionar: (id, m, emoji) => updateDoc(doc(db, "charlas", id, "mensajes", m), { [`reacciones.${yo.uid}`]: emoji ?? deleteField() }),
    async borrar(id, m, ultimo) {
      const lote = writeBatch(db);
      lote.delete(doc(db, "charlas", id, "mensajes", m));
      if (ultimo) lote.update(doc(db, "charlas", id), { ultimo: { texto: "Mensaje borrado", de: yo.uid, en: serverTimestamp() } });
      await lote.commit();
    },
    leer: (id) => updateDoc(doc(db, "charlas", id), { [`leido.${yo.uid}`]: serverTimestamp() }),
    escribir: (id) => updateDoc(doc(db, "charlas", id), { [`escribiendo.${yo.uid}`]: serverTimestamp() }),
    salir: () => signOut(auth),
  };
}
