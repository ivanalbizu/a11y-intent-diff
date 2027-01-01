---
name: a11y-report
description: Informe de accesibilidad de un componente de SDS - intención de Figma frente a realidad del navegador. Agrupa por causa los resultados de compare y axe, juzga lo que el código deja como J, propone candidatas sin intención, asigna severidad y escribe report/<componente>.md. Úsala cuando pidan «informe de accesibilidad de X», «compara intención y realidad de X», «report/ de X» o /a11y-report. No la uses para explorar un árbol suelto (eso es get_reality).
argument-hint: "<button|input-field|dialog|tabs|todos>"
allowed-tools: mcp__a11y-intent-diff__compare, mcp__a11y-intent-diff__get_intent, mcp__a11y-intent-diff__get_reality, mcp__storybook__test-run, mcp__storybook__docs-show, mcp__storybook__docs-show-story, Bash(npm run compare:*), Bash(npm run --silent compare:*), Bash(git -C sds branch:*), Read, Write
---

# a11y-report

Componente pedido: `$ARGUMENTS` (`todos` = button, input-field, dialog y tabs, uno detrás de otro).

El código ya decidió lo determinista (D). Esta skill aporta el juicio (J): agrupar por causa, atribuir, juzgar los resultados J, proponer candidatas y asignar severidad. Diseño en `specs/plan.md`, «Skill de juicio de la fase 4».

## Reglas

- **No leas la lista de verdad ni nada de `notes/`:** la lista está en `notes/seeded-bugs.md` y varias notas la repiten. Tampoco el registro sellado `../a11y-intent-diff-sealed/`. Es la vara con la que se mide este informe; si la leyeras, el informe la copiaría.
- **Nunca borres ni inviertas un resultado D.** Puedes clasificarlo (por ejemplo, como hueco H) o añadir una nota J «posible artefacto», con el motivo y cómo comprobarlo.
  - **Clic fuera** (`dismiss:outside-click`): si la evidencia dice «fuera de la raíz», el fallo es del componente, no de la sonda. Solo es «posible artefacto» si el elemento que recibe el clic es «otro».
- **No inventes.** Lo que no está en la intención ni en el árbol es «sin datos».
- **La severidad es J y siempre dice de dónde sale:** el id de [severity.md](severity.md).
- **Solo escribes en `report/`.** No toques `core/`, `links/`, `intent/` ni `sds/`. No llames al MCP de Figma.
- **Compacto:** en la evidencia, el fragmento que decide. Sin ids de React Aria, sin listas de axe enteras, sin JSON.

## Pasos, por componente

1. **Contexto.** `git -C sds branch --show-current` (la rama va en la cabecera). Si Storybook no responde, `compare` lo dice: para y avisa.
2. **D del núcleo.** `compare(component)` del MCP `a11y-intent-diff`. Si la sesión no tiene la herramienta: `npm run --silent compare -- <c>` (mismo texto). Anota las stories de la cabecera.
   - **Si la primera línea dice una dirección que no es `http://localhost:6006`, para aquí y avisa.** axe y el manifest salen siempre de `http://localhost:6006`, y el informe juntaría datos de dos Storybooks. No llames a `test-run` ni a `docs-show`, y no escribas el informe. El aviso dice las dos direcciones y cómo arreglarlo: cerrar Claude Code, `unset STORYBOOK_URL` en esa terminal y volver a abrirlo.
3. **D de axe.** `test-run` del Storybook MCP con `stories: [{storyId}]` de todas las stories de la intención. Usa solo las violaciones: regla, `impact`, elemento y la frase del mensaje que decide. axe ve el **estado inicial** (un diálogo cerrado no se analiza): dilo en Notas.
4. **Manifest.** `docs-show <doc>`, donde `<doc>` es el id de la story hasta `--` (`sds-primitives-buttons`). Anota:
   - qué componente describe el doc (primera línea, `# …`). Si no es el de la intención, es un límite de la evidencia: va en Notas.
   - si tiene alguna prop de la lista de candidatas (ver «Candidatas»).
