# Fase 5: marcar discrepancias en el canvas

Diseño en [plan.md](../specs/plan.md), «Fase 5: marcar discrepancias en el canvas». Tareas en [tasks.md](../specs/tasks.md), fase 5.

## Subtarea 1: `npm run marks` (2026-12-19)

`core/marks.ts`, que se ejecuta con `npm run marks -- --ref <rama>`, lee `report/*.md` e `intent/*.json` de la rama con `git show` y escribe `marks/<rama>.json` (`a11y-diff-marks/1`, carpeta en `.gitignore`). No usa Figma ni red.

### Lo aprendido

- **«Resumen» cuenta causas, no filas.** En Dialog, la causa 1 tiene dos filas: 1a (Media) y 1b (Alta). El resumen dice 10 discrepancias (2 Alta · 4 Media · 4 Baja) y la tabla tiene 11 filas. Por eso la comprobación agrupa las filas por el número del `#` y da a cada causa la severidad más alta de sus filas. Así cuadran las cuatro cifras.
- **El JSON copia filas, no causas.** Cada fila tiene su story, su real y su severidad, y fundirlas sería decidir algo (J). En `phase4b-verify` salen 19 causas en 20 filas, 2 huecos, 1 candidata y 1 J pendiente. Decidido el 2026-12-19: una tarjeta por fila. Dialog queda con 11 tarjetas y el total con 23. El plan tenía 10 y 22, porque se contó por causas.
- **Sin comillas invertidas en ningún campo** (decidido el 2026-12-19). En el canvas se verían tal cual: `` `button «Cancel»` `` queda como button «Cancel». El plan solo las quitaba de la evidencia.
- **La comprobación estricta detecta informes de otro formato.** Los informes de `main` (fase 4) escriben «Ninguna. …» en «Candidatas», y el formato fijado después pide «Ninguno». `npm run marks -- --ref main` falla con 3 problemas y no escribe nada. `phase4b-measure` y `phase4b-verify` pasan.
- **Evidencia corta:** el recorte respeta las palabras, así que a veces se queda bastante por debajo de 140. Dialog #2 queda en 119, porque la palabra siguiente era larga. El máximo en `phase4b-verify` es 137.
- **Seguridad del argumento:** la rama solo admite `[A-Za-z0-9._/-]`, no puede empezar por `-` y se pasa a `git` con `execFile` (sin shell). Si la rama no existe, el error lo dice.
