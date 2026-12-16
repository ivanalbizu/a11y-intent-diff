# Fase 4, tarea 2: servidor MCP

Hecho el 2026-12-16. Diseño en [plan.md](../specs/plan.md), «Servidor MCP de la fase 4».

- `mcp/server.ts`: 81 líneas. Declara `get_intent`, `get_reality` y `compare` y llama a `core/api.ts`.
- `core/api.ts` y `core/format.ts`: lo que antes estaba en `cli.ts`. La terminal y el servidor devuelven el mismo texto.
- Registrado en `.mcp.json` como `a11y-intent-diff`. Hay que aprobarlo en Claude Code con `/mcp`.

## Prueba con un cliente MCP real

Cliente del SDK (`Client` + `StdioClientTransport`) que lanza `node mcp/server.ts` como lo hará Claude Code, con la rama `seeded-bugs` y Storybook en marcha.

| Llamada | Resultado | Tamaño | Tiempo |
| --- | --- | --- | --- |
| `get_intent` Tabs, story-tabs | Reglas y valores | 0,4 KB | < 0,1 s |
| `get_intent` «nada» | Error de herramienta con los componentes que sí hay | 0,1 KB | < 0,1 s |
| `get_reality` story-dialog, sin pasos | Árbol, foco y sondas | 2,5 KB | 10 s |
| `get_reality` story-dialog, pasos Tab, Tab | Estado tras los pasos: foco en `textbox «Amount»` | 1,0 KB | 2,7 s |
| `get_reality` con dos acciones en un paso | Error de validación | 0,1 KB | < 0,1 s |
| `compare` Button / Input field / Dialog / Tabs | Los mismos resultados que la terminal (3, 4, 8 y 3 fallos) | 1,1 / 1,4 / 3,2 / 1,0 KB | 7,6 / 1,6 / 28 / 3,2 s |

Ninguna respuesta pasa de 3,2 KB: ninguna devuelve un JSON completo de la intención ni un árbol sin recortar.

**Desde Claude Code (2026-12-16):** tras aprobar el servidor con `/mcp`, una sesión nueva llamó a `compare` sobre Tabs y obtuvo lo mismo: 11 comprobaciones, 3 fallos (R6 por `name.required` y `name`, R7 por `items`), 8 que cumplen, ningún falso positivo. Una sesión que ya estaba abierta cuando se añadió el servidor no ve sus herramientas: la lista de herramientas se fija al empezar la sesión.

## Lo aprendido

1. **El cliente stdio del SDK no pasa el entorno completo.** Por defecto solo hereda `HOME`, `PATH`, `SHELL`, `TERM`, `USER` y `LOGNAME`. Aquí VS Code es un Flatpak con `XDG_CACHE_HOME` propio, y Playwright 1.66 tiene su Chromium (revisión 1259) en `$XDG_CACHE_HOME/ms-playwright`. Sin esa variable busca en `~/.cache/ms-playwright`, donde solo hay revisiones antiguas, y falla con «Executable doesn't exist». La terminal funcionaba porque hereda todo. Claude Code lanza los servidores con su entorno; en la prueba se pasa `env: process.env`.
2. **stdout es del protocolo.** Un `console.log` en el núcleo rompería el JSON-RPC. El núcleo devuelve texto y solo la CLI lo imprime.
3. **`registerTool` acepta un objeto de esquemas de `zod` 4** (el SDK 1.32 admite `zod` 3.25 o 4). El esquema de `steps` es deliberadamente laxo (lista de objetos): la validación fina la hace el núcleo, con las mismas reglas que `links/`, para no tener dos definiciones del vocabulario de pasos.
4. **Un error es una respuesta, no una caída.** Con `isError: true` el agente lee el motivo y puede corregir la llamada; si el servidor lanzara la excepción, el cliente solo vería un error de protocolo.
5. **La capa 2 es reemplazable de verdad:** cambiar el MCP por una skill que llame a `npm run compare` no toca `core/`. Es lo que pedía `spec.md` al elegir la forma final.