5. **Evidencia extra, solo si un criterio la necesita.** `get_reality(story)` para: el rol del nodo con nombre de cada story (candidatas), si un texto está dentro de la raíz (`description.linked`, B1) y, con `steps`, una tecla o un clic que decida entre dos criterios de severidad (por ejemplo, si Enter activa cuando la flecha no lo hace). `docs-show-story` para ver si una story configura una parte interna (atribución de axe y nivel provisional).
   - **Con `steps`:** solo si ningún resultado de `compare` responde ya la duda. Una llamada por duda y como mucho 3 por componente; al llegar al tope, la severidad queda «sin datos» con el motivo. La secuencia va en la evidencia, que separa la pregunta (J) de la respuesta del árbol (D).
6. **Juicio:** agrupa, atribuye, juzga los J, busca candidatas y asigna severidad (secciones siguientes).
7. **Escribe** `report/<c>.md` con el formato exacto de abajo. Sobrescribe el anterior.
8. **Responde** con el resumen del informe (una línea por causa) y la ruta. No vuelques el informe entero.

## Agrupar por causa

Unidad: (nivel, story, elemento del árbol); con nivel provisional, el nivel J (ver «Atribuir»). Aplica las reglas en orden:

1. **Misma causa:** mismo nivel, misma story y mismo elemento, y la evidencia apunta a lo mismo que falta o sobra (un solo arreglo las resuelve todas). Ejemplos: `label.visible` + `name.from` + `name.notFrom` + axe `label-title-only` en un campo sin `<label>`; `name.required` + `name` en un `tablist` sin nombre; `name.iconOnly` + axe `button-name`.
2. **Mismo elemento y distinto atributo: causas distintas.** El nivel de un encabezado y su texto no se juntan: se arreglan distinto.
3. **Valores de instancia con el mismo esperado y el mismo real** se juntan aunque cambie el elemento (por ejemplo, `name` y `headings[0].text`, los dos con el mismo texto esperado y el mismo real).
4. **Una regla de componente con distinto real según la story** es una causa con una fila por real distinto (`1a`, `1b`), cada una con su severidad y sus stories.
5. **Nunca juntes entre niveles.** Relaciónalos en Notas con «ver #n» si uno depende del otro.

El resumen cuenta causas. Cada fila lista en «Claves (tipo)» todo lo que agrupa.

## Atribuir: componente o instancia

- **`compare`:** el nivel que da el código (D). No lo cambies; si dudas, nota J.
- **`compare` con nivel provisional** («(provisional: una sola story)» o «(provisional: J con un real por story)»): las stories no bastan para decidirlo y lo juzgas tú (J). El D no se borra.
  - **Criterio:** con una sola story, el de axe (abajo): componente si lo que falla no depende de ningún arg ni prop que la story configure (`docs-show-story`); si depende, instancia. Con una J con un real por story, manda tu veredicto en cada story: si falla en todas, componente; si solo en algunas, instancia en esas.
  - **Columna Nivel:** si juzgas otro, los dos: «instancia (D, provisional) → componente (J)». Si coincide: «instancia (D, provisional; J igual)». El motivo de la J va en Evidencia.
  - **Orden, agrupación y Story** siguen el nivel J.
- **axe:** componente si la violación está en el mismo elemento en todas las stories del componente, o si (J) el elemento es una parte interna que la story no configura (`docs-show-story`: ningún arg ni prop la toca). Si no, instancia. Escribe en la evidencia por qué.
- **Candidatas del manifest:** componente: la prop es del componente.

## Resultados J

| Clave | Qué haces | Veredicto |
| --- | --- | --- |
| `description.announced` | No puedes escuchar. Real: «sin datos (lector)», más lo que da el árbol. Escribe cómo verificarlo: Orca (el usuario lo lanza con `--debug`), Tab hasta el campo, anotar la línea `SPEECH OUTPUT`; NVDA de respaldo | Pendiente. Severidad si se confirma que no se oye: B1 |
| `dismiss.visibleButton:acción` | Clasifica por su nombre cada botón visible que cierra: cancelar o cerrar («Cancel», «Close», «Dismiss…») o ejecutar la acción (verbo de la tarea: «Refund», «Delete», «Save»…) | Cumple si en cada story cierra al menos uno del primer tipo. Si no, falla y pasa a Discrepancias (tipo J). Elemento: el botón visible de cancelar o cerrar que no cierra (`button «Cancel»`); si hay varios, todos, separados por comas, en una sola fila; si no hay ninguno, «ninguno: falta un botón de cancelar». En Real, los que sí cierran |
| `keys.activate` en un `link` | ¿Es un botón o un enlace? Mira el nombre y el contexto | J, con el motivo |
| Otra clave J | Lee su evidencia y decide con criterio explícito; si no puedes, «sin datos» | — |

