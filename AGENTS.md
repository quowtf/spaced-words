# AGENTS.md — spaced-words

Plan de desarrollo y contexto para retomar el proyecto con otro agente.

## Objetivo

App web personal para estudiar vocabulario español con fichas completas y repaso espaciado.

Cada palabra se trabaja desde cinco perspectivas: origen, estructura, sonido, significado e intención. La app prioriza comprensión sobre memorización.

## Spec activa

Auth de un solo usuario y progreso en servidor. Spec ejecutable en [`../.agents/specs/auth-progreso-servidor/README.md`](../.agents/specs/auth-progreso-servidor/README.md), tablero en [`../.agents/specs/auth-progreso-servidor/STATUS.md`](../.agents/specs/auth-progreso-servidor/STATUS.md) y contrato en [`../.agents/specs/auth-progreso-servidor/CONTRATO.md`](../.agents/specs/auth-progreso-servidor/CONTRATO.md).

## Ubicación

Todo el código vive en `spaced-words/`.

La propuesta original está en `../propuestaia.md`. No modificar ese archivo sin pedido explícito.

## Decisiones cerradas

- Vite + React + TypeScript.
- Tailwind CSS.
- React Router.
- Zod para validar datos en cliente y servidor.
- Vitest para pruebas.
- Gestor de paquetes: pnpm.
- Datos de palabras en `src/data/words.json` dentro del bundle.
- Un solo usuario con contraseña única (`APP_PASSWORD`).
- Sesión JWT HS256 en cookie `HttpOnly`, `Secure`, `SameSite=Lax`.
- Vercel Functions en runtime Node para la API (`api/` + `server/`).
- Neon Postgres con Drizzle para el progreso (`study_state`).
- Caché local de solo lectura y bandera de sesión conocida en `localStorage`.
- Sin registro de usuarios, sin roles, sin recuperación automática de contraseña.
- Sin Edge Middleware: la frontera real de seguridad es la API.
- Sin IA en vivo.
- Español como idioma de interfaz.
- Diseño editorial: papel, tinta, acento terracota.
- Tipografías locales: Newsreader para títulos, Inter para interfaz.

## Alcance actual

Incluido:

1. Login con contraseña única y logout.
2. Rutas protegidas; `/login` es la única pública.
3. Inicio con pendientes, palabras nuevas, racha y acceso a estudio.
4. Biblioteca con búsqueda y filtro por colección.
5. Ficha completa de palabra.
6. Sesión de estudio con cuatro tipos de tarjeta.
7. Repaso espaciado con intervalos fijos.
8. Progreso en Neon con control de versión.
9. Caché local de consulta sin red y aviso de conflicto.
10. Importación única del progreso antiguo de `localStorage`.
11. 12 palabras iniciales verificadas.

Fuera de alcance:

- Registro, múltiples cuentas, roles, perfiles o administración.
- Recuperación automática o cambio de contraseña desde la interfaz.
- OAuth, 2FA, login social.
- Escritura offline con cola, fusión automática de estados o sincronización en tiempo real.
- Rate limiting distribuido, captcha o auditoría.
- Editor de palabras dentro de la app.
- Importar o exportar archivos de progreso.
- Audio, pronunciación sintetizada o grabada, IPA sin fuente.
- Generación de contenido con IA.
- Mazo de 365 palabras.
- Scraping de RAE.
- Modo oscuro.
- Mover las fichas de palabras a la base de datos.

## Estructura

```text
spaced-words/
  README.md
  AGENTS.md
  package.json
  pnpm-lock.yaml
  pnpm-workspace.yaml
  vercel.json
  index.html
  vite.config.ts
  vitest.config.ts
  drizzle.config.ts
  tsconfig.json
  tsconfig.app.json
  tsconfig.node.json
  tsconfig.server.json
  api/                 login.ts, logout.ts, session.ts, state.ts
  server/
    auth.ts            JWT, cookies, origen y sesión
    http.ts            JSON, no-store, cuerpos y errores
    password.ts        Comparación SHA-256 en tiempo constante
    db.ts              Cliente Neon diferido
    schema.ts          Tabla Drizzle study_state
    stateStore.ts      StateStore Neon y en memoria
    handlers/          Lógica de endpoints (auth, state)
  shared/              Esquema Zod de StudyData
  drizzle/             Migraciones SQL y metadatos
  src/
    components/        Badge, Layout, RequireAuth, ImportProgressBanner, etc.
    context/           AuthContext.tsx, StudyContext.tsx
    data/words.json    Fichas verificadas (12 iniciales)
    lib/               srs, storage heredado, cache, api, words
    pages/             Login, Home, Library, Cards, WordDetail, Study, NotFound
    test/              Configuración y helpers
    types/             word.ts, study.ts
    App.tsx
    main.tsx
    index.css
```

