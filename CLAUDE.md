# a11y-intent-diff

Proyecto personal de aprendizaje. Compara la **intención de accesibilidad** anotada en Figma con lo que el componente **expone de verdad** (árbol de accesibilidad en un navegador real), usando MCP. Claude aporta el juicio en lo que las reglas automáticas (axe) no detectan: nombre accesible correcto, orden de foco, niveles de encabezado, interacciones de teclado.

## Cómo trabajamos: spec-driven development

- `specs/` es la fuente de verdad, en este orden: `constitution.md` → `spec.md` → `plan.md` → `tasks.md`.
- Antes de cualquier tarea, lee `specs/constitution.md` y la fase activa en `specs/tasks.md`.
- No implementes nada que no esté en `tasks.md`. Si falta algo o la spec es ambigua, propón primero el cambio en la spec y espera confirmación.
- Al terminar una tarea, márcala en `tasks.md` y anota lo aprendido en `notes/`.
- Las fases 0, 1 y 2 no requieren escribir código propio.

## Reglas

- **No llames al MCP oficial de Figma** sin pedir permiso explícito: la cuenta es Starter y tiene muy pocas llamadas al mes.
- **Respuestas compactas.** Nunca vuelques un JSON completo de Figma ni un snapshot entero si basta un fragmento.
- **Cada discrepancia** incluye: componente o story, elemento, valor esperado (intención), valor real, severidad y evidencia.
- **Separa lo determinista de lo que requiere juicio**, y di explícitamente cuál es cuál.
- **No inventes.** Si algo no está en la intención o en el árbol, escribe «sin datos».
- **Solo datos públicos o de prueba.** Nunca código ni diseños de la empresa.
- **No escribas en el canvas de Figma** salvo en la fase 5, con los límites del principio 8 de la constitución.

## Entorno

- Linux, Node 26 LTS (nvm, fijada en `.nvmrc`). VS Code con Claude Code.
- Proyecto de pruebas: `sds/` (clon de `figma/sds`, fuera de git). Storybook en http://localhost:6006, app en http://localhost:8000.
- Servidores MCP del proyecto en `.mcp.json`:
  - `playwright`: navegador real, devuelve el árbol de accesibilidad.
  - `storybook`: manifest de componentes, stories y tests (solo responde con `npm run storybook` en marcha dentro de `sds/`).
  - `a11y-intent-diff`: el MCP propio (`get_intent`, `get_reality`, `compare`). `get_reality` y `compare` necesitan Storybook en marcha.
- Lector de pantalla de referencia: Orca (Linux). NVDA en Windows como respaldo.

## Estructura

```
specs/      fuente de verdad (SDD)
notes/      hallazgos, banco de fallos y referencias
intent/     intención exportada de Figma (fase 3)
figma-plugin/  plugin de exportación de la intención (fase 3, solo lectura)
figma-marks/   plugin que escribe y borra las marcas a11y-diff/ en el canvas (fase 5)
figma-tokens/  exporta las variables de Figma al formato de tokens.json (fase 5, solo lectura)
core/       núcleo TypeScript: intent, reality y compare (fase 4); tokens, contraste de color (fase 5); axe (fase 6)
mcp/        servidor MCP fino sobre el núcleo (fase 4)
links/      dónde mirar en el árbol y cómo abrir cada story (local, no es intención)
reality/    snapshots del árbol de accesibilidad
docs/       captura del README
report/     informes de discrepancias; report/seeded-bugs-2/, los que llevan fallos sembrados por nosotros; report/tokens/, contraste de los tokens
marks/      marcas para el canvas, generadas con npm run marks (fuera de git)
sds/        proyecto de pruebas (fuera de git)
```

## Idioma

Responde en español. Código, nombres de archivo y commits en inglés.