## Candidatas sin intención

- **Lista cerrada de props que cambian el rol:** `href` (botón → enlace). Ampliarla es un cambio de esta skill.
- **Condición:** el manifest tiene la prop y ninguna story de la intención pinta esa variante: el nodo con nombre de `get_reality` no tiene el rol nuevo en ninguna.
- **Fila** (sección «Candidatas»):
  - Story: «ninguna».
  - Esperado: la regla de la intención que pone en duda (para `href`: `keys.activate`).
  - Real: «sin datos: ninguna story pinta <Componente> con `<prop>`».
  - Evidencia: la prop en `docs-show` (con el componente del doc), los roles reales de las stories y el comportamiento estándar del rol nuevo (un `<a href>` se activa con Enter, no con Espacio).
  - Severidad: la que tendría si se confirma (B5 para `href`, si el diseño lo muestra como botón).
  - Debajo de la tabla, la pregunta que deja abierta.
- **No** propongas candidatas a partir de nodos del árbol sin intención: sin intención no hay esperado.

## Huecos entre intención y sistema

`states:<estado>` que falla porque la prop no existe en el manifest → sección «Huecos», severidad «Sin severidad · H». No es un fallo de código: la intención pide algo que el componente no ofrece.

## Formato exacto de `report/<c>.md`

Todas las secciones aparecen siempre; si una está vacía, escribe «Ninguno.». `<c>` es el nombre de `intent/` (`button`, `input-field`, `dialog`, `tabs`).

````markdown
# <Componente>: intención frente a realidad

- **Generado:** <AAAA-MM-DD> con la skill `a11y-report` · `sds/` en la rama `<rama>`
- **Stories:** <ids cortos>
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show <doc>` (describe <componente del doc>)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

<N> discrepancias por causa: <a> Alta · <m> Media · <b> Baja. Además: <h> huecos sin severidad · <c> candidatas · <p> J pendientes. Agrupan <k> resultados de `compare` (fallan o J) y <x> violaciones de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

## Huecos entre intención y sistema

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

## Candidatas sin intención

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

**Pregunta abierta:** <una por candidata>

## Juicio

| Clave | Story | Elemento | Esperado | Real | Veredicto | Por qué |
| --- | --- | --- | --- | --- | --- | --- |

## Sin datos

<lista, o «Ninguno.»>

## Cumple o no aplica

- **Cumplen (<n>):** <claves, con [story] si es de instancia>
- **No aplican (<n>):** <claves>

## Notas

- <límites de esta ejecución: axe en estado inicial, doc del manifest, posibles artefactos, «ver #n»>
````

Convenciones:

- **Numeración:** discrepancias `1`, `2`… (con `1a`, `1b` por la regla 4); huecos `H1`…; candidatas `C1`…
- **Orden de Discrepancias:** Alta, Media y Baja; dentro de cada una, componente antes que instancia (con nivel provisional, el J). Una causa con filas `a`/`b` va donde la coloca su fila más grave.
- **Story** de un resultado de componente: «todas (n)», o las stories que comparten ese real (regla 4).
- **Severidad:** «<nivel> · <id>», más el motivo de contexto si lo hay («Media · M2: Cancel cierra»).
- **Claves (tipo):** cada clave de `compare` o regla de axe con su tipo: `name.iconOnly` (D), axe `button-name` (D), prop `href` (J).
- **Elemento:** rol y nombre como en el árbol: `button «Refund»`, `tablist` (sin nombre).

## Antes de escribir, comprueba

- Cada resultado de `compare` que falla o es J está en alguna fila (discrepancia, hueco o juicio). Cada violación de axe, también.
- Cada fila tiene story, elemento, esperado, real, severidad con id y evidencia. Lo que falta: «sin datos».
- Cada nivel provisional de `compare` lleva su nivel J en la columna Nivel.
- No has usado nada de la lista de verdad.
