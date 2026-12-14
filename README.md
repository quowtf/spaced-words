# spaced words

Aplicación web local para estudiar vocabulario español con fichas completas y repaso espaciado. Está basada en la propuesta de producto de [`../propuestaia.md`](../propuestaia.md) y en las reglas editoriales de [`../AGENTS.md`](../AGENTS.md).

La primera versión arranca con 12 palabras verificadas a mano, biblioteca con búsqueda, ficha lingüística completa, sesión de estudio con cuatro tipos de tarjeta y progreso guardado en el navegador.

## Requisitos

- Node.js `^20.19.0` o `>=22.12.0`.
- pnpm 12 o posterior. El proyecto fija `pnpm@12.23.0` en `packageManager`.

## Puesta en marcha

```bash
cd spaced-words
pnpm install
pnpm dev
```

Abre la dirección que imprime Vite, normalmente <http://localhost:5173>.

Para probar la versión de producción:

```bash
pnpm build
pnpm preview
```

## Comandos

| Comando | Función |
| --- | --- |
| `pnpm dev` | Servidor local con recarga en caliente. |
| `pnpm build` | Comprueba TypeScript y genera `dist/`. |
| `pnpm preview` | Sirve la compilación de producción. |
| `pnpm test` | Ejecuta las pruebas con Vitest. |

## Uso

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

## Repaso espaciado

Los intervalos son fijos: 1, 2, 4, 7, 14 y 30 días.

| Calificación | Efecto |
| --- | --- |
| Otra vez | Vuelve al paso 0 y se revisa al día siguiente. Cuenta un fallo. |
| Bien | Avanza un paso. |
| Fácil | Avanza dos pasos. |

Una tarjeta alcanza el dominio en el paso 6, tras seis repasos correctos. Una palabra está dominada cuando sus cuatro tarjetas llegan al paso 6. La racha cuenta días consecutivos con al menos una tarjeta calificada.

El motor está en `src/lib/srs.ts` y sus reglas están cubiertas por pruebas.

## Persistencia y privacidad

El progreso se guarda únicamente en `localStorage`, bajo la clave `spaced-words:v1`. No hay backend, cuentas, analítica ni sincronización.

Para reiniciar el progreso, borra esa clave desde las herramientas de desarrollo del navegador:

```js
localStorage.removeItem('spaced-words:v1')
```

Si el dato guardado está corrupto o tiene una versión desconocida, la app arranca con un estado limpio y muestra un aviso, sin romperse.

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

## Estructura

```text
spaced-words/
  src/
    components/        Piezas de interfaz reutilizables
    context/           Estado de estudio y persistencia
    data/words.json    Contenido semilla
    lib/               Validación, repaso espaciado y almacenamiento
    pages/             Inicio, biblioteca, cartas, ficha, estudio y 404
    test/              Configuración de pruebas
    types/             Tipos de palabra y de estudio
    App.tsx            Rutas
    main.tsx           Entrada de React
    index.css          Tailwind y tema editorial
  AGENTS.md            Plan y contexto para agentes
```

Las rutas son:

```text
/                 Inicio
/biblioteca       Biblioteca
/cartas           Cartas
/palabra/:slug    Ficha
/estudiar         Sesión
```

## Pruebas

```bash
pnpm test
```

Las pruebas cubren:

- Cálculo de fechas y etiquetas de vencimiento.
- Introducción de palabras y límite diario.
- Avance, reinicio y dominio de tarjetas.
- Racha y actividad diaria.
- Validación del contenido semilla.
- Persistencia y recuperación ante datos corruptos.
- Flujo básico de una tarjeta en la interfaz.

## Límites conocidos

- El mazo inicial tiene 12 palabras; la propuesta completa habla de 365. Ampliarlo requiere editar el JSON y validar con pruebas.
- No hay editor, importación ni exportación de contenido.
- No hay audio, pronunciación grabada ni transcripción fonética.
- No hay cuentas, sincronización ni backend.
- Los intervalos son fijos; no hay algoritmo adaptativo.
- No hay modo oscuro.
- El contenido debe editarse en el JSON y validarse con las pruebas.

## Fuentes y créditos

- Definiciones y referencias: RAE y ASALE, con enlaces en cada ficha.
- Tipografías: Newsreader e Inter, bajo SIL Open Font License, empaquetadas localmente con Fontsource.
- Interfaz y textos: redacción propia a partir de la propuesta del proyecto.
