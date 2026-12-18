# Criterios de severidad

La severidad siempre es **juicio (J)**. Cada fila del informe cita el id del criterio que aplica («Media · M1») y, si hace falta, el motivo en una frase.

- **Escala:** Alta, Media y Baja.
- **H (sin severidad):** los huecos entre intención y sistema. No es un nivel y no cuenta en el recuento de severidades.
- **Traducción** desde la primera versión del plan: crítica → Alta, mayor → Media, menor → Baja.
- **axe:** su `impact` (critical, serious, moderate, minor) **no se traduce**. Va en la evidencia; la severidad sale de esta tabla.
- **Si ningún criterio encaja:** «sin datos» y el motivo. No se inventa un criterio nuevo en el informe: se propone en `plan.md`.

| Id | Severidad | Criterio | WCAG (orientativo) | Claves típicas |
| --- | --- | --- | --- | --- |
| A1 | Alta | Un control (botón, enlace, campo) o un diálogo sin nombre accesible | 4.1.2 | `name.iconOnly`; `name.from` con «sin nombre» |
| A2 | Alta | No se puede usar con teclado: no se alcanza, ninguna tecla lo activa, o no hay ninguna vía de teclado para cerrar o salir | 2.1.1, 2.1.2 | `keys.activate` (fallan todas); `dismiss` sin vía de teclado; `dismiss.visibleButton:acción` sin Escape |
| M1 | Media | El nombre existe, pero sale de un origen que no debe (placeholder, disparador) o no describe el propósito | 1.3.1, 2.4.6, 3.3.2 | `name.from`, `name.notFrom`, `label.visible`, `name` |
| M2 | Media | Falta la vía de teclado del patrón APG, pero hay otra vía de teclado | 2.1.1 | `dismiss:Escape` con botones que cierran |
| M3 | Media | Incumple un criterio WCAG AA y el componente no da alternativa | 1.3.5, 1.4.3, 2.4.7 | `autocomplete`; axe `color-contrast`; `focus.visible` |
| M4 | Media | El foco se pierde, sale del modal o cae en otro sitio al abrir o cerrar | 2.4.3 | `focus.initial`, `focus.trap`, `focus.return` |
| M5 | Media | La única salida visible ejecuta la acción | — | `dismiss.visibleButton:acción` con Escape que cierra |
| B1 | Baja | La información está dentro del componente y se alcanza al recorrerlo; solo falta el enlace o el anuncio automático | 1.3.1 | `description.linked` |
| B2 | Baja | Estructura y orientación: nivel de encabezado, orden de foco con todo alcanzable, grupo sin nombre cuyos elementos sí lo tienen | 1.3.1, 2.4.3 | `headings[].level`, `focusOrder`, `name.required` en `tablist` |
| B3 | Baja | Errata o texto distinto que no cambia la función | 2.4.6 | `items` |
| B4 | Baja | Falta una vía de puntero y hay otras | — | `dismiss:outside-click` |
| B5 | Baja | Semántica coherente, pero no la que muestra el diseño (un enlace con aspecto de botón) | — | candidata `href` |
| H | Sin severidad | La intención pide algo que el componente no ofrece (prop ausente en el manifest). Es una decisión del sistema de diseño, no un fallo de código | — | `states:*` |

## Reglas de contexto

1. **La severidad mira el resto de resultados**, y la fila dice cuáles:
   - `dismiss:Escape` es M2 si `dismiss:buttons` cumple. Si no queda ninguna vía de teclado para cerrar, A2.
   - `dismiss.visibleButton:acción` es A2 si Escape tampoco cierra, porque no queda ninguna salida de teclado que no ejecute la acción. Si Escape cierra, M5.
   - Un grupo sin nombre (`tablist`, `group`, `toolbar`) es B2 si sus elementos tienen nombre. Si no, A1.
   - `focusOrder` es B2 solo si `focus.trap` cumple y todas las paradas esperadas aparecen. Si falta alguna, A2.
   - `description.linked` es B1 solo si el texto de la descripción está dentro del componente (árbol de `get_reality`). Si no se alcanza, M1.
2. **El nivel no cambia la severidad.** Componente o instancia dice dónde se arregla, no cuánto duele.
3. **Una causa con varias manifestaciones** (regla 4 de agrupación) lleva una severidad por fila. La causa se ordena por la mayor.
4. **Un J pendiente** (por ejemplo, de lector) no lleva severidad hasta que haya evidencia. Se escribe la severidad que tendría si se confirma.
