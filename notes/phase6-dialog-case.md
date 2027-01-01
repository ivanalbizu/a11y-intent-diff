# Fase 6: el caso del diálogo

**axe comprueba que el diálogo tenga nombre. La intención dice cuál.**

Medido el 2026-12-30 con el SDS público (`05525f7`) sin tocar y axe-core 4.14.1. Con Storybook 8.6.18, la que fija SDS, y con la 8.6.20, la que pone el README, sale lo mismo. Diseño en [plan.md](../specs/plan.md), «Fase 6: publicar».

Los comandos se ejecutan en la raíz del repo, con ese SDS en `sds/` y su Storybook en marcha. La receta es la segunda del [README](../README.md#pruébalo), la que instala SDS.

## La tabla

| Discrepancia | `compare` | ¿La ve axe, abierto? | Origen |
| --- | --- | --- | --- |
| 1. El título no da nombre al diálogo: controlled y body-bleed quedan sin nombre | Falla: `name.from` | **Sí**: `aria-dialog-name` | SDS |
| 2. La misma causa en `story-dialog`: el nombre sale del botón que lo abre | Falla: `name.from` | No: hay un nombre y la regla pasa | SDS |
| 3. Un clic fuera no lo cierra (las 3) | Falla: `dismiss:outside-click` | No | SDS |
| 4. Se llama «Open Dialog»; esperado, «Refund» (`story-dialog`) | Falla: `name` y `headings[0].text` | No | Nuestra anotación |
| 5. El foco pasa primero por Cerrar; esperado, el último (`story-dialog`) | Falla: `focusOrder` | No | Nuestra anotación |
| 6. La descripción no está enlazada (las 3) | Falla: `description.linked` | No | Nuestra anotación |
| 7. Escape no cierra (S3) | Falla: `dismiss:Escape` | No | Sembrado |
| 8. Título h2 en lugar de h3 (S4) | Falla: `headings[0].level` | No | Sembrado |
| 9. Los botones no muestran el foco (2-1) | Falla: `focus.visible` | No | Sembrado |
| 10. El foco inicial cae en «Amount» (2-3) | Falla: `focus.initial` | No | Sembrado |
| 11. «Cancel» no cierra (2-4) | Juicio: `dismiss.visibleButton:acción` | No | Sembrado |

Qué quiere decir cada origen:

- **SDS:** sale con el código público sin tocar, y es ese código el que pide lo que no consigue: el título como nombre y cerrar con un clic fuera.
- **Nuestra anotación:** SDS hace lo que escribieron sus autores. La diferencia es con la intención que decidimos nosotros, no Figma.
- **Sembrado:** solo sale en nuestras ramas de `sds/`, sin publicar. Medido en una copia de `seeded-bugs-2`. **Las filas 7 a 11 no van al README.**

## Datos del README: comandos

En cada fila, lo que va entre comillas invertidas en «Sale» aparece tal cual en la salida.

| Dato | Comando | Sale |
| --- | --- | --- |
| axe pide que el diálogo tenga nombre | `node -p "require('axe-core').getRules().find((r) => r.ruleId === 'aria-dialog-name').description"` | `Ensure every ARIA dialog and alertdialog node has an accessible name` |
| La intención dice cuál | `npm run intent -- dialog story-dialog` | `name: Refund` |
| Pide también de dónde sale el nombre, el orden de foco y que se cierre con un clic fuera | `npm run intent -- dialog story-dialog` | `name.from: title`, `focusOrder:`, `- outside-click` |
| Y el proyecto compara las tres cosas | `npm run compare -- dialog` | `- name.from ·`, `- focusOrder ·`, `- dismiss:outside-click ·` |
| La intención puede cambiar en cada story: esta no tiene valores propios, y `story-dialog`, sí | `npm run intent -- dialog story-dialog-controlled` | `values: sin datos` |
| El camino corto mide el Storybook público porque se lo dice `STORYBOOK_URL`; sin ella, el local | `grep -n STORYBOOK_URL core/storybook.ts` | `process.env.STORYBOOK_URL ?? 'http://localhost:6006'` |
| axe no tiene reglas para el orden del foco (WCAG 2.4.3), los encabezados y etiquetas descriptivos (2.4.6) ni el foco visible (2.4.7) | `node -p "['wcag243', 'wcag246', 'wcag247'].map((c) => require('axe-core').getRules([c]).length)"` | `[ 0, 0, 0 ]` |
| axe da 0 en las tres stories al cargar; abiertas, 0, 1 y 1 | `npm run axe -- dialog` | `story-dialog: 0 al cargar · 0 abierto`, `story-dialog-controlled: 0 al cargar · 1 abierto`, `story-dialog-body-bleed: 0 al cargar · 1 abierto` |
| SDS tiene tres stories del diálogo | `grep -c '^export const Story' sds/src/stories/primitives/Dialog.stories.tsx` | `3` |
| El 0 de `story-dialog` sale porque la regla se cumple | `npm run axe -- dialog` | `pasa: story-dialog (abierto)` |
| Esa regla es de buenas prácticas, no de WCAG | `npm run axe -- dialog` | `aria-dialog-name · serious · best-practice` |
| `compare` encuentra 6 fallos en las tres stories | `npm run compare -- dialog` | `Dialog · 3 stories: story-dialog, story-dialog-controlled, story-dialog-body-bleed`, `17 resultados: 6 fallan · 1 de juicio · 1 sin datos · 9 cumplen · 0 no aplican` |
| Las filas 1 y 2 son un fallo y la 4, dos: son 6 claves, no las 6 filas | `npm run compare -- dialog` | `- name.from ·`, `- dismiss:outside-click ·`, `- description.linked ·`, `- name ·`, `- headings[0].text ·`, `- focusOrder ·` |
| Filas 1 y 2: de dónde sale el nombre | `npm run compare -- dialog` | `story-dialog: aria-labelledby → button «Open Dialog» (fuera del componente); story-dialog-controlled: sin nombre; story-dialog-body-bleed: sin nombre` |
| `story-dialog` lo toma del botón porque se abre con `DialogTrigger`; las otras dos, no | `grep -n 'Label dialog by the trigger' sds/node_modules/react-aria-components/src/Dialog.tsx` | `as a fallback if there is no title slot` |
| Solo `story-dialog` usa `DialogButton`, que pone ese `DialogTrigger` | `grep -c '<DialogButton$' sds/src/stories/primitives/Dialog.stories.tsx; sed -n '65p' sds/src/ui/primitives/Dialog/Dialog.tsx` | `1`, `<DialogTrigger>` |
| Fila 3: el clic fuera | `npm run compare -- dialog` | `dismiss:outside-click · componente · D`, `real: sigue abierto` |
| Fila 4: el nombre y el título | `npm run compare -- dialog` | `esperado: «Refund»`, `real: «Open Dialog»` |
| Fila 5: el orden del foco (`Icon Button` es Cerrar) | `npm run compare -- dialog` | `esperado: Amount → Refund → Cancel → Icon Button`, `real: Icon Button → Amount → Refund → Cancel` |
| Fila 6: la descripción | `npm run compare -- dialog` | `real: aria-describedby ausente` |
| Filas 4 a 6: lo anotado no lo decidió SDS, que hace lo que escribieron sus autores. La X va la primera, el título es «Open Dialog» y nada enlaza la descripción | `sed -n '42,44p' sds/src/stories/primitives/Dialog.stories.tsx; grep -c describedby sds/src/ui/primitives/Dialog/Dialog.tsx sds/src/stories/primitives/Dialog.stories.tsx` | `<DialogClose`, `<DialogTitle>Open Dialog</DialogTitle>`, `<DialogDescription>`, `Dialog.tsx:0`, `Dialog.stories.tsx:0` |
| El botón que abre el diálogo queda tapado | El segundo de «La captura» | `tapado por el diálogo` |
| La descripción es el texto del reembolso, en las tres stories | `grep -c 'The refund will be reflected' sds/src/stories/primitives/Dialog.stories.tsx` | `3` |
| El navegador también prueba teclas y clics | `npm run compare -- dialog` | `clic en (5, 5)`, `primera vuelta tras abrir` |
| Cada resultado dice si lo decide el código (D) o pide juicio (J) | `npm run compare -- dialog` | `· D ·`, `· J ·` |
| Un ejemplo de juicio: de los botones que cierran, cuál cancela | `npm run compare -- dialog` | `visibles y cierran: button «Refund», button «Cancel»`, `qué botón cierra sin ejecutar la acción lo decide la skill` |
| El «sin datos» sale porque SDS no trae el MCP de Storybook | `npm run compare -- dialog` | `el Storybook MCP no responde` |
| Es el SDS público, en ese commit | `git -C sds rev-parse --short HEAD` | `05525f7` |
| Y sin cambios nuestros | `git -C sds diff --stat` | Nada |
| Filas 1 y 2, la causa: SDS marca el título para dar el nombre | `sed -n '83p' sds/src/ui/primitives/Dialog/Dialog.tsx` | `<TextHeading {...props} slot="title"` |
| pero `TextHeading` pinta un `Text` | `sed -n '238p' sds/src/ui/primitives/Text/Text.tsx` | `<RACText` |
| y React Aria espera un `Heading` | `grep -n 'Heading slot="title"' sds/node_modules/react-aria-components/src/Dialog.tsx` | `If a Dialog does not contain a <Heading slot="title">, it must have an aria-label or aria-labelledby` |
| Fila 3, la causa: SDS pide cerrar con un clic fuera (73), saca la prop (111) y no la pasa (116) | `sed -n '73p;111p;116p' sds/src/ui/primitives/Dialog/Dialog.tsx` | `<DialogModal isDismissable>`, `isDismissable,`, `<RACModalOverlay className={classNames} {...props}>` |
| El panel de Tabs recibe el foco y no lo muestra | `npm run compare -- tabs` | `real: sin cambio visible: tabpanel «Default»` |
| Es de SDS: le quita el contorno y no pone otro | `sed -n '46,49p' sds/src/ui/primitives/Tab/tab.css` | `outline: none;` |
| axe da 0 en esa story | `npm run axe -- tabs` | `story-tabs: 0 al cargar` |
| La realidad es el árbol de accesibilidad de un navegador | `npm run reality -- sds-primitives-dialog--story-dialog` | `dialog "Open Dialog" [focused, modal=false] (nombre: aria-labelledby)` |
| No sustituye a axe: el contraste tiene regla en axe | `node -p "require('axe-core').getRules(['wcag143']).map((r) => r.ruleId)"` | `color-contrast` |
| y `compare` no lo mira | `grep -ri contrast core/compare` | Nada |
| No sustituye a un lector de pantalla | `npm run compare -- input-field` | `si se oye lo decide un lector (Orca)` |
| Los informes dan 9 discrepancias en SDS sin fallos nuestros | `grep -oE '[0-9]+ discrepancias' report/*.md` | `dialog.md:5 discrepancias`, `tabs.md:3 discrepancias`, `input-field.md:1 discrepancias`, `button.md:0 discrepancias` |
| Hay intención de 4 componentes | `ls intent` | `button.json`, `dialog.json`, `input-field.json`, `tabs.json` |
| `button` va a medias: 7 de 12 comprobaciones quedan en «sin datos» | `npm run compare -- button` | `0 fallan · 0 de juicio · 7 sin datos · 4 cumplen · 1 no aplican` |
| Sin intención no hay comparación | `npm run compare -- card` | `No encuentro la intención de «card»` |
| El ejemplo no usa Figma ni Claude: el código solo se conecta a Storybook | `grep -rhoE 'https?://[a-z0-9.:/_-]+' core mcp` | `http://localhost:6006` |
| La skill no funciona con el SDS público: su Storybook no tiene MCP | `curl -s -o /dev/null -w '%{http_code}' http://localhost:6006/mcp` | `404` |

## Datos del README: archivos

| Dato | Archivo | Dice |
| --- | --- | --- |
| La intención la decidimos nosotros | `notes/phase1-annotation-sheet.md` | `Las decisiones son del usuario` |
| Fila 4, por qué «Refund»: el título de ahora no dice para qué es el diálogo | `report/dialog.md` | `no dice para qué es el diálogo` |
| Un plugin propio la exporta de Figma a un JSON | `intent/dialog.json` | `"exporter": "a11y-intent-export` |
| El plugin está en el repo | `figma-plugin/manifest.json` | `a11y-intent-export` |
| Claude pone el juicio, no lo que ya decidió el código | `.claude/skills/a11y-report/SKILL.md` | `El código ya decidió lo determinista (D). Esta skill aporta el juicio (J)` |
| Claude agrupa por causa y pone la severidad | `.claude/skills/a11y-report/SKILL.md` | `agrupar por causa, atribuir, juzgar los resultados J, proponer candidatas y asignar severidad` |
| El proyecto también es un servidor MCP, con tres herramientas | `mcp/server.ts` | `'get_intent'`, `'get_reality'`, `'compare'` |
| Claude Code las usa desde `.mcp.json` | `.mcp.json` | `"a11y-intent-diff"`, `mcp/server.ts` |
| La skill usa el MCP de Storybook | `.claude/skills/a11y-report/SKILL.md` | `test-run` |
| Solo Chromium | `core/reality/browser.ts` | `chromium.launch` |
| Node 26 | `package.json` | `"node": ">=26"` |
| Solo React; ni páginas enteras ni CI | `specs/spec.md` | `Frameworks distintos de React`, `Auditar páginas completas`, `Integración continua (CI)` |
| A ciegas detecta 3 de 4 fallos sembrados | `notes/phase4b-generalization.md` | `Fallos sembrados: 3 de 4 detectados` |
| Se pusieron en otra copia de SDS, sin que lo supiera quien medía | `specs/spec.md` | `ciego para la sesión que mide`, `Su registro queda fuera del repo hasta después de medir` |
| SDS es público y lo publica Figma, con licencia MIT | `sds/LICENSE` | `MIT License`, `Figma` |
| La licencia del proyecto también es MIT | `LICENSE` | `MIT License` |

La captura sale del primer comando de «La captura». La instalación, los avisos y las versiones de Storybook y Vite, de «La prueba desde cero».

## Lo que no va al README

- **Las filas 7 a 11 y «12 discrepancias reales»:** las primeras las sembramos nosotros, y de las 12 solo 5 son de SDS (plan.md, a).
- **«Hasta un 57 %»** (`spec.md`): viene de una fuente externa.
- **El plugin de tokens de SDS:** solo se ha visto en un Figma simulado.
- **Lo medido el 2026-12-29 con scripts desechables,** sin comando que lo repita: `story-dialog` también da 0 con las 105 reglas de axe y con el `test-run` oficial tras abrir el diálogo, y axe tampoco dice nada del panel de Tabs con el foco puesto en él.
- **macOS y Windows:** sin datos.
- **Que el cuarto fallo sembrado ya se detecta.** Salió del README el 2026-12-31, para hacer sitio. Llevó a comprobar el foco visible, y así se encontró el del panel de Tabs. Está en [phase4b-generalization.md](phase4b-generalization.md): `2-1 se detecta` y `La comprobación ya ha encontrado un fallo real fuera de la lista`.

## Controles

Para saber que ese 0 no es un fallo de la medición. Cada bloque deja las dos copias como estaban.

**1. Sin nombre, axe sí falla.** Se impide que el nombre del botón llegue al diálogo. Sale `story-dialog: 0 al cargar · 1 abierto`.

```bash
sed -i 's/<RACDialog className/<RACDialog slot={null} className/' sds/src/ui/primitives/Dialog/Dialog.tsx
npm run axe -- dialog story-dialog
git -C sds checkout src
```

**2. Sin abrir el diálogo, axe no ve nada.** Se vacían los pasos `open`. Sale 0 en las tres stories, y solo al cargar.

```bash
sed -i 's/^    open:$/    open: []/; /^      - click: trigger$/d; /^      - waitFor: root$/d' links/dialog.yaml
npm run axe -- dialog
git checkout links
```

**3. Con un nombre equivocado, axe sigue en 0.** El botón pasa a llamarse «Menu». Sale `story-dialog: 0 al cargar · 0 abierto`, y `compare` dice que el diálogo se llama «Menu» y su título, «Open Dialog».

```bash
sed -i 's/label="Open Dialog"/label="Menu"/' sds/src/stories/primitives/Dialog.stories.tsx
sed -i 's/name: Open Dialog/name: Menu/' links/dialog.yaml
npm run axe -- dialog story-dialog
npm run compare -- dialog story-dialog
git checkout links && git -C sds checkout src
```

## El comando axe

`npm run axe -- <componente> [story]` pasa axe por cada story al cargar y, si `links/` tiene pasos `open`, también después de abrirla. Todo es determinista. De la intención solo lee qué stories hay.

- **Usa las mismas reglas que el addon de Storybook.** En nuestra rama sin sembrar (Storybook 11) se pidió al addon su resultado en la misma página: en 5 stories y 8 estados, las mismas reglas fallan, pasan y quedan por revisar.
- **`button` tarda 20 s** y deja `story-button-icon-only` en «sin datos»: esa story la añadimos nosotros y el SDS público no la tiene.
- **`compare` da lo mismo que antes** de compartir con él la elección de stories. Solo varían los ids aleatorios de React Aria.

## La captura

![Diálogo de SDS abierto en una página vacía. Arriba, una X para cerrarlo. Debajo, el título «Open Dialog», un texto sobre cuándo llega el reembolso, el campo «Amount» y los botones «Refund» y «Cancel».](../docs/dialog-open.png)

`docs/dialog-open.png` es `story-dialog` abierta, con el SDS público sin tocar. El README usa la misma imagen con el mismo texto alternativo. Para rehacerla:

```bash
mkdir -p docs
node --input-type=module <<'EOF'
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 800, height: 450 }, deviceScaleFactor: 2 });
await page.goto('http://localhost:6006/iframe.html?id=sds-primitives-dialog--story-dialog&viewMode=story');
await page.getByRole('button', { name: 'Open Dialog' }).click();
await page.getByRole('dialog').waitFor();
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'docs/dialog-open.png' });
await browser.close();
EOF
```

Qué da el texto alternativo a cada fila de la tabla que va al README:

| Fila | Lo que hace falta saber | En el texto |
| --- | --- | --- |
| 1 y 2 | El diálogo tiene un título a la vista | «el título «Open Dialog»» |
| 3 | Hay sitio fuera del diálogo donde hacer clic | «en una página vacía» |
| 4 | El título no dice para qué es; «Refund», sí | «Open Dialog», «Refund» y «cuándo llega el reembolso» |
| 5 | Qué controles hay, en qué orden se ven y dónde está Cerrar | La X, arriba; después «Amount», «Refund» y «Cancel» |
| 6 | Hay una descripción | «un texto sobre cuándo llega el reembolso» |

- **La descripción no estaba en la tarea,** que pedía el título, el campo, los botones y la X. Sin ella, la fila 6 no se entiende.
- **El botón que abre el diálogo no se ve:** queda justo detrás. Que dice lo mismo que el título lo cuenta la fila 2 del README, con palabras y para todos.
- **Que queda detrás se midió después,** en la subtarea 10. Sin las dos líneas que abren el diálogo, el mismo comando dice `a la vista`:

  ```bash
  node --input-type=module <<'EOF'
  import { chromium } from 'playwright';
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
  await page.goto('http://localhost:6006/iframe.html?id=sds-primitives-dialog--story-dialog&viewMode=story');
  const opener = await page.getByRole('button', { name: 'Open Dialog' }).elementHandle();
  await opener.click();
  await page.getByRole('dialog').waitFor();
  console.log(await opener.evaluate((el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return document.elementFromPoint(x + width / 2, y + height / 2).closest('[role=dialog]') ? 'tapado por el diálogo' : 'a la vista';
  }));
  await browser.close();
  EOF
  ```

- **La letra es Inter y viene de Google Fonts.** Sin conexión, la imagen sale con otra.

## El README

- **Tiene 450 palabras, justo el tope.** La cuenta deja fuera las tablas y los bloques de código, e incluye el resumen en inglés, el texto alternativo y las marcas de Markdown:

  ```bash
  awk '/^```/{c=!c;next} !c && !/^\|/' README.md | wc -w
  ```

- **Desde el 2026-12-31 empieza por el camino corto,** el del Storybook público, y dice qué distingue a este proyecto. Lo que salió para hacer sitio está en [plan.md](../specs/plan.md), fase 6, d. Pide bash o zsh por `export` y `unset`. Los dos están en el manual de zsh, pero aquí solo se ha probado bash.
- **Lleva marcado el idioma:** el texto, en `<div lang="es">`, y el resumen, en `<p lang="en">`. GitHub sirve sus páginas con `lang="en"`. Sin la marca, un lector de pantalla que siga `lang` leería el README con voz inglesa. Se comprobó con su API de Markdown que respeta `lang`, aunque quita `style` y `onclick`. Los bloques de salida van sin nombre de lenguaje, porque GitHub convierte `text` en `lang="text"`.
- **Los comandos van sin comentarios detrás.** En zsh, la terminal de macOS, `#` no abre un comentario al pegar (`INTERACTIVE_COMMENTS`, apagada de serie según su manual; sin probar aquí). `npm run compare -- dialog # nota` buscaría una story llamada «#».
- **Tres pruebas de lectura (2026-12-30),** con tres sesiones nuevas, solo con el README y sin la imagen. Las tres contestaron bien a las 5 preguntas y explicaron bien las 6 filas.
  - **La primera** marcó 22 frases con dudas. Se corrigieron 20, y por eso la tabla enfrenta ahora intención y realidad.
  - **La segunda** marcó 16. Se retocaron solo las ambiguas, sobre todo las que habían frenado también a la primera: qué queda por juzgar si hay un botón «Cancel» y para qué hace falta el MCP de Storybook. Ese retoque y los cambios de las subtareas 7 y 9 los leyó ya la tercera.
  - **La tercera** (subtarea 10) leyó el README publicado, el de `7a8a137`, sin que se le pidieran dudas. Lo que contaba como acierto se escribió antes de ver su respuesta. En las filas 3 y 6 contestó que el README no dice por qué axe no las detecta. Es verdad: solo lo explica para el nombre y el orden de foco. No es un error de lectura, y el README se queda como está.
  - **Quedan fuera a propósito** qué sale con `tabs` e `input-field` y en qué se diferencian las tres stories. Lo segundo está arriba (`DialogTrigger`), pero en el README parecería que la causa es el botón y no el título.
  - **Sin datos:** por qué la X de cerrar debe ir la última. La ficha de anotación no lo dice.
  - **Las tres son anteriores a los cambios del 2026-12-31.** El README de ahora no lo ha leído nadie de fuera.

## La prueba desde cero

Hecha el 2026-12-30 (subtarea 7) en Linux, con Node 26.15.0 y npm 11.21.3. **Los 14 comandos del README terminan bien y sus 6 líneas de salida salen tal cual.**

- **Se hizo dos veces.** La primera, con los 13 comandos de entonces, también salió bien, pero descubrió que el README hacía arrancar un Storybook con fallos de seguridad. Se añadió la línea `npm install --no-save` y se repitió entera, con las mismas cifras. Lo que sigue es la segunda.
- **Los comandos salen del README con un script,** que los escribe sin cambiarlos en dos terminales.
- **El primer `git clone` leyó de la copia local** (`54fdefe`), porque en GitHub faltaban 26 commits. **Ya se ha probado también desde GitHub** (`46b31d4`, el mismo día, subtarea 9): los 14 comandos, las 6 líneas, las cifras de las dos tablas y los avisos salen igual. Las comprobaciones sueltas que van detrás de las tablas no se repitieron. Después se retocó el README, sin cambiar ningún comando, y la prueba entera con la copia local volvió a salir igual.
- **La carpeta de navegadores estaba vacía** (`PLAYWRIGHT_BROWSERS_PATH`).
- **Solo en este equipo,** Storybook necesita `NODE_OPTIONS=--report-exclude-network` ([phase0-environment.md](phase0-environment.md)). Se puso como variable de entorno y solo para ese comando.

| Comando | ¿Termina bien? | La línea que lo demuestra |
| --- | --- | --- |
| `git clone https://github.com/ivanalbizu/a11y-intent-diff.git` | Sí | `Clonando en 'a11y-intent-diff'...` |
| `cd a11y-intent-diff` | Sí | Sin salida |
| `npm ci` | Sí | `added 103 packages, and audited 104 packages` |
| `npx playwright install --only-shell chromium` | Sí | `Chrome Headless Shell 160.0.8195.19 (playwright chromium-headless-shell v1259) downloaded to …` |
| `git clone https://github.com/figma/sds.git sds` | Sí | `Resolviendo deltas: 100% (552/552), listo.` |
| `git -C sds checkout 05525f7` | Sí | `HEAD está ahora en 05525f7` |
| `cd sds` | Sí | Sin salida |
| `npm ci` | Sí | `added 611 packages, and audited 612 packages` |
| `npm install --no-save storybook@8.6.20 vite@6.4.6` | Sí | `changed 8 packages, and audited 612 packages` |
| `npm run storybook` | Arranca y se queda en marcha | `Storybook 8.6.20 for react-vite started` |
| `npm run compare -- dialog` | Sí | `17 resultados: 6 fallan · 1 de juicio · 1 sin datos · 9 cumplen · 0 no aplican`, y la otra línea del README |
| `npm run axe -- dialog` | Sí | `- story-dialog: 0 al cargar · 0 abierto`, y las otras tres del README |
| `npm run intent -- dialog story-dialog` | Sí | `name: Refund` |
| `npm run reality -- sds-primitives-dialog--story-dialog` | Sí | `dialog "Open Dialog" [focused, modal=false] (nombre: aria-labelledby)` |

Lo que dice el texto también se cumple: `tabs` e `input-field` funcionan y `button`, a medias.

| Componente | `npm run compare` | `npm run axe` |
| --- | --- | --- |
| `tabs` | `12 resultados: 4 fallan · 0 de juicio · 1 sin datos · 7 cumplen · 0 no aplican` | `story-tabs: 0 al cargar` |
| `input-field` | `10 resultados: 1 fallan · 1 de juicio · 0 sin datos · 6 cumplen · 2 no aplican` | `story-input-field: 0 al cargar` |
| `button` | `12 resultados: 0 fallan · 0 de juicio · 7 sin datos · 4 cumplen · 1 no aplican` | `story-button: 0 al cargar`, `story-button-icon-only: sin datos` |

- **Pegar el primer bloque de golpe,** como quien usa el botón de copiar de GitHub, también funciona.
- **El servidor MCP** arranca con lo que dice `.mcp.json`, enseña sus tres herramientas y `compare` da las mismas cifras.
- **La caché de npm no tapaba nada:** con otra vacía, los dos `npm ci` también terminan bien, y los 8 paquetes de la línea `npm install` están en el registro.
- **El resto de comandos de esta nota,** repetidos con Storybook 8.6.20, da lo mismo: las dos tablas de datos, los tres controles y la captura. Solo se cambió uno, el que mira si `sds/` tiene cambios.
- **`npm run compare -- dialog` tarda unos 23 s sin mostrar nada,** también la segunda vez.

**Repetida el 2026-12-31 con los dos caminos,** en una carpeta nueva y con la de navegadores vacía. Los 17 comandos del README terminan bien y las 6 líneas salen tal cual, con el primer clone desde la copia local. Desde GitHub (`65853de`), el mismo día, sale igual.

- **Los tres comandos nuevos** son `export STORYBOOK_URL=…`, `unset STORYBOOK_URL` y el segundo `npm run compare -- dialog`.
- **El camino corto dio sus resultados sin `sds/`,** que se clona después.
- **El segundo `compare` midió el Storybook local,** y su salida es la del primero. Solo cambian los ids aleatorios de React Aria.
- **`tabs`, `input-field` y `button` dan las cifras de la tabla en los dos sitios,** el público y el local.
- **npm cuenta ahora 33 vulnerabilidades en SDS,** no 35. La lista de avisos cambia de un día a otro.

**Repetida otra vez el 2026-12-31, con la línea que dice qué Storybook se ha medido.** Los 17 comandos terminan bien y las 6 líneas salen tal cual y seguidas. La dirección es la pública en el camino corto y `http://localhost:6006` en el largo. El primer clone fue desde la copia local. Desde GitHub (`544a105`), el mismo día, sale igual.

- **`button` dio una vez otra cifra en el público:** 8 en «sin datos» y 3 cumplen, en vez de 7 y 4. `focus.visible` quedó en «sin datos» porque el botón «se movió al recibir el foco». No se repitió en 14 intentos, 7 con el código anterior y 7 con el nuevo, 12 de ellos en tandas de seis a la vez, ni en la prueba desde GitHub. La causa: sin datos.

### Avisos que salen

Ninguno impide seguir.

| Al ejecutar | Aviso | Qué es |
| --- | --- | --- |
| `npx playwright install` | `your OS is not officially supported by Playwright` | Sale en los sistemas que Playwright no reconoce, como el Flatpak de este equipo. Baja la versión de Ubuntu 24.04 y funciona. No sale en Windows, macOS 14 o posterior, Ubuntu 22.04, 24.04 y 26.04 ni Debian 12 y 13 |
| `git -C sds checkout` | `detached HEAD` | Lo normal al ir a un commit |
| `npm ci` en `sds/` | `1 package has install scripts not yet covered by allowScripts` | npm no ejecuta el script de esbuild. Storybook arranca sin él |
| `npm ci` en `sds/` | 6 `deprecated` y `35 vulnerabilities` | Son las versiones que fija SDS. Las que afectan a lo que se arranca las corrige la línea siguiente del README |
| `npm run storybook` | Paquetes `incompatible with Storybook 8.6.20` | SDS fija cinco paquetes de Storybook en la 8.6.14. Funcionan |
| `npm run storybook` | `No story files found for the specified pattern: src/stories/**/*.mdx` | SDS no tiene archivos `.mdx`. Sus 60 stories son `.tsx` y salen todas |
| `npm run storybook` | `DeprecationWarning` y telemetría | El primero es de Node. El segundo enlaza cómo desactivarla |
| `compare` y `axe` con `button` | `Timeout 20000ms exceeded` | Esperan 20 s a `story-button-icon-only`, que añadimos nosotros y el SDS público no tiene |

### Por qué el README cambia Storybook y Vite

SDS fija Storybook 8.6.18 y Vite 6.4.1, que tienen fallos de seguridad conocidos en lo que el README hace arrancar:

- **[GHSA-f2ph-cmg5-wxc8](https://github.com/advisories/GHSA-f2ph-cmg5-wxc8), crítico:** con Storybook abierto en el navegador, una web maliciosa puede cambiar archivos del proyecto.
- **[GHSA-px85-f4q5-jh77](https://github.com/advisories/GHSA-px85-f4q5-jh77), alto:** otro equipo de la misma red puede inyectar código. La 8.6.18 escucha en toda la red.
- **[GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7), crítico:** permite ejecutar código en un Vite abierto a la red. Sin comprobar si llega a través de Storybook.

Se corrigen en Storybook 8.6.19 y Vite 6.4.6, y Storybook pide no arrancar versiones anteriores. El `main` del SDS público sigue en `05525f7`, así que no hay otro commit que lo arregle. Por eso el README los sustituye tras `npm ci`. Lo probado, en copias:

| En `sds/` | Resultado |
| --- | --- |
| `npm install --no-save storybook@8.6.20 vite@6.4.6`, **la del README** | **Corrige los tres y salen las 6 líneas del README.** Escucha solo en el propio equipo. No cambia ningún archivo de SDS, pero al arrancar aparece `.storybook/storybook.lock` |
| `npm audit fix` | Pone hoy esas mismas dos versiones y salen las 6 líneas. Cambia 75 paquetes, otro día pueden ser otros, y termina con error porque quedan 15 vulnerabilidades |
| `npm audit fix --force` | Mezcla Storybook 7, 8 y 11 y **no arranca** |
| `npm run storybook -- --host localhost`, con la 8.6.18 | Salen las 6 líneas y deja de escuchar en la red. No corrige el primer fallo |

`--no-save` deja `package.json` y el lockfile de SDS como están. Por eso `npm audit`, que lee el lockfile, sigue avisando de las versiones antiguas.

## Los informes

Los generó el 2026-12-30 una sesión nueva, en una copia del repo sin `notes/`, `plan.md`, `tasks.md` ni los informes anteriores (subtarea 4). Salió justo la previsión de plan.md, e: 9 discrepancias, 2 huecos, 1 candidata y 1 juicio pendiente. Ninguna es de las sembradas.

| Origen | Discrepancias |
| --- | --- |
| SDS (4) | Dialog #1 nombre, Dialog #4 clic fuera, Tabs #1 el panel no muestra el foco, Tabs #3 «Nuetral» |
| Nuestra anotación (5) | Dialog #2 «Refund», Dialog #3 descripción, Dialog #5 orden del foco, Tabs #2 grupo sin nombre, Input field #1 `autocomplete` |

- **Frente a [seeded-bugs.md](seeded-bugs.md):** están las 12 reales, con la severidad de siempre. Dialog #1 junta la 1 y la 2; la 9 es el hueco H1 de Button y la 10, la candidata C1.
- **Lo que añaden a estas notas se comprobó aparte,** en el navegador y con TypeScript: la fila «Jake» de body-bleed sí muestra el foco, `InputField` acepta `autoComplete`, y `Button` rechaza `isPending` en su tipo aunque funciona si se fuerza.
- **`npm run marks`** pasa con ellos; con los de la fase 4 fallaba.
- **Las capturas de `reality/` tenían el mismo problema** (subtarea 4b): eran de la rama `seeded-bugs`. Las 6 nuevas salen de la misma copia que los informes, y las únicas sondas que fallan en ellas son de SDS: el clic fuera y el foco del panel de Tabs.

## La revisión antes del primer push

Hecha el 2026-12-30 (subtarea 8) sobre los 28 commits que faltaban en GitHub. Primero, búsquedas en cada línea añadida o quitada en cada commit, en los mensajes y en los autores. Después, el diff entero leído por bloques.

| Qué se buscó | Resultado |
| --- | --- |
| Correos y autores | Solo la dirección noreply de GitHub, que ya era pública, y la de la línea `Co-Authored-By` |
| Claves, tokens, contraseñas e IP | 0 |
| Datos personales o de una empresa | 0 |
| Rutas locales | El nombre de un disco, dos rutas de Windows y una carpeta temporal. Ya no están en los archivos, pero siguen en commits anteriores. `../a11y-intent-diff-sealed/`, donde estuvo el registro sellado, se queda: ya era pública |
| Clave del archivo de Figma | Se queda: ya era pública, y el archivo está cerrado desde el 2026-12-30 |
| Enlaces entre archivos y a apartados | Ninguno roto |

La lectura sacó 14 puntos dudosos. Se corrigieron 13: frases que ya no eran verdad, fallos que no decían de quién eran, una afirmación más firme que su prueba, y rutas y redacción. El otro se dejó como estaba. Las decisiones están en [tasks.md](../specs/tasks.md), fase 6, subtarea 8.

**Los dos commits siguientes,** `46b31d4` y `7a8a137`, se revisaron igual en la subtarea 10: los dos diffs leídos enteros y las mismas búsquedas, probadas antes con un ejemplo de cada cosa. No salió nada que no estuviera ya decidido.

## Lo publicado, visto en GitHub

Hecho el 2026-12-30 (subtarea 9) sobre `46b31d4`, sin iniciar sesión, con la ventana a 1280 px y a 390 px.

| Qué se miró | Resultado |
| --- | --- |
| README | GitHub reconoce la licencia MIT, respeta los dos `lang` y enseña la captura con su texto alternativo entero. El árbol de accesibilidad da la tabla con sus cabeceras |
| Esta nota, `seeded-bugs.md` y `report/dialog.md` | Si una tabla no cabe, se desplaza ella y no la página. En `report/dialog.md` se probó con el teclado: Tab llega a la tabla y las flechas la mueven |
| `report/seeded-bugs-2/` | Al abrir la carpeta sale su README, y los cuatro informes empiezan por el aviso |
| 31 enlaces externos distintos | 30 llevan a lo que dice el texto y uno está roto. El de `Dialog.tsx#L73-L116` marca esas 44 líneas en `05525f7` |
| Los 9 enlaces internos del README y los 7 que van a un apartado | Todos llegan, también los tres con tildes |
| 4 enlaces al archivo de Figma | Piden registrarse o iniciar sesión, como se esperaba |

Lo que salió:

- **Un enlace roto:** figma-linux en Flathub (`references.md`). La página responde 200, pero dice «This application has been delisted». Se quitó.
- **Un dato que no era verdad:** `references.md` decía que Figma Console MCP «no lee anotaciones». Su documentación tiene `figma_get_annotations`, y [phase3-research.md](phase3-research.md) ya lo había visto en el código. Corregido.
- **GitHub pone `lang="text"` a los bloques marcados como `text`.** Los dos bloques de salida del README perdían así el español, y axe daba `valid-lang` (serious, WCAG 3.1.2). Sin esa marca heredan el `es` y axe no da nada.
- **En un móvil no se ve de quién es cada fallo.** La columna «Origen de la diferencia» queda fuera. Entre 390 y 412 px, además, el corte cae entre dos columnas y no se nota que falta una. Ahora las viñetas de debajo dicen también qué filas son de cada uno.
- **Las demás páginas salen con `lang="en"`.** Solo el README lleva marcado el español. Las notas, las specs y los informes, no. Se queda así.
- **La última columna de los informes,** «Claves (tipo)», queda fuera a 1280 px. La tabla de `report/dialog.md` mide 1054 px y GitHub le da 1012 como mucho. Se queda así.

Las decisiones están en [tasks.md](../specs/tasks.md), fase 6, subtarea 9.

**El README de los dos caminos se miró igual el 2026-12-31** (`65853de`). Respeta los dos `lang`, la captura carga con su texto alternativo y los enlaces nuevos llegan. La tabla de `references.md` cabe a 1280 px. A 390 px se desplaza ella y no la página.

## Más medidas del caso

Hechas el 2026-12-30. Solo están las que no salen en las tablas del README.

### En el Storybook público

**Los fallos de SDS se ven sin instalar nada,** en [su Storybook](https://figma.github.io/sds/storybook/). Los comandos del proyecto también sirven ahí y dan las mismas cifras que en local. Antes hay que decirles dónde está:

```bash
export STORYBOOK_URL=https://figma.github.io/sds/storybook
```

| Dato | Comando | Sale |
| --- | --- | --- |
| Las mismas cifras que en local | `npm run compare -- dialog` | `17 resultados: 6 fallan · 1 de juicio · 1 sin datos · 9 cumplen · 0 no aplican` |
| Dos stories sin nombre y una con el del botón | `npm run compare -- dialog` | `story-dialog: aria-labelledby → button «Open Dialog» (fuera del componente); story-dialog-controlled: sin nombre; story-dialog-body-bleed: sin nombre` |
| El clic fuera no cierra ninguna | `npm run compare -- dialog` | `dismiss:outside-click · componente · D`, `real: sigue abierto` |
| axe da 0 al cargar en las tres; abiertas, 0, 1 y 1 | `npm run axe -- dialog` | `story-dialog: 0 al cargar · 0 abierto`, `story-dialog-controlled: 0 al cargar · 1 abierto`, `story-dialog-body-bleed: 0 al cargar · 1 abierto` |
| El panel de Tabs recibe el foco y no lo muestra | `npm run compare -- tabs` | `real: sin cambio visible: tabpanel «Default»` |
| axe da 0 en esa story | `npm run axe -- tabs` | `story-tabs: 0 al cargar` |
| Ese Storybook es del 2 de octubre de 2026 | `curl -sI https://figma.github.io/sds/storybook/iframe.html` | `Fri, 02 Oct 2026` |
| Y `05525f7`, el commit que medimos, también | `git -C sds log -1 --format=%cs 05525f7` | `2026-10-02` |
| axe es el motor de Lighthouse | `npm view lighthouse dependencies.axe-core` | `4.14.1` |
| Y el del addon de accesibilidad de Storybook | `npm view @storybook/addon-a11y dependencies.axe-core` | `^4.2.0` |

### El botón «Menu»

**Si el botón cambia de nombre, el diálogo también.** Su título no cambia y axe sigue en 0. Es el control 3 sin tocar código: basta con cambiar el `aria-label` en el navegador antes de abrir el diálogo. El mismo comando enseña que, solo con las reglas WCAG A y AA, axe da 0 en las tres.

```bash
node --input-type=module <<'EOF'
import axeCore from 'axe-core';
import { chromium } from 'playwright';
const url = 'https://figma.github.io/sds/storybook/iframe.html?viewMode=story&id=sds-primitives-dialog--';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const look = async (story, label) => {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const devtools = await page.context().newCDPSession(page);
  const inConsole = async (expression) =>
    (await devtools.send('Runtime.evaluate', { expression, includeCommandLineAPI: true })).result.value;
  await page.goto(url + story);
  const button = page.locator('#storybook-root button');
  await button.waitFor();
  if (label) await inConsole(`document.querySelector('#storybook-root button').ariaLabel = '${label}'`);
  await button.click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  const name = await inConsole(`getAccessibleName(document.querySelector('[role="dialog"]'))`);
  const title = await dialog.getByRole('heading').first().innerText();
  await page.evaluate(axeCore.source);
  const failing = (options) =>
    page.evaluate(async (o) => (await axe.run(document, o)).violations.map((v) => v.id).join() || '0', options);
  const usual = await failing({ rules: { region: { enabled: false } } });
  const wcag = await failing({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
  return `${story}${label ? ` con el botón «${label}»` : ''} · nombre: ${name || 'ninguno'} · título: ${title} · axe: ${usual} · axe, solo WCAG A y AA: ${wcag}`;
};
console.log((await Promise.all([
  look('story-dialog'),
  look('story-dialog', 'Menu'),
  look('story-dialog-controlled'),
  look('story-dialog-body-bleed'),
])).join('\n'));
await browser.close();
EOF
```

```
story-dialog · nombre: Open Dialog · título: Open Dialog · axe: 0 · axe, solo WCAG A y AA: 0
story-dialog con el botón «Menu» · nombre: Menu · título: Open Dialog · axe: 0 · axe, solo WCAG A y AA: 0
story-dialog-controlled · nombre: ninguno · título: Open Dialog · axe: aria-dialog-name · axe, solo WCAG A y AA: 0
story-dialog-body-bleed · nombre: ninguno · título: Open Dialog · axe: aria-dialog-name · axe, solo WCAG A y AA: 0
```

El script usa dos líneas que también se pueden pegar en la consola de Chrome, en la página de la story. La primera, antes de pulsar el botón. La segunda, después: da `'Menu'`.

```js
document.querySelector('#storybook-root button').ariaLabel = 'Menu';
getAccessibleName(document.querySelector('[role="dialog"]'));
```

### Las dos causas del clic fuera

**Pasar `isDismissable` no basta.** `DialogModal` no se la pasa a React Aria, y además `.dialog-container`, que es el modal, ocupa toda la ventana: ningún clic cae fuera. Medido en las tres stories, en un clon temporal de SDS:

| Qué se cambia | Dónde cae el clic | `dismiss:outside-click` |
| --- | --- | --- |
| Nada | `div.dialog-container (1280×720, toda la ventana; contiene la raíz)` | Falla: `sigue abierto` |
| Solo la prop | Lo mismo | Falla: `sigue abierto` |
| Solo el CSS | `div.dialog-backdrop` | Falla: `sigue abierto` |
| Las dos cosas | `div.dialog-backdrop` | Cumple |

La primera causa está en las líneas 111 y 116 de `Dialog.tsx`; la segunda, en las 1 a 11 de `dialog.css`. Primero, solo la prop:

```bash
sed -i '116s/{\.\.\.props}/isDismissable={isDismissable} {...props}/' sds/src/ui/primitives/Dialog/Dialog.tsx
npm run compare -- dialog
```

Después, también el CSS. Sin el bloque anterior, este da la fila «Solo el CSS»:

```bash
printf '.dialog-container { pointer-events: none; }\n.dialog { pointer-events: auto; }\n' >> sds/src/ui/primitives/Dialog/dialog.css
npm run compare -- dialog
```

`git -C sds checkout src` lo deja como estaba.

### Los arreglos de los issues

Con el código que proponen los issues [66](https://github.com/figma/sds/issues/66), [67](https://github.com/figma/sds/issues/67) y [68](https://github.com/figma/sds/issues/68), puesto en ese clon:

| Comando | Sale |
| --- | --- |
| `npm run compare -- dialog` | `name.from` y `dismiss:outside-click` pasan a «Cumplen» |
| `npm run axe -- dialog` | `0 al cargar · 0 abierto` en las tres |
| `npm run compare -- tabs` | `focus.visible` pasa a «Cumplen» |

**`compare` daba entonces un falso positivo.** Decía que el diálogo no era modal (`type`, `fondo expuesto: 1 de 2`), y lo es: el resto de la página sigue `inert`. Lo que contaba es un botón oculto que React Aria pone dentro del modal cuando recibe `isDismissable`. El fallo era nuestro, de `background` en `core/reality/capture.ts`, y no del arreglo.

Corregido el 2026-12-31: `links/dialog.yaml` dice cuál es la caja del modal (`modal`), y solo cuenta como fondo lo que queda fuera. La regla está en [plan.md](../specs/plan.md), «Ajustes al implementar». `npm run compare -- dialog`, solo con el arreglo del issue 67:

| Código | Fallan | Cumplen | `type` |
| --- | --- | --- | --- |
| Anterior | 6 | 9 | Falla: `fondo expuesto: 1 de 2` |
| Con `modal` | 5 | 10 | Cumple: `fondo expuesto: 0 de 1` |

- **Sigue viendo el fallo de verdad.** Si a la página de esas tres stories se le quita `inert`, `type` falla en las tres, y la evidencia dice `expuesto: button «Open Dialog»`. Se midió con un script desechable. Lo que queda en el repo son las siete páginas de `core/reality/background.test.ts`.
- **Lo demás no cambia.** Con el SDS público y con `seeded-bugs-2`, los cuatro componentes dan los mismos resultados con el código anterior y con el nuevo.

**Los tres issues se revisaron otra vez, frase por frase, y no hay nada que corregir.** Las líneas que enlazan son las que dicen, React Aria avisa en desarrollo en las dos stories sin nombre y no en la tercera, y su nivel por defecto es `h2`. Con los arreglos, TypeScript da los mismos 7 errores que ya tenía SDS.

Faltó mirar antes quién más usa esas piezas. `DialogModal` está también en el menú móvil de la cabecera (`Headers.tsx`), que no tiene story. Comparado en la aplicación a 390 px, con los arreglos hace lo mismo que sin ellos.

### Probarlo sin instalar SDS

Es el camino corto del [README](../README.md#pruébalo) desde el 2026-12-31. Se probó antes en un clon nuevo de GitHub, sin `sds/` y con la carpeta de navegadores de Playwright vacía. Hasta el primer resultado tarda de medio minuto a casi tres, según la descarga del navegador.

| Comando | Sale |
| --- | --- |
| `npm run compare -- dialog` | `17 resultados: 6 fallan · 1 de juicio · 1 sin datos · 9 cumplen · 0 no aplican` |
| `npm run compare -- tabs` | `12 resultados: 4 fallan · 0 de juicio · 1 sin datos · 7 cumplen · 0 no aplican` |
| `npm run compare -- input-field` | `10 resultados: 1 fallan · 1 de juicio · 0 sin datos · 6 cumplen · 2 no aplican` |
| `npm run compare -- button` | `12 resultados: 0 fallan · 0 de juicio · 7 sin datos · 4 cumplen · 1 no aplican` |
| `npm run axe -- dialog` | `0 al cargar · 0 abierto`, `0 al cargar · 1 abierto`, `0 al cargar · 1 abierto` |

- **`STORYBOOK_URL` se queda puesta en esa terminal.** Si luego se instala SDS y se lanza ahí `compare`, sigue midiendo el Storybook público, y con las mismas cifras no se nota. Por eso el README pone `unset STORYBOOK_URL` justo antes del segundo `compare`. Desde el 2026-12-31, además, la primera línea de `compare` y de `axe` lo dice: `Storybook: https://figma.github.io/sds/storybook`. La de `reality` también, con un `#` delante. El README no la enseña, porque cambia de un camino a otro.
- **Solo en Linux y con bash.** En macOS y Windows, sin datos.

### El informe con otro Storybook

`/a11y-report` junta lo que dice `compare` con axe y el manifest. `compare` mide el Storybook que diga `STORYBOOK_URL`; axe (`test-run`) y el manifest (`docs-show`) salen siempre del local. Desde el 2027-01-01, la skill para si no son el mismo. La regla está en [plan.md](../specs/plan.md), «Skill de juicio de la fase 4», a.

Se probó ese día con `/a11y-report input-field` en dos sesiones nuevas de Claude Code 2.1.358, con el Storybook local en marcha y `sds/` en `seeded-bugs-2`:

| Dato | Con `STORYBOOK_URL` en el público | Sin la variable |
| --- | --- | --- |
| Primera línea de `compare` | `Storybook: https://figma.github.io/sds/storybook` | `Storybook: http://localhost:6006` |
| Llamadas al MCP de Storybook | Ninguna | `test-run`, `docs-show` y `docs-show-story` |
| Qué hace | Para, dice las dos direcciones y cómo arreglarlo | Escribe el informe |
| `report/input-field.md` | No cambia | 3 discrepancias, con los niveles, severidades y claves del [informe guardado de esa rama](../report/seeded-bugs-2/input-field.md) |

- **Las llamadas salen del registro de cada sesión,** el `.jsonl` que guarda Claude Code, y no de lo que ella cuenta.
- **Ninguna de las dos abrió `specs/` ni `notes/`,** donde está escrito lo que tenía que pasar.
- **Es una ejecución de cada caso.** La regla es una instrucción, así que no es una garantía.

### Lo que se oye

Con el diálogo de `story-dialog`, el 2026-12-13. Detalle en [phase1-findings.md](phase1-findings.md).

| Dato | Dice |
| --- | --- |
| NVDA, al abrirlo, lee primero el nombre y después el título | `Al abrir: «Open Dialog», «botón Dismiss dialog», «encabezado nivel 3 Open Dialog»` |
| Orca lee el nombre y sigue con la descripción | `Al abrir: «Open Dialog The refund will be… Amount clickable.»` |

### Lo que no tiene un comando que lo repita

- **Que Storybook deje las violaciones en avisos** cuando una `play` abre el diálogo: depende de nuestra rama de `sds/`.
- **El aviso de React Aria en la consola:** solo sale en desarrollo (`process.env.NODE_ENV !== 'production'`, línea 110 de su `Dialog.tsx`). En el Storybook público no se ve.
- **Que un clic dentro no cierre el diálogo arreglado** (issue 67): es verdad en las tres, pero se midió con un script desechable.
- **Qué se oiría con el botón «Menu»:** sin datos.

## Lo aprendido

- **Un 0 de axe puede significar dos cosas:** que la regla pasa o que no había nada que mirar. Con el diálogo cerrado es lo segundo. Por eso el comando dice también dónde pasa la regla.
- **Un control también se comprueba.** El primer intento del control 1 dio 0: quitaba el atributo al montar y React Aria lo volvía a poner. Se vio al mirar el nombre en el árbol, no el resultado de axe.
- **Hay que probar también un caso que axe sí ve.** Con el contraste sembrado en Input field, el comando decía a la vez que `color-contrast` fallaba y pasaba: axe pone la regla en las dos listas si unos elementos cumplen y otros no. Ahora solo «pasa» si no falla en ninguno.
- **El hueco H1 de Button es más débil de lo que decían las notas.** `Button` acepta `aria-pressed` y llega al DOM. Lo que falta es que SDS lo documente o lo enseñe. No se veía porque el manifest que leemos describe IconButton.
- **Un archivo generado tiene que decir de qué código sale.** Los informes llevan la rama de `sds/` en la cabecera. Las capturas, no, y por eso costó ver que enseñaban fallos nuestros.
- **Un texto alternativo se prueba con lo que lo acompaña.** Describía bien la imagen y aun así le faltaba la descripción. Se vio al leerlo junto a la tabla, fila por fila.
- **Dos cifras iguales no son la misma cosa.** `compare` da 6 fallos y la tabla tiene 6 filas, pero las filas 1 y 2 son un solo fallo y la 4 son dos. Quien lo ejecute las contaría una a una, así que el README dice qué son.
- **Una palabra con dos sentidos frena más que una desconocida.** «Figma» era la empresa y la herramienta; «código», el de SDS y el nuestro; «nombre», el accesible o el título. El lector acertó, pero tuvo que releer.
- **Si pides dudas, siempre salen.** El segundo lector lo acertó todo y aun así marcó 16 frases. Sirven las que repiten los dos y las que se leyeron al revés («Por el otro» se entendió como «por otro lado»). El resto es querer saber más, y para eso están los enlaces.
- **Una discrepancia se entiende si dice qué se esperaba.** Lo pide la constitución (principio 5), y la primera tabla del README solo lo decía en dos filas.
- **axe no puede correr dos veces a la vez con la misma copia.** El addon tiene la suya en la página, así que el comando lleva otra y deja la del addon como estaba.
- **Que una receta funcione no basta para publicarla.** Los 13 comandos de la primera vez terminaban bien y uno arrancaba un servidor con fallos de seguridad conocidos. Se vio al leer los avisos, no los códigos de salida.
- **Un consejo también se prueba.** El README iba a decir «no uses `npm audit fix`», y es justo el que corrige esos fallos. El que rompe Storybook es `--force`.
- **«Desde cero» incluye las cachés.** Con la de npm llena, `npm ci` tarda 1 s y no demuestra que los paquetes sigan publicados.
- **Una causa se mide antes de escribirla.** El primer `compare` tardó 22 s y parecía cosa del arranque de Storybook. El segundo tardó 23.
- **Quitar una línea no la despublica.** Sigue en el commit que la añadió, así que se busca en cada commit y no solo en el diff final. Y se hace antes del primer push: después ya puede haber copias.
- **Una búsqueda que da 0 también necesita un control.** La primera cortaba las líneas a 260 caracteres y escondía coincidencias. La segunda se probó en un repo de prueba, con un ejemplo de cada cosa añadido y borrado después, y los encuentra todos.
- **El presente caduca.** «Hoy», «siguen abiertas» y «falla» ya no eran verdad en cuatro sitios. Con la fecha o en pasado no hay que volver a revisarlos.
- **La cabecera de un informe también dice de quién es el fallo.** El de contraste se generó en `seeded-bugs-2`, y los 5 fallos de SDS parecían nuestros. Con el SDS público solo cambia esa línea.
- **El aviso va en cada archivo.** A un informe se llega por un enlace directo, sin pasar por el README de su carpeta.
- **Un 200 no dice que la página siga ahí.** Flathub responde 200 con una aplicación retirada, así que un comprobador de enlaces lo daría por bueno. Las notas sabían desde la fase 3 que estaba retirada: faltaba buscar quién la enlazaba.
- **Se comprueba la página publicada, no el Markdown.** El idioma del README estaba marcado y probado con la API de GitHub. Aun así, en dos bloques lo pisaba un `lang` que añade el propio GitHub.
- **axe mira que haya un idioma válido, no que sea el del texto.** Las notas están en español, salen con `lang="en"` y pasan. Es el mismo caso que el nombre del diálogo.
- **Que una tabla se desplace no quiere decir que se note.** Las medidas salían bien. Que el corte caía entre dos columnas solo se vio en la captura.
- **Acortar una frase puede cambiar lo que afirma.** «El botón no se ve en la captura» se demuestra con la imagen. «Queda tapado» dice además por qué no se ve, y eso había que medirlo.
- **Los huecos salen sin pedir dudas.** A la tercera sesión se le dijo que escribiera «no lo dice» si algo faltaba. Lo hizo dos veces, y las dos eran verdad. A las otras dos se les pidieron dudas y marcaron 22 y 16.
- **Un arreglo también pasa por el comparador.** El del clic fuera hizo fallar `type`, que antes cumplía. Parecía que rompía el modal, y era nuestra comprobación la que contaba de más.
- **El modal no es solo el nodo con `role="dialog"`.** Alrededor puede llevar piezas suyas, como el botón oculto para cerrar. Hasta dónde llega no lo dice el árbol: lo sabe quien conoce el código, y por eso va en `links/`.
- **Una cuenta sin nombres no se puede discutir.** «1 de 2» parecía un fallo del diálogo. «button «Dismiss»» habría enseñado a la primera que era cosa nuestra.
- **Un enlace roto no puede acabar en «cumple».** Si `modal` no encuentra la caja, `type` da «sin datos» y dice por qué. Volver a la raíz sin avisar habría traído otra vez el falso positivo.
- **Dos causas se separan quitándolas de una en una.** Con las dos corregidas a la vez, el clic fuera funciona y no se ve que una sola no basta.
- **Una instrucción no es una barrera.** Decir que Claude «no puede» invertir un resultado del código no es exacto. Lo que hay es una regla escrita en la skill, y así hay que contarlo.
- **El primer `<button>` de la página no es el de la story,** sino uno oculto de Storybook. Con `document.querySelector('button')`, el control del botón «Menu» no hace nada.
- **Dos medidas iguales pueden venir de sitios distintos.** `compare` da lo mismo contra el Storybook público que contra el local y no decía a cuál miraba. Ninguna prueba lo habría sacado, porque todas salían bien. Se vio al pensar qué pasa con un `export` que se queda puesto. Ahora es la primera línea de la salida.
- **El consejo de un error depende de dónde sale el dato.** «Arráncalo en `sds/`» no sirve si la dirección viene de `STORYBOOK_URL`: se arranca el local y el error sigue igual. Con la variable puesta, el mensaje habla de ella.
- **Un aviso dentro de un YAML va como comentario.** Sin el `#`, `Storybook: …` sería un dato más de la captura. A la vista no se nota: el test lee la salida y la compara con los datos.
- **La descripción de una herramienta MCP también puede mentir.** Decía `localhost:6006` con el servidor midiendo otro sitio. Ahora sale de la misma constante que usa el código. Se fija al arrancar el servidor, así que cambiar `STORYBOOK_URL` después no se ve hasta reiniciarlo.
- **Lo que otro proyecto no hace se busca en su código.** En el README de rms-design-system-engine no se veía que compara con las anotaciones de Figma, y lo hace. El clic fuera, al revés: sale en muchos de sus archivos y ninguno lo prueba.
- **Antes de recortar una frase, se busca por qué está.** «En una página vacía» parecía sobrar en el texto alternativo. Esta nota decía que la fila 3 la necesita, y volvió más corta.
- **Una regla también se prueba con el error.** La de `/a11y-report` iba a decir «si la primera línea no es la del local, para». Con Storybook parado, esa línea es un error y tampoco lo es: el aviso habría mandado quitar una variable que no está puesta. Se vio al ejecutar `compare` con Storybook parado, antes de escribir la regla.
- **Para demostrar que algo no se usa, tiene que estar a mano.** Sin el MCP de Storybook aprobado y en marcha, la skill tampoco habría pedido axe. La prueba habría salido bien sin demostrar nada.
- **Una sesión nueva no llega en blanco.** Carga `CLAUDE.md`, que manda leer la fase activa, y la memoria que Claude guarda del proyecto, con una línea sobre esta tarea. La línea se cambió antes de la prueba. Que ninguna leyó la tarea se vio después, en el registro.