## Rutas

```text
/login            Entrada (pública)
/                 Inicio
/biblioteca       Biblioteca
/cartas           Cartas
/palabra/:slug    Ficha
/estudiar         Estudio
```

## Modelo de palabra

Campos obligatorios:

- `id`, `slug`, `word`, `partOfSpeech`, `collection`, `level`.
- `definition`, `simpleExplanation`, `use`.
- `synonyms`, `antonyms`, `relatedWords`, `lexicalFamily`.
- `morphology`: `root`, `prefixes`, `suffixes`.
- `etymology`.
- `literalMeaning`, `figurativeMeaning`.
- `examples`: lista de `{ text, context }`.
- `commonErrors`: lista.
- `differences`: lista de `{ word, difference }`.
- `modelSentence`.
- `sources`: lista de `{ title, url, accessed }`.
- `status`: `verificado` o `borrador`.
- `productionPrompt`, `cloze` para las tarjetas.

Los campos sin información se representan con listas vacías o texto honesto. No inventar etimologías, sinónimos, antónimos, citas ni fuentes.

## Repaso espaciado

Cuatro tarjetas por palabra:

1. Reconocimiento: palabra a definición.
2. Producción: pista o definición a palabra.
3. Relaciones: diferencia con palabra parecida.
4. Contexto: completar oración.

Clave de progreso: `wordId:cardType`.

Intervalos: 1, 2, 4, 7, 14, 30 días.

Calificaciones:

- `again`: vuelve al paso 0, revisión mañana.
- `good`: avanza un paso.
- `easy`: avanza dos pasos.

Una palabra está dominada cuando sus cuatro tarjetas alcanzan el último paso.

Sesión diaria: repasos pendientes primero, después hasta 3 palabras nuevas con sus cuatro tarjetas.

## Persistencia

Fuente de verdad: tabla `study_state` en Neon.

- Una fila con `id = 'owner'`, `data` JSONB, `version` entero y `updated_at`.
- `GET /api/state` crea la fila vacía si falta.
- `PUT /api/state` valida `{ data, version }`, exige la versión esperada y responde `409` si no coincide.
- El cliente guarda con debounce de 400 ms, una sola petición en vuelo y cola del último estado.
- Un conflicto recarga el servidor; un fallo de red avisa y reintenta con el siguiente cambio.
- Sin red: se usa la caché local en modo solo lectura, sin escrituras.

Claves de `localStorage`:

| Clave | Uso |
| --- | --- |
| `spaced-words:v1` | Progreso local heredado; solo se lee para importarlo una vez. |
| `spaced-words:v1:cache` | `{ data, version, syncedAt }` validado con Zod. |
| `spaced-words:v1:auth` | Bandera `'1'` de sesión conocida para leer la caché sin red. No es seguridad. |

La importación del progreso heredado solo se ofrece si el servidor y el estado en memoria están vacíos, el dato local es válido y no vacío y no se eligió `Ahora no`. Se borra `spaced-words:v1` solo tras un `PUT` exitoso.

## Autenticación y seguridad

- `APP_PASSWORD` y `AUTH_SECRET` son variables de servidor. `AUTH_SECRET` debe medir al menos 32 caracteres.
- Contraseña: comparación de hashes SHA-256 con `timingSafeEqual`.
- JWT HS256 con `sub: 'owner'`, emisor `spaced-words`, audiencia `spaced-words-web` y 30 días.
- Cookie `sw_session` con `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`.
- Login fallido: retardo de unos 350 ms y mensaje genérico.
- `POST`/`PUT` exigen `Origin` válido contra el host.
- Errores con forma `{ error }` y `Cache-Control: no-store`.
- No hay rate limiting distribuido. La recuperación es manual: cambiar `APP_PASSWORD` en Vercel y redeploy; rotar `AUTH_SECRET` invalida sesiones.

## Contenido inicial

Doce palabras:

1. quintaesencial
2. idiosincrasia
3. inherente
4. contingencia
5. antítesis
6. paradigma
7. epistemología
8. ontología
9. intrínseco
10. extrínseco
11. dialéctica
12. ambivalencia

Cada entrada requiere:

