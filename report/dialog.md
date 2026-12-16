# Dialog: intención frente a realidad

- **Generado:** 2026-12-16 con la skill `a11y-report` · `sds/` en la rama `seeded-bugs`
- **Stories:** story-dialog, story-dialog-controlled, story-dialog-body-bleed
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-dialog` (describe Dialog)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

7 discrepancias por causa: 1 Alta · 2 Media · 4 Baja. Además: 0 huecos sin severidad · 0 candidatas · 0 J pendientes. Agrupan 9 resultados de `compare` (fallan o J) y 0 violaciones de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | componente | story-dialog-controlled, story-dialog-body-bleed | `dialog` (sin nombre) | Nombre desde el título (primer encabezado) vía `aria-labelledby` | Sin nombre | Alta · A1 | CDP `name.sources`: none; `aria-labelledby` ausente. El árbol sí tiene `heading «Open Dialog»` dentro | `name.from` (D) |
| 1b | componente | story-dialog | `dialog «Open Dialog»` | Nombre desde el título (primer encabezado) vía `aria-labelledby` | `aria-labelledby` → `button «Open Dialog»`, fuera del componente | Media · M1: el nombre sale del disparador | `nameTargets`: `button`, `inRoot: false`, `firstHeadingInRoot: false` | `name.from` (D) |
| 2 | componente | todas (3) | `dialog` | Se cierra con Escape | Sigue abierto | Media · M2: `dismiss:buttons` cumple | Escape → la raíz sigue en el árbol, en las 3 stories. Quedan los botones: «Cancel» en las 3, «Dismiss dialog» en story-dialog | `dismiss:Escape` (D) |
| 3 | instancia | story-dialog | `dialog «Open Dialog»`, `heading «Open Dialog»` | «Refund» | «Open Dialog» | Media · M1: el nombre no describe el propósito | Árbol: `dialog «Open Dialog»` (por `aria-labelledby` → disparador) y `heading «Open Dialog» [level=2]`. La story escribe `<DialogTitle elementType="h2">Open Dialog</DialogTitle>`. Ver #1 | `name` (D), `headings[0].text` (D) |
| 4 | componente | todas (3) | `dialog` | `aria-describedby` → texto de descripción del componente | `aria-describedby` ausente | Baja · B1: el texto está dentro | CDP description: vacío. Árbol: `paragraph` «The refund will be reflected…» dentro del `dialog` en las 3 stories | `description.linked` (D) |
| 5 | componente | todas (3) | `dialog` | Se cierra con clic fuera | Sigue abierto | Baja · B4: quedan los botones | Clic en (5, 5), sobre `div.dialog-container` → la raíz sigue en el árbol, en las 3 stories | `dismiss:outside-click` (D) |
| 6 | instancia | story-dialog | `heading «Open Dialog»` | h3 | h2 | Baja · B2 | Árbol: `heading «Open Dialog» [level=2]`. La story pasa `elementType="h2"` | `headings[0].level` (D) |
| 7 | instancia | story-dialog | secuencia de Tab | Amount → Refund → Cancel → Icon Button | Icon Button → Amount → Refund → Cancel | Baja · B2: `focus.trap` cumple y aparecen las 4 paradas | Primera vuelta tras abrir: `button «Dismiss dialog»` → `textbox «Amount»` → `button «Refund»` → `button «Cancel»`. En la story, `<DialogClose>` va antes que el título | `focusOrder` (D) |

## Huecos entre intención y sistema

Ninguno.

## Candidatas sin intención

Ninguna. El manifest no tiene ninguna prop de la lista cerrada (`href`).

## Juicio

| Clave | Story | Elemento | Esperado | Real | Veredicto | Por qué |
| --- | --- | --- | --- | --- | --- | --- |
| `dismiss.visibleButton:acción` | todas (3) | `dialog` | Cierra sin ejecutar la acción | Cierran: «Dismiss dialog», «Refund», «Cancel» [story-dialog]; «Refund», «Cancel» [story-dialog-controlled, story-dialog-body-bleed] | Cumple | Tipo cancelar o cerrar: «Cancel» (las 3) y «Dismiss dialog» (story-dialog). Tipo acción: «Refund». En cada story cierra al menos uno del primer tipo |

## Sin datos

Ninguno.

## Cumple o no aplica

- **Cumplen (7):** `heading.level`, `type`, `focus.initial`, `focus.trap`, `dismiss:buttons`, `dismiss.visibleButton`, `focus.return`
- **No aplican (0):** ninguna

## Notas

- axe ve el estado inicial y las 3 stories empiezan con el diálogo cerrado: solo analizó el disparador. Las 0 violaciones no dicen nada del diálogo abierto.
- #3 depende de #1b: aunque el nombre pase a salir del título, seguirá siendo «Open Dialog» hasta que cambie el texto del título. Ver #1.
- #5, nota J: story-dialog-controlled y story-dialog-body-bleed pasan `isDismissable` a `DialogModal` (`docs-show`) y aun así no cierran. El clic cae en `div.dialog-container`, no en la tarjeta. Posible artefacto de la sonda si ese contenedor no es el fondo que ve el usuario: comprobarlo con un clic manual fuera de la tarjeta en Storybook.
- #6: las otras dos stories dan h3 (sin `elementType`), y por eso `heading.level` cumple como regla de componente.
- El árbol marca `modal=false` en las 3 stories, pero el fondo está `inert` (2 de 3 elementos; 0 expuestos) y `type` cumple. La intención no tiene ninguna regla sobre `aria-modal`: sin datos, no es discrepancia.
