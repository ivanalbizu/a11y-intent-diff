# Plan técnico

Tres fuentes alimentan una comparación: la intención (Figma), el componente (Storybook) y la realidad renderizada (árbol de accesibilidad). El código compara lo que tiene intención; Claude aporta el juicio y redacta el informe.

```
Figma + anotaciones ──► intent/<componente>.json  (plugin propio, sin cuota) ─┐
Storybook (SDS)     ──► stories + tests axe       (Storybook MCP)            ├─► compare ──────► Claude (skill) ──► report/<componente>.md
Navegador real      ──► reality/<story>.yaml      (get_reality, Playwright)  ─┤   (determinista)   (juicio)          (severidad + evidencia)
links/<componente>.yaml (dónde mirar y cómo abrir; local, no es intención)  ─┘
```

Solo la exportación inicial de la intención toca Figma. Todo lo demás es local.

## Stack

| Pieza | Herramienta | Papel |
| --- | --- | --- |
| Cliente | Claude Code en VS Code | Orquesta los MCP y aporta el juicio |
| Núcleo | Scripts TypeScript | Leen la intención, capturan la realidad y comparan (determinista) |
| Intención | Figma Starter (navegador) + kit de anotación + plugin propio | Exporta las anotaciones a JSON local |
| Componente | SDS + Storybook con `addon-a11y`, `addon-vitest`, `addon-mcp` | Manifest, stories y tests de axe |
| Realidad | Playwright (librería) dentro del núcleo; Playwright MCP para explorar | Árbol de accesibilidad de cada story, en el estado pedido |
| Verificación | Orca (Linux) o NVDA (Windows) | Comprobación manual |

## Entorno

- Linux con Node 26 LTS. El mínimo real es 22.12, que exige Vitest 5 (dependencia de `@storybook/addon-vitest`).
- Figma en el navegador para ver y anotar.
- El plugin en desarrollo se carga en la **app oficial de Figma para Windows**. figma-linux está retirado de Flathub, y Figma no deja cargar plugins en desarrollo desde su navegador. Los archivos pasan de un sistema a otro por la partición NTFS compartida. Detalle en `notes/phase3-research.md`, «Exportación en Windows».

## Datos

### `intent/<componente>.json`: formato decidido en la fase 3 (2026-12-16)

Base: [phase3-research.md](../notes/phase3-research.md). Requisito de la fase 1: separar las **reglas del componente** (valen para cualquier uso) de los **valores de la instancia** (lo concreto de una story).

#### De dónde sale

Hay un frame por componente en la página `A11y intent`. El plugin propio lee el frame seleccionado y dos capas hermanas, que se reconocen por el nombre del frame:

| Fuente en Figma | Qué aporta | Nivel |
| --- | --- | --- |
| La instancia del componente dentro del frame | Con `getMainComponentAsync()`, el node-id del componente. Sirve de enlace con Code Connect | — |
| `<Frame> \| Accessibility Layer \| Web` (Include) | `headings` (nivel y nodo de texto) y `focusOrder` (paradas de Tab) | Instancia |
| `<Frame> \| A11y intent` (capa de texto **nueva**, hermana del frame) | Todo lo que Include no cubre: reglas del componente y el resto de valores de instancia | Los dos |

Por qué una capa de texto y no otra cosa:

- Funciona en Starter y se lee sin cuota.
- No toca el diseño: sigue la convención de Include, con una capa hermana y no dentro del frame.
- El plugin solo la lee (constitución, principio 8).

Alternativas descartadas:

- **Anotaciones nativas:** son de Dev Mode, que no está en Starter.
- **Descripción del componente**, como hace Console MCP: mezcla la intención con la documentación de SDS.
- **Kits de Indeed o GitHub:** hay que importar una librería.

#### Sintaxis de la capa `<Frame> | A11y intent`

- Una línea por campo, con la forma `clave: valor`.
- Las listas se separan con comas; `yes` y `no` pasan a booleanos.
- Las líneas que empiezan por `#` son comentarios.
- Secciones: `[component]` para las reglas, y una `[instance <story-id>]` por cada story que entra en la comparación, aunque no tenga valores.
- `include: yes` marca la instancia que está dibujada en el frame: a ella van los encabezados y el orden de foco de Include.

Ejemplo del Dialog (transcrito de la ficha):

```
[component]
name.from: title
type: modal
focus.initial: self
focus.trap: yes
dismiss: Escape, outside-click, buttons
dismiss.visibleButton: yes
focus.return: trigger
description.linked: yes
heading.level: per-instance

[instance sds-primitives-dialog--story-dialog]
include: yes
name: Refund

[instance sds-primitives-dialog--story-dialog-controlled]

[instance sds-primitives-dialog--story-dialog-body-bleed]
```

#### JSON que descarga el plugin

```json
{
  "format": "a11y-intent/1",
  "component": "Dialog",
  "figma": {
    "file": "FMe5iWsIxSfRnhgJNjcCXw",
    "frame": { "id": "<id>", "name": "Dialog" },
    "mainComponent": { "id": "192:31534", "name": "Dialog" },
    "exporter": "a11y-intent-export 0.1.0",
    "exportedAt": "<ISO 8601>"
  },
  "rules": {
    "name.from": "title",
    "type": "modal",
    "focus.initial": "self",
    "focus.trap": true,
    "dismiss": ["Escape", "outside-click", "buttons"],
    "dismiss.visibleButton": true,
    "focus.return": "trigger",
    "description.linked": true,
    "heading.level": "per-instance"
  },
  "instances": [
    {
      "story": "sds-primitives-dialog--story-dialog",
      "values": {
        "name": "Refund",
        "headings": [{ "text": "Refund", "level": 3 }],
        "focusOrder": ["Refund", "Cancel", "<botón de cerrar>"]
      },
      "evidence": {
        "headings": [{ "node": "<id del texto>" }],
        "focusOrder": [{ "n": 1, "type": "tabs", "node": "<id del elemento bajo la marca>" }]
      }
    },
    { "story": "sds-primitives-dialog--story-dialog-controlled", "values": {} },
    { "story": "sds-primitives-dialog--story-dialog-body-bleed", "values": {} }
  ],
  "warnings": []
}
```

- **`rules` y `values` usan claves planas** de un vocabulario cerrado (la tabla siguiente). Cada clave será una comprobación en la fase 4.
- **Una clave desconocida no se pierde.** El plugin no la interpreta: la copia a `warnings`.
- **«sin datos»:** si un campo de la ficha no está decidido, la capa dice `clave: sin datos` y el JSON lo copia tal cual. Si la clave no aparece, ese campo no está en la ficha de ese componente. `get_intent` responde «sin datos» en los dos casos.
- **`evidence`** guarda los nodos de Figma de lo que viene de Include, para poder verificarlo.
- **Orden de foco:** el plugin enlaza cada marca de Include con el elemento que tiene debajo (el más pequeño que contiene el centro de la marca). Si no hay ninguno, esa parada vale «sin datos». En `values.focusOrder` solo entran las paradas `tabs`, ordenadas por número.

#### Vocabulario v1

Todas las claves salen de la ficha de la fase 1. Tipo: **D**, determinista; **J**, juicio.

| Clave | Valores | Componentes | Qué compara la fase 4 | Tipo |
| --- | --- | --- | --- | --- |
| `name.from` | `content`, `label`, `title` | Button, Input, Dialog | De qué nodo sale el nombre: el texto propio, la etiqueta visible enlazada o el primer encabezado del componente (`aria-labelledby`) | D |
| `name.iconOnly` | `aria-label` | Button | Sin texto visible, `aria-label` no vacío | D |
| `name.notFrom` | `placeholder` | Input | El nombre no sale del placeholder | D |
| `name.required` | `yes` | Tabs | La raíz tiene nombre | D |
| `label.visible` | `yes` | Input | Hay una etiqueta visible enlazada | D |
| `description.linked` | `yes` | Input, Dialog | `aria-describedby` apunta al texto de descripción | D |
| `description.announced` | `yes` | Input | Se oye al entrar en el campo | J (lector) |
| `error` | `aria-invalid`, `linked-message` | Input | Solo si la story muestra un error | D |
| `required` | `attribute`, `visible-text` | Input | Solo si la story muestra el campo obligatorio | D |
| `states` | `disabled`, `pressed`, `loading` | Button | El componente puede exponer cada estado (props del manifest) | D |
| `keys.activate` | lista de teclas | Button | Cada tecla activa | D |
| `type` | `modal`, `non-modal`, `alert` | Dialog | `modal`: rol `dialog` y fondo `inert` o `aria-modal` | D |
| `focus.initial` | `self` | Dialog | Al abrir, el foco está en la raíz | D |
| `focus.trap` | `yes` | Dialog | Tab no sale del componente | D |
| `focus.return` | `trigger` | Dialog | Al cerrar, el foco vuelve al disparador | D |
| `dismiss` | `Escape`, `outside-click`, `buttons` | Dialog | Cada vía cierra | D |
| `dismiss.visibleButton` | `yes` | Dialog | Hay un botón visible que cierra (D). Que cierre sin ejecutar la acción es J | D + J |
| `heading.level` | `per-instance` | Dialog | El componente permite elegir el nivel (prop del manifest) | D |
| `keys.move` | `Arrows`, `Home`, `End` | Tabs | Mueven el foco entre pestañas | D |
| `keys.wrap` | `yes` | Tabs | Desde la última, la flecha va a la primera | D |
| `activation.default` / `activation.configurable` | `automatic` / `yes` | Tabs | Comportamiento por defecto y prop del manifest | D |
| `panel.focus` | `if-no-interactive` | Tabs | El panel recibe el foco con Tab si no tiene nada interactivo | D |
| *Instancia:* `name` | texto | Dialog, Tabs | Nombre accesible de la raíz | D |
| *Instancia:* `headings` | `[{text, level}]` (Include) | Dialog | Texto y nivel | D |
| *Instancia:* `focusOrder` | lista de etiquetas (Include) | Dialog | Orden relativo de esos elementos en la secuencia de Tab | D |
| *Instancia:* `items`, `selected` | textos | Tabs | Nombres de las pestañas y pestaña inicial | D |
| *Instancia:* `type`, `autocomplete` | `email` | Input | Atributos `type` y `autocomplete` | D |

#### Cómo se expresa la lista de verdad

Cada entrada de `notes/seeded-bugs.md`. «Texto» es la capa `<Frame> | A11y intent`.

| # | Entrada | En `intent.json` | Dónde se anota en Figma |
| --- | --- | --- | --- |
| S1 | Botón de solo icono sin nombre | Button `rules["name.iconOnly"] = "aria-label"`. La instancia `story-button-icon-only` va sin valores | Texto, `[component]` |
| S2 | El placeholder hace de etiqueta | Input `rules["name.from"] = "label"`, `["name.notFrom"] = ["placeholder"]` y `["label.visible"] = true` | Texto, `[component]` |
| S3 | Escape no cierra | Dialog `rules.dismiss` contiene `"Escape"` | Texto, `[component]` |
| S4 | h2 en lugar de h3 | `story-dialog` `values.headings = [{ "text": "Refund", "level": 3 }]` | **Include**, Headings |
| S5 | Contraste de la descripción | **Fuera de `intent.json`**: no tiene intención. La cubre una regla global (axe `color-contrast`, WCAG 1.4.3) | — (fase 5: tokens) |
| R1 | Diálogo sin nombre | Dialog `rules["name.from"] = "title"`: sin nombre no hay origen | Texto, `[component]` |
| R2 | Nombre desde el disparador | Dialog `rules["name.from"] = "title"` | Texto, `[component]` |
| R3 | Descripción sin enlazar | Dialog `rules["description.linked"] = true` | Texto, `[component]` |
| R4 | «Open Dialog» en lugar de «Refund» | `story-dialog` `values.name = "Refund"` | Texto, `[instance …]` |
| R5 | Cerrar va primero | `story-dialog` `values.focusOrder` | **Include**, tab stops (ver la decisión 2) |
| R6 | `tablist` sin nombre | Tabs `rules["name.required"] = true` y `story-tabs` `values.name = "Estados"` | Texto |
| R7 | «Nuetral» | `story-tabs` `values.items = [… "Neutral"]` | Texto, `[instance …]` |
| R8 | Sin `autocomplete` | `story-input-field` `values.autocomplete = "email"` | Texto, `[instance …]` |
| R9 | Sin estado pulsado | Button `rules.states` contiene `"pressed"` | Texto, `[component]` |
| R10 | `href` lo vuelve enlace (J) | Button `rules["keys.activate"] = ["Enter", "Space"]`. La parte determinista ve que Espacio no activa; si debe ser botón o enlace es juicio | Texto, `[component]` |
| R11 | Clic fuera no cierra | Dialog `rules.dismiss` contiene `"outside-click"` | Texto, `[component]` |

#### Enlace Figma ↔ story

**Por ID, no por nombre.** El nombre del frame («Dialog») no distingue Dialog, Controlled y Body Bleed, y el Dialog de Figma no tiene el mismo contenido que la story.

- **Componente:** la cadena es instancia del frame → `mainComponent.id` (o el id de su component set) → `sds/figma.config.json` y `src/figma/**/*.figma.ts` (Code Connect: `url=<FIGMA_DIALOG_DIALOG>`, `component=Dialog`) → componente de código → stories (Storybook MCP).
- **Story:** se escribe el id en la cabecera `[instance <story-id>]`.
- **Elemento de Figma ↔ nodo del árbol:** se resuelve en la fase 4, por el nombre accesible que diga la intención. Si la intención no dice el nombre (el botón de cerrar), hay que decidirlo (decisión 3).

#### Decisiones (2026-12-16)

1. **Formato:** aprobados la capa `<Frame> | A11y intent`, su sintaxis y la forma del JSON.
2. **«Amount» y el orden de foco:** se añade una instancia de Input field «Amount» dentro del **Slot** de `Dialog Body` (el componente de SDS lo admite), entre el texto y los botones, como en la story. Las paradas de Include se rehacen: Amount → Refund → Cancel → Cerrar, cada marca arrastrada hasta que su centro queda encima de su elemento. Figma pasa a ser la única fuente. La fase 4 compara el orden relativo de los elementos anotados. Hecho el 2026-12-16.
3. **Nombre accesible del botón de cerrar:** «sin datos»; no se inventa. Cómo encontrarlo en el árbol (y, en general, cómo enlazar un elemento de Figma con un nodo del árbol) se decide en la fase 4, con un archivo de enlaces local fuera de `intent.json`, porque no es intención.

### `reality/<story>.yaml`

Árbol de accesibilidad recortado al componente, capturado por `get_reality`. El snapshot de Playwright MCP no basta (fase 1): omite la descripción y el estado `inert`. Por cada nodo guarda rol, nombre, **origen del nombre** (a qué elemento apunta `aria-labelledby`), descripción, estados e `inert`, además de la secuencia de foco.

### `report/<componente>.md`

