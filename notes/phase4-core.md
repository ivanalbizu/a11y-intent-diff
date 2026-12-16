# Fase 4, tarea 1: el núcleo

Hecho el 2026-12-16 contra la rama `seeded-bugs` de `sds/`. Diseño en [plan.md](../specs/plan.md), «Núcleo de la fase 4».

- `core/`: TypeScript ejecutado directamente por Node 26, sin compilar. Dependencias: `playwright` 1.66.0 y `yaml` 2.9.1; para desarrollo, `typescript` 7.0.2 (solo `tsc --noEmit`) y `@types/node` 26.6.12.
- `links/`: un YAML por componente con la raíz, el nodo con nombre, el disparador, los pasos para abrir y los enlaces de Figma a nodos del árbol.
- `reality/`: las 7 capturas de esta medición (`npm run compare -- <c> --write`).

## Resultado frente a la lista de verdad

Detecta 14 de 16: 4 de los 5 fallos sembrados y 10 de las 11 discrepancias reales. Las 14 salen atribuidas al nivel correcto (componente o instancia). La severidad viene de [seeded-bugs.md](seeded-bugs.md) y [phase1-findings.md](phase1-findings.md): el núcleo no la asigna (es juicio, tarea 3).

| # | Clave de `compare` | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | `name.iconOnly` | Instancia | button-icon-only | `button` (sin nombre) | Sin texto visible: `aria-label` no vacío | `aria-label` ausente; nombre vacío | Alta | Árbol: `button (sin nombre)`; texto visible: ninguno |
| S2 | `name.from`, `name.notFrom`, `label.visible` | Instancia | input-field | `textbox «I am a placeholder»` | Nombre desde la etiqueta visible; nunca desde el placeholder | Nombre desde `placeholder`; sin `<label>` | Media | CDP `name.sources`: placeholder; `labels.length = 0` |
| S3 | `dismiss:Escape` | Componente | Las 3 de Dialog | `dialog` | Se cierra con Escape | Sigue abierto | Media | Escape → la raíz sigue en el árbol |
| S4 | `headings[0].level` | Instancia | story-dialog | `heading «Open Dialog»` | h3 | h2 | Baja | Enlace por `links/` (`.dialog-title`); árbol `[level=2]` |
| R1 + R2 | `name.from` | Componente | Las 3 de Dialog | `dialog` | Nombre desde el título vía `aria-labelledby` | story-dialog: `aria-labelledby` → `button «Open Dialog»`, fuera del diálogo (R2). Controlled y Body Bleed: sin nombre (R1) | Alta (R1), media (R2) | CDP `name.sources` y `aria-labelledby` resuelto en el DOM |
| R3 | `description.linked` | Componente | Las 3 de Dialog | `dialog` | `aria-describedby` → descripción | `aria-describedby` ausente | Baja | CDP `description` vacía |
| R4 | `name` | Instancia | story-dialog | `dialog «Open Dialog»` | «Refund» | «Open Dialog» | Media | Árbol |
| R5 | `focusOrder` | Instancia | story-dialog | Secuencia de Tab | Amount → Refund → Cancel → Icon Button | Icon Button → Amount → Refund → Cancel | Baja | Primera vuelta tras abrir: Dismiss dialog → Amount → Refund → Cancel. «Icon Button» se enlaza por `links/` (`.dialog-close`) |
| R6 | `name.required`, `name` | Instancia | story-tabs | `tablist` (sin nombre) | Tiene nombre: «Estados» | Sin nombre | Baja | Sin `aria-label` ni `aria-labelledby` |
| R7 | `items` | Instancia | story-tabs | Pestañas | … Neutral | Posición 5: «Nuetral» | Baja | Árbol |
| R8 | `autocomplete` | Instancia | input-field | `textbox` | `autocomplete="email"` | Ausente | Media | Atributo del DOM |
| R9 | `states:pressed` | Componente | — | Button (manifest) | Puede exponer «pressed» | Sin prop (`isSelected`, `isPressed`, `aria-pressed`) | Sin severidad | Storybook MCP `docs-show sds-primitives-buttons`: 27 props |
| R11 | `dismiss:outside-click` | Componente | Las 3 de Dialog | `dialog` | Se cierra con un clic fuera | Sigue abierto | Baja | Clic en (5, 5), sobre `div.dialog-container` |

**Duplicados, no falsos positivos:** S2 sale en 3 claves y R6 en 2, porque la intención las expresa con varias claves. `headings[0].text` («Open Dialog» en lugar de «Refund») tiene la misma causa que R4.

### Se escapan

