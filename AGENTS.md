# AGENTS.md — spaced-words

Plan de desarrollo y contexto para retomar el proyecto con otro agente.

## Objetivo

Mini app web local para estudiar vocabulario español con fichas completas y repaso espaciado.

Cada palabra se trabaja desde cinco perspectivas: origen, estructura, sonido, significado e intención. La app prioriza comprensión sobre memorización.

## Ubicación

Todo el código vive en `spaced-words/`.

La propuesta original está en `../propuestaia.md`. No modificar ese archivo sin pedido explícito.

## Decisiones cerradas

- Vite + React + TypeScript.
- Tailwind CSS.
- React Router.
- Zod para validar datos.
- Vitest para pruebas.
- Gestor de paquetes: pnpm.
- Datos semilla en JSON local.
- Progreso en `localStorage`.
- Sin backend, sin cuentas, sin nube.
- Sin IA en vivo.
- Español como idioma de interfaz.
- Diseño editorial: papel, tinta, acento terracota.
- Tipografías locales: Newsreader para títulos, Inter para interfaz.

## Alcance de la primera versión

Incluido:

1. Inicio con pendientes, palabras nuevas, racha y acceso a estudio.
2. Biblioteca con búsqueda y filtro por colección.
3. Ficha completa de palabra.
4. Sesión de estudio con cuatro tipos de tarjeta.
5. Repaso espaciado con intervalos fijos.
6. Progreso persistente en `localStorage`.
7. 12 palabras iniciales verificadas.

Fuera de alcance:

- Editor de palabras dentro de la app.
- Importar o exportar datos.
- Audio, pronunciación sintetizada o grabada.
- Cuentas, sincronización, backend.
- Generación de contenido con IA.
- Mazo de 365 palabras.
- Scraping de RAE.
- Modo oscuro.

## Estructura

```text
spaced-words/
  README.md
  AGENTS.md
  package.json
  pnpm-lock.yaml
  pnpm-workspace.yaml
  index.html
  vite.config.ts
  vitest.config.ts
  tsconfig.json
  src/
    components/        Badge, Layout, ProgressDots, ProgressRing, Section, TagList, WordCard, WordGameCard
    context/           StudyContext.tsx
    data/words.json    Fichas verificadas (12 iniciales)
    lib/srs.ts         Motor de repaso y sesión
    lib/storage.ts     Persistencia en localStorage
    lib/words.ts       Esquema Zod y carga de datos
    lib/*.test.ts      Pruebas de motor, datos y almacenamiento
    pages/             Home, Library, Cards, WordDetail, Study, NotFound
    test/setup.ts      Configuración de Testing Library
    types/             word.ts, study.ts
    App.tsx
    main.tsx
    index.css
```

## Rutas

```text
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

Clave de `localStorage`: `spaced-words:v1`.

El estado guarda revisiones, fechas y racha. El contenido semilla no se guarda en `localStorage`; se carga desde JSON.

Si el JSON guardado está corrupto, la app debe iniciar con estado limpio y mostrar aviso, sin romper.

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
pnpm dev
pnpm test
pnpm build
```

## Orden de implementación

1. Crear proyecto, dependencias y configuración.
2. Definir tipos y esquema Zod.
3. Escribir las 12 fichas verificadas.
4. Crear almacenamiento y motor de repaso.
5. Construir inicio, biblioteca y ficha.
6. Construir sesión de estudio.
7. Añadir pruebas y pulido.
8. Documentar en README.

## Criterios de aceptación

- `pnpm dev` abre la app local.
- Las palabras del mazo aparecen y se pueden buscar.
- La ficha muestra todos los campos y fuentes.
- La sesión mezcla repasos y palabras nuevas.
- El progreso sobrevive una recarga.
- Teclado y móvil funcionan.
- `pnpm test` pasa.
- `pnpm build` pasa.
- No hay datos inventados.
- README explica instalación, uso y edición de contenido.

## Estado actual

Implementación completada el 2026-12-13. La app arranca con `pnpm dev`, las 22 pruebas pasan y `pnpm build` genera `dist/`.

- [x] Plan de desarrollo creado.
- [x] Proyecto Vite creado.
- [x] Dependencias instaladas.
- [x] Tipos y validación.
- [x] 12 fichas verificadas.
- [x] Almacenamiento local.
- [x] Motor de repaso.
- [x] Inicio.
- [x] Biblioteca.
- [x] Ficha.
- [x] Estudio.
- [x] Pruebas.
- [x] README.

## Siguientes pasos posibles

No forman parte de la primera versión. Si se retoman, mantener el alcance y no inventar contenido lingüístico.

- Añadir transcripción fonética y notas de pronunciación con fuente académica; hoy el sonido no está cubierto.
- Ampliar el mazo por colecciones hasta acercarse a las 365 palabras de la propuesta.
- Añadir exportación e importación del progreso.
- Estudiar un algoritmo adaptativo en lugar de intervalos fijos.
- Explorar modo oscuro y una vista de repaso por palabra.

## Notas para el siguiente agente

- Para agregar o completar palabras, sigue la skill local `add-word` (`../.agents/skills/add-word/SKILL.md`).
- Leer este archivo antes de tocar código.
- No modificar `../propuestaia.md`.
- No inventar contenido lingüístico. Si falta una fuente, dejar `borrador` y explicar el vacío.
- Mantener el alcance pequeño. No añadir backend ni IA.
- El sonido y la pronunciación quedan fuera de esta versión. No añadir IPA sin una fuente verificable.
- `quintaesencial` no es lema del DLE consultado; su ficha conserva una nota editorial y fuentes del sustantivo.
- Actualizar este archivo al terminar cada fase.
