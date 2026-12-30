# Fase 5: contraste de los tokens

Hecho el 2026-12-29. Diseño en [plan.md](../specs/plan.md), «Fase 5: contraste de los tokens». Resultado completo en [report/tokens/contrast.md](../report/tokens/contrast.md).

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

## Figma de verdad frente al código

Se exportaron las variables de la copia de SDS en Figma y se compararon con `tokens.json`. Huella del archivo exportado: `c7e6612c`, la misma desde el plugin (Windows) y desde la consola de Figma web (Linux).

| | `tokens.json` | Copia en Figma |
| --- | --- | --- |
| Variables | 337 | 347: 10 más, la familia `Blue` (100 a 1000) |
| Modos de color | `sds_light`, `sds_dark`, `brand_b_light` | `SDS Light`, `SDS Dark` |
| Alias rotos | 1 (`Brand B.800`) | 0 |
| Tokens `disabled` (6, en los dos modos) | Apuntan a `Brand` | Apuntan a `Gray`, mismo tono |

- **Ningún color cambia hoy:** `Brand` y `Gray` tienen los mismos valores en esos tonos, y ningún token semántico usa `Blue`. Las 5 parejas que fallan son las mismas.
- **La diferencia está latente:** si cambia el color de marca, en el código cambian también los estados `disabled` y en Figma no.
- **`npm run tokens` no la ve**, porque compara colores ya resueltos y no a qué primitiva apuntan.
- **Ninguna versión publicada de `tokens.json`** en `figma/sds` tiene `Blue`: el archivo de Figma y el código no van a la par.

## De la variable al CSS

```
Figma         Background/Danger/Default (SDS Light)  →  Red/500  →  #EC221F
tokens.json   "{@color_primitives.Red.500}"             "#ec221f"
theme.css     --sds-color-background-danger-default: var(--sds-color-red-500)
              --sds-color-red-500: #ec221f
```

`app.mjs` conserva el alias: el semántico sale como `var()` a la primitiva, no como un color copiado. Con el JSON exportado genera un `theme.css` que solo se distingue en las 10 primitivas `Blue` y en los `disabled`.

**El plugin que trae SDS no se usó tal cual.** En un Figma simulado falla antes de abrir su ventana, porque los estilos `Blur` no tienen color (su `code.js:232` pide el de todos los efectos). Además escribe el espacio de nombres `org.sds`, y `app.mjs` busca `com.figma.sds`: termina con «Done!» y deja fuera la mitad del CSS. Se usó una copia corregida que solo lee variables, en `figma-tokens/`:

- **Como plugin:** importar `manifest.json` en la app de escritorio de Figma (Windows).
- **Desde Linux, sin plugin:** pegar `console.js` en la consola de Figma web. Si F12 no responde ahí, abrir antes las herramientas en una pestaña vacía y cargar Figma en ella. Es el mismo código que `code.js`: si cambia uno, hay que cambiar el otro.

**Sin confirmar en Figma:** el original no se ha ejecutado ahí.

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
