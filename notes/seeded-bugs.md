# Banco de fallos sembrados

Lista de verdad para medir el sistema (fase 4): los 5 fallos sembrados en la rama `seeded-bugs` de `sds/` y las 11 discrepancias reales que SDS ya trae. Revisada el 2026-12-16 frente a [los hallazgos de la fase 1](phase1-findings.md); motivos de los cambios en [phase2-testbed.md](phase2-testbed.md).

- **Rama:** `seeded-bugs`, creada desde `a11y-intent-diff` (`fd56707`, SDS con Storybook 11), con un commit por fallo. `sds/` está fuera del git del proyecto: para rehacer el banco, aplica los cambios de [Cómo reproducirlo](#cómo-reproducirlo).
- **Nivel:** dónde está el fallo. *Componente* (afecta a todos sus usos) o *instancia* (una story concreta).
- **Tipo:** *determinista* (se compara con una regla o un valor de intención) o *juicio*.
- **Cómo se cuenta:** un fallo de componente cuenta una vez, aunque aparezca en varias stories. El informe tiene que atribuirlo al componente.
- **Falsos positivos:** Tabs no tiene fallos sembrados. Lo que el sistema informe en Tabs aparte de los reales #6 y #7 es un falso positivo.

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

**#11, encontrada en la fase 2** al leer `DialogModal` para sembrar el #3. Intención: «Cierre: Escape, clic fuera y botones». Evidencia: con el diálogo abierto, un clic en (5, 5) lo deja abierto (probado en Dialog y Controlled; Body Bleed usa el mismo `DialogModal`). Hay dos causas en el componente: `DialogModal` saca `isDismissable` de las props y no se lo pasa a `RACModalOverlay` (`Dialog.tsx:111`), y `.dialog-container` ocupa toda la ventana (1280×720), así que no queda ninguna zona «fuera». Severidad baja: cierran los botones y, en la rama base, Escape.
