# a11y-intent-diff

Compara la intención de accesibilidad anotada en Figma con el árbol de accesibilidad real de cada componente en Storybook, usando Claude Code y MCP.

Proyecto personal de aprendizaje. La fuente de verdad es `specs/`: constitución, spec, plan y tareas.

## Arranque

1. Instala la extensión de Claude Code en VS Code y comprueba que `claude` responde en la terminal integrada.
2. En esta carpeta: `git init` y primer commit.
3. Clona el proyecto de pruebas: `git clone https://github.com/figma/sds.git sds`
4. En `sds/`:
   ```bash
   npm i
   npx storybook add @storybook/addon-a11y
   npx storybook add @storybook/addon-vitest
   npx storybook add @storybook/addon-mcp
   npm run storybook
   ```
5. Abre Claude Code en la raíz, aprueba los servidores de `.mcp.json` y compruébalos con `/mcp`.
6. Primer prompt: «Lee CLAUDE.md y specs/ y dime qué tarea de la fase 0 toca».

## Figma (opcional, con cuidado)

El MCP oficial de Figma no está en `.mcp.json` por la cuota de la cuenta Starter. Para una prueba puntual:

```bash
claude mcp add --transport http figma https://mcp.figma.com/mcp
```

## Estructura

- `specs/`: constitución, spec, plan y tareas (fuente de verdad).
- `notes/`: hallazgos de la fase 1, banco de fallos sembrados y referencias.
- `intent/`, `reality/`, `report/`: datos del diff.
- `core/`: núcleo TypeScript (fase 4). `mcp/`: servidor MCP sobre el núcleo. `links/`: dónde mirar en el árbol y cómo abrir cada story.

## Núcleo (fase 4)

Con Storybook en marcha (`npm run storybook` dentro de `sds/`) y tras `npm i` en la raíz:

```bash
npm run intent  -- dialog story-dialog                     # reglas y valores de la intención
npm run reality -- sds-primitives-dialog--story-dialog     # árbol recortado, foco y sondas; --write lo guarda en reality/
npm run compare -- dialog                                  # discrepancias por clave; --json, --write
npm run typecheck
```

El mismo núcleo está disponible como servidor MCP (`a11y-intent-diff` en `.mcp.json`), con las herramientas `get_intent`, `get_reality` y `compare`. Apruébalo en Claude Code con `/mcp`.
