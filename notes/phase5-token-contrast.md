# Fase 5: contraste de los tokens

Hecho el 2026-12-29 (subtareas 1 a 5). Queda abierto el paso por Figma (subtarea 6). Diseño en [plan.md](../specs/plan.md), «Fase 5: contraste de los tokens». Resultado completo en [report/tokens/contrast.md](../report/tokens/contrast.md).

```
npm run tokens              # resumen
npm run tokens -- --write   # guarda report/tokens/contrast.md
npm test
```

## Resultado

- 136 tokens de color. Figma (`tokens.json`) y `theme.css` dicen lo mismo en claro y en oscuro.
- 5 parejas `on-X` no llegan al mínimo: 4 en claro y 1 en oscuro. Las trae SDS, no son sembradas.
- El modo `brand_b_light` está en Figma y no llega al CSS. `background-brand-default` apunta ahí a `Brand B.800`, que no existe en el archivo: 2 parejas quedan en «sin datos».

## Contraste con el navegador

axe (`test-run` del Storybook MCP, rama `seeded-bugs-2`) da las mismas cifras y los mismos colores:

| Pareja | `npm run tokens` | axe | Stories |
| --- | --- | --- | --- |
| Texto danger sobre `background-danger-default` | 3,74 | 3.74 | Button Danger, Tag, Tag Button |
| Texto positive sobre `background-positive-default` | 2,77 | 2.77 | Tag, Tag Button |

**Sin confirmar en el navegador:** las dos parejas con `hover`, el modo oscuro y el icono sobre positive. axe prueba cada story tal como se pinta, en claro y sin pasar el ratón.

## Qué ve cada uno

| | Tokens | axe |
| --- | --- | --- |
| Una pareja del sistema que ninguna story pinta | Sí | No |
| `hover` y modo oscuro sin preparar nada | Sí | No |
| Un token correcto mal usado (S5: descripción activa con `text-disabled-default`) | No | Sí |
| Tamaño real de la letra | No | Sí |
| Si un borde hace falta para identificar el control | No | No: es juicio |

## Aprendido

- **El nombre del token es intención.** `text-danger-on-danger` dice con qué fondo va y se puede comprobar. `text-default-tertiary` no lo dice, y por eso solo se informa: en claro no llega a 4,5 sobre ninguna de las tres superficies.
- **El fallo está en el token, no en el componente.** Button y Tag fallan por la misma pareja: se corrige una vez, en las variables.
- **Primitivas y semánticos.** El semántico (`background-danger-default`) apunta a una primitiva (`Red.500`) distinta en cada modo. Lo que se compara son semánticos, y lo que se corrige suele ser a qué primitiva apuntan.
- **Recortar, no redondear.** `text-danger-secondary` sobre `background-default-tertiary` da 4,48. Redondeado a un decimal parecería un 4,5.
