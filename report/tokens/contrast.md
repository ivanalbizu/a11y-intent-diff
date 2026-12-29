# Contraste de los tokens de color

- **Generado:** 2026-12-29 con `npm run tokens -- --write` · `sds/`: rama `seeded-bugs-2`, commit `5f5cf19`
- **Fuente:** `sds/scripts/tokens/tokens.json` (variables de Figma). Todo es determinista (D) y sin severidad.
- **Mínimos:** 4,5 para texto y 3 para iconos. El token no sabe el tamaño de la letra: con texto grande bastaría 3.
- **Cifras** recortadas a dos decimales, nunca redondeadas hacia arriba.

## Parejas `on-X` que no llegan

5 de 120 (60 parejas en 2 modos).

| Modo | Texto o icono | Fondo | Real | Mínimo |
| --- | --- | --- | --- | --- |
| claro | `text-positive-on-positive` #ebffee (Green.100) | `background-positive-default` #14ae5c (Green.500) | 2,77 | 4,5 |
| claro | `text-positive-on-positive` #ebffee (Green.100) | `background-positive-hover` #009951 (Green.600) | 3,53 | 4,5 |
| claro | `text-danger-on-danger` #fee9e7 (Red.100) | `background-danger-default` #ec221f (Red.500) | 3,74 | 4,5 |
| claro | `icon-positive-on-positive` #ebffee (Green.100) | `background-positive-default` #14ae5c (Green.500) | 2,77 | 3 |
| oscuro | `text-brand-on-brand-secondary` #f5f5f5 (Brand.100) | `background-brand-secondary-hover` #757575 (Brand.500) | 4,22 | 4,5 |

## Figma frente a `theme.css`

Sin diferencias: 136 tokens en 2 modos.

## Modo `brand_b_light`: no llega al CSS

No suma a los fallos. 4 no llegan y 2 sin datos, de 60.

| Modo | Texto o icono | Fondo | Real | Mínimo |
| --- | --- | --- | --- | --- |
| brand_b_light | `text-brand-on-brand` #f5f5f5 (Brand.100) | `background-brand-default` sin datos: Brand B.800 no existe | sin datos | 4,5 |
| brand_b_light | `text-positive-on-positive` #ebffee (Green.100) | `background-positive-default` #14ae5c (Green.500) | 2,77 | 4,5 |
| brand_b_light | `text-positive-on-positive` #ebffee (Green.100) | `background-positive-hover` #009951 (Green.600) | 3,53 | 4,5 |
| brand_b_light | `text-danger-on-danger` #fee9e7 (Red.100) | `background-danger-default` #ec221f (Red.500) | 3,74 | 4,5 |
| brand_b_light | `icon-brand-on-brand` #f5f5f5 (Brand.100) | `background-brand-default` sin datos: Brand B.800 no existe | sin datos | 3 |
| brand_b_light | `icon-positive-on-positive` #ebffee (Green.100) | `background-positive-default` #14ae5c (Green.500) | 2,77 | 3 |

## Qué texto se lee sobre cada superficie

Informa, no son fallos: el nombre del token no dice sobre qué fondo va. **No** marca lo que no llega a 4,5.

### Modo claro

| Texto | `background-default-default` | `background-default-secondary` | `background-default-tertiary` |
| --- | --- | --- | --- |
| `text-default-default` | 16,67 | 15,29 | 11,81 |
| `text-default-secondary` | 4,60 | **No** · 4,22 | **No** · 3,26 |
| `text-default-tertiary` | **No** · 2,09 | **No** · 1,92 | **No** · 1,48 |
| `text-neutral-default` | 13,19 | 12,10 | 9,35 |
| `text-neutral-secondary` | 6,89 | 6,32 | 4,88 |
| `text-neutral-tertiary` | 4,54 | **No** · 4,16 | **No** · 3,21 |
| `text-brand-default` | 13,96 | 12,80 | 9,89 |
| `text-brand-secondary` | 9,73 | 8,93 | 6,90 |
| `text-brand-tertiary` | 4,60 | **No** · 4,22 | **No** · 3,26 |
| `text-positive-default` | 9,09 | 8,34 | 6,44 |
| `text-positive-secondary` | **No** · 3,70 | **No** · 3,39 | **No** · 2,62 |
| `text-positive-tertiary` | **No** · 2,90 | **No** · 2,66 | **No** · 2,05 |
| `text-warning-default` | 12,92 | 11,85 | 9,15 |
| `text-warning-secondary` | 6,01 | 5,51 | **No** · 4,25 |
| `text-warning-tertiary` | **No** · 3,97 | **No** · 3,64 | **No** · 2,81 |
| `text-danger-default` | 9,38 | 8,60 | 6,64 |
| `text-danger-secondary` | 6,33 | 5,81 | **No** · 4,48 |
| `text-danger-tertiary` | **No** · 4,36 | **No** · 4,00 | **No** · 3,08 |

### Modo oscuro

| Texto | `background-default-default` | `background-default-secondary` | `background-default-tertiary` |
| --- | --- | --- | --- |
| `text-default-default` | 16,67 | 13,96 | 9,73 |
| `text-default-secondary` | 8,68 | 7,61 | 5,73 |
| `text-default-tertiary` | **No** · 3,77 | **No** · 3,55 | **No** · 3,00 |
| `text-neutral-default` | 12,99 | 10,88 | 7,58 |
| `text-neutral-secondary` | 10,48 | 8,78 | 6,12 |
| `text-neutral-tertiary` | 7,86 | 6,58 | 4,59 |
| `text-brand-default` | 15,29 | 12,80 | 8,93 |
| `text-brand-secondary` | 11,81 | 9,89 | 6,90 |
| `text-brand-tertiary` | 7,95 | 6,66 | 4,64 |
| `text-positive-default` | 14,20 | 11,90 | 8,30 |
| `text-positive-secondary` | 10,46 | 8,77 | 6,11 |
| `text-positive-tertiary` | 4,50 | **No** · 3,77 | **No** · 2,63 |
| `text-warning-default` | 14,77 | 12,37 | 8,63 |
| `text-warning-secondary` | 9,06 | 7,59 | 5,29 |
| `text-warning-tertiary` | **No** · 4,18 | **No** · 3,50 | **No** · 2,44 |
| `text-danger-default` | 12,22 | 10,24 | 7,14 |
| `text-danger-secondary` | 6,10 | 5,11 | **No** · 3,56 |
| `text-danger-tertiary` | **No** · 3,82 | **No** · 3,20 | **No** · 2,23 |

## Sin comprobar

- Tokens `disabled`: WCAG exime a los controles inactivos. Usarlos en algo activo sí es un fallo, y eso solo se ve en el navegador.
- Bordes: si hacen falta para identificar el control es juicio (J).
- Tokens `utilities`: el nombre no dice con qué van.
