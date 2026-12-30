# Dialog: intención frente a realidad

**Con fallos sembrados por nosotros: no mide SDS tal como lo publica Figma.** Cuáles son, en [README.md](README.md).

- **Generado:** 2026-12-18 con la skill `a11y-report` · `sds/` en la rama `seeded-bugs-2`
- **Stories:** story-dialog, story-dialog-controlled, story-dialog-body-bleed
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-dialog` (describe Dialog)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

10 discrepancias por causa: 2 Alta · 4 Media · 4 Baja. Además: 0 huecos sin severidad · 0 candidatas · 0 J pendientes. Agrupan 11 resultados de `compare` (fallan o J) y 0 violaciones de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | componente | story-dialog | `dialog «Open Dialog»` | nombre desde el título (primer encabezado del componente) vía `aria-labelledby` | `aria-labelledby` → `button «Open Dialog»`, el disparador, fuera del componente | Media · M1: el nombre sale del disparador | `compare`: CDP name.sources: aria-labelledby. `get_reality`: nameTargets `button`, `inRoot: false`, `firstHeadingInRoot: false` | `name.from` (D) |
| 1b | componente | story-dialog-controlled, story-dialog-body-bleed | `dialog` (sin nombre) | nombre desde el título vía `aria-labelledby` | sin nombre | Alta · A1 | `compare`: CDP name.sources: none; `aria-labelledby` ausente. Las dos stories tienen `<DialogTitle>` dentro de `<Dialog>` (`docs-show`) | `name.from` (D) |
| 2 | componente (D, provisional) → instancia (J) | story-dialog-body-bleed | `button «Cancel»` | cierra sin ejecutar la acción: al menos un botón visible de cancelar o cerrar cierra | solo cierra `button «Refund»` | Alta · A2: Escape tampoco cierra (ver #3), no queda salida de teclado que no ejecute la acción | `compare` (J con un real por story): visibles y cierran, en body-bleed: `button «Refund»`. `docs-show`: en esa story `<Button variant="subtle">Cancel</Button>` no tiene `onPress`. Nivel J instancia: en story-dialog cierran «Dismiss dialog» y «Cancel», y en story-dialog-controlled cierra «Cancel»; solo falla en body-bleed | `dismiss.visibleButton:acción` (J) |
| 3 | componente | todas (3) | `dialog «Open Dialog»` / `dialog` (sin nombre) | se cierra con Escape | sigue abierto | Media · M2: `dismiss:buttons` cumple | `compare` y `get_reality` [story-dialog]: Escape → la raíz sigue en el árbol | `dismiss:Escape` (D) |
| 4 | componente | todas (3) | `button «Dismiss dialog»`, `button «Refund»`, `button «Cancel»` | el foco se ve al llegar con Tab (WCAG 2.4.7) | sin cambio visible en todos los botones de las tres stories | Media · M3 | `compare`: Tab por 4 de 4, 3 de 3 y 2 de 3 paradas; captura (±8 px) idéntica y estilos de foco iguales. Sin datos de `textbox «Amount»` en story-dialog-controlled: ya tenía el foco al abrir | `focus.visible` (D) |
| 5 | instancia | story-dialog | `dialog «Open Dialog»`, `heading «Open Dialog»` | «Refund» | «Open Dialog» | Media · M1: el nombre y el título no describen el propósito | `compare`: árbol `dialog «Open Dialog»`, `heading «Open Dialog»` [level=2]. `docs-show`: la story escribe `<DialogTitle elementType="h2">Open Dialog</DialogTitle>` | `name` (D), `headings[0].text` (D) |
| 6 | instancia | story-dialog-controlled | `dialog` (sin nombre) | al abrir, foco en la raíz | foco en `textbox «Amount»` | Media · M4: el foco cae en otro sitio al abrir | `compare`: foco tras abrir: `textbox «Amount»`. `docs-show`: la story pone `autoFocus` en `<InputField label="Amount">` | `focus.initial` (D) |
| 7 | componente | todas (3) | `dialog «Open Dialog»` / `dialog` (sin nombre) | `aria-describedby` → texto de descripción del componente | `aria-describedby` ausente | Baja · B1: el texto está dentro de la raíz | `compare`: CDP description vacío. `get_reality` [story-dialog]: `paragraph: The refund will be reflected…` dentro de `dialog` | `description.linked` (D) |
| 8 | componente | todas (3) | `dialog «Open Dialog»` / `dialog` (sin nombre) | se cierra con clic fuera | sigue abierto | Baja · B4: hay otra vía de puntero, los botones que cierran | `compare`: clic en (5, 5), fuera de la raíz, sobre `div.dialog-container` (toda la ventana; contiene la raíz) → la raíz sigue en el árbol. Fuera de la raíz: fallo del componente, no de la sonda. Las stories controlada y body-bleed pasan `isDismissable` (`docs-show`) | `dismiss:outside-click` (D) |
| 9 | instancia | story-dialog | `heading «Open Dialog»` | h3 | h2 | Baja · B2 | `compare`: árbol `heading «Open Dialog»` [level=2]. `docs-show`: `elementType="h2"` en la story | `headings[0].level` (D) |
| 10 | instancia | story-dialog | secuencia de Tab | Amount → Refund → Cancel → Icon Button | Icon Button → Amount → Refund → Cancel | Baja · B2: `focus.trap` cumple y aparecen las 4 paradas | `compare`: primera vuelta tras abrir: `button «Dismiss dialog»` → `textbox «Amount»` → `button «Refund»` → `button «Cancel»`. `docs-show`: `<DialogClose>` va primero en la story | `focusOrder` (D) |

## Huecos entre intención y sistema

Ninguno.

## Candidatas sin intención

Ninguno.

## Juicio

| Clave | Story | Elemento | Esperado | Real | Veredicto | Por qué |
| --- | --- | --- | --- | --- | --- | --- |
| `dismiss.visibleButton:acción` | story-dialog | botones visibles que cierran | al menos uno de cancelar o cerrar cierra | cierran «Dismiss dialog», «Refund», «Cancel» | Cumple | «Dismiss dialog» y «Cancel» son de cancelar o cerrar; «Refund» ejecuta la acción |
| `dismiss.visibleButton:acción` | story-dialog-controlled | botones visibles que cierran | al menos uno de cancelar o cerrar cierra | cierran «Refund», «Cancel» | Cumple | «Cancel» es de cancelar |
| `dismiss.visibleButton:acción` | story-dialog-body-bleed | `button «Cancel»` | al menos uno de cancelar o cerrar cierra | cierra solo «Refund» | Falla → #2 | «Refund» es el verbo de la tarea; «Cancel» está visible y no cierra. Nivel J: instancia, porque solo falla en esta story |

## Sin datos

- `focus.visible` de `textbox «Amount»` en story-dialog-controlled: ya tenía el foco al abrir (ver #4).

## Cumple o no aplica

- **Cumplen (8):** `heading.level`, `type`, `focus.trap`, `dismiss:buttons`, `dismiss.visibleButton`, `focus.return`, `focus.initial` [story-dialog], `focus.initial` [story-dialog-body-bleed]
- **No aplican (0):** ninguna

## Notas

- axe analiza el estado inicial: el diálogo está cerrado y no se analiza; las 0 violaciones solo cubren el disparador.
- #1a y #5 están relacionados: aunque `aria-labelledby` apunte al título (#1), el título de story-dialog dice «Open Dialog» y no «Refund» (#5). Se arreglan distinto.
- #3 y #2: en story-dialog-body-bleed, sin Escape ni un Cancel que cierre, la única salida de teclado es «Refund».
- #4: los botones del diálogo son `Button`; el mismo fallo de foco visible aparece en [button.md](button.md) #2. Probablemente una sola causa en el estilo de foco de `Button` (J, sin comprobar en código).
- `get_reality` [story-dialog] da `modal=false` en la raíz y `ariaModal: false`, con el fondo `inert`. Ninguna clave de la intención lo pide: no es discrepancia.
- 1 llamada a `get_reality` (sin `steps`), para ver si la descripción está dentro de la raíz (#7). La duda de #2 la resolvió `docs-show`.