Lo escribe la skill `a11y-report`. Formato exacto, escala de severidad (Alta, Media, Baja y H, sin severidad) y tipo (D o J) en «Skill de juicio de la fase 4», apartados b y e. La escala crítica/mayor/menor de la primera versión del plan queda sustituida: crítica → Alta, mayor → Media, menor → Baja.

## Forma del MCP propio (fase 4)

Decidida al cerrar la fase 1 (ver `spec.md`, «Decisiones»). Tres capas:

1. **Núcleo** (scripts TypeScript, sin MCP): se puede usar desde la terminal y, más adelante, en CI.
2. **Servidor MCP fino** sobre el núcleo, con salida compacta:
   - `get_intent(component, story?)`: las reglas del componente y, si se pide, los valores de esa instancia.
   - `get_reality(story, steps?)`: el árbol recortado después de ejecutar pasos (abrir el diálogo, pulsar teclas). Sin pasos, axe y el árbol solo ven el estado inicial, y ahí se escapó el diálogo sin nombre de la fase 1.
   - `compare(component, story)`: discrepancias deterministas (elemento, esperado, real, regla), más lo que cumple y lo que no tiene datos.
3. **Skill de juicio:** propone candidatas donde no hay intención, asigna severidad, revisa lo que necesita criterio (¿el nombre se entiende en su contexto?) y redacta el informe.

Cambiar el MCP por una skill que llame a los scripts, o al revés, solo toca la capa 2.

## Núcleo de la fase 4 (confirmado e implementado el 2026-12-16)

Todo lo que sigue se comprobó contra la rama `seeded-bugs` con Storybook en marcha. Resultados de la primera medición en `notes/phase4-core.md`.

Decisiones al confirmar:

1. **R10 se acepta como escape del núcleo.** La skill de juicio lo propondrá como candidata a partir de la prop `href` del manifest. No se añade una story con `href` al banco de pruebas.
2. **Señal de activación:** la acción de Storybook o `data-pressed` de React Aria, más el evento `click` o una navegación. Queda atada a React Aria; está aceptado.

Ajustes al implementar:

- **`named`** en `links/`: el nodo que lleva el nombre del componente, dentro de `root`. Por defecto es `root`. Hace falta cuando el contenedor y el nodo con nombre no coinciden: en Input field, `.field` contiene la etiqueta, el `textbox` y la descripción; en Tabs, `.tabs` contiene el `tablist` y los paneles.
- **Fondo «expuesto»:** para `type: modal` cuenta como oculto lo que es `inert` o `aria-hidden`. Storybook deja un `svg` de 0×0 con `aria-hidden` y sin `inert` al lado de la raíz.
- **`modal`** en `links/` (*decidido el 2026-12-30, aplicado el 2026-12-31: fase 6 de `tasks.md`*): la caja del modal, que contiene `root`. Es opcional. Con ella, el fondo es solo lo que queda fuera de la caja; sin ella, todo sigue igual.
  - **Por qué hace falta:** un modal puede llevar algo más que el diálogo. Con `isDismissable`, React Aria añade al lado un botón oculto para cerrar, y hoy cuenta como página.
  - **Si no encuentra nada,** `type` da «sin datos», nunca «cumple».
  - **Cuando `type` falla,** la evidencia dice qué queda expuesto, con su rol y su nombre. Antes solo decía cuántos. Nombra cinco como mucho y cuenta el resto.
  - **Si hay varias cajas que contienen `root`,** vale la más cercana.
  - **Límite:** lo que haya dentro de la caja, además del diálogo, no se comprueba.
  - **Alternativas, medidas en 19 casos** (las tres stories con el arreglo del issue 67 y sin él, las mismas con la página sin `inert` y las siete páginas de abajo). `modal` acierta los 19. La regla de antes, 14. Deducir la caja a partir del disparador, 18. Contar desde el primer nivel con `inert`, 17. Ignorar el botón por su nombre no vale, porque cambia con el idioma del navegador.
  - **Páginas de la prueba.** Las tres últimas no tienen caja, así que van sin la clave:

    | Página | Es modal |
    | --- | --- |
    | Portal: la página es `inert`; en la caja, el botón oculto y el diálogo | Sí |
    | En línea: la página es `inert`; al lado, la caja con el botón oculto y el diálogo | Sí |
    | Portal, con la página sin `inert` | No |
    | Portal, con una zona de avisos sin `inert` | No |
    | En línea, con un texto de la página al lado del diálogo | No |
    | Igual que la anterior, con solo el pie `inert` | No |
    | Un texto de la página en el mismo contenedor que el diálogo; el resto, `inert` | No |

- **Estado `juicio`:** además de falla, cumple, sin datos y no aplica. Lo llevan los resultados J: el código aporta la evidencia y no decide.

### a. Estructura, dependencias y ejecución

```
package.json      raíz del proyecto: "type": "module", engines node >=26, scripts
tsconfig.json     solo para comprobar tipos (noEmit, erasableSyntaxOnly)
core/
  cli.ts          entrada: intent | reality | compare
  types.ts
  intent.ts       lee intent/<c>.json; normaliza «sin datos»
  links.ts        lee y valida links/<c>.yaml (ver b)
  storybook.ts    URL de la story y props del componente (Storybook MCP por HTTP, docs-show)
  reality/
    browser.ts    Chromium headless (--no-sandbox) y sesión CDP
    steps.ts      ejecuta los pasos (ver c)
    capture.ts    árbol recortado, origen del nombre, descripción, inert, secuencia de foco (ver d)
  compare/
    probes.ts     sondas con interacción: cierre, foco, teclas
    checks.ts     una comprobación por clave del vocabulario (ver e)
    index.ts      agrupa: componente o instancia; falla, cumple, sin datos, no aplica
links/            enlaces y pasos por componente (ver b y c)
reality/          salida de get_reality (reality/<story>.yaml)
```

| Dependencia | Versión | Por qué |
| --- | --- | --- |
| `playwright` | 1.66.0 | La última. Es la misma que usa `sds/`: reutiliza el Chromium ya instalado y no descarga nada |
| `yaml` | 2.9.1 | Leer `links/` y escribir `reality/` |
| `typescript` (dev) | 7.0.2 | Solo `tsc --noEmit`. No compila: Node 26 ejecuta `.ts` directamente (comprobado, sin avisos) |
| `@types/node` (dev) | 26.6.12 | Tipos de Node 26 |

Sin `tsx` ni bundler. El cliente del Storybook MCP es un `fetch` JSON-RPC; el SDK de MCP y `zod` llegan con la tarea 2, no ahora.

Desde la terminal, con Storybook en marcha (si no responde en :6006, el núcleo lo dice y sale):

```
npm run intent  -- dialog [story]                      # reglas y valores, compacto
npm run reality -- sds-primitives-dialog--story-dialog # árbol recortado; --write lo guarda en reality/
npm run compare -- dialog [story] [--json]             # resultados por clave
npm run typecheck
```

`compare` no asigna severidad: es juicio (tarea 3, skill). Cada resultado lleva clave, nivel (componente o instancia), estado, tipo (D o J), elemento, esperado, real y evidencia. Una regla de componente que falla en todas las stories se atribuye una vez al componente, con el valor real de cada story.

### b. Archivo local de enlaces: `links/<componente>.yaml`

Dice **dónde** mirar en el árbol, nunca **qué** debería haber. Ejemplo del Dialog:

```yaml
format: a11y-links/1
component: Dialog
root: { role: dialog }                         # recorta el árbol y acota las búsquedas
# named: { role: textbox }                     # nodo con nombre, si no es root (Input field, Tabs)
modal: { css: .dialog-container }              # caja del modal; el fondo es lo que queda fuera
trigger: { role: button, name: Open Dialog }   # para focus.return (y para abrir, ver c)
stories:
  sds-primitives-dialog--story-dialog:
    open: [...]                                # ver c
    elements:
      - figma: "I3014:303;192:31517;227:16985" # parada 4, capa «Icon Button»
        find: { css: .dialog-close }
      - figma: "I3014:303;192:31517;6031:9153;3014:323"  # encabezado «Refund»
        find: { css: .dialog-title }
```

- **Clave: el node-id de Figma** que ya está en `evidence`. El nombre de capa no sirve: «Icon Button» no es único («Button» sale dos veces en las rutas) y cambia al renombrar.
- **`find`**: `{ role, name?, nth? }` o `{ css }`, siempre dentro de `root`. El botón de cerrar va por `css` porque su rol no es único y su posición es justo lo que se compara (enlazarlo por posición sería circular).
- **Cómo se enlaza cada elemento de la intención** (paradas de foco y encabezados), por orden:
  1. Si `links/` tiene su node-id, se usa `find`. La evidencia dice «enlace: links/dialog.yaml».
  2. Si no, se busca dentro de `root` por nombre accesible igual a la etiqueta de la intención (`Amount`, `Refund`, `Cancel`) o, para encabezados, por texto.
  3. Si no hay enlace, ese elemento vale «sin datos». No es un fallo, para no inventar.
- **Por qué no es intención:**
  - Es conocimiento del código (clases, roles reales) que cambia con la implementación, no con el diseño.
  - No lo escribe ni lo exporta Figma: lo mantiene quien desarrolla.
  - Si estuviera en `intent.json`, un selector del código podría acabar dictando el valor esperado.
  - Para que eso no pase, el núcleo **rechaza** en `links/` cualquier clave de valor esperado (`name`, `level`, `order`…).
- **Dónde:** `links/` en la raíz, versionado. Cuarta fuente del diagrama, al lado de `intent/`.
- **`props`** (opcional): qué doc del manifest aporta la prop de una regla, cuando no es la del componente. Ejemplo: el nivel del título vive en `DialogTitle`, no en `Dialog`. Sin esa entrada, la regla da «sin datos».

### c. Pasos de `get_reality`

Vocabulario de pasos: `click: <find>`, `clickAt: [x, y]`, `press: <tecla>`, `tab: <n>`, `focus: <find>`, `waitFor: <find>`, `waitGone: <find>`.

Hay dos tipos de pasos:

- **`open`** (dato, en `links/`): cómo llegar al estado en el que el componente existe. Se ejecuta tras cargar `iframe.html?id=<story>`.
- **Sondas** (código, en `compare/probes.ts`): salen de las reglas. Cada una parte de una carga limpia más `open`.

| Story | `open` |
| --- | --- |
| Las 3 de Dialog | `click: { role: button, name: Open Dialog }`, `waitFor: root` |
| Button, Button Icon Only, Input Field, Tabs | Ninguno |

| Regla | Secuencia de la sonda |
| --- | --- |
| `focus.initial` | Tras `open`, ¿el foco está en `root`? |
| `focus.trap`, `focusOrder` | Tab × (enfocables de `root` + 2). Se anota cada parada (rol, nombre, dentro o fuera de `root`) |
| `dismiss: Escape` | `press: Escape` → ¿`root` sigue? |
| `dismiss: outside-click` | `clickAt` el primer punto de la ventana fuera de la caja de `root` → ¿sigue? |
| `dismiss: buttons`, `dismiss.visibleButton` | Por cada botón de `root`: carga limpia, `open`, clic → ¿se cierra? Se anotan los que cierran y si son visibles |
| `focus.return` | Se cierra con el primer botón que cierre → ¿el foco está en `trigger`? |
| `keys.activate` | Por cada tecla: `focus: root`, `press` → ¿activa? Señal: acción de Storybook (`onPress`) o `data-pressed` de React Aria, más el evento `click` o una navegación. El evento `click` solo **no** sirve: React Aria lo anula (comprobado) |
| `keys.move` | `focus` en la pestaña seleccionada; flecha siguiente, anterior, `End`, `Home` → ¿dónde está el foco? Las flechas dependen de `aria-orientation` |
| `keys.wrap` | `focus` en la última pestaña, flecha siguiente → ¿primera? |
| `activation.default` | Tras la flecha, ¿la pestaña enfocada tiene `aria-selected`? |
| `panel.focus` | Si el panel seleccionado no tiene enfocables: desde la pestaña, Tab → ¿panel? Si los tiene, «no aplica» |

`get_reality(story, steps?)` acepta pasos propios con el mismo vocabulario, para explorar.

### d. Lo que el snapshot de Playwright MCP no da

Playwright como librería, con una sesión CDP de Chromium:

| Dato | Cómo | Comprobado |
| --- | --- | --- |
| Árbol | `Accessibility.getFullAXTree`, recortado al subárbol de `root`. Se omiten `StaticText`, `InlineTextBox` y genéricos sin nombre | Sí |
| Origen del nombre | `name.sources`: la fuente no anulada da el tipo (`contents`, `aria-label`, `aria-labelledby`, `<label>`, `placeholder`, `title`). Sus `relatedNodes` se resuelven a elemento: etiqueta, rol, texto y si está dentro de `root` | Sí: Dialog → `aria-labelledby` → el `button` disparador, fuera de `root` |
| Descripción | `description` de CDP, más `aria-describedby` resuelto en el DOM: ids, si existen y su texto | Sí: `aria-describedby` ausente |
| `inert` | **Del DOM**, no de CDP: Chromium poda los nodos inertes del árbol (el disparador desaparece y no queda el motivo `inertElement`). Por nodo, `el.closest('[inert]')`. Para el fondo, un resumen: `inert`, `aria-hidden` y si `root` tiene `aria-modal` | Sí: `#storybook-root.inert = true`, `aria-modal` ausente |
| Estados | `properties` de CDP (`focused`, `disabled`, `pressed`, `expanded`, `selected`, `modal`, `level`, `invalid`, `required`), más los atributos `type` y `autocomplete` del DOM (CDP no da el `autocomplete` de HTML) | Sí, salvo `autocomplete` (previsión) |
| Foco | `document.activeElement` tras cada Tab → `Accessibility.getPartialAXTree` → rol y nombre | Sí: `dialog` → Dismiss → Amount → Refund → Cancel → Dismiss |
| Props | Storybook MCP `docs-show`: nombres de props del componente (el manifest JSON no se sirve en dev porque `docgenServer` está activo) | Sí |

`reality/<story>.yaml` guarda por estado (`initial`, `open`) los nodos (rol, nombre, origen del nombre, descripción, estados, inert), el resumen del fondo, la secuencia de foco y el resultado de cada sonda.

### e. De cada clave a una comprobación

D: determinista, la decide el código. J: juicio, el código solo aporta evidencia.

