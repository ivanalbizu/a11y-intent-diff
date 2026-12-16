# Fase 2: banco de pruebas

La lista de verdad está en [seeded-bugs.md](seeded-bugs.md). Aquí, por qué cambió el banco original y lo aprendido (2026-12-16).

## Cambios frente al banco original

| # | Original | Problema | Ahora |
| --- | --- | --- | --- |
| 1 | Botón de icono sin nombre, «frente a nombre anotado» | Exigir `aria-label` en un botón de solo icono es una regla del componente: no hace falta un nombre anotado. Quitarlo en `IconButton` vaciaría también el nombre del diálogo de story-dialog, que sale del disparador (reales #2 y #4) | Story nueva con un `Button` de solo icono. `IconButton` exige `aria-label` por tipo; `Button` no, así que TypeScript no lo detecta |
| 2 | Nombre distinto de la anotación | Repetía los reales #4 («Refund») y #7 («Nuetral») | El placeholder hace de etiqueta en story-input-field |
| 3 | Orden de foco alterado | Repetía el real #5 | Teclado, que ningún fallo real cubre: Escape no cierra el diálogo |
| 4 | Nivel de encabezado saltado | Cada uso decide el nivel del título: es un valor de instancia. En una story aislada no hay otros encabezados, así que no hay nivel que saltar. Un fallo en el componente (`DialogTitle` sin `elementType`) sería invisible, porque el h3 por defecto coincide con la intención | Nivel distinto del anotado: h2 en story-dialog |
| 5 | Contraste insuficiente | Sin problema. No necesita intención (constitución, principio 3); sirve de control | Descripción de los campos con el token de deshabilitado |

Alternativas descartadas: un `aria-label` distinto del texto visible en story-button (axe 4.14.1 tiene activa `label-content-name-mismatch` y seguramente lo vería) y la activación manual por defecto en Tabs (Tabs se queda sin fallos sembrados para medir falsos positivos).

## Aprendizajes

- **Revisar el banco frente a los fallos reales evitó dos duplicados y una colisión.** Regla para sembrar: no repetir una categoría que ya cubra un fallo real y no tocar un elemento del que dependa uno. Ahora está en `spec.md`, «Decisiones».
- **Sembrar obliga a leer el componente, y ahí salió un fallo real** (#11, clic fuera). La fase 1 lo había dejado en «sin datos».
- **Una previsión sobre axe se mide, no se supone.** Preví que axe no vería el placeholder como etiqueta. La regla `label` (WCAG) pasa porque acepta el placeholder, pero la best-practice `label-title-only` sí lo marca, con un mensaje engañoso: «Only title used», cuando el `title` está vacío.
- **`test-run` informa las violaciones de accesibilidad como avisos:** las 7 stories «pasan» aunque haya 3 violaciones. Hay que leer la sección de violaciones, no el resultado.
- **Un test funcional no protege la accesibilidad si no busca por nombre.** La `play` del #1 pasa: `getByRole('button')` sin `name` encuentra el botón sin nombre.
- **React Aria avisa en la consola.** Al abrir Controlled y Body Bleed escribe «If a Dialog does not contain a `<Heading slot="title">`, it must have an aria-label or aria-labelledby attribute» (real #1). Es una señal determinista gratis: `get_reality` (fase 4) puede recoger los avisos de consola. Salen también varios «An aria-label or aria-labelledby prop is required for accessibility»; qué componente los emite: sin datos.
- **Un fallo de componente aparece en varias stories** (#3 en las tres de Dialog; #5 en toda descripción de campo). Para medir, cuenta una vez, y el informe tiene que atribuirlo al componente, no a cada story.
- **Candidata abierta, sin intención:** el `<svg>` de los iconos no lleva `aria-hidden`; el snapshot de Playwright lo muestra como `img` sin nombre dentro del botón. Qué anuncian Chrome y los lectores: sin datos. No entra en la lista de verdad.
