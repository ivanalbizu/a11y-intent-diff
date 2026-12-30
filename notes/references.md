# Referencias

## Proyectos relacionados

| Proyecto | Qué cubre | Qué le falta frente a este proyecto | Uso aquí |
| --- | --- | --- | --- |
| [Figma Console MCP](https://figma-console-mcp.southleft.com/) (MIT) | Paridad diseño-código, WCAG en Figma, axe sobre HTML, plugin Desktop Bridge | Código como HTML en JSDOM, no navegador real; lee las anotaciones de Dev Mode, pero no compara nombre accesible, orden de foco ni encabezados; sin juicio LLM | Estudiar conexión con Figma y `codeSpec.accessibility` |
| [eBay Include](https://www.github.com/eBay/figma-include-accessibility-annotations) | Plugin de anotación de accesibilidad con capas de estructura fija | No compara con código | Formato de la intención (fase 3) |
| [uiMatch](https://dev.to/kosaki08/uimatch-figma-to-implementation-visual-diff-with-playwright-and-ci-1819) | Diff visual Figma frente a Storybook con Playwright | Solo visual | Captura de stories con Playwright |
| [Chromatic](https://www.chromatic.com/docs/accessibility) | Líneas base de accesibilidad sobre Storybook | No conoce la intención | Presentación de regresiones |
| [Storybook Connect](https://storybook.js.org/blog/figma-plugin-for-storybook/) | Enlaza stories con componentes de Figma | Comparación manual | Enlace frame ↔ story |
| [GitHub Annotation Toolkit](https://github.com/github/annotation-toolkit) | Librería de anotaciones para Figma | Solo anota | Alternativa a eBay Include |

## Documentación

- [Figma MCP: límites y acceso](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/)
- [Storybook MCP](https://storybook.js.org/docs/ai/reference/mcp-server)
- [Storybook: tests de accesibilidad](https://storybook.js.org/docs/writing-tests/accessibility-testing)
- [Playwright MCP](https://playwright.dev/mcp/introduction)
- [Playwright MCP: snapshots](https://playwright.dev/mcp/snapshots)
- [Simple Design System](https://github.com/figma/sds)
- [Figma Console MCP: herramientas](https://docs.figma-console-mcp.southleft.com/tools.md)
- [eBay Include: DOCS.md](https://www.github.com/eBay/figma-include-accessibility-annotations/blob/main/DOCS.md)
- [Design system annotations, parte 1](https://blog.github.com/engineering/user-experience/design-system-annotations-part-1-how-accessibility-gets-left-out-of-components/)
- [Design system annotations, parte 2](https://github.blog/engineering/user-experience/design-system-annotations-part-2-advanced-methods-of-annotating-components/)
- [Accessibility annotation kits only annotate](https://ericwbailey.website/published/accessibility-annotation-kits-only-annotate/)
