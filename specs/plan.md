# Plan técnico

Tres fuentes alimentan una comparación: la intención (Figma), el componente (Storybook) y la realidad renderizada (árbol de accesibilidad). El código compara lo que tiene intención; Claude aporta el juicio y redacta el informe.

```
Figma + anotaciones ──► intent/<componente>.json  (plugin propio, sin cuota) ─┐
Storybook (SDS)     ──► stories + tests axe       (Storybook MCP)            ├─► compare ──────► Claude (skill) ──► report/<componente>.md
Navegador real      ──► reality/<story>.yaml      (get_reality, Playwright)  ─┘   (determinista)   (juicio)          (severidad + evidencia)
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
- figma-linux (Flathub, no oficial) para cargar el plugin en desarrollo. Windows como respaldo.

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

| Elemento | Esperado | Real | Severidad | Tipo | Evidencia |
| --- | --- | --- | --- | --- | --- |

- **Severidad:** crítica, mayor, menor.
- **Tipo:** determinista (regla) o juicio (LLM).

## Forma del MCP propio (fase 4)

Decidida al cerrar la fase 1 (ver `spec.md`, «Decisiones»). Tres capas:

1. **Núcleo** (scripts TypeScript, sin MCP): se puede usar desde la terminal y, más adelante, en CI.
2. **Servidor MCP fino** sobre el núcleo, con salida compacta:
   - `get_intent(component, story?)`: las reglas del componente y, si se pide, los valores de esa instancia.
   - `get_reality(story, steps?)`: el árbol recortado después de ejecutar pasos (abrir el diálogo, pulsar teclas). Sin pasos, axe y el árbol solo ven el estado inicial, y ahí se escapó el diálogo sin nombre de la fase 1.
   - `compare(component, story)`: discrepancias deterministas (elemento, esperado, real, regla), más lo que cumple y lo que no tiene datos.
3. **Skill de juicio:** propone candidatas donde no hay intención, asigna severidad, revisa lo que necesita criterio (¿el nombre se entiende en su contexto?) y redacta el informe.

Cambiar el MCP por una skill que llame a los scripts, o al revés, solo toca la capa 2.

## Referencias de diseño

- Figma Console MCP: conecta con un plugin en desarrollo (Desktop Bridge) por WebSocket en localhost. `codeSpec.accessibility` describe el código, no la intención: `role`, `ariaLabel`, `ariaRequired`, `keyboardInteractions`, `contrastRatio`, `focusVisible`, `semanticElement`, `supportsDisabled`, `supportsError` y `renderedSize`. Detalle en `notes/phase3-research.md`.
- eBay Include: guarda todo en nombres de capa. Los encabezados apuntan a su nodo de texto por id; las paradas de foco no apuntan a nada (solo número y posición).
