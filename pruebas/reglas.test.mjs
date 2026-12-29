import { after, before, beforeEach, test } from "node:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from "firebase/firestore";

let env, ana, beto, caro, nadie;
const huella = (c) => createHash("sha256").update(c).digest("hex");
const charla = { miembros: ["ana", "beto"], ultimo: null, leido: {}, escribiendo: {} };

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-tertulia",
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8791 },
  });
  const como = (u) => env.authenticatedContext(u, { email: `${u}@ejemplo.com`, email_verified: true }).firestore();
  [ana, beto, caro] = ["ana", "beto", "caro"].map(como);
  nadie = env.unauthenticatedContext().firestore();
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    for (const u of ["ana", "beto", "caro"]) await setDoc(doc(db, "usuarios", u), { nombre: u, foto: "" });
    await setDoc(doc(db, "charlas/ana_beto"), { ...charla, creada: new Date() });
    await setDoc(doc(db, "charlas/ana_beto/mensajes/m1"), { de: "ana", texto: "hola", en: new Date(), reacciones: {} });
    await setDoc(doc(db, "users/viejo"), { email: "x@ejemplo.com" });
    await setDoc(doc(db, "chats/viejo"), { users: ["x@ejemplo.com"] });
  });
});
const enviar = (db, de, texto = "qué más") => {
  const b = writeBatch(db);
  b.set(doc(db, "charlas/ana_beto/mensajes/m2"), { de, texto, en: serverTimestamp(), reacciones: {} });
  b.update(doc(db, "charlas/ana_beto"), { ultimo: { de, texto, en: serverTimestamp() }, [`leido.${de}`]: serverTimestamp() });
  return b.commit();
};

test("sin sesión no se lee nada", async () => {
  for (const r of ["usuarios/ana", "charlas/ana_beto", "charlas/ana_beto/mensajes/m1", "users/viejo"]) await assertFails(getDoc(doc(nadie, r)));
});
test("las colecciones de la versión vieja quedan cerradas", async () => {
  await assertFails(getDoc(doc(ana, "users/viejo")));
  await assertFails(getDocs(collection(ana, "chats")));
});
test("un tercero no lee ni escribe en una charla ajena", async () => {
  await assertFails(getDoc(doc(caro, "charlas/ana_beto")));
  await assertFails(getDocs(collection(caro, "charlas/ana_beto/mensajes")));
  await assertFails(enviar(caro, "caro"));
  await assertFails(getDocs(collection(caro, "charlas")));
});
test("los miembros leen, listan y envían", async () => {
  await assertSucceeds(getDocs(query(collection(beto, "charlas"), where("miembros", "array-contains", "beto"))));
  await assertSucceeds(getDocs(collection(beto, "charlas/ana_beto/mensajes")));
  await assertSucceeds(enviar(beto, "beto"));
});
test("nadie escribe en nombre de otro, vacío ni gigante", async () => {
  await assertFails(enviar(beto, "ana"));
  await assertFails(enviar(beto, "beto", ""));
  await assertFails(enviar(beto, "beto", "x".repeat(2001)));
});
test("leído y escribiendo: solo lo propio y con hora del servidor", async () => {
  const c = doc(beto, "charlas/ana_beto");
  await assertSucceeds(updateDoc(c, { "leido.beto": serverTimestamp() }));
  await assertSucceeds(updateDoc(c, { "escribiendo.beto": serverTimestamp() }));
  await assertFails(updateDoc(c, { "leido.ana": serverTimestamp() }));
  await assertFails(updateDoc(c, { "leido.beto": new Date(2030, 1, 1) }));
  await assertFails(updateDoc(c, { miembros: ["beto", "caro"] }));
});
test("reacciones propias; el texto no se edita; borrar solo lo propio", async () => {
  const m = doc(beto, "charlas/ana_beto/mensajes/m1");
  await assertSucceeds(updateDoc(m, { "reacciones.beto": "❤️" }));
  await assertFails(updateDoc(m, { "reacciones.ana": "❤️" }));
  await assertFails(updateDoc(m, { "reacciones.beto": "texto raro" }));
  await assertFails(updateDoc(m, { texto: "cambiado" }));
  await assertFails(deleteDoc(m));
  await assertSucceeds(deleteDoc(doc(ana, "charlas/ana_beto/mensajes/m1")));
});
test("crear charla: con uno mismo dentro, id correcto y persona real", async () => {
  const crear = (db, id, miembros) => setDoc(doc(db, "charlas", id), { ...charla, miembros, creada: serverTimestamp() });
  await assertSucceeds(crear(caro, "beto_caro", ["beto", "caro"]));
  await assertFails(crear(caro, "otra", ["ana", "caro"]));
  await assertFails(crear(caro, "caro_fantasma", ["caro", "fantasma"]));
  await assertFails(crear(ana, "beto_caro2", ["beto", "caro2"]));
});
test("perfil y directorio: solo el propio; no se listan", async () => {
  await assertSucceeds(setDoc(doc(ana, "usuarios/ana"), { nombre: "Ana", foto: "" }));
  await assertFails(setDoc(doc(ana, "usuarios/beto"), { nombre: "Yo", foto: "" }));
  await assertFails(getDocs(collection(ana, "usuarios")));
  await assertSucceeds(setDoc(doc(ana, "directorio", huella("ana@ejemplo.com")), { uid: "ana" }));
  await assertFails(setDoc(doc(ana, "directorio", huella("beto@ejemplo.com")), { uid: "ana" }));
  await assertFails(getDocs(collection(ana, "directorio")));
});