| Clave | Comprobación | Fuente | Tipo | Lista de verdad |
| --- | --- | --- | --- | --- |
| `name.from: content` | Fuente ganadora = `contents` | CDP | D | — |
| `name.from: label` | Fuente ganadora = `<label>` o `aria-labelledby` hacia una etiqueta visible | CDP + DOM | D | S2 |
| `name.from: title` | Fuente ganadora = `aria-labelledby` hacia el primer encabezado dentro de `root` | CDP + DOM | D | R1, R2 |
| `name.iconOnly` | Si `root` no tiene texto visible: `aria-label` no vacío y nombre no vacío. Con texto, «no aplica» | DOM + CDP | D | S1 |
| `name.notFrom: placeholder` | Fuente ganadora ≠ `placeholder` | CDP | D | S2 |
| `name.required` | Nombre de `root` no vacío | CDP | D | R6 |
| `label.visible` | Hay un `<label>` asociado y visible, o `aria-labelledby` hacia un elemento visible | DOM | D | S2 |
| `description.linked` | `aria-describedby` resuelve a un elemento con texto dentro de `root` y CDP da descripción | DOM + CDP | D | R3 |
| `description.announced` | El código aporta la descripción de CDP; si se oye, lo decide el lector | — | J (lector) | — |
| `error` | Solo si el campo es inválido (`aria-invalid` o `data-invalid`): mensaje enlazado. Si no, «no aplica en esta story» | CDP + DOM | D | — |
| `required` | Solo si hay atributo u obligatorio visible: el otro también. Si no, «no aplica» | CDP + DOM | D | — |
| `states` | Cada estado tiene prop en el manifest: `disabled` → `isDisabled`; `pressed` → `isSelected`, `isPressed` o `aria-pressed` (prop, no manejador); `loading` → `isPending` o `isLoading` | Storybook MCP | D | R9 |
| `keys.activate` | Sonda por tecla. Si el elemento es un `link`, además J: ¿botón o enlace? | Sonda | D (+J) | R10 |
| `type: modal` | Rol `dialog` y (fondo sin elementos expuestos, es decir, todos `inert` o `aria-hidden`, o `aria-modal="true"`) | CDP + DOM | D | — |
| `focus.initial: self` | Sonda | Sonda | D | — |
| `focus.trap` | Ninguna parada fuera de `root` | Sonda | D | — |
| `focus.return: trigger` | Sonda | Sonda | D | — |
| `dismiss` | Una sonda por vía | Sonda | D | S3, R11 |
| `dismiss.visibleButton` | Al menos un botón visible cierra (D). Que cierre sin ejecutar la acción, a partir de los nombres de los que cierran (J) | Sonda | D + J | — |
| `heading.level: per-instance` | Existe la prop de nivel en el manifest (doc indicado en `links/` `props`). Sin entrada, «sin datos» | Storybook MCP | D | — |
| `keys.move`, `keys.wrap` | Sondas | Sonda | D | — |
| `activation.default: automatic` | Sonda | Sonda | D | — |
| `activation.configurable` | Prop `keyboardActivation` en el manifest | Storybook MCP | D | — |
| `panel.focus: if-no-interactive` | Sonda | Sonda | D | — |
| `focus.visible` (sin clave de intención; desde la fase 4b) | En cada story, cada parada de Tab dentro de `root`: recorte con ±8 px de margen y estilos de foco (elemento, `::before`, `::after` y ancestros hasta `root`), sin foco y con foco por Tab. Falla si la captura es idéntica y ningún estilo cambia. Captura igual con estilos distintos, parada que ya tenía el foco y no lo suelta, o que se mueve: «sin datos» | Sonda | D | 2-1 |
| Inst. `name` | Nombre de `root` = valor (espacios normalizados, mayúsculas exactas) | CDP | D | R4, R6 |
| Inst. `headings` | Cada encabezado enlazado (ver b): mismo texto y mismo nivel | CDP + `links/` | D | S4 |
| Inst. `focusOrder` | Paradas enlazadas, en el mismo orden relativo en la **primera vuelta** de Tab tras abrir. Sin esta regla, una secuencia circular cumpliría siempre | Sonda + `links/` | D | R5 |
| Inst. `items`, `selected` | Nombres de las pestañas en orden y la seleccionada | CDP | D | R7 |
| Inst. `type`, `autocomplete` | Atributos del DOM | DOM | D | R8 |

**Nivel** (desde la fase 4b): un fallo o una J que no se puede atribuir con las stories sale con nivel provisional y el motivo: «una sola story» o «J con un real por story».

**Previsión frente a la lista de verdad** (se cumplió en la primera medición; ver `notes/phase4-core.md`):

- Detecta: S1, S2, S3, S4 y R1–R9, más R11.
- **R10 se escapa:** ninguna story pinta Button con `href`, y Storybook no acepta `href` como arg de la URL (`children` sí; comprobado). La skill puede proponerlo como candidata J a partir de la prop `href` del manifest.
- **S5 queda fuera de `compare` por diseño:** no tiene intención. Lo cubre axe (`color-contrast`).
- **Falsos positivos probables:**
  - `states: loading`: Button no tiene `isPending`. Es una discrepancia nueva frente a la intención, que en la fase 1 quedó como «sin datos».
  - El texto del encabezado (`Refund` frente a `Open Dialog`) sale además del nivel. Tiene la misma causa que R4: se contará como duplicado, no como falso positivo.

## Servidor MCP de la fase 4 (tarea 2, 2026-12-16)

- **Dónde:** `mcp/server.ts`, con `@modelcontextprotocol/sdk` 1.32.2 y `zod` 4.6.7. Transporte stdio. Se registra en `.mcp.json` como `a11y-intent-diff` (`node mcp/server.ts`); también `npm run mcp`.
- **Fino de verdad:** el servidor solo declara las herramientas y llama a `core/api.ts`, que es lo mismo que usa la terminal. Las dos devuelven el mismo texto (`core/format.ts`).
- **Herramientas:**

| Herramienta | Argumentos | Devuelve |
| --- | --- | --- |
| `get_intent` | `component`, `story?` | Reglas y, con story, sus valores (YAML). Solo lee archivos |
| `get_reality` | `story`, `steps?`, `write?` | Árbol recortado, origen del nombre, fondo, foco y sondas (YAML). Con `steps`, el estado tras los pasos y sin sondas. `write` guarda `reality/<story>.yaml` |
| `compare` | `component`, `story?`, `write?` | Resultados por clave: fallos, juicio y «sin datos» con elemento, esperado, real y evidencia; lo que cumple o no aplica, solo la clave |

- **Pasos:** se validan con las mismas reglas que `links/`: una acción por paso, del vocabulario de pasos.
- **Errores:** vuelven como error de herramienta (`isError`) con un mensaje en español; el servidor no se cae.
- **stdout es del protocolo:** ni el servidor ni el núcleo escriben en él.
- **Entorno:** el servidor hereda el entorno de quien lo lanza. En el Flatpak de VS Code, Playwright busca Chromium en `$XDG_CACHE_HOME/ms-playwright`. Un cliente que lance el servidor con un entorno mínimo (lo que hace por defecto el cliente stdio del SDK) no lo encuentra. No se fija ninguna ruta en `.mcp.json`, porque el repo es público y la ruta es de esta máquina.

## Skill de juicio de la fase 4 (tarea 3, confirmada el 2026-12-16)

Base: la salida real de `compare` en los 4 componentes (rama `seeded-bugs`, 2026-12-16), `test-run` del Storybook MCP y `docs-show` de los 4 docs. El apartado e sustituye al formato de «`report/<componente>.md`» de «Datos».

Decisiones al confirmar:

1. **axe entra en la skill** (`test-run`, paso 2). Sin él, S5 no llega al informe.
2. **`states:loading` cuenta como falso positivo explicado.** La lista de verdad no se toca: cambiarla después de ver los resultados sería ajustar la vara a lo que sale.

### a. Dónde vive, nombre y cuándo se activa

- **Dónde:** `.claude/skills/a11y-report/`, skill de proyecto versionada.
  - `SKILL.md`: pasos, agrupación, juicio y formato del informe.
  - `severity.md`: los criterios de severidad (b), cada uno con un id. Se lee al asignar severidad.
- **Nombre:** `a11y-report`. El nombre del archivo, en inglés; el contenido, en español, como `notes/`.
- **Se activa con:** «informe de accesibilidad de X», «compara intención y realidad de X» (historia de usuario 3), o `/a11y-report <componente|todos>`. No se activa para explorar un árbol suelto: eso es `get_reality`.
- **Pasos, por componente:**
  1. `compare(component)` del MCP propio. Si la sesión no lo tiene, `npm run compare -- <c>`, que da el mismo texto.
     - **Desde el 2027-01-01:** si la primera línea dice una dirección que no es `http://localhost:6006`, la skill para ahí y avisa, sin pedir axe ni escribir el informe. `compare` mide el Storybook que diga `STORYBOOK_URL`, pero axe y el manifest (pasos 2 y 3) salen siempre del de `.mcp.json`: el informe juntaría datos de dos.
     - El aviso dice las dos direcciones y cómo arreglarlo: cerrar Claude Code, `unset STORYBOOK_URL` en esa terminal y volver a abrirlo.
     - Es una instrucción, no una barrera: depende de que Claude la siga.
     - Si Storybook no responde, no cambia nada: la primera línea es un error que ya dice qué hacer, y la skill para y avisa con él.
  2. axe: `test-run` del Storybook MCP con las stories de la intención. Solo se usan las violaciones (regla, impacto, elemento y mensaje). Ve el estado inicial: no ve el diálogo abierto, y el informe lo dice. Sin axe, S5 no llega nunca al informe (no tiene intención) y la fase no cumpliría su «hecho cuando».
  3. Manifest: `docs-show <doc>` → props, para las candidatas (d). Se anota qué componente describe el doc: el de Buttons describe **IconButton** y el de Inputs, **TextareaField** (comprobado).
  4. Agrupa (c), juzga los J y busca candidatas (d), asigna severidad (b) y escribe `report/<componente>.md` (e).
  - **Desde la fase 4b** (propuesta 7): `get_reality` con `steps` si una tecla o un clic decide entre dos criterios de severidad y ningún resultado de `compare` lo responde. Una llamada por duda y como mucho 3 por componente; al llegar al tope, «sin datos» con el motivo.
- **No lee la lista de verdad** (`notes/seeded-bugs.md` ni `notes/phase1-findings.md`): es la vara de medir. Si la leyera, el informe la copiaría y la medición no valdría.
- **Solo escribe en `report/`.** No toca `core/`, `links/`, `intent/` ni `sds/`. No llama a Figma.
- `allowed-tools` en el frontmatter: las herramientas de `a11y-intent-diff`, `test-run`, `docs-show`, `docs-show-story` y `npm run compare`, para no pedir permiso en cada paso.

### b. Severidad

- **Una escala:** Alta, Media y Baja. Aparte, **Sin severidad (H)** para los huecos entre intención y sistema. No es un nivel y no cuenta en el recuento de severidades.
- **Por qué esta escala:** la lista de verdad ya usa Alta/Media/Baja y «sin severidad» (R9), así que la medición compara sin traducir. La escala crítica/mayor/menor de «Datos» no tiene ningún uso: `report/` está vacío.
- **Traducción:** crítica → Alta, mayor → Media, menor → Baja. El `impact` de axe (critical, serious…) no se traduce: va en la evidencia.
- **Siempre es J.** Cada fila dice el id del criterio («Media · M1»). Si ninguno encaja: «sin datos» y el motivo. No se inventa un criterio.

| Id | Severidad | Criterio | WCAG (orientativo) | Claves típicas |
| --- | --- | --- | --- | --- |
| A1 | Alta | Un control (botón, enlace, campo) o un diálogo sin nombre accesible | 4.1.2 | `name.iconOnly`; `name.from` sin nombre |
| A2 | Alta | No se puede usar con teclado: no se alcanza, ninguna tecla lo activa, o no hay ninguna vía de teclado para cerrar o salir | 2.1.1, 2.1.2 | `keys.activate` (todas fallan); `dismiss` sin vía de teclado; `dismiss.visibleButton:acción` sin Escape (desde la fase 4b) |
| M1 | Media | El nombre existe, pero sale de un origen que no debe (placeholder, disparador) o no describe el propósito | 1.3.1, 2.4.6, 3.3.2 | `name.from`, `name.notFrom`, `label.visible`, `name` |
| M2 | Media | Falta la vía de teclado del patrón APG, pero hay otra vía de teclado | 2.1.1 | `dismiss:Escape` con botones que cierran |
| M3 | Media | Incumple un criterio WCAG AA y el componente no da alternativa | 1.3.5, 1.4.3, 2.4.7 | `autocomplete`; axe `color-contrast`; `focus.visible` (desde la fase 4b) |
| M4 | Media | El foco se pierde, sale del modal o cae en otro sitio al abrir o cerrar | 2.4.3 | `focus.initial`, `focus.trap`, `focus.return` |
| M5 | Media | La única salida visible ejecuta la acción (desde la fase 4b) | — | `dismiss.visibleButton:acción` con Escape que cierra |
| B1 | Baja | La información está dentro del componente y se alcanza al recorrerlo; solo falta el enlace o el anuncio automático | 1.3.1 | `description.linked` |
| B2 | Baja | Estructura y orientación: nivel de encabezado, orden de foco con todo alcanzable, grupo sin nombre cuyos elementos sí lo tienen | 1.3.1, 2.4.3 | `headings[].level`, `focusOrder`, `name.required` en `tablist` |
| B3 | Baja | Errata o texto distinto que no cambia la función | 2.4.6 | `items` |
| B4 | Baja | Falta una vía de puntero y hay otras | — | `dismiss:outside-click` |
| B5 | Baja | Semántica coherente, pero no la que muestra el diseño (un enlace con aspecto de botón) | — | candidata `href` |
| H | Sin severidad | La intención pide algo que el componente no ofrece (prop ausente en el manifest). Es una decisión del sistema de diseño, no un fallo de código | — | `states:*` |

Reglas de contexto:

- La severidad mira el resto de resultados. `dismiss:Escape` es M2 si `dismiss:buttons` cumple; si no hay ninguna otra vía de teclado, A2. Un grupo sin nombre es B2 si sus elementos tienen nombre; si no, A1. Desde la fase 4b, `dismiss.visibleButton:acción` es A2 si Escape tampoco cierra (no queda ninguna salida de teclado que no ejecute la acción) y M5 si Escape cierra.
- El nivel (componente o instancia) no cambia la severidad: cambia dónde se arregla.
- Una causa con varias manifestaciones (c, regla 4) lleva una severidad por fila.

### c. Agrupar por causa y atribuir

Unidad: (nivel, story, elemento del árbol). Reglas, en orden:

1. **Misma causa:** mismo nivel, misma story y mismo elemento, y la evidencia apunta a lo mismo que falta o sobra (un solo arreglo las resuelve todas).
   - S2: `label.visible` + `name.from` + `name.notFrom` + axe `label-title-only`. Sin `<label>`; el nombre sale del placeholder.
   - R6: `name.required` + `name`. `tablist` sin `aria-label` ni `aria-labelledby`.
   - S1: `name.iconOnly` + axe `button-name`.
