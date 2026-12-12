# Fase 0: entorno

## SDS

- Clon de `figma/sds` (commit `05525f7`). Trae **Storybook 8.6** con Vite y React.
- 24 componentes y 60 entradas en `index.json`. Candidatos para la fase 1: Buttons, Inputs, Dialog y Tabs (los cuatro existen).

## VS Code en Flatpak: dos trampas

### 1. `npx` falla con `ENOENT ... lstat .../data/node_modules`

- **Causa:** el Flatpak de VS Code fija `prefix=${XDG_DATA_HOME}/node_modules` en `/app/etc/npmrc`, pero esa carpeta no existe.
- **Efecto:** fallan `npx`, `npm exec` y todo lo que los usa por debajo (la CLI de Storybook y, probablemente, el MCP `playwright`, que se lanza con `npx`).
- **Arreglo:** `mkdir -p ~/.var/app/com.visualstudio.code/data/node_modules/lib`.

### 2. Storybook se cuelga en «Starting preview..»

- **Síntoma:** el puerto 6006 nunca abre, la CPU está a 0 y el proceso ignora `SIGTERM`.
- **Causa:** `rollup/dist/native.js` llama a `process.report.getReport()` para distinguir glibc de musl. El informe de Node hace una búsqueda DNS inversa **síncrona** de cada socket abierto. La de la IP local (192.168.0.23) nunca responde dentro del sandbox, y `getent hosts 192.168.0.23` también se cuelga.
- **Arreglo:** arrancar con `NODE_OPTIONS=--report-exclude-network`. Ya está incluido en el script `storybook` de `sds/package.json`, así que basta con `npm run storybook`. Si se vuelve a clonar `sds/`, hay que repetir el cambio.
- **Cómo se encontró:**
  1. `strace -f` mostró un `ppoll` sobre `/run/systemd/resolve/io.systemd.Resolve`.
  2. `strace -k` dio la pila nativa: `uv_getnameinfo` ← `node::report`.
  3. Con `grep getReport` en `node_modules` apareció el culpable.

## Aprendizajes

- Un proceso de Node que ignora `SIGTERM` y no escribe el informe con `SIGUSR2` está bloqueado en código nativo, no en el event loop.
- Con `ptrace_scope=1` solo puedes trazar procesos hijos: lanza el programa bajo `strace` desde el principio.

## Node 26 LTS

- **Por qué:** `@storybook/addon-vitest` 11 necesita Vitest 4 o 5, y Vitest 5.1 exige Node ^22.12. Además, Node 20 ya no tiene soporte.
- **Instalación:** `nvm install 26` (v26.15.0, npm 11.21.3), `nvm alias default 26` y `.nvmrc` con `26` en la raíz del workspace. nvm sube por los directorios buscando `.nvmrc`, así que también vale dentro de `sds/`.
- **Flatpak:** nvm no se quejó del `prefix` que impone `/app/etc/npmrc`.
- **Globales:** `pnpm` estaba instalado en Node 20 y no se ha copiado a la 26. SDS usa npm, así que no hace falta.
- **Ojo:** VS Code hereda el PATH con el que arrancó. Claude Code y los MCP lanzados con `npx` siguen en Node 20 hasta que se reinicia VS Code.

## Storybook 8.6 → 11.0.5

- **De una mayor en una:** `storybook upgrade` no acepta saltarse versiones mayores. Hice 8 → 9.1.21 → 10.6.10 → 11.0.5 con un commit por salto en la rama local `a11y-intent-diff` de `sds/`. Antes hice otro commit con el cambio de `NODE_OPTIONS`, que sobrevivió a las tres actualizaciones.
- **Automigraciones:**
  - 9: imports consolidados (`@storybook/react` → `@storybook/react-vite` en 33 stories, `@storybook/preview-api` → `storybook/preview-api`); retira `addon-essentials` y `addon-interactions`.
  - 10: añade `@storybook/addon-mcp` por su cuenta y corrige `require` en ESM.
  - 11: migración `skills`. Escribe skills para agentes en `sds/.claude/skills/` y `sds/.agents/skills/` (copias idénticas) y un bloque `storybook-skills` en `AGENTS.md`.
- **Instalación:** el salto a la 11 tuvo un conflicto de peer dependencies con `@storybook/addon-docs`. Storybook reintentó con `--legacy-peer-deps` y después `npm ls` sale limpio.
- **Resultado:** arranca con las mismas 60 stories y 24 componentes. `GET /mcp` deja la conexión abierta (es un endpoint de streaming); se comprobará en la tarea del addon.
- **Aprendizaje:** una actualización puede instalar instrucciones para agentes en el proyecto. Hay que revisarlas como cualquier otro código de terceros.

## Addons a11y, vitest y mcp

