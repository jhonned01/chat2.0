# Tertulia

Chat en tiempo real: mensajes al instante, aviso de lectura, "escribiendo…", reacciones y enlace de invitación.
Tiene una demo que se usa sin cuenta (`/demo`): personajes que responden, sin guardar nada.

Hecho por [John Delgado](https://jhonned01.dev). Es la versión 2 de un proyecto de 2021, rehecha desde cero.

## Tecnología

- Next.js 16, React 19, TypeScript y Tailwind CSS 4
- Firebase: entrada con Google y Cloud Firestore en tiempo real (se descarga solo al entrar)
- `firestore.rules`: solo los dos miembros leen una charla; nadie escribe en nombre de otro; los correos no se guardan (se busca por su huella SHA-256)

## Correr en local

```bash
npm install
npm run emulador                          # Firebase local (necesita Java)
NEXT_PUBLIC_EMULADOR=1 npm run dev        # la app contra el emulador
npm run probar-reglas                     # pruebas de seguridad
npm run publicar-reglas                   # sube firestore.rules
```