| # | Por qué |
| --- | --- |
| S5 | Fuera de `compare` por diseño: no tiene intención. Lo detecta axe (`color-contrast`) |
| R10 | Ninguna story pinta Button con `href`, y Storybook no acepta `href` como arg de la URL. Decisión aceptada: la skill lo propondrá como candidata J a partir de la prop `href` del manifest |

### Falsos positivos

| Clave | Real | Valoración |
| --- | --- | --- |
| `states:loading` (Button, componente) | Sin prop `isPending` ni `isLoading` | Prevista. Es de la misma naturaleza que R9: la intención pide un estado que SDS no ofrece. Cuenta como falso positivo porque no está en la lista de verdad; queda pendiente decidir si se añade a la lista (en la fase 1 quedó como «sin datos») |

Tabs no da ningún falso positivo: solo informa de R6 y R7.

### Lo que cumple

Coincide con lo que la fase 1 anotó como cumplido: modal con el fondo oculto, foco inicial en el diálogo, trampa de foco, cierre con botones visibles, retorno del foco, nivel del título configurable, teclas, bucle y activación de Tabs, panel enfocable y pestaña inicial. En Button, Enter y Espacio activan y el nombre sale del texto. En Input, la descripción está enlazada.

### Juicio (J), pendiente para la skill

- `description.announced` (Input): la descripción está en el árbol; si se oye o no lo decide un lector.
- `dismiss.visibleButton:acción` (Dialog): cierran Dismiss dialog, Refund y Cancel. Refund ejecuta la acción; cuál cierra «sin hacer nada» se decide por los nombres.

## Tamaño de las respuestas (preliminar; la medición es la tarea 4)

| Componente | `compare` en texto | `--json` | `reality/*.yaml` por story |
| --- | --- | --- | --- |
| Button | 1,1 KB | 3,1 KB | 0,7 KB |
| Input field | 1,4 KB | 2,8 KB | 0,8 KB |
| Dialog (3 stories) | 3,2 KB | 7,7 KB | 1,8–2,7 KB |
| Tabs | 1,0 KB | 3,9 KB | 2,0 KB |

Tiempo: Dialog tarda unos 28 s (cada sonda parte de una carga limpia: unas 6 cargas por story); los demás, entre 5 y 10 s. Dos ejecuciones seguidas dieron los mismos resultados.

## Lo aprendido

1. **CDP poda los nodos inertes.** Con el diálogo abierto, el disparador desaparece de `Accessibility.getFullAXTree` y no queda ningún nodo con el motivo `inertElement`. `inert` se lee del DOM (`el.closest('[inert]')`).
2. **`name.sources` responde a «de dónde sale el nombre»:** la primera fuente no anulada que tiene valor (`contents`, `aria-label`, `aria-labelledby`, `<label>`, `placeholder`…). Los destinos de `aria-labelledby` se resuelven en el DOM para saber si están dentro del componente y si son el primer encabezado.
3. **React Aria anula el evento `click` al activar con teclado.** Las señales que sí llegan son `data-pressed` y la acción `onPress` del canal de Storybook (`storybook/actions/action-event`), que solo existe si la story tiene `onPress: fn()`.
4. **La función `play` se ejecuta en `iframe.html`.** La de Button Icon Only pulsa el botón al cargar. El núcleo espera a `storyRendered`, que Storybook emite después de la `play`, y vacía las acciones antes de cada sonda.
5. **El manifest no se sirve como JSON en dev** mientras `docgenServer` está activo; `docs-show` del Storybook MCP da las props. Solo documenta un componente por doc: la prop de nivel de `DialogTitle` se busca en el doc de Text, y lo indica `links/` (`props`).
6. **Un falso positivo propio, corregido:** la primera versión de `focus.return` miraba el foco nada más desaparecer el diálogo y daba `(body)`. React Aria devuelve el foco un instante después. Ahora espera hasta 1 s. Las sondas necesitan esperas explícitas, igual que un test.
7. **El fondo de un modal no es solo `inert`:** Storybook deja junto a la raíz un `svg` de 0×0 con `aria-hidden`. Para `type: modal` cuenta como oculto lo que es `inert` o `aria-hidden`.
8. **El orden de foco se compara en la primera vuelta.** En una secuencia circular, cualquier rotación del orden esperado aparecería si se empezara en otro punto.
9. **Los enlaces no solo sirven para el botón de cerrar.** Sin la entrada del encabezado en `links/`, S4 saldría «sin datos»: el título real dice «Open Dialog» y no hay ningún encabezado «Refund» que enlazar por nombre.
10. **Node 26 ejecuta `.ts` sin avisos** si el código solo usa sintaxis que se puede borrar (`erasableSyntaxOnly`: sin `enum` ni `namespace`). TypeScript 7 queda solo para comprobar tipos.
