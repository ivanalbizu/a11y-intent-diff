# Button: intención frente a realidad

- **Generado:** 2026-12-30 con la skill `a11y-report` · `sds/` en la rama `a11y-intent-diff`
- **Stories:** `story-button`, `story-button-icon-only` (no existe en Storybook en esta rama)
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-buttons` (describe IconButton)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

0 discrepancias por causa: 0 Alta · 0 Media · 0 Baja. Además: 2 huecos sin severidad · 1 candidatas · 0 J pendientes. Agrupan 2 resultados de `compare` (fallan o J) y 0 violaciones de axe.

La mitad de icono solo queda sin comprobar: 4 resultados «sin datos» porque la story no existe.

## Discrepancias

Ninguno.

## Huecos entre intención y sistema

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| H1 | componente | todas (2) | Button | puede exponer «pressed» | sin prop (`isSelected`, `isPressed`, `aria-pressed`, `pressed`) | Sin severidad · H | `docs-show sds-primitives-buttons`: 27 props, ninguna de esas. Nota J: posible artefacto, ver Notas | `states:pressed` (D) |
| H2 | componente | todas (2) | Button | puede exponer «loading» | sin prop (`isPending`, `isLoading`, `loading`) | Sin severidad · H | `docs-show sds-primitives-buttons`: 27 props, ninguna de esas. El tipo de `Button` también rechaza `isPending`, ver Notas | `states:loading` (D) |

## Candidatas sin intención

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | componente | ninguna | Button con `href` | `keys.activate`: Enter y Space activan | sin datos: ninguna story pinta Button con `href` | Baja · B5 si se confirma y el diseño lo muestra como botón | `href` en `docs-show` (doc de IconButton) y en `Button.tsx:106` (con `href` pinta un enlace). Rol real: `story-button` → `button`; `story-button-icon-only` → sin datos. Un `<a href>` se activa con Enter, no con Espacio | prop `href` (J) |

**Pregunta abierta:** cuando Button lleva `href`, ¿el diseño lo quiere como enlace (solo Enter) o como botón (Enter y Espacio)? La intención no distingue los dos casos.

## Juicio

Ninguno.

## Sin datos

- `name.from` [story-button-icon-only]: esperado `content`.
- `name.iconOnly` [story-button-icon-only]: esperado `aria-label`.
- `keys.activate:Enter` [story-button-icon-only].
- `keys.activate:Space` [story-button-icon-only].
- axe en `story-button-icon-only`: `test-run` responde «No story found».

Motivo común: la intención apunta a `sds-primitives-buttons--story-button-icon-only`, que no está en el índice de Storybook ni en `Button.stories.tsx`. `compare` lo muestra como «Timeout 20000ms» (2 intentos). Para resolverlo: crear la story o corregir el id en la intención.

## Cumple o no aplica

- **Cumplen (5):** `states:disabled`, `name.from` [story-button], `keys.activate:Enter` [story-button], `keys.activate:Space` [story-button], `focus.visible` [story-button]
- **No aplican (1):** `name.iconOnly` [story-button]

## Notas

- **Manifest:** el doc describe IconButton, no Button. `states:*` (también `states:disabled`, que cumple) y la candidata C1 salen de ese doc.
- **H1, posible artefacto (J):** `Button` admite props de botón o de enlace, y el manifest solo lista las comunes. En el navegador, `aria-pressed` pasado a `story-button` llega al DOM (`aria-pressed="true"`). Falta decidir si el sistema lo ofrece como estado; no está documentado ni tiene story. Para comprobarlo: un manifest propio de Button o una story con `aria-pressed`.
- **H2, matiz (J):** TypeScript rechaza `isPending` en `Button` e `IconButton`, así que el hueco se mantiene en la API. Si se fuerza en el navegador, sí funciona (`aria-disabled="true"`, `data-pending`): faltaría exponerlo en el tipo.
- **`story-icon-button` existe,** pero la intención no la enlaza. No se ha usado como sustituta de `story-button-icon-only`.
- **axe** solo ve el estado inicial: `story-button`, sin violaciones.
