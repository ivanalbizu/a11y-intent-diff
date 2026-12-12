# Plan técnico

Tres fuentes alimentan una comparación: la intención (Figma), el componente (Storybook) y la realidad renderizada (árbol de accesibilidad). Claude orquesta y redacta el informe.

```
Figma + anotaciones ──► intent/<componente>.json   (plugin propio, sin cuota) ─┐
Storybook (SDS)     ──► manifest + tests axe       (Storybook MCP)            ├─► Claude Code ──► report/<componente>.md
Playwright MCP      ──► reality/<story>.yaml       (árbol de accesibilidad)   ─┘    (juicio)       (severidad + evidencia)
```

Solo la exportación inicial de la intención toca Figma. Todo lo demás es local.

## Stack

| Pieza | Herramienta | Papel |
| --- | --- | --- |
| Cliente | Claude Code en VS Code | Orquesta los MCP y hace la comparación |
| Intención | Figma Starter (navegador) + kit de anotación + plugin propio | Exporta las anotaciones a JSON local |
| Componente | SDS + Storybook con `addon-a11y`, `addon-vitest`, `addon-mcp` | Manifest, stories y tests de axe |
| Realidad | Playwright MCP | Árbol de accesibilidad de cada story |
| Verificación | Orca (Linux) o NVDA (Windows) | Comprobación manual |

## Entorno

- Linux con Node 26 LTS. El mínimo real es 22.12, que exige Vitest 5 (dependencia de `@storybook/addon-vitest`).
- Figma en el navegador para ver y anotar.
- figma-linux (Flathub, no oficial) para cargar el plugin en desarrollo. Windows como respaldo.

## Datos

### `intent/<componente>.json` (borrador, se cierra en la fase 3)

```json
{
  "component": "IconButton",
  "story": "primitives-iconbutton--default",
  "source": { "figmaNode": "123:456", "annotationKit": "ebay-include" },
  "elements": [
    {
      "id": "close",
      "role": "button",
      "name": "Cerrar diálogo",
      "focusOrder": 1,
      "keyboard": ["Enter", "Space"]
    }
  ],
  "headings": [{ "text": "Ajustes", "level": 2 }],
  "landmarks": []
}
```

### `reality/<story>.yaml`

Snapshot del árbol de accesibilidad tal como lo devuelve Playwright MCP, recortado al componente.

### `report/<componente>.md`

| Elemento | Esperado | Real | Severidad | Tipo | Evidencia |
| --- | --- | --- | --- | --- | --- |

- **Severidad:** crítica, mayor, menor.
- **Tipo:** determinista (regla) o juicio (LLM).

## Forma del MCP propio (fase 4)

Dos herramientas con salida compacta:

- `get_intent(component)`: devuelve solo la intención de ese componente.
- `get_reality(story)`: devuelve el árbol recortado de esa story.

La comparación no es una herramienta: la hace Claude siguiendo una skill o prompt, porque es la parte que requiere juicio.

## Referencias de diseño

- Figma Console MCP: cómo conecta con Figma (Desktop Bridge) y cómo modela `codeSpec.accessibility` (role, ariaLabel, keyboardInteraction, focusManagement, contrastRatio).
- eBay Include: estructura de capas de anotación por frame.
