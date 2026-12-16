# Plan técnico

Tres fuentes alimentan una comparación: la intención (Figma), el componente (Storybook) y la realidad renderizada (árbol de accesibilidad). El código compara lo que tiene intención; Claude aporta el juicio y redacta el informe.

```
Figma + anotaciones ──► intent/<componente>.json  (plugin propio, sin cuota) ─┐
Storybook (SDS)     ──► stories + tests axe       (Storybook MCP)            ├─► compare ──────► Claude (skill) ──► report/<componente>.md
Navegador real      ──► reality/<story>.yaml      (get_reality, Playwright)  ─┘   (determinista)   (juicio)          (severidad + evidencia)
```

Solo la exportación inicial de la intención toca Figma. Todo lo demás es local.

## Stack

| Pieza | Herramienta | Papel |
| --- | --- | --- |
| Cliente | Claude Code en VS Code | Orquesta los MCP y aporta el juicio |
| Núcleo | Scripts TypeScript | Leen la intención, capturan la realidad y comparan (determinista) |
| Intención | Figma Starter (navegador) + kit de anotación + plugin propio | Exporta las anotaciones a JSON local |
| Componente | SDS + Storybook con `addon-a11y`, `addon-vitest`, `addon-mcp` | Manifest, stories y tests de axe |
| Realidad | Playwright (librería) dentro del núcleo; Playwright MCP para explorar | Árbol de accesibilidad de cada story, en el estado pedido |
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

Requisito aprendido en la fase 1: el formato separa dos niveles (Atomic Design).

- **Reglas del componente:** valen para cualquier uso y se comprueban en todas las instancias (p. ej. «el nombre del diálogo sale del título»).
- **Valores de la instancia:** lo concreto de una story o pantalla (p. ej. «el diálogo se llama Refund»).

### `reality/<story>.yaml`

Árbol de accesibilidad recortado al componente, capturado por `get_reality`. El snapshot de Playwright MCP no basta (fase 1): omite la descripción y el estado `inert`. Por cada nodo guarda rol, nombre, **origen del nombre** (a qué elemento apunta `aria-labelledby`), descripción, estados e `inert`, además de la secuencia de foco.

### `report/<componente>.md`

| Elemento | Esperado | Real | Severidad | Tipo | Evidencia |
| --- | --- | --- | --- | --- | --- |

- **Severidad:** crítica, mayor, menor.
- **Tipo:** determinista (regla) o juicio (LLM).

## Forma del MCP propio (fase 4)

Decidida al cerrar la fase 1 (ver `spec.md`, «Decisiones»). Tres capas:

1. **Núcleo** (scripts TypeScript, sin MCP): se puede usar desde la terminal y, más adelante, en CI.
2. **Servidor MCP fino** sobre el núcleo, con salida compacta:
   - `get_intent(component, story?)`: las reglas del componente y, si se pide, los valores de esa instancia.
   - `get_reality(story, steps?)`: el árbol recortado después de ejecutar pasos (abrir el diálogo, pulsar teclas). Sin pasos, axe y el árbol solo ven el estado inicial, y ahí se escapó el diálogo sin nombre de la fase 1.
   - `compare(component, story)`: discrepancias deterministas (elemento, esperado, real, regla), más lo que cumple y lo que no tiene datos.
3. **Skill de juicio:** propone candidatas donde no hay intención, asigna severidad, revisa lo que necesita criterio (¿el nombre se entiende en su contexto?) y redacta el informe.

Cambiar el MCP por una skill que llame a los scripts, o al revés, solo toca la capa 2.

## Referencias de diseño

- Figma Console MCP: cómo conecta con Figma (Desktop Bridge) y cómo modela `codeSpec.accessibility` (role, ariaLabel, keyboardInteraction, focusManagement, contrastRatio).
- eBay Include: estructura de capas de anotación por frame.
