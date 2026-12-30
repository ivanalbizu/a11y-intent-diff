# Dialog: intención frente a realidad

- **Generado:** 2026-12-30 con la skill `a11y-report` · `sds/` en la rama `a11y-intent-diff`
- **Stories:** `story-dialog`, `story-dialog-controlled`, `story-dialog-body-bleed`
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-dialog` (describe Dialog)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

5 discrepancias por causa: 1 Alta · 1 Media · 3 Baja. Además: 0 huecos sin severidad · 0 candidatas · 0 J pendientes. Agrupan 7 resultados de `compare` (fallan o J) y 0 violaciones de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | componente | story-dialog-controlled, story-dialog-body-bleed | `dialog` (sin nombre) | nombre desde el título, vía `aria-labelledby` | sin nombre | Alta · A1 | `aria-labelledby` ausente, aunque el árbol tiene `heading «Open Dialog»` dentro del diálogo | `name.from` (D) |
| 1b | componente | story-dialog | `dialog «Open Dialog»` | nombre desde el título, vía `aria-labelledby` | nombre desde el disparador | Media · M1: el nombre existe, pero sale de otro origen | `aria-labelledby` → `button «Open Dialog»`, fuera del componente | `name.from` (D) |
| 2 | instancia | story-dialog | `dialog «Open Dialog»` y su `heading «Open Dialog»` | «Refund» | «Open Dialog» | Media · M1: repite el texto del disparador y no dice para qué es el diálogo | árbol: `heading «Open Dialog» [level=3]`; la story escribe ese texto en `DialogTitle` | `name` (D), `headings[0].text` (D) |
| 3 | componente | todas (3) | `dialog «Open Dialog»` / `dialog` (sin nombre) | `aria-describedby` → texto de descripción | `aria-describedby` ausente | Baja · B1: el texto está dentro del diálogo y se alcanza al recorrerlo | descripción vacía; árbol de las 3 stories: `paragraph: The refund will be reflected…` dentro de la raíz | `description.linked` (D) |
| 4 | componente | todas (3) | `dialog «Open Dialog»` / `dialog` (sin nombre) | se cierra con un clic fuera | sigue abierto | Baja · B4: Escape y los botones cierran | clic en (5, 5), fuera de la raíz, sobre `div.dialog-container` (ocupa toda la ventana y contiene la raíz) | `dismiss:outside-click` (D) |
| 5 | instancia | story-dialog | secuencia de Tab | Amount → Refund → Cancel → Icon Button | Icon Button → Amount → Refund → Cancel | Baja · B2: `focus.trap` cumple y aparecen las 4 paradas | primera vuelta: `button «Dismiss dialog»` → `textbox «Amount»` → `button «Refund»` → `button «Cancel»`; la story pone `DialogClose` lo primero | `focusOrder` (D) |

## Huecos entre intención y sistema

Ninguno.

## Candidatas sin intención

Ninguno.

## Juicio

| Clave | Story | Elemento | Esperado | Real | Veredicto | Por qué |
| --- | --- | --- | --- | --- | --- | --- |
| `dismiss.visibleButton:acción` | todas (3) | `button «Cancel»`; en story-dialog, también `button «Dismiss dialog»` | cierra sin ejecutar la acción | cierran sin acción: story-dialog, «Dismiss dialog» y «Cancel»; las otras dos, «Cancel» | Cumple | En cada story cierra al menos un botón de cancelar o cerrar; «Refund» es el de la acción y también cierra. Nivel: componente (D, provisional; J igual), porque el veredicto es el mismo en las 3 |

## Sin datos

- **Nombre accesible del botón de cierre:** la intención solo da el nombre de capa «Icon Button». El árbol da `button «Dismiss dialog»`; no hay esperado con el que compararlo.
- **`name`, `headings` y `focusOrder` en `story-dialog-controlled` y `story-dialog-body-bleed`:** la intención no trae valores para esas stories. Las dos muestran también el título «Open Dialog».

## Cumple o no aplica

- **Cumplen (10):** `heading.level`, `type`, `focus.initial`, `focus.trap`, `dismiss:Escape`, `dismiss:buttons`, `dismiss.visibleButton`, `focus.return`, `focus.visible`, `headings[0].level` [story-dialog]
- **No aplican (0):** ninguna

## Notas

- **#1b y #2 se tapan entre sí:** en story-dialog, el disparador y el título dicen lo mismo («Open Dialog»), así que el nombre parece correcto. Si solo se corrige el título (#2), el diálogo se seguirá llamando «Open Dialog» hasta arreglar #1.
- **#4 no es artefacto de la sonda:** el clic cae fuera de la raíz. En el código, `DialogModal` recibe `isDismissable` y no lo pasa a `ModalOverlay` (`Dialog.tsx:111-116`). `DialogButton` y las otras dos stories lo piden, sin efecto.
- **`focus.visible` en body-bleed** cubre 2 de 3 paradas: falta `row «Jake»`, porque la tabla pasa el foco a la fila. Comprobado aparte en el navegador: la fila sí muestra contorno al recibirlo.
- **`type` cumple** porque el fondo no queda expuesto (0 elementos); el diálogo no lleva `aria-modal`.
- **axe** solo ve el estado inicial, con el diálogo cerrado: «sin violaciones» no dice nada del diálogo abierto. Por eso no detecta #1a.
