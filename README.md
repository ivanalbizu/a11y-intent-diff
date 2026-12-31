# a11y-intent-diff

<div lang="es">

Compara la accesibilidad que pide el diseño con la que el componente expone en un navegador real.

<p lang="en"><strong>English:</strong> Compares the accessibility a design asks for with what the component exposes in a real browser. axe checks that a dialog has a name; this checks that it is the right one.</p>

## El problema

[axe](https://github.com/dequelabs/axe-core) comprueba que un diálogo tenga nombre accesible. No sabe cuál pide el diseño.

Este proyecto sí, y compara también de dónde sale, el orden de foco anotado y si un clic fuera lo cierra. La intención puede cambiar en cada [story](https://storybook.js.org/docs/get-started/whats-a-story). [Proyectos parecidos](notes/references.md).

## Un ejemplo real

Un diálogo de [SDS](https://github.com/figma/sds), sistema de diseño público de Figma, sin modificar:

![Diálogo de SDS abierto en una página vacía. Arriba, una X para cerrarlo. Debajo, el título «Open Dialog», un texto sobre cuándo llega el reembolso, el campo «Amount» y los botones «Refund» y «Cancel».](docs/dialog-open.png)

El botón que lo abre queda tapado.

Es `story-dialog`. Hay otras dos stories: `story-dialog-controlled` y `story-dialog-body-bleed`.

| Intención | Realidad | ¿Lo ve axe con el diálogo abierto? | Origen de la diferencia |
| --- | --- | --- | --- |
| 1. El nombre del diálogo sale de su título | En `controlled` y `body-bleed`, no tiene nombre | **Sí:** `aria-dialog-name` | SDS |
| 2. Lo mismo | En `story-dialog`, sale del botón que lo abre. Parece correcto porque botón y título dicen lo mismo | No: hay un nombre y la regla pasa | SDS |
| 3. Un clic fuera lo cierra | En las tres, sigue abierto | No | SDS |
| 4. El nombre y el título dicen para qué es el diálogo: «Refund» (reembolso) | En `story-dialog`, los dos dicen «Open Dialog» | No | Nuestra anotación |
| 5. Al tabular, la X de cerrar es la última parada | En `story-dialog`, es la primera | No | Nuestra anotación |
| 6. El texto del reembolso está enlazado al diálogo como descripción (`aria-describedby`) | En las tres, no lo está | No | Nuestra anotación |

- **SDS (filas 1 a 3):** [su código](https://github.com/figma/sds/blob/05525f7/src/ui/primitives/Dialog/Dialog.tsx#L73-L116) lo pide y no lo consigue.
- **Nuestra anotación (filas 4 a 6):** la decidimos nosotros, no SDS.

Otro fallo de SDS, en Tabs: nada indica que el foco llega al panel. axe, al cargar, no lo ve.

## Cómo funciona

1. **Intención:** se anota en Figma y un [plugin propio](figma-plugin/) la exporta a [JSON](intent/dialog.json).
2. **Realidad:** un navegador abre la story, lee su árbol de accesibilidad y prueba teclas y clics.
3. **Comparación:** un programa dice en qué no coinciden.
4. **[Informe](report/dialog.md):** Claude agrupa por causa, pone la severidad y juzga lo que el programa no entiende: por su texto, qué botón cancela.

## Pruébalo

Necesitas Node 26 y bash o zsh. Ni Figma ni Claude.

Con el [Storybook público de SDS](https://figma.github.io/sds/storybook/); si lo actualizan, las cifras pueden cambiar:

```bash
git clone https://github.com/ivanalbizu/a11y-intent-diff.git
cd a11y-intent-diff
npm ci
npx playwright install --only-shell chromium
export STORYBOOK_URL=https://figma.github.io/sds/storybook
npm run compare -- dialog
```

```
Dialog · 3 stories: story-dialog, story-dialog-controlled, story-dialog-body-bleed
17 resultados: 6 fallan · 1 de juicio · 1 sin datos · 9 cumplen · 0 no aplican
```

Las filas 1 y 2 son un fallo; la 4, dos. Claude decide el de juicio. El «sin datos» y el informe (`/a11y-report`, en Claude Code) necesitan el [MCP](https://modelcontextprotocol.io) de Storybook, que SDS no trae.

```bash
npm run axe -- dialog
```

```
Reglas que fallan en cada story:
- story-dialog: 0 al cargar · 0 abierto
- story-dialog-controlled: 0 al cargar · 1 abierto
- story-dialog-body-bleed: 0 al cargar · 1 abierto
```

Intención y realidad, por separado:

```bash
npm run intent -- dialog story-dialog
npm run reality -- sds-primitives-dialog--story-dialog
```

Para fijar la versión de SDS, instálalo:

```bash
git clone https://github.com/figma/sds.git sds
git -C sds checkout 05525f7
cd sds
npm ci
npm install --no-save storybook@8.6.20 vite@6.4.6
npm run storybook
```

SDS muestra [avisos](notes/phase6-dialog-case.md#avisos-que-salen), pero funciona. En otra terminal, desde `a11y-intent-diff`:

```bash
unset STORYBOOK_URL
npm run compare -- dialog
```

También por MCP, desde Claude Code (`.mcp.json`).

## Qué no hace

- **No sustituye a axe ni a un lector de pantalla:** `compare` no mira el contraste ni sabe qué se oye.
- **Solo compara componentes con intención anotada:** `dialog`, `tabs`, `input-field` y, a medias, `button`.
- **Solo Chromium y React.** Ni páginas enteras ni CI.
- **No lo detecta todo:** a ciegas, encontró 3 de 4 fallos que pusimos en otra copia de SDS.

## Más

[Especificación](specs/spec.md), [origen de cada dato](notes/phase6-dialog-case.md), [informes](report/) y licencia [MIT](LICENSE)

</div>
