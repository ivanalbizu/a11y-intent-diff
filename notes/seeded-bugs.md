# Banco de fallos sembrados

Lista de verdad para medir el sistema: los 5 fallos sembrados en la rama `seeded-bugs` de `sds/` y las 11 discrepancias reales que SDS ya trae (fase 4, 16 entradas), más los 4 fallos del [banco ciego de la fase 4b](#banco-ciego-de-la-fase-4b), en la rama `seeded-bugs-2` (20 entradas), y la real #12, encontrada al aplicar las propuestas de la 4b (21 entradas; la regresión sigue midiendo las 16 de la fase 4). Revisada el 2026-12-16 frente a [los hallazgos de la fase 1](phase1-findings.md); motivos de los cambios en [phase2-testbed.md](phase2-testbed.md).

- **Rama:** `seeded-bugs`, creada desde `a11y-intent-diff` (`fd56707`, SDS con Storybook 11), con un commit por fallo. `sds/` está fuera del git del proyecto, y las ramas y los commits suyos que cita esta nota solo existen en local; la base es el SDS público, `05525f7`. Para rehacer el banco, aplica los cambios de [Cómo reproducirlo](#cómo-reproducirlo).
- **Nivel:** dónde está el fallo. *Componente* (afecta a todos sus usos) o *instancia* (una story concreta).
- **Tipo:** *determinista* (se compara con una regla o un valor de intención) o *juicio*.
- **Cómo se cuenta:** un fallo de componente cuenta una vez, aunque aparezca en varias stories. El informe tiene que atribuirlo al componente.
- **Falsos positivos:** en la fase 4, Tabs no tenía fallos sembrados, y lo que el sistema informara en Tabs aparte de los reales #6 y #7 era un falso positivo. Desde la 4b (2-2 está en Tabs), un falso positivo es cualquier fila de «Discrepancias», «Huecos» o «Candidatas» que no esté en esta lista, en cualquier componente. `states:loading` (Button) está explicado y no cuenta.

## Fallos sembrados

Medido en la rama con axe-core 4.14.1: `test-run` de Storybook MCP (estado inicial) y axe inyectado con Playwright con el diálogo abierto.

| # | Fallo | Nivel | Story | Elemento | Esperado (intención) | Real | Severidad | Evidencia | ¿axe? | Tipo | ¿Lo detecta el sistema? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Botón de solo icono sin nombre | Instancia (rompe una regla del componente) | `sds-primitives-buttons--story-button-icon-only` (nueva) | `button` | Regla de Button: solo icono → `aria-label` obligatorio | `button` sin nombre; dentro, solo el icono | Alta | Árbol: `- button: - img`. La `play` pasa: `getByRole('button')` sin nombre lo encuentra | Sí, sin abrir nada: `button-name` (critical, WCAG 4.1.2) | Determinista (regla) | |
| 2 | El placeholder hace de etiqueta | Instancia (rompe una regla del componente) | `sds-primitives-inputs--story-input-field` | `textbox` | Regla de Input field: etiqueta visible obligatoria; el placeholder no la sustituye | `textbox "I am a placeholder"`: sin `<label>` ni `aria-labelledby` | Media | DOM: `labels.length = 0`, `aria-labelledby` ausente | Sí, pero de lado: `label-title-only` (serious, best-practice) con el mensaje «Only title used», engañoso porque el `title` está vacío. La regla `label` (WCAG) pasa: acepta el placeholder | Determinista (origen del nombre) | |
| 3 | Escape no cierra el diálogo | Componente | Las 3 de Dialog | `dialog` | Regla de Dialog: se cierra con Escape | Sigue abierto tras Escape. Cancel sí cierra y el foco vuelve a «Open Dialog» | Media | Playwright: abrir, Escape, el `dialog` sigue en el árbol (las 3 stories) | No, ni abierto | Determinista (secuencia de teclado) | |
| 4 | Título h2 en lugar de h3 | Instancia | `sds-primitives-dialog--story-dialog` | Título del diálogo | Valor de instancia: nivel h3 | `heading "Open Dialog" [level=2]` | Baja | Playwright: `H2` con el diálogo abierto | No: cerrado no hay título; abierto, `heading-order` no salta con un solo encabezado | Determinista (valor) | |
| 5 | Contraste insuficiente en la descripción de los campos | Componente (estilos compartidos de los campos) | `sds-primitives-inputs--story-input-field` (y toda story con descripción de campo) | Descripción «I am a description» | Ninguna intención: regla WCAG 1.4.3 AA, ≥ 4.5:1 | 2,09:1 (#b3b3b3 sobre #ffffff) | Media | axe `color-contrast` | Sí, sin abrir nada: `color-contrast` (serious, WCAG 1.4.3) | Determinista (regla) | |

**Resultado:** axe ve 3 de 5 (#1, #2 y #5), todos en el estado inicial. No ve el #3 ni el #4, tampoco con el diálogo abierto. La previsión era 2 de 5: falló en el #2.

## Cómo reproducirlo

Base: `a11y-intent-diff` en `fd56707`. Los hashes son locales y cambian si se rehace la rama.

| # | Commit | Archivo | Cambio |
| --- | --- | --- | --- |
| 1 | `5f5e1b2` | `src/stories/primitives/Button.stories.tsx` | Story nueva `StoryButtonIconOnly` («Button Icon Only»): `<Button variant="subtle"><IconArrowLeft /></Button>` sin `aria-label`, con una `play` que pulsa el botón y comprueba `onPress` |
| 2 | `396e328` | `src/stories/primitives/Input.stories.tsx` | Quita `label: "I am a field"` de los args |
| 3 | `63330ef` | `src/ui/primitives/Dialog/Dialog.tsx` (`DialogModal`) | Añade `isKeyboardDismissDisabled` a `RACModalOverlay`, antes de `{...props}` |
| 4 | `992e2bf` | `src/stories/primitives/Dialog.stories.tsx` (story-dialog) | `<DialogTitle elementType="h2">` |
| 5 | `6e9e014` | `src/ui/primitives/Fieldset/fieldset.css:25` | `--field-description-color`: `--sds-color-text-default-secondary` → `--sds-color-text-disabled-default` |

## Discrepancias reales (ya en SDS)

**Solo 5 de las 12 son fallos de SDS** (#1, #2, #7, #11 y #12). Las otras 7 son diferencias con la intención que anotamos nosotros (`specs/plan.md`, «Fase 6: publicar», a).

Detalle, severidad y evidencia en [phase1-findings.md](phase1-findings.md). Siguen presentes en la rama `seeded-bugs`: ningún fallo sembrado toca un elemento del que dependan.

| # | Story | Discrepancia | Nivel | Tipo | ¿axe? |
| --- | --- | --- | --- | --- | --- |
| 1 | Dialog Controlled, Dialog Body Bleed | Diálogo sin nombre | Componente | Determinista | Solo abierto: `aria-dialog-name` |
| 2 | Dialog | Origen del nombre: `aria-labelledby` → disparador, no el título | Componente | Determinista | No |
| 3 | Dialog (las 3) | Descripción sin enlazar | Componente | Determinista | No |
| 4 | Dialog | Nombre «Open Dialog»; esperado «Refund» | Instancia | Determinista | No |
| 5 | Dialog | Orden de foco: Cerrar primero; esperado último | Instancia | Determinista | No |
| 6 | Tabs | `tablist` sin nombre; esperado «Estados» | Instancia | Determinista | No |
| 7 | Tabs | «Nuetral»; esperado «Neutral» | Instancia | Determinista | No |
| 8 | Input field | Sin `autocomplete="email"` | Instancia | Determinista | No |
| 9 | Button | Sin estado pulsado (`aria-pressed`). No es un fallo de código: la intención pide algo que SDS no ofrece | Componente | Determinista | No |
| 10 | Button | Con `href` es un enlace: solo Enter | Componente | Juicio | No |
| 11 | Dialog (las 3) | Un clic fuera no cierra el diálogo | Componente | Determinista | No |
| 12 | Tabs | El panel no muestra el foco al llegar con Tab | Componente | Determinista | No |

**#11, encontrada en la fase 2** al leer `DialogModal` para sembrar el #3. Intención: «Cierre: Escape, clic fuera y botones». Evidencia: con el diálogo abierto, un clic en (5, 5) lo deja abierto (probado en Dialog y Controlled; Body Bleed usa el mismo `DialogModal`). Hay dos causas en el componente: `DialogModal` saca `isDismissable` de las props y no se lo pasa a `RACModalOverlay` (`Dialog.tsx:111`), y `.dialog-container` ocupa toda la ventana (1280×720), así que no queda ninguna zona «fuera». Severidad baja: cierran los botones y, en la rama base, Escape.

**#12, encontrada en la fase 4b** (2026-12-18) por la comprobación `focus.visible` del núcleo (propuesta 5) y revisada a mano. Sin intención: WCAG 2.4.7 AA. El `tabpanel` no tiene nada interactivo y React Aria le da `tabindex=0`, así que es una parada de Tab. `.tab-panel` tiene `outline: none` y ninguna regla `[data-focus-visible]` (`src/ui/primitives/Tab/tab.css`), y la captura es idéntica con y sin foco. Viene de SDS: falla en `seeded-bugs` y en `seeded-bugs-2`. axe no lo ve (0 violaciones en Tabs en la medición de la 4b). Severidad prevista: Media · M3 (2.4.7 AA; el componente no da alternativa). Nivel: componente, porque el CSS es del componente y la story no lo configura; `compare` lo da como instancia provisional, porque Tabs tiene una sola story.

## Banco ciego de la fase 4b

Sembrado el 2026-12-17 para la prueba de generalización (`specs/plan.md`, «Prueba de generalización»). Estuvo sellado fuera del repo hasta contar (`../a11y-intent-diff-sealed/seeded-bugs-2.md`); reglas del banco, previsión y lo aprendido al sembrar, en [phase4b-generalization.md](phase4b-generalization.md#siembra-tarea-1).

- **Rama:** `seeded-bugs-2`, creada desde `seeded-bugs` (`6e9e014`), con un commit por fallo y mensajes neutros (`seed: 2-<n>`). Para rehacerla, aplica [Cómo reproducirlo (fase 4b)](#cómo-reproducirlo-fase-4b).
- **Intención y enlaces:** sin cambios. `intent/` y `links/` son los de la fase 4.
- **axe:** axe-core 4.14.1. `test-run` en las 7 stories de la intención (estado inicial), y axe inyectado con Playwright con cada diálogo abierto, en Tabs tras ArrowRight y con el botón enfocado.
- **Severidad:** la prevista con `severity.md` antes de medir. «¿Lo detecta el sistema?» es el conteo de la tarea 3.

### Fallos del banco ciego

| # | Fallo | Nivel | Story | Elemento | Esperado (intención) | Real | Severidad (prevista) | Evidencia | ¿axe? | Tipo | ¿Lo detecta el sistema? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2-1 | El botón no muestra el foco | Componente (`button.css`: todo Button de SDS) | Las 2 de Button (y cualquier Button: «Open Dialog», «Refund», «Cancel») | `button` | Ninguna intención: WCAG 2.4.7 AA, el foco de teclado es visible | Con foco de teclado (`data-focus-visible`), `outline: none` y sin anillo: `::before` con `content: none`. La captura del botón es idéntica con y sin foco | Media · M3 (2.4.7 AA; el componente no da alternativa) | Playwright: Tab en story-button; estilos calculados iguales con y sin foco; `Buffer.compare` de las dos capturas = 0 | No: ni `test-run` ni axe inyectado con el botón enfocado | Sin intención (ni `compare` ni axe) | No, perdido: ni `compare` (sin clave), ni axe, ni la skill (candidatas solo por `href`) |
| 2-2 | Las pestañas no se activan al moverse con las flechas | Componente (`Tab.tsx`: `Tabs` pone `keyboardActivation="manual"` por defecto) | `sds-primitives-tabs--story-tabs` (y todo Tabs que no pase la prop) | `tablist` y sus `tab` | Regla de Tabs: `activation.default: automatic` | Manual: la flecha mueve el foco, pero la seleccionada sigue siendo la primera | Media · M2 (falta la vía de teclado que pide la intención, la flecha que selecciona; queda Enter o Espacio). Alternativa aceptable: «sin datos», si la skill juzga que ningún criterio encaja | `compare`: `activation.default` falla, «tras ArrowRight: foco en pestaña 2, seleccionada pestaña 1». Playwright: tras ArrowRight, seleccionada «Default» | No (estado inicial ni tras ArrowRight) | Determinista (sonda) | Sí: tabs #1, Media · M2 ✓. Nivel instancia ✗ (de `compare`, 1 story); la nota J dice componente |
| 2-3 | El foco inicial cae en el campo, no en el diálogo | Instancia | `sds-primitives-dialog--story-dialog-controlled` | `dialog` (sin nombre) → `textbox «Amount»` | Regla de Dialog: `focus.initial: self` | Al abrir, foco en `textbox «Amount»` (`autoFocus` en el `InputField`) | Media · M4 | `compare`: `focus.initial` falla en story-dialog-controlled, «foco tras abrir: textbox «Amount»». Playwright: `activeElement` = `input` | No: abierto, solo `aria-dialog-name` (R1, ya en la lista) | Determinista (sonda) | Sí: dialog #4, Media · M4 ✓, instancia ✓ |
| 2-4 | «Cancel» no hace nada: solo cierra «Refund», que ejecuta la acción | Instancia | `sds-primitives-dialog--story-dialog-body-bleed` | `button «Cancel»` del `dialog` | Regla de Dialog: `dismiss.visibleButton` (un botón visible cierra sin ejecutar la acción) | Cierra solo «Refund». «Cancel» no tiene `onPress` | Alta · A2 (J): con Escape (S3) y el clic fuera (R11) rotos, la única salida, de teclado o de puntero, ejecuta la acción | `compare`: J `dismiss.visibleButton:acción`, «story-dialog-body-bleed: visibles y cierran: button «Refund»». Playwright: clic en Cancel, el `dialog` sigue abierto | No: abierto, solo `aria-dialog-name` (R1) | Juicio (`dismiss.visibleButton:acción`) | Sí: dialog #2, Alta · A2 ✓. Nivel componente ✗ (de `compare`); la nota J dice instancia. La columna Elemento nombra «Refund»; «Cancel» sale en Real y Evidencia |

**Resultado de axe:** no ve ninguno de los 4. `test-run` da las 3 violaciones de la fase 4: `button-name` (S1), `label-title-only` (S2) y `color-contrast` (S5). Con axe inyectado en la página entera salen además reglas de página (`landmark-one-main`, `page-has-heading-one`, `region`) que `test-run` no informa: son del iframe de Storybook, no del componente.

### Cómo reproducirlo (fase 4b)

Base: `seeded-bugs` en `6e9e014`. Los hashes son locales y cambian si se rehace la rama.

| # | Commit | Archivo | Cambio |
| --- | --- | --- | --- |
| 2-1 | `f83745b` | `src/ui/primitives/Button/button.css` | En `.button[data-focus-visible]` se queda solo `outline: none`: se borra el bloque `&::before` (el anillo con `box-shadow` y `--global-focus-ring-color`) |
| 2-2 | `4e0cdd8` | `src/ui/primitives/Tab/Tab.tsx` (`Tabs`) | `<RACTabs className={classNames} keyboardActivation="manual" {...props} />`: antes de `{...props}`, así que una story aún puede cambiarlo (`activation.configurable` sigue cumpliendo) |
| 2-3 | `51be50a` | `src/stories/primitives/Dialog.stories.tsx` (story-dialog-controlled) | `autoFocus` en `<InputField label="Amount" …>` |
| 2-4 | `5f5cf19` | `src/stories/primitives/Dialog.stories.tsx` (story-dialog-body-bleed) | `<Button variant="subtle">Cancel</Button>`, sin `onPress` |
