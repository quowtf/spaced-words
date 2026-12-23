# spaced words

Aplicación web personal para estudiar vocabulario español con fichas completas y repaso espaciado. Un único usuario entra con contraseña y guarda su progreso en un servidor PostgreSQL (Neon); el contenido lingüístico sigue en JSON dentro del bundle. Está basada en la propuesta de producto de [`../propuestaia.md`](../propuestaia.md) y en las reglas editoriales de [`../AGENTS.md`](../AGENTS.md).

La app arranca con 12 palabras verificadas a mano, biblioteca con búsqueda, ficha lingüística completa, sesión de estudio con cuatro tipos de tarjeta y progreso sincronizado entre navegadores mediante la API.

## Requisitos

- Node.js `^20.19.0` o `>=22.12.0`.
- pnpm 12 o posterior. El proyecto fija `pnpm@12.23.0` en `packageManager`.
- Una base de datos en [Neon](https://neon.tech) para desarrollo y producción.
- Un proyecto en [Vercel](https://vercel.com) para el despliegue.
- Vercel CLI (viene como dependencia de desarrollo) para levantar frontend y funciones a la vez.

## Configuración

Copia el ejemplo de variables y rellena los valores en `.env.local` (no se versiona):

```bash
cd spaced-words
cp .env.example .env.local
```

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Cadena de conexión PostgreSQL de Neon. |
| `APP_PASSWORD` | Contraseña única del usuario. Se recomienda un mínimo de 24 caracteres. |
| `AUTH_SECRET` | Secreto para firmar las sesiones. Genera uno con `openssl rand -base64 32`. |

`.env.example` solo contiene nombres y comentarios. `.env`, `.env.local` y `.vercel/` están ignorados por git.

## Puesta en marcha

```bash
cd spaced-words
pnpm install
pnpm db:migrate
pnpm dev:full
```

Abre la dirección que imprime Vercel CLI. El login necesita la API y la base de datos, así que `pnpm dev` (solo Vite) no sirve para usar la app completa: permite trabajar en la interfaz, pero las llamadas a `/api` no existen.

Para probar la compilación de producción del frontend:

```bash
pnpm build
pnpm preview
```

## Comandos

| Comando | Función |
| --- | --- |
| `pnpm dev` | Solo Vite, sin API. Útil para maquetar. |
| `pnpm dev:full` | Vercel CLI: frontend y funciones con `/api`. |
| `pnpm build` | Comprueba TypeScript del cliente y del servidor y genera `dist/`. |
| `pnpm preview` | Sirve la compilación de producción del frontend. |
| `pnpm test` | Ejecuta las pruebas con Vitest. |
| `pnpm db:generate` | Genera una migración SQL desde `server/schema.ts`. |
| `pnpm db:migrate` | Aplica migraciones con `DATABASE_URL` de `.env.local`. |

## Rutas

```text
/login            Entrada con contraseña
/                 Inicio
/biblioteca       Biblioteca
/cartas           Cartas
/palabra/:slug    Ficha
/estudiar         Sesión
```

Todas las rutas salvo `/login` están protegidas en el cliente. El contenido de las palabras es público por diseño: la autenticación protege el progreso y la API, no las fichas.

## Uso

### Entrada

Una sola contraseña, sin registro. La sesión dura treinta días y se guarda en una cookie `HttpOnly`; al recargar o cerrar el navegador no hay que volver a escribirla. El pie de la app permite cerrar sesión.

### Inicio

Muestra los repasos pendientes, las palabras nuevas disponibles, la racha y el progreso de la colección. Cada día se presentan como máximo tres palabras nuevas.

### Biblioteca

Permite buscar por palabra, definición, sinónimo o palabra relacionada, y filtrar por colección. La búsqueda ignora tildes y mayúsculas.

### Cartas

Vista de mazo: cada palabra aparece como una carta de mesa con el mismo marco, el mismo reverso y las cinco perspectivas del método. No hay rarezas, niveles de poder ni jerarquías visuales entre cartas. El anverso muestra la palabra, su categoría y su raíz; el reverso, la definición y una oración modelo. Cada carta se puede voltear y enlaza a su ficha completa.

### Ficha de palabra

Cada entrada incluye:

- Definición precisa, explicación sencilla y uso.
- Categoría gramatical, sinónimos, antónimos y palabras relacionadas.
- Familia léxica, raíz, prefijos y sufijos.
- Etimología y sentidos literal y figurado.
- Ejemplos en contextos distintos, errores frecuentes y diferencias con palabras parecidas.
- Oración modelo y fuentes consultadas con fecha de acceso.
- Progreso de las cuatro tarjetas de estudio.

### Sesión de estudio

Cada palabra tiene cuatro tarjetas:

1. **Reconocimiento**: ver la palabra y recordar su significado.
2. **Producción**: llegar a la palabra desde una pista conceptual.
3. **Relaciones**: explicar la diferencia con una palabra parecida.
4. **Contexto**: completar una oración.

Primero se repasan las tarjetas vencidas; después se introducen hasta tres palabras nuevas con sus cuatro tarjetas.

Controles de teclado:

- `Espacio` o `Enter`: mostrar la respuesta.
- `1`: Otra vez.
- `2`: Bien.
- `3`: Fácil.

## Persistencia y privacidad

El progreso vive en una tabla `study_state` de Neon con una única fila del propietario, un `version` entero y la fecha de actualización. Cada `PUT` exige la versión esperada: si otra pestaña o dispositivo guardó antes, la API responde `409` y la app recarga el estado del servidor con un aviso, en lugar de pisar cambios.

La sesión se firma con JWT HS256 y viaja en la cookie `sw_session` (`HttpOnly`, `Secure`, `SameSite=Lax`, 30 días). La contraseña se compara en el servidor mediante hashes SHA-256 en tiempo constante. No hay registro de usuarios ni recuperación automática de contraseña: para cambiarla se actualiza `APP_PASSWORD` en Vercel y se vuelve a desplegar; rotar `AUTH_SECRET` invalida todas las sesiones.

`localStorage` ya no es la fuente de verdad. Sus claves son:

| Clave | Uso |
| --- | --- |
| `spaced-words:v1` | Progreso local heredado. Solo lectura, para la importación única. |
| `spaced-words:v1:cache` | Última copia del estado del servidor `{ data, version, syncedAt }`. |
| `spaced-words:v1:auth` | Bandera de sesión conocida para poder leer la caché sin red. No es seguridad. |

Comportamiento sin conexión y conflictos:

- Al entrar, la app carga el progreso del servidor y actualiza la caché.
- Si falla la red y hay caché válida, muestra esa copia en modo solo lectura con un aviso; no simula guardados.
- Si no hay red ni caché, muestra un error con botón de reintento.
- Si el progreso guardado en este navegador es antiguo, la app ofrece importarlo una sola vez, y solo cuando el servidor está vacío. Nunca lo sube ni lo borra sin elegir `Importar progreso`.
- Un conflicto de versión recarga el estado del servidor. Un fallo de red al guardar avisa y reintenta con el siguiente cambio.

La caché local se puede borrar desde las herramientas del navegador sin afectar al progreso del servidor.

## Estructura

```text
spaced-words/
  api/                 Entrypoints de Vercel Functions (login, logout, session, state)
  server/              Código de servidor: auth, http, db, schema, StateStore, handlers
  shared/              Esquema Zod de StudyData compartido cliente/servidor
  drizzle/             Migraciones SQL y metadatos de Drizzle
  src/
    components/        Piezas de interfaz reutilizables
    context/           AuthContext y StudyContext (progreso remoto)
    data/words.json    Contenido semilla
    lib/               Validación, repaso, caché, cliente HTTP y almacenamiento heredado
    pages/             Login, inicio, biblioteca, cartas, ficha, estudio y 404
    test/              Configuración y helpers de pruebas
    types/             Tipos de palabra y de estudio
    App.tsx            Rutas y provider de autenticación
    main.tsx           Entrada de React
    index.css          Tailwind y tema editorial
  vercel.json          Rewrite de SPA que excluye /api
  AGENTS.md            Plan y contexto para agentes
```

La spec de esta versión vive fuera del repositorio de la app, en [`../.agents/specs/auth-progreso-servidor/`](../.agents/specs/auth-progreso-servidor/README.md).

## Despliegue en Vercel

1. Crea el proyecto desde el repositorio y deja **Root Directory** en la raíz del repositorio de la app (`spaced-words/`, es decir, `.`). Vercel detecta Vite y ejecuta `pnpm build`.
2. Configura `DATABASE_URL`, `APP_PASSWORD` y `AUTH_SECRET` en Production, Preview y Development. Pueden ser valores distintos por entorno; usa la base de Neon adecuada en cada uno.
3. Aplica las migraciones a la base correspondiente:

   ```bash
   DATABASE_URL="postgres://..." pnpm exec drizzle-kit migrate
   ```

   `pnpm db:migrate` hace lo mismo leyendo `.env.local`, útil en local.
4. Despliega. [`vercel.json`](vercel.json) reescribe las rutas de React Router a `index.html` sin interceptar las que empiezan por `/api`.
5. Comprueba login, recarga de rutas como `/palabra/idiosincrasia`, persistencia entre dispositivos, conflicto entre pestañas, logout y los atributos de la cookie.

No guardes secretos en el repositorio. Las migraciones se aplican manualmente; no se ejecutan en cada despliegue.

## Contenido y edición

Las palabras viven en [`src/data/words.json`](src/data/words.json). El esquema de validación está en [`src/lib/words.ts`](src/lib/words.ts) y los tipos en [`src/types/word.ts`](src/types/word.ts).

Para añadir una palabra:

1. Copia una entrada existente y cambia todos sus datos.
2. Usa un `id` y un `slug` únicos. El slug solo admite minúsculas, números y guiones.
3. Añade al menos dos ejemplos, un error frecuente, una diferencia con otra palabra y una fuente con URL y fecha de acceso.
4. No inventes etimologías, sinónimos, antónimos, citas ni fuentes. Si un dato no existe o no está comprobado, usa una lista vacía y una nota honesta.
5. Marca `status` como `verificado` solo después de revisar el contenido; mientras tanto, usa `borrador`.
6. Ejecuta `pnpm test` para validar el JSON contra el esquema y `pnpm build` para comprobar tipos y compilación.

Para que un agente añada o complete una ficha, usa la skill local [`add-word`](../.agents/skills/add-word/SKILL.md).

### Nota sobre «quintaesencial»

El DLE de la 24.ª edición registra `quintaesencia`, pero no `quintaesencial` como lema. La ficha del adjetivo se apoya en el sustantivo y en su uso documentado, y muestra una nota editorial para no atribuir al diccionario una entrada que no tiene. Las fuentes están en la propia ficha.

### Criterios editoriales

- Precisión académica antes que cantidad.
- Se distingue regla gramatical, uso regional, recomendación de estilo y opinión.
- Se señalan diferencias entre el español de México y otras variedades cuando son relevantes.
- Si las fuentes contradicen un dato, se indica la contradicción.
- Las definiciones se apoyan en RAE, ASALE, Instituto Cervantes u otras fuentes académicas.
- Las explicaciones, ejemplos y comparaciones son redacción propia.

## Pruebas

```bash
pnpm test
```

Las pruebas cubren:

- Reglas puras del repaso espaciado: fechas, introducción, avance, dominio y racha.
- Validación del contenido semilla.
- Esquema compartido de `StudyData` y helper de estado vacío.
- Verificación de contraseña, JWT, cookies, origen y lectura de cuerpos HTTP.
- Handlers de login, logout, sesión y estado con `StateStore` en memoria.
- Semántica de `StateStore` (creación, actualización atómica y conflicto de versión).
- Cliente HTTP `apiRequest` y `ApiError`.
- `AuthContext`: sesión, login, logout y bandera local.
- Rutas protegidas, login, destino original y logout en `Layout`.
- Caché local validada, carga remota, modo solo lectura, error con reintento, cola de guardado, conflictos y fallos de red.
- Importación única del progreso heredado.

## Límites conocidos

- Un solo usuario: no hay registro, cuentas múltiples, roles ni perfiles.
- No hay recuperación automática de contraseña ni cambio desde la interfaz; se hace en Vercel.
- No hay rate limiting distribuido, captcha ni auditoría de accesos; solo el retardo de login fallido y el mensaje genérico.
- No hay escritura offline con cola ni sincronización en tiempo real; sin red solo se consulta la caché.
- El conflicto de versión recarga el servidor; no fusiona estados.
- El contenido de las palabras es público en el bundle.
- El mazo inicial tiene 12 palabras; la propuesta completa habla de 365. Ampliarlo requiere editar el JSON y validar con pruebas.
- No hay editor de contenido, importación/exportación de archivos, audio, pronunciación grabada ni transcripción fonética.
- Los intervalos son fijos; no hay algoritmo adaptativo.
- No hay modo oscuro.

## Fuentes y créditos

- Definiciones y referencias: RAE y ASALE, con enlaces en cada ficha.
- Tipografías: Newsreader e Inter, bajo SIL Open Font License, empaquetadas localmente con Fontsource.
- Interfaz y textos: redacción propia a partir de la propuesta del proyecto.
