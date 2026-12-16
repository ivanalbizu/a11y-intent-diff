# Hallazgos de la fase 1

Una fila por elemento revisado. La columna clave es la última: lo que axe no detecta es lo que este proyecto tiene que resolver.

- **Componentes elegidos** (2026-12-12): `sds-primitives-buttons--story-button`, `sds-primitives-inputs--story-input-field`, `sds-primitives-dialog--story-dialog` y `sds-primitives-tabs--story-tabs`.
- **Entorno:** Storybook 11.0.5, axe-core 4.14.1, Playwright MCP sobre `iframe.html?id=…&viewMode=story`.
- **Intención:** «sin datos» hasta que se anote en Figma. Mientras tanto, el valor esperado de las candidatas sale del patrón WAI-ARIA APG o del texto visible, y se marca así.

## Qué ve Claude (Playwright MCP)

| Story | Árbol (fragmento) | Teclado |
| --- | --- | --- |
| Button | `button "Hello world"` | sin probar más allá del foco |
| Input field | `textbox "I am a field"` con placeholder «I am a placeholder». Desde el DOM: `aria-labelledby` → «I am a field», `aria-describedby` → «I am a description», `type="email"` | — |
| Dialog | Disparador `button "Open Dialog"` con `[expanded]`. Al abrir: `dialog "Open Dialog"` → `button "Dismiss dialog"`, `heading "Open Dialog" [level=3]`, párrafo, `textbox "Amount"`, `button "Refund"`, `button "Cancel"` | Al abrir, el foco va al `<section role=dialog tabindex=-1>`. Tab da la vuelta: Dismiss → Amount → Refund → Cancel → Dismiss. Escape cierra y el foco vuelve a «Open Dialog». El resto de la página queda `inert`; no hay `aria-modal` |
| Tabs | `tablist` (sin nombre) → 5 `tab`: Default [selected], Danger, Positive, Warning, **Nuetral**; `tabpanel "Default"` | Tab entra en la pestaña activa. Flechas y End mueven el foco y activan la pestaña (activación automática), con vuelta al principio. Tab siguiente → el panel (`tabindex=0`) |

## Qué detecta axe (Storybook MCP `test-run`)

- Las 4 stories pasan: **0 violaciones**.
- La story del diálogo no tiene función `play`, así que axe solo analizó el botón cerrado. Repetí la prueba inyectando axe-core con el diálogo abierto desde Playwright: 0 violaciones, 0 incompletas y 32 reglas pasadas.

## Discrepancias: intención frente a realidad

La intención la decidió el usuario el 2026-12-16 en [la ficha de anotación](phase1-annotation-sheet.md); falta pasarla a Figma. «Nivel» indica dónde está el fallo: en el **componente** (afecta a todos sus usos) o en la **instancia** (la story concreta).

| # | Story | Elemento | Esperado (intención) | Real | Nivel | Severidad | Evidencia | ¿axe? | Tipo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dialog Controlled, Dialog Body Bleed | Nombre del diálogo | Del título visible | Sin nombre | Componente | Alta | `section role=dialog` sin `aria-labelledby`; `DialogTitle` es un `<h3>` sin `id` (`Dialog.tsx:83`) | Sí, `aria-dialog-name`, pero solo con el diálogo abierto; `test-run` no lo ve | Determinista |
| 2 | Dialog | Origen del nombre | `aria-labelledby` → título | `aria-labelledby` → botón que lo abre (`DialogTrigger`) | Componente | Media | El `h3` no tiene `id`; el nombre coincide con el título por casualidad | No | Determinista |
| 3 | Dialog (las 3) | Descripción | Enlazada (`aria-describedby`) | Sin enlazar | Componente | Baja: Orca y NVDA la leen al recorrer el contenido | `section` sin `aria-describedby` | No | Determinista |
| 4 | Dialog | Nombre | «Refund» | «Open Dialog» | Instancia | Media | Árbol, Orca y NVDA | No | Determinista (comparar texto) |
| 5 | Dialog | Orden de foco | Amount → Refund → Cancel → Cerrar | Cerrar → Amount → Refund → Cancel | Instancia | Baja | Secuencia de Tab (Playwright) y NVDA | No | Determinista |
| 6 | Tabs | Nombre del grupo | «Estados» (regla: siempre con nombre) | Sin nombre | Instancia: `TabList` acepta `aria-label`, la story no lo pasa | Baja | Árbol; NVDA: «lista de pestañas» | No | Determinista |
| 7 | Tabs | Quinta pestaña | «Neutral» | «Nuetral» | Instancia | Baja | `Tab.stories.tsx:23`; Orca y NVDA | No | Determinista |
| 8 | Input field | Autocompletado | `autocomplete="email"` (email del propio usuario) | Ausente | Instancia | Media (WCAG 1.3.5, AA) | `<input type="email">` sin `autocomplete` | No | Determinista |
| 9 | Button | Estado pulsado | Anunciable (`aria-pressed`) | SDS no tiene botón de tipo toggle | Componente | Sin severidad: la intención pide algo que el sistema no ofrece | `Button.tsx` sin `ToggleButton` ni `aria-pressed` | No | Determinista |
| 10 | Button | Teclado con `href` | Enter y Espacio | Con `href` se renderiza como enlace: solo Enter | Componente | Baja, si en el diseño se ve como botón | `Button.tsx:26` | No | Juicio (¿es botón o enlace?) |

