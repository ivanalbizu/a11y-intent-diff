# Fase 4b: generalización

## Medición a ciegas (tarea 2)

2026-12-17. `/a11y-report todos` en una sesión nueva. Informes en la rama `phase4b-measure`, commit `afd1d57`.

### Condiciones

- **Leído:** `CLAUDE.md`, `specs/constitution.md`, `specs/tasks.md`, la skill (`SKILL.md` y `severity.md`) y lo que devuelven las herramientas.
- **No leído:** `specs/plan.md`, `notes/`, el registro sellado y el `git log` de `seeded-bugs-2` (del reflog de `sds/`, solo las líneas de checkout). Tampoco los informes de la fase 4 antes de escribir los nuevos.
- **`sds/`:** rama `seeded-bugs-2` (`6e9e014`), sin cambios pendientes. Skill sin cambios.
- **Salvedad, Storybook:** arrancó a las 21:27 y la rama cambió a las 21:31. No se reinició, porque no lo arrancó esta sesión. Vite recarga los archivos cambiados, pero comprobarlo habría obligado a mirar qué cambió. Si en la tarea 3 se pierde un fallo cuyo cambio Vite pudo no recargar (manifest, índice de stories), hay que repetir ese componente con Storybook reiniciado.
- **Contaminación posterior:** al volver a `main` tras el commit, el editor mostró el diff de los informes de `button` y `tabs` de la fase 4. Los informes a ciegas ya estaban en el commit.

### Coste

| Herramienta | Llamadas | KB |
| --- | --- | --- |
| `compare` | 4 | 7,0 |
| `docs-show` | 4 | 21,4 |
| `get_reality` | 5 | 6,2 |
| `test-run` | 4 | 3,7 |
| `docs-show-story` | 1 | 0,3 |
| **Total MCP** | **18** | **38,7** |

Unos 4,5 min entre la primera y la última llamada MCP. Fuente: la transcripción de la sesión (bytes del texto de cada resultado).

### Resultado, sin contar todavía contra el registro

| Componente | Causas (A · M · B) | Huecos | Candidatas | J pendientes | axe |
| --- | --- | --- | --- | --- | --- |
| button | 1 (1 · 0 · 0) | 2 | 1 | 0 | 1 |
| input-field | 3 (0 · 3 · 0) | 0 | 0 | 1 | 2 |
| dialog | 9 (2 · 3 · 4) | 0 | 0 | 0 | 0 |
| tabs | 3 (0 · 1 · 2) | 0 | 0 | 0 | 0 |
| **Total** | **16 (3 · 7 · 6)** | **2** | **1** | **1** | **3** |

### Decisiones de juicio que la skill no fijaba (revisar en la tarea 3)

1. **dialog #2, `dismiss.visibleButton:acción` → Alta · A2.** La skill manda el fallo a Discrepancias, pero no dice qué id de severidad le toca. Leí el «salir» de A2 como salir sin ejecutar la acción. En body-bleed, ni Escape ni el clic fuera cierran, y el único botón que cierra es «Refund». Otra lectura posible: M2 o «sin datos».
2. **input-field #1, axe `color-contrast` sin clave en la intención.** El formato pide un esperado de la intención. Usé el umbral de WCAG y lo atribuí al componente con `docs-show-story`, porque la story solo pasa el texto de la descripción.
3. **tabs #1, `activation.default` → Media · M2.** Para decidir entre M2 y A2 usé `get_reality` con pasos (ArrowRight y Enter). El paso 5 de la skill solo nombra `get_reality` para roles y descripción; lo usé porque el criterio de severidad lo necesitaba. Además, nota J: la story no pasa `keyboardActivation` y el manifest dice `'automatic'`, así que la causa parece del componente, aunque `compare` la da como instancia.
4. **El manifest describe otro componente** en button (IconButton) y en input-field (TextareaField). H1, H2 y C1 de button se apoyan en ese doc.
5. **dialog #3 y #7** (Escape y clic fuera fallan en las 3 stories) se dejan como causas separadas, con nota J de posible causa común y de posible artefacto en el punto del clic.
