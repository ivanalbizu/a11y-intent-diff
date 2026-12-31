# Referencias

## Proyectos relacionados

| Proyecto | Qué cubre | Qué le falta frente a este proyecto | Uso aquí |
| --- | --- | --- | --- |
| [rms-design-system-engine](https://github.com/rafaelmatosdasilva/rms-design-system-engine/tree/bff3e83) (MIT), en `bff3e83`, del 2026-12-31 | **El más parecido.** Compara con el árbol de Chrome lo que dicen las anotaciones de Figma: rol, texto del nombre, nivel de encabezado y `aria-pressed`. También prueba en el navegador el teclado que piden: Escape cierra, las flechas mueven, Enter y Espacio activan | Lo anotado vale para todo el componente, no para cada story. Mide de dónde sale el nombre, pero no lo compara con la anotación. Contrasta el orden del tabulador con el visual, no con uno anotado. Pregunta si un clic fuera lo cierra, pero no lo prueba | Ninguno: leído, sin ejecutar |
| [uSpec](https://github.com/redongreen/uSpec/tree/1e25e9b) (MIT), en `1e25e9b`, del 2026-09-03 | De un componente de Figma escribe un JSON y una guía en Markdown, con el orden de foco y lo que necesitan VoiceOver, TalkBack y ARIA | Esa parte la decide sobre todo un modelo: «70% AI Reasoning», según su documentación. No se ha visto que compruebe el código | Ninguno: leído, sin ejecutar |
| [Evinced](https://evinced.com/blog/minding-the-gap-between-design-and-engineering) (comercial), artículo del 2026-04-09, actualizado el 2026-11-24 | Tiene un plugin de Figma (Design Assistant) y pruebas unitarias (Unit Tester). El artículo plantea juntarlos para demostrar que lo construido cumple la intención del diseño | No explica cómo ni lo presenta como algo que ya exista | Ninguno: leído el artículo, sin probar el producto |
| [Figma Console MCP](https://figma-console-mcp.southleft.com/) (MIT) | Paridad diseño-código, WCAG en Figma, axe sobre HTML, plugin Desktop Bridge | Código como HTML en JSDOM, no navegador real; lee las anotaciones de Dev Mode, pero no compara nombre accesible, orden de foco ni encabezados; sin juicio LLM | Estudiar conexión con Figma y `codeSpec.accessibility` |
| [eBay Include](https://github.com/eBay/figma-include-accessibility-annotations) | Plugin de anotación de accesibilidad con capas de estructura fija | No compara con código | Formato de la intención (fase 3) |
| [uiMatch](https://dev.to/kosaki08/uimatch-figma-to-implementation-visual-diff-with-playwright-and-ci-1819) | Diff visual Figma frente a Storybook con Playwright | Solo visual | Captura de stories con Playwright |
| [Chromatic](https://www.chromatic.com/docs/accessibility) | Líneas base de accesibilidad sobre Storybook | No conoce la intención | Presentación de regresiones |
| [Storybook Connect](https://storybook.js.org/blog/figma-plugin-for-storybook/) | Enlaza stories con componentes de Figma | Comparación manual | Enlace frame ↔ story |
| [GitHub Annotation Toolkit](https://github.com/github/annotation-toolkit) | Librería de anotaciones para Figma | Solo anota | Alternativa a eBay Include |

**Los tres primeros se leyeron el 2026-12-31.** «No» quiere decir que no aparece en lo leído. La búsqueda fue corta y puede haber otros proyectos parecidos.

- **rms-design-system-engine** cambia a diario, así que cada enlace va a ese commit: [la comparación](https://github.com/rafaelmatosdasilva/rms-design-system-engine/blob/bff3e83/lib/a11y-check.mjs#L2313), [para qué usa cada anotación](https://github.com/rafaelmatosdasilva/rms-design-system-engine/blob/bff3e83/lib/a11y-check.mjs#L2271-L2274), [cuáles lee](https://github.com/rafaelmatosdasilva/rms-design-system-engine/blob/bff3e83/lib/component-props-refresh.mjs#L13-L16) (las del componente y las de su variante por defecto), [el teclado](https://github.com/rafaelmatosdasilva/rms-design-system-engine/blob/bff3e83/lib/behaviour-contract.mjs#L101-L105), [el origen del nombre](https://github.com/rafaelmatosdasilva/rms-design-system-engine/blob/bff3e83/lib/contract-a11y.mjs#L304-L306), [el orden del tabulador](https://github.com/rafaelmatosdasilva/rms-design-system-engine/blob/bff3e83/lib/wcag-page.js#L410) y [la pregunta del clic fuera](https://github.com/rafaelmatosdasilva/rms-design-system-engine/blob/bff3e83/lib/open-questions.mjs#L41). Se ha buscado en todo su código y ninguna comprobación hace ese clic.
- **uSpec:** [el JSON y la guía](https://github.com/redongreen/uSpec/blob/1e25e9b/docs/specs/component-md.mdx) y [el 70 %](https://github.com/redongreen/uSpec/blob/1e25e9b/docs/specs/screen-reader.mdx). En su código, `validate` revisa los archivos que genera, no el componente construido.
- **Evinced:** que hace falta licencia lo dice [la página del producto](https://www.evinced.com/products/design-assistant/technical).

## Documentación

- [Figma MCP: límites y acceso](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/)
- [Storybook MCP](https://storybook.js.org/docs/ai/reference/mcp-server)
- [Storybook: tests de accesibilidad](https://storybook.js.org/docs/writing-tests/accessibility-testing)
- [Playwright MCP](https://playwright.dev/mcp/introduction)
- [Playwright MCP: snapshots](https://playwright.dev/mcp/snapshots)
- [Simple Design System](https://github.com/figma/sds)
- [Figma Console MCP: herramientas](https://docs.figma-console-mcp.southleft.com/tools.md)
- [eBay Include: DOCS.md](https://github.com/eBay/figma-include-accessibility-annotations/blob/main/DOCS.md)
- [Design system annotations, parte 1](https://blog.github.com/engineering/user-experience/design-system-annotations-part-1-how-accessibility-gets-left-out-of-components/)
- [Design system annotations, parte 2](https://blog.github.com/engineering/user-experience/design-system-annotations-part-2-advanced-methods-of-annotating-components/)
- [Accessibility annotation kits only annotate](https://ericwbailey.website/published/accessibility-annotation-kits-only-annotate/)