2. **Mismo elemento y distinto atributo: causas distintas.** `headings[0].level` (S4) y `headings[0].text` no se juntan: uno se arregla con `elementType` y el otro con el texto.
3. **Valores de instancia con el mismo esperado y el mismo real** se juntan aunque cambie el elemento. `name` y `headings[0].text` (esperado «Refund», real «Open Dialog») son una causa: el texto de la instancia (R4).
4. **Una regla de componente con distinto real según la story** es una causa con una fila por real distinto (1a, 1b), cada una con su severidad. `name.from` de Dialog: 1a story-dialog, el nombre sale del disparador (R2); 1b Controlled y Body Bleed, sin nombre (R1).
5. **Nunca se junta entre niveles.** Se relacionan con «ver #n»: R4 (instancia) depende de #1 (componente), porque el nombre solo seguirá al título cuando el componente lo enlace.

- El resumen cuenta **causas**. Cada fila lista las claves que agrupa: S2 cuenta una vez, no cuatro.
- **Atribución:**
  - `compare`: el nivel lo da el código (D). La skill no lo cambia; si duda, añade una nota.
  - `compare` con nivel provisional (desde la fase 4b, propuesta 2): la skill lo juzga (J) y el D no se borra. Con una sola story, el criterio de axe (siguiente punto); con una J con un real por story, su veredicto en cada story. Si juzga otro, Nivel muestra los dos («instancia (D, provisional) → componente (J)»); si coincide, «instancia (D, provisional; J igual)». El motivo va en Evidencia. Orden, agrupación y story siguen el nivel J.
  - axe: componente si la violación está en el mismo elemento en todas las stories del componente, o si (J) el elemento es una parte interna que la story no configura (ningún arg ni prop la toca en `docs-show-story`). Si no, instancia. Ejemplo: `color-contrast` en `span.description` de Input field → componente (S5).
  - Candidatas del manifest: componente, porque la prop es del componente.
- **Límite conocido (fase 4):** `compare` solo sube una regla a componente si falla en 2 stories o más. Con una sola story (Input field, Tabs), todo sale como instancia. Desde la fase 4b, ese nivel sale como provisional y lo juzga la skill.

### d. Juicio (J) y candidatas sin intención

| Resultado J | Qué hace la skill | Veredicto |
| --- | --- | --- |
| `description.announced` (Input field) | No puede escuchar. El árbol tiene la descripción enlazada, pero si se oye lo decide un lector. Escribe «real: sin datos (lector)» y el paso para verificarlo: Orca, Tab hasta el campo y anotar la línea `SPEECH OUTPUT`; NVDA de respaldo | Pendiente, sin severidad. Si un lector confirma que no se oye: B1 |
| `dismiss.visibleButton:acción` (Dialog) | Clasifica por su nombre los botones visibles que cierran: cancelar o cerrar («Cancel», «Dismiss dialog») o confirmar la acción («Refund»). Cumple si en cada story cierra al menos uno del primer tipo | Cumple o falla, con los nombres como evidencia. Es J: el código no sabe si «Cancel» ejecuta algo. Desde la fase 4b, si falla, Elemento es el botón visible de cancelar o cerrar que no cierra (varios, separados por comas en una fila; si no hay, «ninguno: falta un botón de cancelar») y Real, los que sí cierran |

Un J que falla pasa también a «Discrepancias», con tipo J.

**Candidatas sin intención** (R10):

- **Fuente:** props del manifest (`docs-show`) que cambian el rol del elemento. Es una lista cerrada en la skill, hoy solo `href` (botón → enlace). Ampliarla es un cambio de la skill, no del núcleo.
- **Condición:** ninguna story de la intención pinta esa variante. Se mira el rol del nodo con nombre en `get_reality` de cada story (unos 0,7 KB por story).
- **Fila:**
  - Esperado: la regla que pone en duda (`keys.activate`: Enter y Espacio).
  - Real: «sin datos: ninguna story pinta Button con `href`».
  - Evidencia: prop `href` («A URL to link to») en `docs-show sds-primitives-buttons` (doc de IconButton) y rol `button` en las 2 stories. Un `<a href>` se activa con Enter, no con Espacio (HTML).
  - Nivel: componente. Severidad: B5, si el diseño lo muestra como botón.
  - Pregunta para diseño: ¿Button con `href` es un enlace (solo Enter) o un botón?
- **Alcance hoy:** de los 4 docs, solo Buttons tiene `href` (comprobado). Da R10 y nada más; Tabs no da candidatas.
- **No** propone candidatas a partir de nodos del árbol sin intención (por ejemplo, la tabla sin nombre de Body Bleed): sin intención no hay valor esperado, y cada una contaría como falso positivo. Queda para más adelante.

### e. Falsos positivos y formato del informe

- **La skill nunca borra ni invierte un resultado D.** Puede clasificarlo (por ejemplo, como hueco H) o añadir una nota J: «posible artefacto», con el motivo y cómo comprobarlo.
  - Desde la fase 4b (propuesta 4): con el punto del clic fuera de la raíz, el fallo de `dismiss:outside-click` es del componente, no de la sonda. Solo es «posible artefacto» si el elemento que recibe el clic es «otro».
- **`states:<estado>` que falla porque la prop no está en el manifest** → «Huecos entre intención y sistema», sin severidad (H), igual que R9. Así salen `states:pressed` (R9) y `states:loading`.
- **La evidencia del manifest dice qué componente describe el doc.** El de Buttons es IconButton: las props de Button no se ven directamente. Según el código de SDS, los dos comparten `AnchorOrButtonProps`, pero la skill no lee código y lo anota como límite.
- **En la medición** (fuera de la skill), `states:loading` cuenta como falso positivo frente a la lista, explicado: la intención de la fase 3 pide un estado que la lista de la fase 2 no recoge. Decidido: la lista no cambia.

Formato exacto de `report/<componente>.md` (`button`, `input-field`, `dialog`, `tabs`, como en `intent/`):

````markdown
# <Componente>: intención frente a realidad

- **Generado:** <AAAA-MM-DD> con la skill `a11y-report` · `sds/` en la rama `<rama>`
- **Stories:** <ids cortos>
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show <doc>` (describe <componente del doc>)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

<N> discrepancias por causa: <a> Alta · <m> Media · <b> Baja. Además: <h> huecos sin severidad · <c> candidatas · <p> J pendientes. Agrupan <k> resultados de `compare` (fallan o J) y <x> violaciones de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | Componente | story-dialog | `dialog «Open Dialog»` | Nombre desde el título (`aria-labelledby`) | `aria-labelledby` → `button «Open Dialog»`, fuera del diálogo | Media · M1 | CDP `name.sources`: aria-labelledby | `name.from` (D) |

## Huecos entre intención y sistema

(mismas columnas; Severidad = «Sin severidad · H»)

## Candidatas sin intención

(mismas columnas; Claves = la prop del manifest (J); debajo, la pregunta que deja abierta)

## Juicio

| Clave | Story | Elemento | Esperado | Real | Veredicto | Por qué |
| --- | --- | --- | --- | --- | --- | --- |

## Sin datos

(lista, o «Ninguno».)

## Cumple o no aplica

(una línea por estado, con las claves, como `compare`)

## Notas

(límites de esta ejecución: axe en estado inicial, doc del manifest, posibles artefactos, «ver #n»)
````

- Orden de «Discrepancias»: Alta, Media y Baja; dentro de cada una, componente antes que instancia (con nivel provisional, el J). `#` es estable dentro del informe.
- La story de un resultado de componente es «todas (n)», o las que tengan ese real (regla 4).
- La evidencia se recorta al fragmento que decide: sin ids de React Aria ni listas de axe enteras.
- Todas las secciones aparecen siempre: si una está vacía, pone «Ninguno». El formato estable facilita comparar ejecuciones.

**Previsión frente a la lista de verdad:** S1–S5 y R1–R11 en los informes (R10 como candidata J y R9 como hueco H): 16 de 16. Falso positivo: `states:loading`, explicado. J pendiente: `description.announced`. Tabs: solo R6 y R7.

## Prueba de generalización (fase 4b, 2026-12-17)

**La sesión que mide no lee esta sección:** dice cómo se elige el banco, y saberlo orienta la búsqueda.

- **Qué mide:** si la skill, sin cambios, detecta fallos que no se escribieron para ella. En la fase 4, los criterios y los ejemplos de la skill se escribieron después de leer la lista de verdad (`notes/phase4-skill.md`, «Lo aprendido en la medición limpia», punto 2).
- **Quién sabe qué:**
  - La sesión que siembra elige los fallos, los siembra, mide axe y escribe el registro. No genera informes.
  - La sesión que mide es nueva. No ve el registro, ni `notes/`, ni esta sección. Ejecuta `/a11y-report todos` sin cambiar la skill.
  - Una sola ejecución a la vez: dos sesiones en el mismo árbol se pisan (fase 4, punto 7).
  - El usuario puede saberlo todo, porque no genera el informe.
- **Reglas del banco:** las de la fase 2 (`spec.md`, «Banco de pruebas»), más estas:
  - Entre 3 y 5 fallos (principio 7).
  - Ninguno repite una categoría de la lista de verdad ni de los ejemplos de `SKILL.md` y `severity.md`.
  - Mezcla de tipos:
    - Al menos uno rompe una regla o un valor de intención que hoy cumple (D).
    - En otro, decidir si hay discrepancia es J.
    - Otro no tiene intención y axe no lo ve: prueba las candidatas.
  - Al menos uno de componente y otro de instancia.
  - Ninguno toca un elemento del que dependan las 16 entradas: así sirven de prueba de regresión.
  - Solo cambia el código de `sds/`. `intent/` y `links/` no se tocan: la intención es la misma y no se gasta cuota de Figma.
  - Los mensajes de commit son neutros (`seed: 2-<n>`). El detalle va solo en el registro.
- **Registro:** `../a11y-intent-diff-sealed/seeded-bugs-2.md`, fuera del repo.
  - Mismas columnas que la tabla de `notes/seeded-bugs.md`, con la severidad prevista según `severity.md`, más la tabla «Cómo reproducirlo».
  - Se escribe antes de medir y no se cambia después. Si un fallo resulta mal sembrado, se anota aparte; la fila no se corrige.
- **Cómo se cuenta:**
  - **Detectado:** sale en «Discrepancias», «Huecos» o «Candidatas» con el elemento correcto. Severidad y nivel se comparan aparte.
  - **Perdido:** no sale, o solo sale en «Sin datos» o «Notas». Cada perdido lleva su causa: el núcleo no lo comprueba, la skill no lo propone (criterio o lista de candidatas) o axe no lo ve.
  - **Falso positivo:** una fila de esas tres secciones que no está ni en la lista de verdad ni en el registro. `states:loading` ya está explicado y no cuenta.
  - **Regresión:** las 16 entradas salen con la severidad y el nivel de la fase 4.
  - **Nivel provisional** (desde la tarea 6, propuesta 2): si `compare` marca el nivel como provisional, cuenta el nivel J del informe.
  - Tamaño y tiempo, como en la tarea 4 de la fase 4.
- **Fuera de esta fase:** cambiar la skill o el núcleo. Lo que salga va como propuesta de spec, igual que las ambigüedades ya anotadas en `notes/phase4-skill.md` (orden de las filas, tamaño de `docs-show`).

### Propuestas que salen de la medición (tarea 5; aplicadas y comprobadas en la tarea 6)

Las 2 a 7 se aceptaron el 2026-12-18 y se aplicaron en la tarea 6, en el núcleo y en la skill. Se comprobaron el 2026-12-18 con `/a11y-report todos` en `seeded-bugs-2` (informes en la rama `phase4b-verify`, commit `32772fd`): las 6 cumplen su «Cómo se comprueba». Detalle en `notes/phase4b-generalization.md`, «Comprobación de la skill». Los demás candidatos están en `notes/phase4b-generalization.md`, «Conteo», «Lo aprendido».

1. **Ampliar la regla que prohíbe leer la lista de verdad** (2026-12-17). **Decidido el 2026-12-17: opción A, aplicada en `SKILL.md`.**
   - **Hoy:** `SKILL.md` prohíbe `notes/seeded-bugs.md`, `notes/phase1-findings.md` y el registro sellado. Otras notas repiten la lista con esperado, real, severidad, nivel o causa:
     - `phase4-core.md`: tabla de las 16.
     - `phase4-skill.md`: las 16, con severidad y nivel.
     - `phase4b-generalization.md`: los 4 del banco ciego y su conteo.
     - `phase2-testbed.md`: por qué cambió el banco.

     Solo el protocolo de medición impide leerlas; un uso normal de la skill, no.
   - **Opción A (recomendada):** prohibir `notes/` entera. La skill no usa nada de ahí: `SKILL.md` y `severity.md` solo nombran `notes/` en esta regla. La regla queda más corta y no hay que tocarla cada vez que una nota nueva cite la lista.
   - **Opción B:** añadir las cuatro notas a la lista actual. Es más precisa, pero hay que mantenerla con cada nota nueva.
   - **En las dos:** el registro sellado sigue en la regla, porque está fuera de `notes/`.
   - **Cómo se comprueba:** `grep -n 'notes/' .claude/skills/a11y-report/*.md` solo devuelve la regla.

