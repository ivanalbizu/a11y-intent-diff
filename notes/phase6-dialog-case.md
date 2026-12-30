# Fase 6: el caso del diálogo

**axe comprueba que el diálogo tenga nombre. La intención dice cuál.**

Medido el 2026-12-30 con el SDS público (`05525f7`, Storybook 8.6.18) sin tocar y axe-core 4.14.1. Diseño en [plan.md](../specs/plan.md), «Fase 6: publicar».

Los comandos se ejecutan en la raíz del repo, con ese SDS en `sds/` y su Storybook en marcha. La receta está en plan.md, «c. Qué puede ejecutar alguien de fuera».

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
| axe no tiene reglas para el orden del foco (WCAG 2.4.3), los encabezados y etiquetas descriptivos (2.4.6) ni el foco visible (2.4.7) | `node -p "['wcag243', 'wcag246', 'wcag247'].map((c) => require('axe-core').getRules([c]).length)"` | `[ 0, 0, 0 ]` |
| axe da 0 en las tres stories al cargar; abiertas, 0, 1 y 1 | `npm run axe -- dialog` | `story-dialog: 0 al cargar · 0 abierto`, `story-dialog-controlled: 0 al cargar · 1 abierto`, `story-dialog-body-bleed: 0 al cargar · 1 abierto` |
| El 0 de `story-dialog` sale porque la regla se cumple | `npm run axe -- dialog` | `pasa: story-dialog (abierto)` |
| Esa regla es de buenas prácticas, no de WCAG | `npm run axe -- dialog` | `aria-dialog-name · serious · best-practice` |
| `compare` encuentra 6 fallos | `npm run compare -- dialog` | `6 fallan · 1 de juicio · 1 sin datos · 9 cumplen` |
| Filas 1 y 2: de dónde sale el nombre | `npm run compare -- dialog` | `story-dialog: aria-labelledby → button «Open Dialog» (fuera del componente); story-dialog-controlled: sin nombre; story-dialog-body-bleed: sin nombre` |
| Fila 3: el clic fuera | `npm run compare -- dialog` | `dismiss:outside-click · componente · D`, `real: sigue abierto` |
| Fila 4: el nombre y el título | `npm run compare -- dialog` | `esperado: «Refund»`, `real: «Open Dialog»` |
| Fila 5: el orden del foco (`Icon Button` es Cerrar) | `npm run compare -- dialog` | `esperado: Amount → Refund → Cancel → Icon Button`, `real: Icon Button → Amount → Refund → Cancel` |
| Fila 6: la descripción | `npm run compare -- dialog` | `real: aria-describedby ausente` |
| Cada resultado dice si lo decide el código (D) o pide juicio (J) | `npm run compare -- dialog` | `· D ·`, `· J ·` |
| Es el SDS público, en ese commit | `git -C sds rev-parse --short HEAD` | `05525f7` |
| Y sin cambios nuestros | `git -C sds status --short` | Nada |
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
| La skill no funciona con el SDS público: su Storybook no tiene MCP | `curl -s -o /dev/null -w '%{http_code}' http://localhost:6006/mcp` | `404` |

## Datos del README: archivos

| Dato | Archivo | Dice |
| --- | --- | --- |
| La intención la decidimos nosotros | `notes/phase1-annotation-sheet.md` | `Las decisiones son del usuario` |
| Un plugin propio la exporta de Figma a un JSON | `intent/dialog.json` | `"exporter": "a11y-intent-export` |
| Claude pone el juicio, no lo que ya decidió el código | `.claude/skills/a11y-report/SKILL.md` | `El código ya decidió lo determinista (D). Esta skill aporta el juicio (J)` |
| La skill usa el MCP de Storybook | `.claude/skills/a11y-report/SKILL.md` | `test-run` |
| Solo Chromium | `core/reality/browser.ts` | `chromium.launch` |
| Node 26 | `package.json` | `"node": ">=26"` |
| Solo React; ni páginas enteras ni CI | `specs/spec.md` | `Frameworks distintos de React`, `Auditar páginas completas`, `Integración continua (CI)` |
| A ciegas detecta 3 de 4 fallos sembrados | `notes/phase4b-generalization.md` | `Fallos sembrados: 3 de 4 detectados` |
| El que se perdió llevó a comprobar el foco visible, y así salió el panel de Tabs | `notes/phase4b-generalization.md` | `La comprobación ya ha encontrado un fallo real fuera de la lista` |
| SDS es público y lo publica Figma, con licencia MIT | `sds/LICENSE` | `MIT License`, `Figma` |

