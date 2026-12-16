# Dialog: intención frente a realidad

- **Generado:** 2026-12-16 con la skill `a11y-report` · `sds/` en la rama `seeded-bugs`
- **Stories:** story-dialog, story-dialog-controlled, story-dialog-body-bleed
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-dialog` (describe Dialog)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

7 discrepancias por causa: 1 Alta · 2 Media · 4 Baja (la causa 1 tiene, además de la fila Alta, una fila Media). Además: 0 huecos sin severidad · 0 candidatas · 0 J pendientes. Agrupan 9 resultados de `compare` (fallan o J) y 0 violaciones de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | Componente | story-dialog-controlled, story-dialog-body-bleed | `dialog` (sin nombre) | Nombre desde el título (primer encabezado del diálogo) vía `aria-labelledby` | Sin nombre | Alta · A1 | CDP `name.sources`: none; `aria-labelledby` ausente. Árbol: `heading «Open Dialog» [level=3]` dentro del diálogo, sin enlazar | `name.from` (D) |
| 1b | Componente | story-dialog | `dialog «Open Dialog»` | Nombre desde el título (primer encabezado del diálogo) vía `aria-labelledby` | `aria-labelledby` → `button «Open Dialog»`: el disparador, fuera del diálogo | Media · M1: el nombre depende del texto del disparador, no del título | CDP `name.sources`: aria-labelledby; destino resuelto en el DOM: `button`, fuera de la raíz, no es el primer encabezado | `name.from` (D) |
| 2 | Componente | todas (3) | `dialog` | Se cierra con Escape | Sigue abierto | Media · M2: hay otra vía de teclado (`dismiss:buttons` cumple; Cancel cierra en las 3) | Escape → la raíz sigue en el árbol, en las 3 stories | `dismiss:Escape` (D) |
| 3 | Instancia | story-dialog | `dialog «Open Dialog»` y su `heading «Open Dialog»` | «Refund» (nombre del diálogo y texto del título) | «Open Dialog» | Media · M1: el nombre no describe el propósito (el diálogo trata de un reembolso) | Árbol: `dialog «Open Dialog»`; `heading «Open Dialog»`, enlazado por `links/` (`.dialog-title`); párrafo «The refund will be reflected…» | `name` (D), `headings[0].text` (D) |
| 4 | Componente | todas (3) | `dialog` | `aria-describedby` → texto de descripción | `aria-describedby` ausente; descripción vacía | Baja · B1: el texto está dentro del diálogo en las 3 stories y se alcanza al recorrerlo | CDP `description`: vacío. `get_reality`: `paragraph` «The refund will be reflected…» dentro de `dialog` | `description.linked` (D) |
| 5 | Componente | todas (3) | `dialog` | Se cierra con un clic fuera | Sigue abierto | Baja · B4: cierran los botones | Clic en (5, 5), sobre `div.dialog-container` → la raíz sigue en el árbol, en las 3 stories | `dismiss:outside-click` (D) |
| 6 | Instancia | story-dialog | `heading «Open Dialog»` | h3 | h2 | Baja · B2 | Enlace por `links/` (`.dialog-title`); árbol: `[level=2]`. En Controlled y Body Bleed el título es h3 | `headings[0].level` (D) |
| 7 | Instancia | story-dialog | Secuencia de Tab | Amount → Refund → Cancel → Icon Button | Icon Button → Amount → Refund → Cancel | Baja · B2: aparecen todas las paradas y `focus.trap` cumple | Primera vuelta tras abrir: `button «Dismiss dialog»` → `textbox «Amount»` → `button «Refund»` → `button «Cancel»`. Icon Button = `button «Dismiss dialog»` (`links/`) | `focusOrder` (D) |

## Huecos entre intención y sistema

Ninguno.

## Candidatas sin intención

Ninguno. El doc del manifest no tiene `href`.

## Juicio

| Clave | Story | Elemento | Esperado | Real | Veredicto | Por qué |
| --- | --- | --- | --- | --- | --- | --- |
| `dismiss.visibleButton:acción` | todas (3) | Botones visibles que cierran | Al menos uno cierra sin ejecutar la acción | story-dialog: «Dismiss dialog», «Refund», «Cancel». Controlled y Body Bleed: «Refund», «Cancel» | Cumple | «Cancel» (en las 3) y «Dismiss dialog» nombran cancelar o cerrar; «Refund» nombra la acción. Que «Cancel» no ejecute nada se deduce del nombre: el código no lo comprueba |

## Sin datos

Ninguno.

## Cumple o no aplica

- **Cumplen (7):** `heading.level`, `type`, `focus.initial`, `focus.trap`, `dismiss:buttons`, `dismiss.visibleButton`, `focus.return`
- **No aplican (0):** ninguna

## Notas

- **Ver #1:** #3 depende de #1. Aunque el título pase a decir «Refund», el nombre del diálogo seguirá saliendo del disparador hasta que el componente enlace el título.
- **#5, ¿artefacto de la sonda? (J):** no lo parece. (5, 5) está fuera de la caja del diálogo; que ahí haya un contenedor del propio componente (`div.dialog-container`) es parte del fallo, no de la sonda.
- axe solo ve el estado inicial: con el diálogo cerrado da 0 violaciones en las 3 stories, así que no ve #1a.
