# Spec: a11y-intent-diff

Dado un componente con anotaciones de accesibilidad en Figma y su story en Storybook, genera un informe de discrepancias entre la intención y la realidad.

## Por qué

axe valida reglas WCAG genéricas (hasta un 57% de los problemas), pero no sabe qué quería el diseñador: qué nombre accesible, qué orden de foco, qué nivel de encabezado o qué interacción de teclado.

## Historias de usuario

1. Como UI developer, quiero exportar la intención de accesibilidad de un frame anotado a un JSON local, para trabajar sin gastar cuota de Figma.
2. Como UI developer, quiero obtener el árbol de accesibilidad real de una story, para compararlo con la intención.
3. Como UI developer, quiero pedir a Claude «compara intención y realidad del componente X» y recibir un informe con las discrepancias clasificadas por severidad.
4. Como UI developer, quiero que los fallos sembrados a propósito se detecten, para medir si el sistema es fiable.
5. Como UI developer, quiero validar el contraste de los tokens de color automáticamente.
6. Como UI developer, quiero saber si el sistema detecta fallos que no se escribieron para él, para fiarme de él fuera del banco de pruebas.
7. Como persona de front-end que no conoce el proyecto, quiero entender en dos minutos qué aporta frente a axe y comprobarlo en mi ordenador.

## Criterios de aceptación

- [x] El informe detecta la lista de verdad de `notes/seeded-bugs.md`: los 5 fallos sembrados y las discrepancias reales de la fase 1.
- [x] Cada discrepancia incluye elemento, valor esperado, valor real y severidad.
- [x] Cada falso positivo queda registrado y explicado. Tabs no tiene fallos sembrados: lo que se informe en Tabs aparte de sus discrepancias reales es un falso positivo.
- [x] Una vez exportada la intención, todo funciona sin llamar a la API de Figma.
- [x] Ninguna herramienta propia devuelve el JSON completo de un archivo; solo lo necesario para el componente pedido.
- [x] Con un banco de fallos que la skill no conoce (fase 4b), la medición dice cuántos detecta, por qué pierde cada uno de los que pierde y cuántos falsos positivos da. Las 16 entradas de la lista de verdad siguen saliendo.
- [x] El contraste de las parejas `on-X` se calcula desde las variables de Figma, en cada modo, y al menos un fallo coincide con lo que mide axe en el navegador.
- [ ] Cada dato del README se comprueba con un archivo del repo o un comando, y cada fallo dice de quién es: de SDS, sembrado por nosotros o frente a nuestra anotación.
- [ ] Las instrucciones del README funcionan desde una copia limpia, con el SDS público y sin ramas locales.

## Fuera de alcance (v1)

- Escribir en Figma fuera de los límites del principio 8 de la constitución.
- Integración continua (CI).
- Frameworks distintos de React.
- Auditar páginas completas.
- Uso con proyectos de la empresa.

## Decisiones

- **Forma final** (2026-12-16, al cerrar la fase 1): un núcleo de scripts TypeScript (leer la intención, capturar la realidad y comparar), un servidor MCP fino que lo expone y una skill para el juicio. Es reversible: cambiar el envoltorio (MCP o skill) no toca el núcleo. Motivos en `notes/phase1-findings.md`: con la intención decidida, 9 de cada 10 comparaciones son deterministas.
- **Banco de pruebas** (2026-12-16, fase 2): la lista de verdad suma los fallos sembrados y las discrepancias reales que SDS ya trae. Un fallo sembrado no repite una categoría que ya cubra un fallo real, no toca un elemento del que dependa un fallo real, y declara su nivel (componente o instancia) y la regla o el valor de intención que rompe. Detalle en `notes/seeded-bugs.md`.
- **Formato de la intención** (2026-12-16, fase 3): un frame por componente en la página `A11y intent`.
  - Include aporta los encabezados y el orden de foco.
  - Una capa de texto hermana del frame, `<Frame> | A11y intent`, aporta el resto: una sección `[component]` con las reglas y una `[instance <story-id>]` por story.
  - El plugin propio la exporta a `intent/<componente>.json` (`a11y-intent/1`), con `rules` e `instances[].values` por separado.
  - Descartadas: las anotaciones nativas (son de Dev Mode, que no está en Starter), la descripción del componente y los kits de Indeed o GitHub.
  - Detalle en `plan.md`.
- **Enlace Figma ↔ story** (2026-12-16, fase 3): por id, no por nombre.
  - Componente: la instancia del frame da el node-id de su componente, que Code Connect (`sds/figma.config.json` y `*.figma.ts`) lleva al componente de código y a sus stories.
  - Story: su id va en la cabecera de su sección.
- **Prueba de generalización** (2026-12-17, fase 4b): un segundo banco de fallos, ciego para la sesión que mide.
  - Lo siembra otra sesión en la rama `seeded-bugs-2` de `sds/`. Su registro queda fuera del repo hasta después de medir.
  - La skill y el núcleo no cambian durante la prueba: lo que salga se propone después, en la spec.
  - Detalle en `plan.md`.

## [NEEDS CLARIFICATION]

Ninguna abierta.