La captura sale del comando de «La captura». **Faltan**, porque salen de otras subtareas: la licencia (6) y la instalación desde cero (7).

## Lo que no va al README

- **Las filas 7 a 11 y «12 discrepancias reales»:** las primeras las sembramos nosotros, y de las 12 solo 5 son de SDS (plan.md, a).
- **«Hasta un 57 %»** (`spec.md`): viene de una fuente externa.
- **El plugin de tokens de SDS:** solo se ha visto en un Figma simulado.
- **Lo medido el 2026-12-29 con scripts desechables,** sin comando que lo repita: `story-dialog` también da 0 con las 105 reglas de axe y con el `test-run` oficial tras abrir el diálogo, y axe tampoco dice nada del panel de Tabs con el foco puesto en él.
- **macOS y Windows:** sin datos.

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

![Diálogo de SDS abierto en el centro de una página vacía. Arriba a la derecha tiene una X para cerrarlo. Debajo, en este orden: el título «Open Dialog», un texto que explica cuándo llega el reembolso, el campo «Amount» y los botones «Refund» y «Cancel».](../docs/dialog-open.png)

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
| 3 | Hay sitio fuera del diálogo donde hacer clic | «en el centro de una página vacía» |
| 4 | El título no dice para qué es; «Refund», sí | «Open Dialog», «Refund» y «cuándo llega el reembolso» |
| 5 | Qué controles hay, en qué orden se ven y dónde está Cerrar | La X, arriba; después «Amount», «Refund» y «Cancel» |
| 6 | Hay una descripción | «un texto que explica cuándo llega el reembolso» |

- **La descripción no estaba en la tarea,** que pedía el título, el campo, los botones y la X. Sin ella, la fila 6 no se entiende.
- **El botón que abre el diálogo no se ve:** queda justo detrás. Que también se llama «Open Dialog» (fila 2) lo tiene que decir el README con palabras, para todos.
- **La letra es Inter y viene de Google Fonts.** Sin conexión, la imagen sale con otra.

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

## Lo aprendido

- **Un 0 de axe puede significar dos cosas:** que la regla pasa o que no había nada que mirar. Con el diálogo cerrado es lo segundo. Por eso el comando dice también dónde pasa la regla.
- **Un control también se comprueba.** El primer intento del control 1 dio 0: quitaba el atributo al montar y React Aria lo volvía a poner. Se vio al mirar el nombre en el árbol, no el resultado de axe.
- **Hay que probar también un caso que axe sí ve.** Con el contraste sembrado en Input field, el comando decía a la vez que `color-contrast` fallaba y pasaba: axe pone la regla en las dos listas si unos elementos cumplen y otros no. Ahora solo «pasa» si no falla en ninguno.
- **El hueco H1 de Button es más débil de lo que decían las notas.** `Button` acepta `aria-pressed` y llega al DOM. Lo que falta es que SDS lo documente o lo enseñe. No se veía porque el manifest que leemos describe IconButton.
- **Un archivo generado tiene que decir de qué código sale.** Los informes llevan la rama de `sds/` en la cabecera. Las capturas, no, y por eso costó ver que enseñaban fallos nuestros.
- **Un texto alternativo se prueba con lo que lo acompaña.** Describía bien la imagen y aun así le faltaba la descripción. Se vio al leerlo junto a la tabla, fila por fila.
- **axe no puede correr dos veces a la vez con la misma copia.** El addon tiene la suya en la página, así que el comando lleva otra y deja la del addon como estaba.