- **Cómo:** `npx storybook add <addon> --yes` instala el paquete y lo registra en `main.tsx`. Hay un commit por addon en la rama `a11y-intent-diff`.
- **`addon-vitest`:**
  - Instala Vitest 5.1.2, `@vitest/browser-playwright`, `@vitest/coverage-v8` y Playwright 1.66 (con Chrome Headless Shell, sin dependencias del sistema).
  - Toca `vite.config.ts`, crea `vitest.shims.d.ts` y amplía el bloque de `AGENTS.md` con `npx storybook tools test run`.
  - Dejó las versiones como `"latest"` en `package.json`; las fijé con `^`.
- **npm 11:** bloquea los scripts de instalación no aprobados (`npm install-scripts ls`). El único es el `postinstall` de esbuild, que no hace falta porque el binario llega por `@esbuild/linux-x64`.
- **Probar `/mcp`:** es Streamable HTTP, así que un `GET` sin sesión se queda abierto. Lo correcto es enviar por `POST` `initialize`, después `notifications/initialized` y luego `tools/list`, con `Accept: application/json, text/event-stream`.
- **Herramientas de `addon-mcp` 11.0.5:** `docs-list`, `docs-show`, `docs-show-story`, `stories-find-by-component`, `stories-preview`, `stories-changed`, `test-run` y `review-create`.

## Servidores MCP en Claude Code

- `playwright` y `storybook` aparecen como «Connected» en `/mcp`. `playwright` empezó a funcionar en cuanto se arregló `npx`.
- `storybook` sale en rojo si Storybook no estaba en marcha al abrir la sesión: Claude Code no reintenta por su cuenta. Arranca `npm run storybook` y pulsa el servidor en `/mcp` para reconectar.
- Al conectar, `addon-mcp` envía sus propias instrucciones al agente: que ejecute `npx storybook skills ... --mcp` antes de tocar la UI y que recomiende `/ui-review`. Son las mismas que dejó en `AGENTS.md`.

## Figma

- **Copia de SDS:** está en los borradores como «Simple Design System (Community)», con file key `FMe5iWsIxSfRnhgJNjcCXw`. Se hizo desde Chrome con «Open in Figma» y después «Make a copy of this file». La otra opción, «Use UI Kit in a new file», no crea copia.
- **Plugin de anotación:** «Include – Accessibility Annotations» de eBay (plugin `1208180794570801545`).
  - Los plugins de Figma no se instalan: se ejecutan desde cualquier archivo con el menú de acciones (Ctrl+K) buscando «Include».
  - Para guardarlo («Save»), Figma pide antes crear el perfil de Community.
  - Ejecutarlo escribe capas de anotación en el canvas. En la copia propia es lo que pide la fase 1 («Anotar en Figma su intención»), pero lo hace el usuario.
- **Precio de Include:** es gratis. La página no muestra precio ni botón «Buy», y el código es open source en GitHub (eBay).

## Orca

- Instalado en el sistema por el usuario.
- Desde el sandbox de VS Code no aparece en el PATH: hay que buscarlo en `/run/host/usr/bin/orca`, la ruta por la que Flatpak expone el `/usr` del sistema. El módulo está en `/run/host/usr/lib/python3/dist-packages/orca`.
- **Include guardado:** tras crear el perfil de Community, el botón (solo icono) pasa a llamarse «Remove from saves».
- **Orca:** probado en Storybook y funciona. Se enciende y apaga con Super+Alt+S (GNOME); también se cierra con Insert+Q, desde Configuración → Accesibilidad o con `pkill orca`.

## Playwright MCP y el sandbox de Chrome

- **Síntoma:** `browser_navigate` falla con `FATAL: The SUID sandbox helper binary was found, but is not configured correctly`.
- **Causa:** dentro del Flatpak, `/opt/google/chrome/chrome-sandbox` aparece como propiedad de `nfsnobody`, porque el `root` del sistema no existe en el sandbox. Sin propietario `root`, el bit SUID no sirve, y Chrome aborta antes que arrancar sin sandbox. No tiene que ver con que Chrome esté abierto: Playwright lanza su propia instancia con un perfil aparte.
- **Arreglo:** `--no-sandbox --headless` en los `args` de `playwright` en `.mcp.json`, y reconectar desde `/mcp`.
- **Riesgo asumido:** el navegador de pruebas pierde el aislamiento de procesos. Es aceptable porque solo abre Storybook en localhost.

## Cierre de la fase 0 (2026-12-12)

«Hecho cuando» cumplido:
- **Storybook MCP:** `docs-list` lista los 24 componentes de SDS.
- **Playwright MCP:** árbol de accesibilidad de `sds-primitives-buttons--story-button-group`:
  ```yaml
  - generic:
    - button "Cancel"
    - button "Submit"
  ```
  Con dos Tab, el foco pasa por «Cancel» y después llega a «Submit».

Aprendizajes:
- El primer snapshot tras `browser_navigate` puede salir vacío porque la story aún no se ha pintado. Hay que repetir `browser_snapshot`.
- El contenedor del grupo se expone como `generic`, sin `role="group"` ni nombre. No es una discrepancia hasta conocer la intención de Figma (fase 1), pero es el tipo de cosa que axe no marca.