**Cumplen la intención:** nombre del botón = texto visible, `aria-label` en los botones de solo icono, etiqueta visible y descripción enlazada en Input, modal con fondo `inert`, foco inicial en el diálogo, trampa de foco, Escape, retorno del foco (confirmado con NVDA), al menos un botón visible para cerrar (las 3 stories), nivel del título configurable (`elementType`), teclas y bucle de Tabs, activación configurable (`keyboardActivation`, automática por defecto), panel enfocable sin contenido interactivo y pestaña inicial.

**Sin datos:** errores y campos obligatorios en Input (la story no los muestra), panel de Tabs con contenido interactivo, estados deshabilitado y cargando en Button. El cierre con clic fuera se comprobó en la fase 2: no cierra (real #11 en [seeded-bugs.md](seeded-bugs.md)).

**Abiertas, sin intención que las cubra:** ningún lector anuncia el rol «diálogo» al abrir; NVDA anuncia dos veces cada pestaña; en Body Bleed no se oyen las cabeceras de la tabla; Orca no lee la descripción del input (falta NVDA).

**Resultado de la fase:** de 10 discrepancias, axe detecta 1 y solo si alguien abre el diálogo. Las otras 9 no las cubre ninguna regla automática.

## Exploración (evidencia)

La columna «Intención anotada» de esta tabla es anterior a la ficha. La intención decidida está en la sección anterior.


- **Orca** 46.1 con Chrome en Linux (2026-12-13). Claude manejó Chrome con Claude in Chrome y las frases salen de las líneas `SPEECH OUTPUT` del registro de depuración.
- **NVDA** en Windows con el Storybook estático servido en `127.0.0.1:5500` (2026-12-13). Lo manejó el usuario, sin audio; las frases salen del Visor de voz. Se probaron Tabs y las tres stories de Dialog. Input y Button: sin datos.

| Componente | Elemento | Intención anotada | Qué ve Claude (Playwright) | Qué oye Orca | Qué oye NVDA | ¿Lo detecta axe? | Discrepancia |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Dialog Controlled y Dialog Body Bleed | Nombre del diálogo | sin datos (esperado: el título «Open Dialog» o uno descriptivo) | `dialog` **sin nombre**: el `section` no tiene `aria-label` ni `aria-labelledby` | sin datos (no se probó) | Lee el contenido («Open Dialog», encabezado, descripción…), pero el diálogo no tiene nombre propio | **Sí, pero solo abierto:** `aria-dialog-name` (serious, best-practice). Las stories no tienen `play` y `test-run` no lo ve | **Confirmada.** Diálogo sin nombre accesible. Severidad alta. Causa: `DialogTitle` usa `TextHeading`, un `<h3>` sin `id`; `slot="title"` no lo enlaza con React Aria (`Dialog.tsx:83`, `Text.tsx:223`). *Determinista* (falta el atributo) |
| Dialog | Nombre del diálogo y título | sin datos (debería describir el propósito, p. ej. el reembolso) | `dialog "Open Dialog"`. El nombre viene del **disparador** (`DialogTrigger` → `IconButton aria-label="Open Dialog"`), no del título: el `h3` no tiene `id` | Al abrir: «Open Dialog The refund will be… Amount clickable.» Sin «diálogo» | Al abrir: «Open Dialog», «botón Dismiss dialog», «encabezado nivel 3 Open Dialog», descripción. Sin «diálogo» | No | **Candidata.** El nombre no describe el contenido (WCAG 2.4.6). Además coincide con el título por casualidad: si cambiara el texto del botón, cambiaría el nombre del diálogo. Severidad media. *Juicio* (nombre) + *determinista* (origen del nombre) |
| Dialog (las 3) | Rol al abrir | sin datos | `role="dialog"`, foco en el `section` (`tabindex=-1`); Orca recibe `[dialog: 'Open Dialog']` | No dice «diálogo» | No dice «diálogo» | No | **Candidata a investigar.** Chrome expone bien el rol, pero ningún lector lo anuncia. Causa sin datos (¿falta `aria-modal`?, ¿el foco va al propio diálogo?) |
| Dialog | Disparador | sin datos | `button "Open Dialog"` con `aria-expanded` | «Open Dialog collapsed push button.» | «Open Dialog botón contraído» | No | Observación. React Aria pone `aria-expanded` en el disparador, así que se oye «contraído». En Controlled y Body Bleed (sin `DialogTrigger`) no aparece. *Juicio* |
| Dialog | Retorno del foco al cerrar | sin datos | El foco vuelve a «Open Dialog» | **Silencio** (llega el evento, no lo anuncia) | «cliqueable botón contraído Open Dialog» | No | **Descartada.** NVDA sí lo anuncia: el silencio es cosa de Orca 46 |
| Dialog | Descripción | sin datos (APG: `aria-describedby` opcional) | El párrafo no está enlazado | Se oye (lee todo el contenido) | Se oye (lee el contenido) | No | Observación. Ambos lectores la leen; no hay pérdida práctica |
| Dialog | Etiqueta «Amount» | sin datos | `textbox "Amount"` | «Amount clickable.» | «Amount edición $0.00 en blanco» | No | Observación. Orca añade «clickable»; NVDA lee el placeholder como valor. Ruido menor |
| Dialog | Orden de foco | sin datos | Dismiss → Amount → Refund → Cancel, en bucle | «Dismiss dialog push button.» | Mismo bucle confirmado | No | Ninguna. La trampa de foco funciona |
| Dialog Body Bleed | Tabla | sin datos | `grid` sin nombre; cabeceras `Name` y `Number`; filas con `rowheader` | sin datos | «tabla», «Jake fila», «7»: no se oyen las cabeceras ni el tamaño | No | **Candidata.** Tabla sin nombre y cabeceras que no se oyen en esa lectura. Severidad baja. Causa sin datos (puede depender de cómo navegó el usuario). *Juicio* |
| Tabs | Quinta pestaña | sin datos (texto esperado: «Neutral», el `id` es `neutral`) | `tab "Nuetral"` | «Nuetral page tab.» | «Nuetral pestaña seleccionado 5 de 5» | No | **Confirmada en los dos lectores.** Errata en el nombre accesible. Severidad baja. Evidencia: `Tab.stories.tsx:23`. *Juicio* |
| Tabs | `tablist` | sin datos (APG: `aria-label` o `aria-labelledby`) | `tablist` sin nombre | «Default page tab.» (no nombra el grupo) | «lista de pestañas», sin nombre | No | **Confirmada.** El grupo no tiene nombre: no se sabe qué controla. Severidad baja. *Determinista* (falta) + *juicio* (si hace falta) |
| Tabs | Estado y posición | sin datos | `aria-selected` correcto | No dice «seleccionada» ni la posición | «seleccionado 1 de 5» | No | **Descartada.** Es configuración de Orca. NVDA lo dice bien |
| Tabs | Anuncio al moverse con flechas | sin datos | Activación automática | Una vez por pestaña | **Dos veces** cada pestaña («Danger pestaña seleccionado 2 de 5» ×2) | No | Observación. Anuncio duplicado en NVDA; causa sin datos (¿evento de foco y de selección a la vez?) |
| Tabs | Panel | sin datos | `tabpanel "Default"` con `tabindex=0` | «Some neutral stuff» (sin rol) | sin datos | No | Observación |
| Button | Botón | sin datos | `button "Hello world"` | «Hello world push button.» | sin datos | No | Ninguna. El texto es de demostración |
| Input field | Campo | sin datos | Nombre y descripción bien enlazados. `type="email"` sin `autocomplete` y con `title=""` vacío | «I am a field entry I am a placeholder.» **No lee la descripción** | sin datos | No | **Candidata.** La descripción no se oye en Orca. Falta contrastar con NVDA. Severidad baja. *Juicio* |

Entorno de NVDA: «Inglés (no soportado)» significa que la página declara `lang="en"` y el sintetizador no tiene voz en inglés. Es del entorno, no del componente.

## Patrones observados

- **La intención tiene dos niveles** (Atomic Design): reglas del componente, que se comprueban con código en cualquier uso, y valores de la instancia, que dependen del contexto. 5 de las 10 discrepancias son del componente y 5 de la instancia. Para `intent.json` (fase 3) hace falta distinguirlos.
- **Con intención, casi todo se vuelve determinista.** El juicio está en decidir la intención («Refund»); una vez decidida, comparar es mecánico. Donde no hay intención, el agente solo puede proponer candidatas.

- **El mayor fallo estaba en stories que no elegimos.** Dialog Controlled y Body Bleed tienen un diálogo sin nombre. axe lo detecta (`aria-dialog-name`), pero solo si alguien abre el diálogo, y `test-run` pasa en verde porque las stories no tienen `play`. El fallo es determinista, pero la cobertura depende del estado: para la fase 4, `get_reality` tiene que poder abrir el componente antes de mirar.
- **Un nombre correcto puede serlo por casualidad.** En Dialog, el nombre «Open Dialog» viene del botón que lo abre, no del título. Comparar solo el texto final no basta; hay que mirar de dónde sale el nombre (`aria-labelledby` → qué elemento).
- **Un segundo lector separa el componente del lector.** NVDA descartó dos candidatas que eran cosa de Orca (el silencio al cerrar y el estado de las pestañas) y confirmó dos que son del componente (la errata y el tablist sin nombre).
- axe da 0 violaciones en las cuatro stories elegidas, pero hay varias candidatas. Todas tratan de **contenido o de lo que se anuncia**: errata, nombre poco descriptivo, grupo sin nombre, descripción que no se oye y silencio al volver el foco. Ninguna regla de axe las cubre.
- **El árbol no basta para predecir lo que se oye.** Con Orca, la descripción del diálogo que no estaba enlazada sí se oye, y la del input, que estaba bien enlazada, no. Algunas candidatas suben o bajan al escuchar, y otras dependen del lector: hay que contrastar con un segundo lector (NVDA) antes de culpar al componente.
- React Aria resuelve bien lo mecánico (foco, trampa, Escape, flechas, `inert`). El riesgo está en lo que escribe quien usa el componente: textos de `label`, `title` y nombres de grupo. Esa es la zona en la que comparar con la intención de Figma aporta.
- Un test de axe en Storybook solo ve el estado inicial de la story. Los componentes con estados (diálogo abierto, menú desplegado) necesitan una función `play`; si no, la cobertura de axe es engañosa.

## Aprendizajes sobre MCP

- **Snapshot vacío por carrera:** el snapshot que devuelve `browser_navigate` se toma antes de que React pinte y sale vacío. Hay que pedir `browser_snapshot` después, o esperar un rol con `waitFor` en `browser_run_code`.
- **El snapshot de Playwright omite información:** no muestra la descripción accesible (`aria-describedby`) ni marca los nodos `inert` (el disparador del diálogo sigue apareciendo con el diálogo abierto). Para `get_reality` (fase 4) hay que completar el árbol con nombre, descripción y estado inert, por ejemplo con CDP `Accessibility.getFullAXTree` o con `evaluate`.
- **`browser_run_code`** permite encadenar una secuencia de teclado y devolver solo el resumen. Es mucho más compacto que una llamada por tecla y encaja con el principio de respuestas compactas.
- **Storybook MCP no reintenta solo:** si Storybook no estaba en marcha al abrir la sesión, basta con buscar sus herramientas (ToolSearch) para que reconecte.
- **`test-run`** devuelve un resumen muy compacto (aprobado/suspendido y número de violaciones). Es bueno para la parte determinista, pero no dice qué estado de la story analizó.
- **Orca solo habla de la ventana con el foco del sistema.** Claude in Chrome envía teclas a la pestaña sin traer la ventana al frente. Orca recibe los eventos de Chrome pero los descarta («Event is for object other than the locusOfFocus»). Funciona si el usuario pone Chrome en primer plano y Claude espera unos segundos antes de empezar.
- **Capturar lo que dice Orca:** `orca --replace --debug --debug-file=…` escribe líneas `HH:MM:SS - SPEECH OUTPUT: '…'`. Se filtran con `grep -E "^[0-9:.]+ - SPEECH OUTPUT: '"`. El registro crece unos 5 MB por minuto y recoge todo lo que suena en el sistema (incluido VS Code), así que hay que cerrar las ventanas privadas y borrarlo después.
- **Orca no se puede controlar desde Claude** en la versión 46.1: no tiene interfaz de control remoto, y lanzarlo desde el sandbox de Flatpak requiere `flatpak-spawn --host` (bloqueado). Lo práctico es que el usuario lo lance y Claude lea el registro.
- **Include solo anota frames:** con un conjunto de componentes seleccionado (p. ej. Button, 18 variantes) responde «Select a web Frame to start». La intención se anota en una página propia (`A11y intent`) con un frame por componente y una instancia dentro. Esto encaja con el plugin de la fase 3, que lee el frame seleccionado.
- **Enlaces directos a cada componente en la copia de SDS:** los `node-id` de `sds/figma.config.json` (Code Connect) se conservan al duplicar el archivo. Button `4185-3778`, Input field `2136-2263`, Dialog `192-31534`, Tabs `3729-13362`. Sirven para el «Enlace Figma ↔ story» que sigue abierto en `spec.md`.
- **Include no cubre la intención de componente.** Categorías de Include v17 (web): Landmarks, Headings, Reading & focus order (flechas de lectura e interruptor de orden de foco), Alternative text, Contrast, Color, Text resizing, Responsive reflow, Touch target y Complex gestures. Cabe el orden de foco y los encabezados. No caben el nombre accesible y su origen, los estados, las teclas, la activación de Tabs, la descripción enlazada ni `autocomplete`, que son la mayoría de las reglas de la ficha. Al pulsar «Run checker», Include crea una capa hermana `<frame> | Accessibility Layer | Web` (estructura a estudiar en la fase 3). Para el formato de la intención (fase 3), Include solo no basta: falta otro soporte para la intención de componente (anotaciones nativas de Figma, capa de texto estructurado o un kit como Indeed o GitHub). Sin datos sobre cuáles están disponibles en el plan Starter.
- **Cómo guarda Include las anotaciones (Dialog, 2026-12-16):** dentro de `Dialog | Accessibility Layer | Web` crea `Focus order Layer | <id>`, `Headings Layer | <id>`, `Annotation overlay` y una lista de comprobación. Cada parada de foco es un frame llamado `Focus order | tabs`: el nombre **no dice a qué elemento apunta** (estará en datos del plugin o en la posición) y las capas de pasos ya cerrados quedan ocultas. Al anotar el encabezado, la capa de texto pasó a llamarse como su contenido («Refund»). Hay que estudiarlo en la fase 3 antes de escribir el plugin de exportación.
- **El Dialog de Figma no es la story:** el componente de Figma no tiene el campo «Amount» que añade `story-dialog`. El orden de foco anotado en Figma es Refund → Cancel → Cerrar. El enlace Figma ↔ story tiene que tolerar contenido distinto.
- **Include cubre algo de Tabs:** el orden de foco tiene dos marcas, `tab stops` y `arrow keys` (grupos que se recorren con flechas).
- **Incidente: una tecla numérica cambió la opacidad.** Con una capa seleccionada, Figma interpretó `Shift+1` como `1`, que pone la opacidad al 10 %. Se deshizo con `Ctrl+Z` y se comprobó que volvía al 100 %. Regla: Claude no envía teclas al canvas de Figma; solo hace capturas o lee el DOM.