- Definición comprobada en RAE, ASALE u otra fuente académica.
- Sinónimos y antónimos solo cuando existan; aclarar contexto.
- Etimología con fuente.
- Ejemplos originales.
- Errores frecuentes.
- Diferencia con una palabra parecida.
- Fuente consultada con enlace y fecha.
- Estado `verificado` solo tras revisión.

`quintaesencial` requiere nota especial: es forma derivada de `quintaesencia`; comprobar si aparece como lema en la edición consultada del DLE.

## Diseño

- Fondo papel cálido, tinta oscura, acento terracota.
- Newsreader para palabras y títulos.
- Inter para interfaz.
- Móvil primero.
- Navegación clara, sin gamificación ruidosa.
- Estudio utilizable con teclado: espacio revela, 1 Otra vez, 2 Bien, 3 Fácil.
- Respetar `prefers-reduced-motion`.

## Comandos

```bash
cd spaced-words
pnpm install
pnpm dev          # solo Vite, sin API
pnpm dev:full     # Vercel CLI: frontend y funciones
pnpm test
pnpm build
pnpm db:generate
pnpm db:migrate   # usa DATABASE_URL de .env.local
```

## Pruebas

`pnpm test` cubre reglas del repaso, validación del contenido y del esquema compartido, verificación de contraseña, JWT/cookies/origen/cuerpos, handlers de auth y estado con `StateStore` en memoria, semántica del `StateStore`, cliente HTTP, `AuthContext`, rutas protegidas y login, logout en `Layout`, caché local, carga remota, solo lectura, cola de guardado, conflictos, fallos de red e importación heredada.

Las pruebas de servidor usan `// @vitest-environment node`. Las de interfaz simulan `fetch`; no usan `localStorage` como fuente de verdad salvo en las pruebas de almacenamiento, caché e importación. No debe haber pruebas dentro de `api/`.

## Despliegue

- Root Directory del proyecto en Vercel: la raíz del repositorio de la app (`spaced-words/`, es decir, `.`).
- Variables en Production, Preview y Development: `DATABASE_URL`, `APP_PASSWORD`, `AUTH_SECRET`.
- Migraciones manuales contra la base correspondiente:

  ```bash
  DATABASE_URL="postgres://..." pnpm exec drizzle-kit migrate
  ```

- `vercel.json` reescribe rutas de React Router a `index.html` y excluye `/api`.
- El contenido de las palabras sigue público en el bundle; la auth protege progreso y API.

## Estado actual

Implementación con auth y progreso remoto desplegada en producción el 2026-12-14 en <https://spaced-words.vercel.app>. Smoke test con navegador real superado.

- [x] Plan de desarrollo creado.
- [x] Proyecto Vite creado.
- [x] Tipos y validación compartida.
- [x] 12 fichas verificadas.
- [x] Motor de repaso.
- [x] Inicio, biblioteca, cartas, ficha y estudio.
- [x] API de auth y estado con pruebas.
- [x] Esquema Drizzle y migración inicial.
- [x] Cliente de auth, login y rutas protegidas.
- [x] Progreso remoto, caché, conflictos e importación.
- [x] Configuración de Vercel y documentación.
- [x] Migración aplicada en Neon.
- [x] Despliegue y smoke test en Vercel.

## Siguientes pasos posibles

No forman parte de la versión actual. Si se retoman, mantener el alcance y no inventar contenido lingüístico.

- Añadir transcripción fonética y notas de pronunciación con fuente académica; hoy el sonido no está cubierto.
- Ampliar el mazo por colecciones hasta acercarse a las 365 palabras de la propuesta.
- Exportación e importación de progreso en archivo.
- Algoritmo adaptativo en lugar de intervalos fijos.
- Explorar modo oscuro y una vista de repaso por palabra.

## Notas para el siguiente agente

- Para agregar o completar palabras, sigue la skill local `add-word` (`../.agents/skills/add-word/SKILL.md`).
- Para tareas de auth o servidor, lee primero la spec en `../.agents/specs/auth-progreso-servidor/` y sigue el bucle de `README.md` y `STATUS.md`.
- Leer este archivo antes de tocar código.
- No modificar `../propuestaia.md`.
- No inventar contenido lingüístico. Si falta una fuente, dejar `borrador` y explicar el vacío.
- No guardar secretos en el repositorio. `.env.local` y `.vercel/` no se versionan.
- No añadir IA ni registro multiusuario.
- El sonido y la pronunciación quedan fuera de esta versión. No añadir IPA sin una fuente verificable.
- `quintaesencial` no es lema del DLE consultado; su ficha conserva una nota editorial y fuentes del sustantivo.
- Actualizar este archivo al terminar cada fase.
