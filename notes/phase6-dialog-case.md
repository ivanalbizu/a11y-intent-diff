# Fase 6: el caso del diálogo

Diseño en [plan.md](../specs/plan.md), «Fase 6: publicar». La tabla del caso y la fuente de cada dato del README llegan con la subtarea 3.

## El comando

Hecho el 2026-12-30 (subtarea 2).

```
npm run axe -- dialog                # todas las stories del componente
npm run axe -- dialog story-dialog   # una sola
```

Pasa axe por cada story al cargar y, si `links/` tiene pasos `open`, también después de abrirla. Todo es determinista. De la intención solo lee qué stories hay.

Con el SDS público (`05525f7`, Storybook 8.6.18) y axe-core 4.14.1:

| Story | Al cargar | Abierto |
| --- | --- | --- |
| `story-dialog` | 0 | 0 |
| `story-dialog-controlled` | 0 | 1: `aria-dialog-name` |
| `story-dialog-body-bleed` | 0 | 1: `aria-dialog-name` |

Tabs e Input field dan 0. En Button, `story-button` da 0 y `story-button-icon-only` sale en «sin datos», porque esa story la añadimos nosotros.

## Comprobación

| Qué | Cómo | Resultado |
| --- | --- | --- |
| Usa las mismas reglas que el addon de Storybook | En nuestra rama sin sembrar (Storybook 11), pedir al addon su resultado en la misma página y compararlo: 5 stories, 8 estados | Las mismas reglas fallan, pasan y quedan por revisar en los 8 |
| Control 1: ve un diálogo sin nombre en `story-dialog` | En una copia de SDS, `slot={null}` en el `RACDialog` de `Dialog.tsx` (línea 29): el nombre del botón deja de llegar al diálogo | De 0 a 1, `aria-dialog-name` |
| Control 2: el fallo solo sale al abrir | En una copia del repo, quitar los pasos `open` de `links/dialog.yaml` | 0 en las tres |
| Ese 0 no dice si el nombre es correcto | En una copia, `label="Menu"` en la story y el mismo nombre en `trigger` de `links/dialog.yaml` | axe sigue en 0. `compare`: el diálogo se llama «Menu» y su título, «Open Dialog» |
| `compare` no cambia | Dialog, Tabs, Input field, una sola story y una que no existe, antes y después | La misma salida; solo varían los ids aleatorios de React Aria |

## Lo aprendido

- **Un 0 de axe puede significar dos cosas:** que la regla pasa o que no había nada que mirar. Con el diálogo cerrado es lo segundo. Por eso el comando dice también dónde pasa la regla.
- **Un control también se comprueba.** El primer intento del control 1 dio 0: quitaba el atributo al montar y React Aria lo volvía a poner. Se vio al mirar el nombre en el árbol, no el resultado de axe.
- **axe no puede correr dos veces a la vez con la misma copia.** El addon tiene la suya en la página, así que el comando lleva otra y deja la del addon como estaba.