2. **Nivel provisional en `compare` y nivel J en el informe** (2-2 y 2-4: nivel 1 de 3). **Aceptada el 2026-12-18.** **Núcleo y skill aplicados el 2026-12-18. Comprobada el 2026-12-18: cumple** (tabs #1 y dialog #2 muestran el nivel J; las 16 conservan su nivel).
   - **Hoy:** `aggregate` (`core/compare/index.ts`) sube una regla a componente si da el mismo estado en 2 stories o más; si no, instancia. Dos casos salen mal:
     - Con una sola story, todo es instancia (2-2: el cambio está en `Tab.tsx`).
     - Una J que da `juicio` en todas las stories sale como componente, aunque el veredicto cambie por story (2-4: solo falla body-bleed).

     La skill vio el nivel correcto en los dos casos, pero «no cambies el nivel de `compare`» lo dejó en Notas, y el conteo no lo recoge.
   - **Núcleo:** `compare` marca el nivel como provisional, con el motivo, en esos dos casos: «instancia (provisional: una sola story)» y «componente (provisional: J con un real por story)».
   - **Skill:** si el nivel D es provisional y la skill juzga otro, la columna Nivel muestra los dos («instancia (D, provisional) → componente (J)»), con el motivo en Evidencia. El D no se borra.
   - **Conteo** («Cómo se cuenta»): con nivel provisional, cuenta el J.
   - **Decidido al aplicar la skill** (2026-12-18), porque el texto aceptado no lo fijaba:
     - **Criterio del nivel J:** con una sola story, el de axe: componente si lo que falla no depende de ningún arg ni prop que la story configure (`docs-show-story`); si depende, instancia. Con una J con un real por story, el veredicto de cada story: si falla en todas, componente; si solo en algunas, instancia en esas.
     - **Si la J coincide con el D provisional,** Nivel también lo marca: «instancia (D, provisional; J igual)». Así se ve que hubo juicio.
     - **Orden, agrupación y columna Story** siguen el nivel J.
   - **Cómo se comprueba:** en `seeded-bugs-2`, `activation.default` (Tabs) y `dismiss.visibleButton:acción` (Dialog) salen provisionales, y la skill da componente e instancia. Las 16 entradas conservan su nivel. Las reglas de Input field y Tabs también salen provisionales, y la J las deja en instancia.
3. **Severidad de `dismiss.visibleButton:acción`** (2-4). **Aceptada el 2026-12-18 con la regla A2 y el criterio M5 nuevo (la opción de la pregunta abierta). Aplicada en `severity.md` el 2026-12-18. Comprobada el 2026-12-18: cumple** (dialog #2 sale A2 con la regla). M5 queda sin ejercitar: en `seeded-bugs-2`, Escape no cierra en ninguna story. M5 lleva «—» en WCAG (orientativo): ningún criterio encaja sin interpretar, como en B4 y B5.
   - **Hoy:** la tabla J de `SKILL.md` manda el fallo a Discrepancias, pero `severity.md` no tiene criterio para él. En la 4b salió A2 porque «salir» se leyó como salir sin ejecutar la acción. Coincidió con el registro, pero fue una interpretación.
   - **`severity.md`:** una regla de contexto nueva: «`dismiss.visibleButton:acción` es A2 si Escape tampoco cierra, porque no queda ninguna salida de teclado que no ejecute la acción». La clave se nombra en las claves típicas de A2.
   - **Pregunta abierta:** si Escape cierra, M2 no encaja del todo, porque no falta una vía de teclado sino un botón de cancelar visible. Opción: un criterio Media nuevo, «la única salida visible ejecuta la acción». Además, sin botón de cancelar y sin clic fuera, quien usa puntero solo sale ejecutando la acción, y ningún criterio cubre esa trampa (B4 supone que quedan otras vías de puntero).
   - **Cómo se comprueba:** dialog #2 en `seeded-bugs-2` sale A2 citando la regla, no una interpretación.
4. **Evidencia de la sonda del clic fuera** (R11: «posible artefacto» en 3 de 3 ejecuciones). **Aceptada el 2026-12-18 con un cambio, sin aplicar:** la evidencia dice también la relación del elemento con la raíz («contiene la raíz», «fondo (hermano de la raíz)» u «otro»), y la regla de la skill pasa a ser «con el punto fuera de la raíz, el fallo es del componente; solo es posible artefacto si el elemento es “otro”». Sustituye a la regla opcional de abajo, que pedía distinguir el fondo por el tamaño. **Núcleo aplicado el 2026-12-18** (el texto de la relación quedó «fondo: hermano de la raíz o de un ancestro», que es lo que se comprueba). **Skill aplicada el 2026-12-18** (en «Reglas» de `SKILL.md`). **Comprobada el 2026-12-18: cumple** (dialog #8, sin «posible artefacto»).
   - **Hoy:** la sonda (`core/compare/probes.ts`) ya elige una esquina fuera de la caja de la raíz, pero la evidencia solo dice «clic en (5, 5), sobre div.dialog-container». La skill no sabe que el punto está fuera del panel ni que ese contenedor ocupa toda la ventana, y lo trata como un posible fallo de la sonda. En SDS, ese contenedor es una de las dos causas reales.
   - **Núcleo:** la evidencia añade que el punto está fuera de la caja de la raíz y el tamaño del elemento que recibe el clic: «clic en (5, 5), fuera de la raíz, sobre div.dialog-container (1280×720, toda la ventana)».
   - **Skill (opcional):** «si el elemento que recibe el clic ocupa toda la ventana y no es el fondo del modal, la causa es del componente, no de la sonda».
   - **Cómo se comprueba:** `compare dialog` da la evidencia nueva, y una ejecución de la skill no escribe «posible artefacto» en el clic fuera.
5. **Foco visible comprobado en código** (2-1, perdido). **Aceptada el 2026-12-18 con tres ajustes, sin aplicar:** (a) falla solo si las capturas son idénticas y además no cambia ningún estilo calculado (`outline`, `box-shadow` y los demás) del elemento ni de `::before` y `::after`; (b) recorte con unos 8 px de margen, animaciones desactivadas y el ratón fuera antes de capturar; (c) solo dice si el foco se ve, no si se ve bien (2.4.13, AAA, queda fuera). Va en el núcleo de la fase 4, aprovechando el recorrido con Tab de `focusSequence`, y la salida solo lista las paradas que fallan y el número de paradas comprobadas. **Núcleo aplicado el 2026-12-18. Clave en M3 de `severity.md` el 2026-12-18, con 2.4.7 en su WCAG (orientativo). Comprobada el 2026-12-18: cumple** (button #2, M3; la parte de `seeded-bugs`, con el núcleo). Al aplicarla se añadieron tres casos: una parada con el foco al abrir se desenfoca antes de la captura de referencia (si el componente lo recupera, «sin datos»); un control visualmente oculto (menos de 4 px) usa el recorte de la raíz; una parada que se mueve al recibir el foco da «sin datos».
   - **Hoy:** nada lo detecta. La intención no tiene clave, axe no lo comprueba, la skill solo propone candidatas por `href` y un fallo de CSS no deja rastro en el árbol.
   - **Núcleo:** una regla de WCAG en código, como el contraste (principio 3). Para cada parada de foco de la story, una captura recortada con el foco puesto con Tab (`:focus-visible`) y otra sin foco. Si son idénticas, falla 2.4.7. Sale aparte de las claves de intención, como un resultado D sin intención (igual que una violación de axe).
   - **Severidad:** M3 (2.4.7 AA, el componente no da alternativa). Se añade a las claves típicas de M3.
   - **Riesgo:** falsos positivos si el anillo se pinta fuera del recorte (en un contenedor) o si hay animaciones. Mitigación: comparar también los estilos calculados (`outline`, `box-shadow`) del elemento y de sus pseudo-elementos.
   - **Dónde, a decidir:** en `get_reality` y `compare` (fase 4), o junto al contraste de tokens en la fase 5.
   - **Cómo se comprueba:** falla en Button en `seeded-bugs-2` (2-1) y cumple en Button en `seeded-bugs`. Lo que salga en otros componentes se revisa a mano antes de darlo por bueno.
6. **Elemento de un fallo de `dismiss.visibleButton:acción`** (2-4). **Aceptada el 2026-12-18 con un detalle, sin aplicar:** si hay varios botones visibles de cancelar o cerrar que no cierran, Elemento los nombra todos, separados por comas, en una sola fila (una causa). **Aplicada en la tabla J de `SKILL.md` el 2026-12-18. Comprobada el 2026-12-18: cumple** (dialog #2 nombra `button «Cancel»`; el caso de varios botones queda sin ejercitar).
   - **Hoy:** la tabla J no dice qué elemento poner. En la 4b, la columna nombró «Refund», el síntoma (el único que cierra), y «Cancel», lo que hay que arreglar, quedó en Real y en Evidencia.
   - **`SKILL.md`** (tabla J): «Si falla, Elemento es el botón visible de cancelar o cerrar que no cierra (`button «Cancel»`). Si no hay ninguno: «ninguno: falta un botón de cancelar». En Real van los que sí cierran.»
   - **Cómo se comprueba:** dialog #2 en `seeded-bugs-2` nombra `button «Cancel»`.
7. **`get_reality` con pasos para decidir la severidad** (tabs #1). **Aceptada el 2026-12-18 con dos límites, sin aplicar:** (a) solo se llama si ningún resultado de `compare` responde ya la duda; (b) como mucho 3 llamadas por componente, y al llegar al tope la severidad queda «sin datos» con el motivo. La evidencia separa la pregunta (J) de la respuesta del árbol (D). **Aplicada en el paso 5 de `SKILL.md` el 2026-12-18. Comprobada el 2026-12-18: cumple** (tabs #1 cita la secuencia; 1 llamada de 3).
   - **Hoy:** el paso 5 de `SKILL.md` solo nombra `get_reality` para los roles (candidatas) y para ver si un texto está en la raíz. En la 4b, la severidad de `activation.default` dependía de si Enter activa la pestaña (M2 o A2), y se comprobó con `get_reality` y pasos, fuera de esa lista. Coincidió con el registro.
   - **`SKILL.md`** (paso 5): «y, con `steps`, una tecla o un clic que decida entre dos criterios de severidad (por ejemplo, si Enter activa cuando la flecha no lo hace). Una llamada por duda, y la secuencia va en la evidencia.»
   - **Coste:** una llamada más por duda (en la 4b, una).
   - **Cómo se comprueba:** tabs #1 en `seeded-bugs-2` cita la secuencia en la evidencia, como en la 4b.

## Fase 5: marcar discrepancias en el canvas (aceptada el 2026-12-19)

Lleva al diseño lo que ya dicen los informes: una capa por hallazgo, a la altura del frame de su componente, en la copia de SDS de los borradores. **No añade juicio:** copia lo que dice el informe. Cada tarjeta conserva el tipo (D o J) de sus claves.

### a. De dónde salen los datos y cómo llegan al plugin

- **Fuente:** `report/<componente>.md` de la rama `phase4b-verify` (commit `32772fd`), los cuatro componentes (pregunta abierta 2). Se leen con `git show <rama>:report/<c>.md`, sin fusionar la rama ni cambiar de rama. El frame y el archivo de Figma salen de `intent/<c>.json` de la misma rama: `figma.frame.id` (Dialog: `3014:276`) y `figma.file`. `intent/` es igual en `main` y en `phase4b-verify`.
- **Paso determinista (D), en el núcleo:** `npm run marks -- --ref phase4b-verify` (`core/cli.ts marks`) analiza las tablas del informe y escribe `marks/<rama>.json` (formato `a11y-diff-marks/1`): por componente, archivo, frame, cabecera (rama, commit, fecha, sds y los conteos de «Resumen») y filas (`#`, clase, nivel, story, elemento, esperado, real, severidad, evidencia corta y claves con su tipo). Comprueba que cada sección cuadra con «Resumen» y que los `#` no se repiten. «Resumen» cuenta causas, no filas: 1a y 1b son la causa 1, y cada causa cuenta con la severidad más alta de sus filas. Si algo falla, no escribe nada.
- **Evidencia corta:** la columna Evidencia recortada a 140 caracteres como mucho, sin partir palabras y con «…». Si el último trozo de frase (después de «. » o «; ») tiene menos de 30 caracteres, se quita; delante de «…» no queda puntuación (decidido el 2026-12-19). Cada tarjeta añade «Fuente: report/<c>.md #<n> @ <rama>», que lleva a la evidencia completa (principio 5). El resto de campos va completo.
- **Sin comillas invertidas** (decidido el 2026-12-19): se quitan las de Markdown de todos los campos, porque en el canvas se verían tal cual. Solo cambia la presentación, no el contenido.
- **Llegada al plugin, sin la API de Figma:** el plugin no tiene red (`allowedDomains: ["none"]`, como el de la fase 3). Se elige `marks/<rama>.json` con un selector de archivo en su ventana (con pegar en un cuadro de texto como alternativa). Ni API REST ni MCP oficial de Figma.

### b. Qué se escribe

- **Plugin nuevo** `figma-marks/` (`a11y-diff-marks`), aparte del exportador (pregunta abierta 1). Tiene tres acciones: cargar, escribir las marcas de un componente y borrar las marcas.
- **Dónde:** en la página `A11y intent`, creada a mano en la fase 3, y nunca dentro del frame. Es un frame contenedor hermano, `a11y-diff/<componente>`, con auto layout vertical y 360 px de ancho.
- **Franja de marcas** (decidido el 2026-12-21, tras la subtarea 4): las columnas van en una franja a la derecha de todo el lienzo, no junto a cada frame. La regla anterior (80 px a la derecha del propio frame y sus hermanas) hacía que las columnas taparan a los vecinos: la de Input field pisaba el grupo de Tabs y la columna de Tabs.
  - **Borde de la franja:** el borde más a la derecha de los hijos del padre del frame (la página o la sección) cuyo nombre no empieza por `a11y-diff/`, más 80 px. Las marcas ya escritas no cuentan, así que escribir los componentes de uno en uno no mueve nada.
  - **Un puesto por componente**, de 360 + 80 px. Los puestos se reparten entre los componentes del JSON cuyo frame está en ese padre, ordenados por el borde derecho de su grupo (el frame y sus hermanas Include y `| A11y intent`), de derecha a izquierda; si empatan, por nombre. El primer puesto es para el componente más cercano a la franja.
  - **Altura:** la `y` del frame, alineada arriba.
  - **Comprobación en el anuncio:** la banda horizontal de la columna (x, x + 360) no se cruza con ningún nodo sin prefijo del mismo padre. Si se cruza, no se puede escribir ese componente.
  - **Previsión en la copia de SDS** (borde 2747, el grupo de Dialog): Dialog x=2827, Tabs x=3267, Input field x=3707 y Button x=4147. Dialog y Button en y=0; Input field y Tabs en y=927.
- **Dentro del contenedor:**
  - `a11y-diff/<componente>/cabecera`: componente, informe, rama y commit, fecha, rama de `sds/`, la línea de «Resumen» y la leyenda D/J.
  - Una tarjeta por fila de «Discrepancias», `a11y-diff/<componente>/#<n>` (por ejemplo `a11y-diff/dialog/#1a`), en el orden del informe. Una causa con varias filas (1a y 1b) tiene varias tarjetas, porque cada fila tiene su story, su real y su severidad (decidido el 2026-12-19). Lleva `#` · severidad · nivel en la primera línea y debajo story, elemento, esperado, real, evidencia corta, claves (tipo) y fuente.
- **Severidad:** el texto siempre la dice. El color de fondo solo la refuerza: Alta rojo claro, Media naranja claro, Baja amarillo claro. Texto oscuro con contraste AA.
- **Elementos dentro del frame:** sin flechas ni marcas sobre el elemento. No existe un enlace entre el elemento del árbol y su nodo de Figma (solo las paradas de foco de Include apuntan a algo). Ponerlas sería inventar: la tarjeta nombra el elemento como el informe.

### c. Límites del principio 8 y cómo se deshace

| Límite | Cómo se cumple |
| --- | --- |
| Solo en la copia de SDS de los borradores | El plugin compara `figma.fileKey` con el `figma.file` del JSON. Si no coinciden, no escribe nada (la API privada ya está activada en el exportador). |
| Página propia o prefijo `a11y-diff/` | Se cumplen los dos: página `A11y intent` y todas las capas con el prefijo. Si la página activa no es la del frame, se niega. |
| Sin tocar los componentes | El código solo llama a `createFrame` y `createText` para nodos nuevos, a `appendChild` de esos nodos a la página y a `remove()` sobre nodos con el prefijo. Antes y después de escribir y de borrar, guarda una huella (id, nombre, tipo, x, y, ancho y alto) del frame, de su subárbol y de sus dos capas hermanas. Si no es idéntica, avisa. En la subtarea 5 la huella abarca toda la página salvo las marcas, así que incluye lo anterior y da un solo valor que debe repetirse en toda la sesión. |
| Anunciar cada escritura | Primero el plugin enseña el anuncio: archivo, página, frame (nombre e id), número de capas nuevas (y de nodos, con sus textos) y de nodos `a11y-diff/<componente>` que reemplaza. Solo escribe al pulsar «Escribir <Componente>», un componente cada vez, y antes vuelve a comprobar: si la posición, las capas o lo que reemplaza ya no coinciden con el anuncio, no escribe. Antes de cada pulsación, Claude repite el anuncio en el chat. |

- **Deshacer:** «Borrar marcas» busca en la página activa los nodos cuyo nombre empieza por `a11y-diff/` y anuncia cuántos son. Al confirmar, los quita si siguen siendo los anunciados: al quitar un contenedor se van sus tarjetas y textos. Solo quita los que cuelgan de la página o de una sección (los contenedores del plugin); uno con el prefijo dentro de otra capa se cuenta, se avisa y no se toca. Después comprueba que quedan 0 y que la huella no ha cambiado. Volver a escribir un componente primero quita su contenedor, así que repetir da el mismo resultado. Este botón existe antes de la primera escritura.
- **Interferencia con el exportador:** el exportador lee hijos del frame y hermanas con nombre exacto. `a11y-diff/…` no coincide con ninguno. Se comprueba volviendo a exportar.

### d. Huecos, candidatas y J pendientes

- **Huecos (H):** una tarjeta por hueco, `a11y-diff/<c>/H<n>`, gris, con «Hueco · sin severidad». Para diseño es un aviso: la intención pide algo que el componente no ofrece.
- **Candidatas:** una tarjeta por candidata, `a11y-diff/<c>/C<n>`, con borde discontinuo y la etiqueta «Candidata (J) · sin intención». La severidad va condicionada, como en el informe, y debajo la pregunta abierta. Es justo lo que diseño tiene que decidir.
- **J pendientes:** no llevan tarjeta, porque no son hallazgos y no tienen veredicto. Van en la cabecera, una línea cada uno: clave, elemento y lo que falta para cerrarlo (por ejemplo, `description.announced`: falta oírlo con Orca).
- **«Sin datos» y «Cumple o no aplica»:** en la cabecera, solo el conteo.
- **Previsión para `phase4b-verify`:**
  - 19 causas en 20 filas: button 2, dialog 10 causas en 11 filas (1a y 1b), input-field 3, tabs 4.
  - 2 huecos (button) y 1 candidata (button), es decir, 23 tarjetas más 4 cabeceras.
  - 1 J pendiente (input-field).

### e. Hecho cuando y cómo se comprueba

**Hecho cuando** (se enseña en 5 minutos): en la copia de SDS de los borradores, página `A11y intent`, en la franja de marcas y a la altura del frame Dialog hay una columna `a11y-diff/dialog` con la cabecera y 11 tarjetas (10 causas: 2 Alta · 4 Media · 4 Baja), y los otros tres componentes están marcados igual. Para la demo: abrir el plugin, cargar el JSON, leer el anuncio, escribir Dialog, enseñar la tarjeta #2 junto a su fila de `report/dialog.md` y borrar todo. La página queda como antes.

**Cómo se comprueba:**

1. **D, sin Figma:** `marks/phase4b-verify.json` tiene 20 + 2 + 1 filas (19 causas) y 1 J pendiente, y cada conteo coincide con el «Resumen» de su informe. Una ejecución con un informe alterado (una fila menos) falla y no escribe.
2. **D, en el plugin:** después de escribir, el plugin cuenta los nodos con el prefijo (Dialog: 13 capas, que son 1 contenedor, 1 cabecera y 11 tarjetas, más un texto en cada una salvo el contenedor: 25 nodos) y compara las huellas antes y después. Después de borrar: 0 nodos y la misma huella que antes de la primera escritura.
3. **D, exportador intacto:** volver a exportar Dialog con el plugin de la fase 3 da un JSON igual a `intent/dialog.json` salvo `exportedAt`.
4. **D, código:** un grep en `figma-marks/code.js` solo encuentra las llamadas que modifican el documento de la tabla de arriba.
5. **Visual (lo mira una persona):** captura de la página con las columnas en la franja, cada una a la altura de su frame, sin tapar nada, y los componentes sin cambios.

### f. Preguntas abiertas

**Decididas el 2026-12-19: las cinco con la opción recomendada.**

1. **¿Mismo plugin con otro comando o uno nuevo?** Recomendada: **uno nuevo** (`figma-marks/`). El exportador se usa fuera de la fase 5 y debe seguir siendo de solo lectura y fácil de comprobar. Coste: una importación más en Figma.
2. **¿Qué rama de informes se marca?** Recomendada: **`phase4b-verify`** (`32772fd`). Son los informes más recientes, ya con las propuestas 2 a 7, y los únicos con todas las clases (D y J, H, C y J pendiente). Alternativa: `main` (fase 4, `seeded-bugs`). Son más antiguos y no tienen huecos ni candidatas.
3. **¿Cómo llega el JSON al plugin?** Recomendada: **selector de archivo** en la ventana del plugin, con pegar como alternativa. Descartada: servidor en localhost, porque obliga a abrir la red en el manifest.
4. **¿Huecos y candidatas con tarjeta propia?** Recomendada: **sí**, con etiqueta y estilo distintos, y los J pendientes solo en la cabecera. Alternativa: solo discrepancias, con todo lo demás en la cabecera.
5. **¿Se versiona `marks/`?** Recomendada: **no**. Va a `.gitignore` porque sale de la rama con un comando. Se versionan el script y el plugin.

## Fase 5: parte determinista en CI (propuesta y aplazada el 2026-12-29)

**Aplazada:** no se implementa. El motivo y cuándo retomarla están en `tasks.md`. Las cifras son de ese día. De las cinco preguntas, la fase 6 resolvió la 4 (los informes de `main`) y la 5 (axe); las otras tres siguen abiertas.

GitHub Actions repite lo que ya decide el código y avisa si algo cambia. No juzga y no llama a ningún LLM.

**Qué protege.** El código de `sds/` va fijado a un commit, así que en CI solo cambian el núcleo, `intent/`, `links/`, los informes y las dependencias. Es una prueba de regresión del comparador, no una vigilancia de SDS.

**Medido el 2026-12-29 en local, para esta propuesta:**

| Qué | Resultado |
| --- | --- |
| `typecheck` | Pasa |
| `marks` sobre `phase4b-verify` | Pasa |
| `marks` sobre `main` | **Falla**: los informes de Dialog, Input field y Tabs son de la fase 4 y su sección «Candidatas» no tiene ni tabla ni «Ninguno» |
| `compare` × 5 con `seeded-bugs-2` | 51 resultados: 23 fallan, 2 de juicio, 22 cumplen, 4 no aplican, 0 sin datos. Estado y valor real idénticos las cinco veces. Solo varía un id aleatorio de React Aria en la `evidence` de `name.from` de Dialog |
| Los 4 componentes a la vez | 33–35 s, con Storybook ya en marcha |
| `seeded-bugs` → `seeded-bugs-2` | 4 fallos nuevos: `focus.visible` en Button y en Dialog, `focus.initial` en `story-dialog-controlled` y `activation.default` en Tabs |
| axe con `test-run` del Storybook MCP | 3 violaciones en 2 stories (`button-name`, `color-contrast`, `label-title-only`). La ejecución sale como «passed»: son avisos |

### a. Cambio en `spec.md`

No aplicado: mientras esté aplazada, CI sigue fuera de alcance.

- **«Fuera de alcance (v1)»:** quitar «Integración continua (CI)» y poner «Juicio en CI: ni LLM, ni severidad, ni informes generados. CI solo repite lo determinista».
- **«Criterios de aceptación»:** añadir «CI falla si aparece, desaparece o cambia una discrepancia determinista respecto a la línea base, y el mensaje dice cuál. Las conocidas no la rompen».
- **«Decisiones»:** añadir «CI (fase 5): GitHub Actions, sin secretos, sin Figma y sin LLM. Detalle en `plan.md`».
- **De paso:** «Escribir en Figma» sigue en «Fuera de alcance» aunque la fase 5 ya lo hizo. Cambiarlo por «Escribir en Figma fuera de los límites del principio 8».

La constitución no cambia. Todo lo que hace CI se puede ejecutar igual en local, con los mismos comandos (principio 2).

### b. Qué se comprueba

Todo es determinista (D). Son dos trabajos separados, para que un fallo de Storybook no tape uno del primero.

**Trabajo `static`: sin navegador ni `sds/`**

| Comprobación | Hoy | Falta |
| --- | --- | --- |
| Tipos | `npm run typecheck` | — |
| Formato de `intent/` | `loadIntent` solo mira el campo `format` | Esquema con `zod` (ya es dependencia): estructura, claves y valores del vocabulario v1, stories sin repetir |
| Formato de `links/` | `loadLinks` rechaza las claves no permitidas | Ejecutarlo sobre todos los archivos |
| Cruce `intent/` ↔ `links/` | No existe | Cada story y cada node-id de `links/` existe en la intención del mismo componente |
| Conteos de los informes | `npm run marks -- --ref HEAD` | Que los informes de `main` pasen (pregunta 4) |
| Un informe alterado falla | Se probó a mano | Prueba con `node --test`, sin dependencias nuevas |

Límite: `marks` detecta conteos que no cuadran, no un texto cambiado que los deje igual.

**Trabajo `storybook`: con navegador y `sds/`**

| Comprobación | Cómo |
| --- | --- |
| `compare` de los 4 componentes | Contra la línea base (d) |
| axe en las 7 stories | Contra la misma línea base (pregunta 5) |

Tiene que ser `storybook dev`, no un build estático: `states`, `heading.level` y `activation.configurable` salen del Storybook MCP, que solo responde en dev.

### c. De dónde saca CI el código de `sds/`

Las tres ramas son lineales sobre `05525f7`, que es público (`main` de `figma/sds`), y la licencia es MIT.

| Opción | Coste | A favor | En contra |
| --- | --- | --- | --- |
| **1. Fork público con las ramas (recomendada)** | Crear el fork y subir las ramas una vez | CI lo descarga por SHA y sin secretos. Este repo no crece | Otro repo público que mantener. Si se borra, CI se para |
| 2. Parches en este repo | 16 parches, 361 kB (casi todo `package-lock.json`) y rehacerlos con cada cambio | Nada más que publicar. Comprobado: aplicados sobre `05525f7` dan el mismo árbol que `seeded-bugs-2` | Ruido en el repo. Depende de que `figma/sds` conserve ese commit |
| 3. Ramas de `sds/` dentro de este repo | Un push | Un solo repo | Mezcla dos historias sin relación y confunde al clonar |
| 4. Copiar el código de `sds/` aquí | Un commit grande | Lo más simple para CI | Rompe «`sds/` fuera de git» y duplica código de Figma |
| 5. Subir un Storybook ya construido | Un archivo por versión | Arranca antes | Sin Storybook MCP: tres claves pasan a «sin datos». Descartada |

El repo y el SHA se guardan en `baseline/sds.json`. Cambiar de versión de SDS es un commit que se ve.

### d. Cuándo falla

**Línea base:** `baseline/<componente>.json`, versionada. Guarda cada resultado de `compare` (clave, nivel, story, tipo, estado, elemento, esperado y real) y cada violación de axe (story, regla y número de elementos). No guarda `evidence`, y sustituye los ids `react-aria…` por un texto fijo.

«En la línea base» significa **conocida**, no aceptable: la severidad y el motivo siguen en `report/`.

| Qué pasa | Resultado |
| --- | --- |
| Discrepancia conocida, igual | Verde |
| Discrepancia nueva | **Rojo**: «NUEVA», con clave, story, esperado y real |
| Discrepancia que desaparece | **Rojo**: «DESAPARECE» (pregunta 3) |
| Misma discrepancia con otro valor real | **Rojo**: «CAMBIA», con el antes y el después |
| Un resultado pasa a «sin datos» o deja de salir | **Rojo**: no cuenta como arreglado |
| Cambia el valor real de una J o de algo que cumple | Aviso en el resumen, sin romper |
| Storybook no responde o una captura da error | **Rojo distinto**: «no se ha podido medir» |

- **Códigos de salida:** 0 igual, 1 hay diferencias, 2 no se ha podido medir. Así un fallo del entorno no parece un hallazgo.
- **Cambio de nivel:** si una regla deja de fallar en todas las stories, `compare` la separa por instancias. El mensaje agrupa por clave para que se lea como un solo cambio.
- **Actualizar la línea base** es siempre a mano y en local, con `npm run baseline -- --update`, y se revisa en el diff del commit. CI nunca la escribe.
- **Al cambiar una discrepancia**, el mensaje recuerda que el informe puede estar anticuado y que se rehace con la skill.

### e. Qué queda fuera por ser juicio (J)

CI no lo hace y no lo da por revisado:

- Asignar severidad, agrupar por causa y atribuir a componente o instancia lo que sale con nivel provisional.
- Resolver los resultados `juicio`. Hoy son 2: qué botón de Dialog cierra sin ejecutar la acción, y si la descripción de Input field se oye (esto último, con lector de pantalla).
- Decidir entre botón y enlace (`keys.activate:rol`).
- Proponer candidatas sin intención, como R10, y decidir si algo es un falso positivo.
- Escribir o corregir `report/*.md`. CI solo comprueba que sus conteos cuadran.
- Decidir si una diferencia es buena o mala: CI la enseña y la decisión es de una persona.

### f. Flujo de GitHub Actions

- `.github/workflows/ci.yml`, en cada push y a mano (`workflow_dispatch`). Permisos: `contents: read`. Sin secretos.
- El repo es público, así que los runners estándar son gratis. Runner fijado en `ubuntu-24.04`, Node de `.nvmrc`, `npm ci` en los dos proyectos.
- Acciones: `actions/checkout@v7` y `actions/setup-node@v7`, las últimas a día de hoy. Ninguna de terceros.
- El resumen del trabajo enseña solo las diferencias, no el JSON.
- Sin comprobar todavía: que un runner dé los mismos resultados que este ordenador. Se ve en la subtarea 9.

### g. Hecho cuando

1. Los dos trabajos salen en verde en `main` con las discrepancias conocidas.
2. Cada prueba en rojo de las subtareas 5 y 10 falla en el paso previsto y con el mensaje previsto.
3. Ningún paso usa secretos, Figma ni un LLM.

### h. Preguntas abiertas

1. **¿De dónde saca CI el código de `sds/`?** Recomendada: **fork público**, fijado por SHA. Alternativa, sin otro repo: los parches.
2. **¿Contra qué rama compara?** Recomendada: **solo `seeded-bugs-2`**. Se apoya en las otras dos y tiene los dos bancos de fallos. Alternativa: las tres, con tres líneas base y el triple de ejecuciones; añade un control sin fallos sembrados.
3. **¿Una discrepancia que desaparece rompe CI?** Recomendada: **sí**. Con `sds/` fijado, nada se arregla solo: o cambió la intención o el núcleo dejó de detectar. Alternativa: solo un aviso.
4. **¿Qué informes quedan en `main`?** Recomendada: **traer los 4 de `phase4b-verify`**. Pasan `marks` y son de la misma rama que la línea base; los de la fase 4 quedan en el historial. Alternativa: añadir «Ninguno.» a los 3 que fallan, y dejar en `main` informes de `seeded-bugs`.
5. **¿Cómo se ejecuta axe?** Recomendada: **`axe-core` desde el núcleo**, tras los pasos `open` de `links/`. Da datos estructurados y ve Dialog abierto. Coste: una dependencia, y puede sacar violaciones que los informes no recogen. Alternativa: `test-run` del Storybook MCP, sin dependencia nueva, pero hay que interpretar un texto pensado para agentes y Dialog se prueba sin abrir.

### i. Subtareas

Cada push, incluidos los de prueba, se pide antes. Si solo se quiere algo pequeño, bastan de la 2 a la 5.

**Sin navegador**

1. Resolver las preguntas abiertas y aplicar el cambio de `spec.md` (plan.md, a). *Hecho cuando* `spec.md` ya no excluye CI y excluye el juicio en CI. *Se comprueba* leyendo el diff.
2. `npm run check`: valida `intent/` y `links/` y cruza los dos. *Hecho cuando* los 4 componentes pasan y cada error dice archivo y clave. *Se comprueba* con una clave mal escrita, un valor fuera del vocabulario y un node-id inexistente: los tres fallan.
3. `npm test` con `node --test`: las tres pruebas de la subtarea 2 y el informe alterado (un conteo cambiado, una fila borrada y una sección que falta). *Hecho cuando* pasan sin red ni Storybook. *Se comprueba* quitando a mano la comprobación de conteos: la prueba tiene que fallar.
4. Dejar en `main` informes que pasen `marks` (pregunta 4). *Hecho cuando* `npm run marks -- --ref HEAD` pasa. *Se comprueba* con ese comando: en `phase4b-verify` da 19 causas, 2 huecos, 1 candidata y 1 J pendiente.
5. `.github/workflows/ci.yml` con el trabajo `static`. Antes del primer push, revisar qué se publica: `main` lleva 16 commits sin subir y cualquier rama nueva los incluye. *Hecho cuando* sale en verde en GitHub. *Se comprueba* con dos ramas de prueba en rojo: una clave mal escrita en `intent/dialog.json` falla en `check`, y un conteo cambiado en `report/dialog.md` falla en `marks`; las dos nombran el archivo.

**Con Storybook**

6. `npm run baseline -- --check | --update`: guarda y compara los resultados de `compare`, con salida 0, 1 o 2. *Hecho cuando* dos pasadas seguidas dan 0. *Se comprueba* con pruebas sin navegador de cada fila de la tabla de plan.md, d, y con Storybook parado: sale 2, no 1.
7. axe en la misma línea base (pregunta 5). *Hecho cuando* `--check` incluye axe en las 7 stories. *Se comprueba* que siguen saliendo `button-name`, `color-contrast` y `label-title-only`, y se anota lo que aparezca nuevo con Dialog abierto.
8. Publicar el código de `sds/` (pregunta 1) y fijar repo y SHA en `baseline/sds.json`. *Hecho cuando* una copia limpia en ese SHA tiene el mismo árbol que la rama local. *Se comprueba* comparando `git rev-parse <commit>^{tree}` en las dos.
9. Trabajo `storybook` en CI: instala, arranca Storybook, espera a que responda y ejecuta `baseline --check`. *Hecho cuando* sale en verde en tres ejecuciones seguidas con la línea base hecha en local. *Se comprueba* en el resumen de cada una; si el runner da otro resultado, se investiga antes de tocar la línea base.
10. Prueba de que falla por el motivo correcto, en ramas de prueba. *Hecho cuando* las tres dan lo previsto y ninguna llega a `main`:
   - SHA de `seeded-bugs` con la línea base de `seeded-bugs-2`: rojo, salida 1, «DESAPARECE» en 4 (`focus.visible` en Button y en Dialog, `focus.initial` en `story-dialog-controlled`, `activation.default` en Tabs).
   - Al revés, SHA de `seeded-bugs-2` con la línea base de `seeded-bugs`: rojo, salida 1, «NUEVA» en esas mismas 4.
   - Sin arrancar Storybook: rojo, salida 2, «no se ha podido medir» y ninguna discrepancia.
11. Notas en `notes/phase5-ci.md`, `baseline/` y `.github/` en «Estructura» de `CLAUDE.md`, y marcar el criterio nuevo de `spec.md`. *Hecho cuando* se cumplen los tres puntos de plan.md, g.

## Fase 5: contraste de los tokens (aceptada el 2026-12-29)

Calcula el contraste de los tokens de color antes de que lleguen a un componente. Todo es determinista (D): sin LLM, sin navegador y sin llamar a Figma.

### a. De dónde salen los datos

`sds/scripts/tokens/tokens.json` son las variables de Figma ya exportadas, con sus alias y sus modos. De ahí, `app.mjs` genera `src/theme.css`:

```
Variables de Figma → tokens.json → app.mjs → theme.css → componentes
                     (aquí se mide)          (se comprueba que coincide)
```

El JSON se puede sacar con la API REST o con un plugin, y SDS trae los dos caminos. El plugin no gasta cuota.

**Medido el 2026-12-29 con un cálculo desechable, fuera del repo:**

| Qué | Resultado |
| --- | --- |
| Tokens de color semánticos | 136, con tres modos: `sds_light`, `sds_dark` y `brand_b_light` |
| Figma frente a `theme.css` | 0 diferencias en claro y en oscuro |
| `brand_b_light` | No llega a `theme.css`, y `background-brand-default` apunta a una primitiva «Brand B» que no está en el archivo |
| Parejas `on-X`, claro | 4 de 60 no llegan al mínimo |
| Parejas `on-X`, oscuro | 1 de 60 |
| Control de la fórmula | `#767676` sobre blanco da 4,54 y negro sobre blanco, 21 |

| Pareja que falla | Modo | Real | Mínimo |
| --- | --- | --- | --- |
| `text-danger-on-danger` / `background-danger-default` | Claro | 3,74 | 4,5 |
| `text-positive-on-positive` / `background-positive-default` | Claro | 2,77 | 4,5 |
| `text-positive-on-positive` / `background-positive-hover` | Claro | 3,53 | 4,5 |
| `icon-positive-on-positive` / `background-positive-default` | Claro | 2,77 | 3 |
| `text-brand-on-brand-secondary` / `background-brand-secondary-hover` | Oscuro | 4,22 | 4,5 |

Son fallos que SDS ya trae, no sembrados. La primera pareja la usa `ButtonDanger`, y las de `default` de danger y positive, también `Tag`.

### b. Qué parejas se comprueban

- **Parejas `on-X`: fallan o cumplen.** El nombre dice sobre qué fondo van: `text-danger-on-danger` sobre `background-danger-default` y su `hover`; igual con `secondary` y `tertiary`. Son 60: 30 de texto y 30 de icono.
- **Texto sobre superficies: solo informa.** De `text-default-tertiary` el nombre no dice sobre qué fondo va. Cruzarlo con todos daría 23 «fallos» de 54 en claro, muchos de combinaciones que quizá nadie usa. Sale como tabla: qué texto se puede poner sobre qué superficie (pregunta 1).
- **Fuera:** los tokens `disabled`, porque WCAG exime a los controles inactivos; los bordes, porque saber si hacen falta para identificar el control es juicio (J); y `utilities`.

**Mínimos:** 4,5 para texto (1.4.3) y 3 para iconos (1.4.11). El token no sabe el tamaño de la letra, así que no se aplica el 3 del texto grande: el informe lo avisa. La transparencia se mezcla con el fondo antes de calcular, y las cifras se recortan, nunca se redondean hacia arriba.

### c. Lo que esto no detecta

Un token correcto mal usado. S5 es justo eso: la descripción de un campo activo usa `text-disabled-default` (2,09). Los tokens por sí solos no lo ven, y axe en el navegador sí. Por eso son complementarios: aquí se ve el sistema entero, también lo que ninguna story pinta; axe ve el uso real.

### d. Salida

- `core/tokens.ts` y `npm run tokens`: resumen compacto en la terminal. Con `--write`, `report/tokens/contrast.md`.
- Va en una subcarpeta porque `marks` lee todos los `report/*.md` y este informe tiene otro formato.
- Cada fallo lleva pareja, modo, colores, alias de origen (`Red.100` sobre `Red.500`), valor real y mínimo.
- Un alias que no se resuelve es «sin datos», con su nombre. No se inventa un color.
- Sin severidad: es juicio.
- Sin dependencias nuevas: la fórmula de WCAG son unas pocas líneas y entenderla es parte de la tarea.

### e. Cambio en `spec.md`

Aplicado el 2026-12-29.

- **Historia 5:** quitar «(Más adelante)».
- **«Criterios de aceptación»:** añadir «El contraste de las parejas `on-X` se calcula desde las variables de Figma, en cada modo, y al menos un fallo coincide con lo que mide axe en el navegador».

### f. Hecho cuando

1. `npm run tokens` da las 5 parejas de la tabla y ninguna más en claro y oscuro.
2. Figma y `theme.css` coinciden, y si se cambia un color en una copia, lo dice.
3. axe mide lo mismo en una story que use una pareja que falla.

### g. Preguntas abiertas

**Decididas el 2026-12-29: las tres con la opción recomendada.**

1. **¿Texto sobre superficies: informa o falla?** Recomendada: **solo informa**, porque no hay intención que diga qué combinaciones valen. Alternativa: decidir a mano la lista de combinaciones permitidas y entonces sí fallen.
2. **¿Se mide `brand_b_light`?** Recomendada: **sí, aparte**, marcado como «no llega al CSS» y sin sumarlo a los fallos.
3. **¿Se incluye el paso por Figma (subtarea 6)?** Recomendada: **sí**. No hace falta para el resultado, pero enseña el camino completo de la variable al CSS (principio 1). Va al final para no bloquear el resto, y no usa el MCP ni la API.

## Fase 6: publicar (propuesta el 2026-12-29, aceptada el 2026-12-30)

El README y el caso en el que se apoya. Salvo donde se da otra fecha, describe el repo el 2026-12-29, antes de aplicar nada: «hoy» y «README actual» son de ese día. Lo que ya está aplicado se marca en las subtareas de `tasks.md`.

### a. El caso, comprobado

**Se sostiene en parte: en una story de tres, y sin los encabezados.** El enfoque de partida era «un diálogo que las reglas automáticas dan por bueno y aun así no cumple la intención: nombre, foco y encabezados».

Medido el 2026-12-29 con scripts desechables, fuera del repo y en copias temporales: SDS sin fallos sembrados (rama `a11y-intent-diff`, `fd56707`; su `src/ui` es idéntico al `main` público, `05525f7`), axe-core 4.14.1 y los pasos `open` de `links/dialog.yaml`.

| Story | axe, cerrado | axe, abierto | `compare` |
| --- | --- | --- | --- |
| `story-dialog` | 0 | **0** | 6 fallan |
| `story-dialog-controlled` | 0 | 1: `aria-dialog-name` (serious) | 3 fallan |
| `story-dialog-body-bleed` | 0 | 1: `aria-dialog-name` (serious) | 3 fallan |

- **axe sí ve el diálogo sin nombre** en cuanto alguien lo abre. Ya estaba en la fase 1, pero deja fuera del enfoque a dos de las tres stories.
- **Los encabezados no entran.** En SDS el nivel es el anotado (h3); solo falla en la rama sembrada (S4). Lo que no coincide es el texto, con la misma causa que el nombre.
- **El 0 de `story-dialog` aguanta.** Sale igual con el `test-run` oficial y una `play` que abre el diálogo, con el SDS público y su Storybook 8.6, y con las 105 reglas de axe activadas (solo pide revisar tres elementos ocultos de Storybook).
- **Con solo las reglas WCAG A y AA, axe da 0 en las tres:** `aria-dialog-name` es de buenas prácticas.

**De quién es cada discrepancia.** Son tres orígenes y el README no puede mezclarlos:

| Discrepancia | `compare` | ¿La ve axe, abierto? | Origen |
| --- | --- | --- | --- |
| El título no da nombre al diálogo: controlled y body-bleed quedan sin nombre | Falla: `name.from` | **Sí**: `aria-dialog-name` | SDS |
| La misma causa en `story-dialog`: el nombre sale del botón que lo abre | Falla: `name.from` | No: hay un nombre y la regla pasa | SDS |
| Un clic fuera no lo cierra (las 3) | Falla: `dismiss:outside-click` | No | SDS |
| Se llama «Open Dialog»; esperado, «Refund» (`story-dialog`) | Falla: `name` y `headings[0].text` | No | Nuestra anotación |
| El foco pasa primero por Cerrar; esperado, el último (`story-dialog`) | Falla: `focusOrder` | No | Nuestra anotación |
| La descripción no está enlazada (las 3) | Falla: `description.linked` | No | Nuestra anotación |
| Escape no cierra (S3) | Falla: `dismiss:Escape` | No | Sembrado |
| Título h2 en lugar de h3 (S4) | Falla: `headings[0].level` | No | Sembrado |
| Los botones no muestran el foco (2-1) | Falla: `focus.visible` | No | Sembrado |
| El foco inicial cae en «Amount» (2-3) | Falla: `focus.initial` | No | Sembrado |
| «Cancel» no cierra (2-4) | Juicio: `dismiss.visibleButton:acción` | No | Sembrado |

Las sembradas se midieron aparte, en una copia de `seeded-bugs-2`. Ahí axe da lo mismo que sin sembrar.

**Por qué las tres primeras son de SDS** (`src/ui/primitives/Dialog/Dialog.tsx`, público, en `05525f7`):

- **Nombre, línea 83:** `DialogTitle` pasa `slot="title"`, que es como React Aria enlaza el título, pero a un `Text` y no a un `Heading`. El `<h3>` sale sin `id` y nada lo enlaza. React Aria lo avisa en la consola en las dos stories sin nombre; en `story-dialog` usa como respaldo el nombre del botón.
- **Clic fuera, línea 111:** `DialogModal` saca `isDismissable` de las props y no lo pasa, aunque el propio SDS lo pide (línea 73 y las otras dos stories). Además, `.dialog-container` ocupa toda la ventana.

**Controles**, para saber que ese 0 no es un fallo de la medición:

- Si el botón se renombra a «Menu» antes de abrir, el diálogo pasa a llamarse «Menu», su título sigue diciendo «Open Dialog» y axe sigue en 0.
- Si se quita `aria-labelledby`, axe da `aria-dialog-name`: la regla sí evalúa ese diálogo.

**Enfoque propuesto: «axe comprueba que el diálogo tenga nombre. La intención dice cuál».** Es el mismo caso, `story-dialog`, con nombre, orden de foco y cierre. La tabla del README incluye también la fila que axe sí ve.

**Segundo ejemplo, en una línea:** el panel de Tabs recibe el foco y no lo muestra (real #12). Es de SDS, no depende de ninguna anotación, y axe no lo ve ni con el foco en el panel y todas las reglas activadas (medido el 2026-12-29).

**Cuidado con la palabra «reales».** `notes/seeded-bugs.md` llama así a 12 entradas de dos orígenes: 5 son de SDS (R1, R2, R7, R11 y R12) y 7 son diferencias con nuestra anotación (R3 a R6 y R8 a R10). El README no puede decir «12 fallos de SDS».

### b. Cambio en `spec.md`

Aplicado el 2026-12-30.

- **Historia 7:** «Como persona de front-end que no conoce el proyecto, quiero entender en dos minutos qué aporta frente a axe y comprobarlo en mi ordenador».
- **«Criterios de aceptación»:** añadir dos.
  - «Cada dato del README se comprueba con un archivo del repo o un comando, y cada fallo dice de quién es: de SDS, sembrado por nosotros o frente a nuestra anotación».
  - «Las instrucciones del README funcionan desde una copia limpia, con el SDS público y sin ramas locales».
- **De paso:** marcar el criterio de la fase 4b, que estaba cumplido y sin marcar, y cambiar «Escribir en Figma» de «Fuera de alcance» por «Escribir en Figma fuera de los límites del principio 8». El «Qué no hace» del README sale de esa lista.

### c. Qué puede ejecutar alguien de fuera

**Las instrucciones del README actual no funcionan fuera.** El paso 4 falla en `addon-vitest` y en `addon-mcp` con `ERESOLVE`: piden Storybook 11 y el SDS público trae 8.6. Nuestro salto a la 11, con los addons, son 7 commits que solo existen en local. Para el ejemplo no hacen falta.

Esta receta sí funciona. Probada entera el 2026-12-29 desde un clon limpio del `main` local (`d4beca7`), con la carpeta de navegadores vacía, en Linux y con Node 26. Dos salvedades: en GitHub aún faltan los 18 commits, y en este ordenador Storybook necesita además `NODE_OPTIONS=--report-exclude-network` (`notes/phase0-environment.md`). Sin datos en macOS y Windows.

*Cambiada el 2026-12-30 (subtarea 7):* se añade la línea `npm install --no-save`, porque SDS fija Storybook 8.6.18 y Vite 6.4.1, que tienen fallos de seguridad conocidos. Repetida entera, da las mismas cifras. Detalle en `notes/phase6-dialog-case.md`, «Por qué el README cambia Storybook y Vite».

```bash
git clone https://github.com/ivanalbizu/a11y-intent-diff.git && cd a11y-intent-diff
npm ci
npx playwright install --only-shell chromium
git clone https://github.com/figma/sds.git sds
git -C sds checkout 05525f7
cd sds && npm ci
npm install --no-save storybook@8.6.20 vite@6.4.6   # corrige fallos de seguridad
npm run storybook                          # se queda en marcha
npm run compare -- dialog                  # en otra terminal, en la raíz
```

| Qué | Necesita | Resultado fuera |
| --- | --- | --- |
| `npm test`, `npm run typecheck`, `npm run intent -- dialog` | Solo este repo | Funciona |
| `npm run tokens` | El clon de SDS | Las 5 parejas de la fase 5 |
| `npm run compare -- dialog`, `npm run reality -- <story>` | Y su Storybook 8.6 en marcha | **Los mismos 6 fallos** que en nuestra rama; `heading.level` queda en «sin datos» |
| `compare` de `tabs` y de `input-field` | Lo mismo | Los mismos fallos que en nuestra rama: 4 y 1 |
| Servidor MCP `a11y-intent-diff` | Lo mismo | Responde con sus 3 herramientas |
| `compare` de `button` | Lo mismo | 7 de 12 en «sin datos»: `story-button-icon-only` la añadimos nosotros (se espera 20 s a que cargue) y `states` sale del Storybook MCP |
| Skill `/a11y-report` | Storybook 11 con sus addons de MCP y Vitest | No: el SDS público no responde en `/mcp` |
| Los fallos sembrados | Nuestras ramas | No. Como parches son 10 KB: 8 de los 9 aplican sobre el SDS público, y en Dialog, Tabs e Input field `compare` da los mismos fallos que en `seeded-bugs-2`. El de Button Icon Only choca con los imports de Storybook 11 |
| `npm run marks -- --ref phase4b-verify` | Una rama local | No |

*Añadida el 2026-12-31:* **un camino más corto, sin clonar ni instalar SDS.** Los comandos miden el Storybook que diga `STORYBOOK_URL`, y SDS publica el suyo, del mismo día que `05525f7`. Desde un clon limpio salen las mismas cifras (`notes/phase6-dialog-case.md`, «Probarlo sin instalar SDS»).

```bash
git clone https://github.com/ivanalbizu/a11y-intent-diff.git && cd a11y-intent-diff
npm ci
npx playwright install --only-shell chromium
export STORYBOOK_URL=https://figma.github.io/sds/storybook
npm run compare -- dialog
```

- **La receta larga se queda,** porque fija la versión de SDS. En la corta, las cifras pueden cambiar si SDS actualiza su Storybook.
- **`export` sigue puesto en esa terminal.** Aunque ya haya un Storybook local en marcha, `compare` mediría el público, y con las mismas cifras no se notaría. Por eso, en la larga, `unset STORYBOOK_URL` va justo antes de `compare`. *Desde el 2026-12-31*, la primera línea de `compare` y de `axe` dice qué Storybook han medido.
- **`export` y `unset` son de bash y zsh.** En macOS y Windows, sin datos.

**Fuera de esta fase:** que `compare` diga «esta story no existe» en lugar de esperar 20 s. El README recomienda `dialog`, `tabs` e `input-field`.

### d. Estructura del README

Lector: alguien de front-end que no conoce el proyecto y le dedica dos minutos. Tope: 450 palabras, sin contar tablas ni código.

| Sección | Qué dice | Se comprueba con |
| --- | --- | --- |
| Título y una frase | Compara la accesibilidad que pide el diseño con la que el componente expone en un navegador real. Resumen de 3 líneas en inglés (pregunta 3) | — |
| El problema | axe comprueba reglas generales: que el diálogo tenga nombre. No sabe cuál se pidió. *Añadida el 2026-12-31:* una frase con lo que distingue a este proyecto: compara también de dónde sale el nombre, el orden de foco anotado y el clic fuera, y la intención puede cambiar en cada story. Enlaza `notes/references.md`. Dice lo que hace este, no que nadie más lo haga | `npm run axe`, `npm run compare`, `intent/dialog.json` |
| Un ejemplo real | Captura del diálogo de SDS y las 6 primeras filas de la tabla de a, con su origen. Una frase: la intención la anotamos nosotros, no Figma. Una línea con el panel de Tabs | `npm run compare`, `npm run axe`, nota del caso |
| Cómo funciona | Cuatro líneas: intención (de Figma a un JSON), realidad (navegador), comparación (código) e informe (Claude). Qué decide el código y qué es juicio | `core/`, `.claude/skills/a11y-report/` |
| Pruébalo | Las dos recetas de c, qué debe salir y qué necesita además la skill. *Cambiada el 2026-12-31:* la corta va primero, porque da el resultado antes; la larga, después, para fijar la versión de SDS | Las propias recetas |
| Qué no hace | No sustituye a axe ni a un lector de pantalla. Sin intención anotada no compara nada, y hoy la tienen 4 componentes. Solo Chromium y React; ni páginas enteras ni CI. Y cuánto detecta: a ciegas, 3 de 4 fallos sembrados | `spec.md`, `notes/phase4b-generalization.md` |
| Más | Enlaces a `specs/`, `notes/` y `report/`, y la licencia | — |

**Qué se conserva y qué sobra del actual:**

| Hoy | Propuesta |
| --- | --- |
| Primera línea | Se reescribe para quien no conoce MCP |
| «Arranque» y «Primer prompt» | Fuera: son la fase 0, ya cerrada, y fallan en el paso 4 |
| «Figma (opcional)» | Fuera: es una nota de uso propio y para probar el proyecto no hace falta Figma |
| «Estructura» | Fuera: le faltan carpetas. La completa está en `CLAUDE.md` |
| «Núcleo» | Se queda `compare`; `intent` y `reality`, en una línea; `typecheck`, fuera |
| Frase del servidor MCP | Se queda |

*Añadida el 2026-12-31:* **lo que sale del README para hacer sitio** a la frase nueva y al camino corto. El tope sigue en 450 palabras:

- Que el botón que abre el diálogo «también se llama «Open Dialog»»: ya lo dice la fila 2 de la tabla.
- Que «el cuarto ya lo encuentra» y que con `npm audit fix --force` Storybook no arranca: siguen en la nota del caso.
- «Valen también `tabs` e `input-field`»: se junta con la lista de componentes de «Qué no hace».

**No entra en el README, porque no se puede comprobar desde el repo:** el «hasta un 57 %» de `spec.md`, que viene de una fuente externa. Tampoco el plugin de tokens de SDS: solo se ha visto en un Figma simulado.

### e. Informes que se enseñan

Ninguno de los dos juegos sirve tal cual. Los dos miden SDS con fallos sembrados y sus tablas no dicen cuáles lo son:

| | `main` (fase 4) | `phase4b-verify` |
| --- | --- | --- |
| Rama de `sds/` | `seeded-bugs` | `seeded-bugs-2` |
| Causas | 13 | 19 |
| De ellas, sembradas | 5 | 10 |
| `npm run marks` | Falla en 3 de los 4 informes | Pasa |

Quien abra `report/dialog.md` leerá que en SDS Escape no cierra el diálogo. No es verdad: lo rompimos nosotros.

**Propuesta:** en `report/*.md`, informes nuevos sobre SDS sin sembrar. Los 4 de `phase4b-verify`, en `report/seeded-bugs-2/`, con un `README.md` que avise de que llevan fallos nuestros. Los de la fase 4 quedan en el historial. `report/tokens/` no cambia.

**Previsión**, a partir de `compare` sin sembrar: 9 causas (Dialog 5, Tabs 3 e Input field 1), 2 huecos, 1 candidata y 1 J pendiente. De las 9, 4 son de SDS (nombre del diálogo, clic fuera, foco del panel y la errata «Nuetral») y 5, frente a nuestra anotación.

### f. Avisos a SDS

**Tres issues en `figma/sds`, uno por fallo** (decidido el 2026-12-30): el título que no da nombre al diálogo ([#66](https://github.com/figma/sds/issues/66)), el clic fuera que no lo cierra ([#67](https://github.com/figma/sds/issues/67)) y el panel de Tabs que no muestra el foco ([#68](https://github.com/figma/sds/issues/68)), abiertos el mismo día. Los tres fallos se ven en [su Storybook público](https://figma.github.io/sds/storybook), y ningún issue ni pull request hablaba de ellos.

No se avisa de lo que es frente a nuestra anotación, ni del plugin de tokens, que solo ha fallado en un Figma simulado. Tampoco se puede decir que `story-dialog` incumpla WCAG, porque tiene nombre.

### g. Hecho cuando

1. Seguir el README al pie de la letra, en una copia limpia, da las cifras que dice el README.
2. Cada dato tiene su comando o su archivo en la nota del caso, y cada fallo, su origen.
3. Quien no conoce el proyecto contesta, solo con el README, a las cinco preguntas: qué problema resuelve, un ejemplo, cómo funciona, cómo se prueba y qué no hace.
4. Lo que se sube se ha revisado antes, y cada push se ha pedido.

### h. Preguntas abiertas

**Decididas el 2026-12-30: las siete con la opción recomendada.**

1. **¿Se acepta el enfoque afinado?** Recomendada: **sí**, «axe comprueba que haya nombre; la intención dice cuál», con nombre, orden de foco y cierre. Alternativa: centrarlo en el foco del panel de Tabs. Es de SDS y no depende de nuestra anotación, pero no enseña para qué sirve la intención.
2. **¿Cómo se comprueba lo que dice axe?** Recomendada: **un comando nuevo, `npm run axe -- <componente>`**, con `axe-core` como dependencia. Sin él, nadie de fuera puede comprobar la columna de axe: el SDS público no trae el addon y las stories empiezan cerradas. Alternativa: solo la nota con el resultado, sin código nuevo, y hay que creérselo.
3. **¿En qué idioma va el README?** Recomendada: **español, con un resumen de 3 líneas en inglés al principio**. Las specs, las notas, los informes y la salida de `compare` están en español: un README en inglés llevaría a archivos que su lector no entiende. Alternativas: solo inglés, que llega a más gente pero con ese salto; o los dos, que hay que mantener a la par.
4. **¿Capturas o vídeo?** Recomendada: **una captura**, la del diálogo abierto, con texto alternativo. La salida de los comandos va como texto: se copia y se puede leer con un lector. Sin vídeo, porque un nombre accesible no se ve, y habría que subtitularlo y rehacerlo con cada cambio. Alternativa: un vídeo corto con lector de pantalla.
5. **¿Qué se hace con `sds/` para quien quiera probarlo?** Recomendada: **el SDS público, fijado en `05525f7`**, sin publicar nada más. Da el ejemplo entero. Alternativas: añadir los fallos sembrados como parches (10 KB), para repetir también el banco; o un fork público con las 3 ramas, que serviría además para la skill y para la CI aplazada, pero es otro repo que mantener.
6. **¿Qué informes quedan en `report/`?** Recomendada: **nuevos, sin fallos sembrados**, y los de `phase4b-verify` en una subcarpeta. Alternativa: traer los de `phase4b-verify` a `report/` con un aviso arriba. No hay que ejecutar nada, pero el ejemplo del README no coincidiría con su informe.
7. **¿Qué licencia lleva el repo?** Recomendada: **MIT**, como SDS. Hoy no tiene ninguna, y sin licencia nadie puede reutilizar el código aunque se vea.

## Referencias de diseño

- Figma Console MCP: conecta con un plugin en desarrollo (Desktop Bridge) por WebSocket en localhost. `codeSpec.accessibility` describe el código, no la intención: `role`, `ariaLabel`, `ariaRequired`, `keyboardInteractions`, `contrastRatio`, `focusVisible`, `semanticElement`, `supportsDisabled`, `supportsError` y `renderedSize`. Detalle en `notes/phase3-research.md`.
- eBay Include: guarda todo en nombres de capa. Los encabezados apuntan a su nodo de texto por id; las paradas de foco no apuntan a nada (solo número y posición).
