# Fase 3: Figma Console MCP y eBay Include

Estudio del código fuente público (2026-12-16), clonado en un directorio temporal y leído sin ejecutarlo:

- **eBay Include** v17, commit `4d39ea4` (2026-12-11).
- **Figma Console MCP** v2.5.2, commit `5a5d1d3` (2026-12-10).

## Figma Console MCP

### Cómo conecta con Figma

- **Desktop Bridge:** un plugin en desarrollo que se importa desde su `manifest.json` en la app de escritorio de Figma. Lee el archivo abierto con la Plugin API: no gasta cuota de la API REST y funciona en cualquier plan.
- **Camino local:** servidor MCP ↔ WebSocket en `localhost:9223–9232` ↔ iframe de la UI del plugin ↔ `postMessage` ↔ worker del plugin ↔ Plugin API. El manifest declara esos puertos en `networkAccess`.
- **Camino en la nube:** un relay de Cloudflare con un código de emparejamiento, para clientes web.
- **API REST** con token propio para el resto de herramientas. Ahí sí aplican los límites del plan.

**Para este proyecto:** el patrón que sirve es leer con la Plugin API desde un plugin en desarrollo. No hace falta el WebSocket: basta con descargar un JSON (constitución, principio 2).

### Cómo modela `codeSpec.accessibility`

Describe el **código**, no la intención. Campos (esquema zod en `src/core/design-code-tools.ts`):

| Campo | Tipo |
| --- | --- |
| `role`, `ariaLabel`, `semanticElement` | texto |
| `ariaRequired`, `focusVisible`, `supportsDisabled`, `supportsError` | booleano |
| `keyboardInteractions` | lista de textos |
| `contrastRatio` | número |
| `renderedSize` | `[ancho, alto]` |

- **Corrección a `plan.md`:** el campo es `keyboardInteractions` (no `keyboardInteraction`), y `focusManagement` no existe.
- **De dónde saca la intención:** de la descripción del componente (una sección «Accessibility» o «a11y», detectada por el título) y de las anotaciones nativas de Dev Mode (`node.annotations`).
- **Cómo compara:** con heurísticas. Por ejemplo, avisa si el código tiene `role` y la descripción no menciona «aria». También cruza las variantes focus, disabled y error con los booleanos, y comprueba que `renderedSize` sea al menos 24 × 24.
- **Qué no compara:** el nombre accesible, su origen, el orden de foco y los niveles de encabezado. Es justo lo que este proyecto necesita.
- **Su axe:** `figma_scan_code_accessibility` ejecuta axe en JSDOM, sin estilos ni maquetación.

## eBay Include

### Dónde guarda las anotaciones

**Solo en nombres de capa y en sus hijos.** No usa `setPluginData` ni `clientStorage` para las anotaciones. Para reconstruir su estado, `onload-plugin.js` vuelve a leer las capas por su nombre.

```
<Frame> | Accessibility Layer | Web      ← hermana del frame, en la misma x, y (lo cubre)
├── Headings Layer | <id>
│   └── Heading: h3 | Refund | <id del nodo de texto>     (grupo)
├── Focus order Layer | <id>
│   └── Focus order | tabs                                 (frame, 120 × 96)
│       ├── Focus order dimensions                         (rectángulo)
│       └── Label group
│           └── Number = "1"                               (1, 2…; 1.1, 1.2 para arrows)
├── Alt text Layer | <id>
│   └── Alt text: <tipo> | <texto alt> | <nombre original> | <id del nodo>
└── Landmarks Layer | <id> …
```

| Anotación | ¿Dice a qué elemento apunta? | Cómo |
| --- | --- | --- |
| Encabezado | Sí | El id del nodo de texto, en el nombre del grupo |
| Texto alternativo | Sí | El id del nodo, en el nombre |
| Parada de foco | **No** | Solo número y tipo (`tabs` o `arrows`) |

**La parada de foco no se enlaza con la capa seleccionada.** `addFocusOrder` la crea en (0, 0) de `Focus order Layer`, o debajo de la anterior, con 120 × 96. El propio Include solo recupera el número y el tipo. La única pista del destino es la **geometría**: sirve si quien anota arrastra la marca sobre el elemento.

### Otras observaciones

- **Reconoce sus capas** por el sufijo `| Accessibility Layer`. Para enlazarlas con el frame usa el nombre del frame: si se renombra el frame, se pierde el enlace.
- **«Interactive elements»** sigue en el roadmap: en el código es un esbozo de 18 líneas. Include no anota roles, nombres, estados ni teclas.
- **La v17 añade Dev Mode** en solo lectura: una guía de implementación y pruebas a partir de las anotaciones que ya existen.

## Qué no se puede saber sin probarlo

| # | Duda | Cómo comprobarlo |
| --- | --- | --- |
| 1 | ¿Las 3 marcas de foco del Dialog están sobre sus elementos o apiladas arriba a la izquierda? Si están apiladas, no apuntan a nada | **Resuelto (captura, 2026-12-16):** están apiladas en la esquina superior izquierda del frame (1, 2, 3). No apuntan a nada. La marca H3 sí está sobre «Refund» |
| 2 | ¿La versión de Include publicada en Community se comporta como el código de `main`? | **Resuelto:** en las paradas de foco, sí. Además existe `Button \| Accessibility Layer \| Web` (Include se ejecutó también en el frame Button, solo con la lista de comprobación) |
| 3 | ¿El id del texto «Refund» (`I…;…`, dentro de una instancia) sigue resolviendo con `getNodeByIdAsync`? | Con el plugin propio |
| 4 | ¿figma-linux tiene «Import plugin from manifest»? La importación es de la app de escritorio; en el navegador no aparece | Probarlo |
| 5 | ¿La descarga con `<a download>` desde el iframe del plugin funciona en figma-linux (Electron)? Alternativa: copiar al portapapeles | Probarlo |
| 6 | ¿`figma.fileKey` (API privada de plugins en desarrollo) tiene valor en figma-linux? | Probarlo. Si no, «sin datos» |
| 7 | ¿Existen las anotaciones nativas (`node.annotations`) en Starter? Dev Mode no está incluido en Starter; si se pueden anotar en modo diseño: sin datos | No hace falta: la propuesta no depende de ellas |
| 8 | ¿Cómo se llama la capa del botón de cerrar del Dialog en Figma? | Layers (captura) |
| 9 | ¿Figma Specs (beta abierta) se puede leer desde la Plugin API? | Sin datos. La ayuda solo menciona el MCP oficial de Figma |

**Otro hallazgo de la captura:** en Figma, los dos botones del Dialog dicen «Button». Para que el orden de foco se lea como Refund → Cancel hay que cambiar sus textos en la instancia (el oscuro, primario, es Refund; el claro es Cancel, como en la story).

**Figma Specs** apareció como aviso al abrir el archivo («Add specs to the canvas»). Es un editor de documentos por bloques, en beta abierta, que funciona en Starter y está pensado para la «intención escrita» junto al diseño. La [guía de Specs](https://help.figma.com/hc/en-us/articles/44049066011671) no documenta la Plugin API ni la API REST, ni cómo enlazar una spec con un frame. Solo dice que lo leen los agentes conectados al MCP oficial de Figma, y eso gasta cuota. Por ahora no sirve (constitución, principio 2). Habrá que revisarlo si Figma publica una API.

## Fuentes

- [eBay Include](https://github.com/eBay/figma-include-accessibility-annotations): `DOCS.md`, `src/figma-code/steps/reading-order.js`, `headings.js`, `onload-plugin.js`, `config.js`.
- [Figma Console MCP](https://github.com/southleft/figma-console-mcp): `figma-desktop-bridge/README.md`, `manifest.json`, `code.js` (`GET_ANNOTATIONS`), `src/core/design-code-tools.ts`, `accessibility-tools.ts`.
- [Starter plan overview](https://help.figma.com/hc/en-us/articles/13838684089751-Starter-plan-overview) y [Dev Mode GA](https://www.figma.com/blog/dev-mode-ga/): Dev Mode no está incluido en Starter.
- [Unable to import from manifest in web app](https://forum.figma.com/report-a-problem-6/unable-to-import-from-manifest-in-web-app-44727): importar un plugin desde su manifest es cosa de la app de escritorio.

## Excepción: Claude rehace las paradas de foco del Dialog (2026-12-16)

El usuario autorizó en el chat una excepción puntual a «no escribir en el canvas»: solo las 4 paradas de foco del frame Dialog, solo con clics y arrastres (ninguna tecla), en la pestaña de Chrome, con una captura después de cada acción. La constitución no cambia.

- **Antes:** el usuario cambió los `Label` de los botones (Refund, Cancel) desde el panel derecho y metió un Input field «Amount» en el **Slot** de `Dialog Body`, entre el texto y los botones (cortar y pegar con el Slot seleccionado; en auto layout, la flecha ↑ lo subió de puesto). `Focus order Layer` había desaparecido antes de empezar (causa: sin datos).
- **Cómo:** Include se abrió desde el menú contextual del frame (Plugins → Include), sin `Ctrl+K`. Tras activar «Keyboard focus order», cada «tab stops» creó una marca de 120 × 96: la primera en (0, 0) y las demás debajo de la última, como dice el código. Cada marca se arrastró hasta que su centro quedó sobre su elemento: 1 → etiqueta «Amount», 2 → Refund, 3 → Cancel, 4 → X de cerrar. Después, «Save and continue» y cerrar Include.
- **Por qué el arrastre no saca la marca de su capa:** `Focus order Layer` es el frame transparente más alto en esa zona, así que Figma la deja dentro. Por el mismo motivo, los clics del usuario sobre el diálogo caían en la capa de Include.
- **Include v17** abre un panel general («Checks in this Figma») con un porcentaje por frame anotado. Al cerrarse, vuelve a mostrar sus capas.
- **La marca H3 no sigue al texto:** quedó sobre «Body text» al crecer el diálogo. El plugin no depende de su posición, porque usa el id del texto.

## Segunda excepción: Claude crea los frames Input field y Tabs (2026-12-16)

Autorizada por el usuario en el chat, solo para este paso. A diferencia de la primera, renombrar exige escribir: Claude solo escribió dentro de campos de texto (buscador de Assets y campo de renombrar de Layers) después de ver en una captura que tenían el foco y el texto seleccionado, y confirmó cada nombre con un clic en el canvas vacío, sin Enter.

- Dos frames dibujados con la herramienta Frame en una zona vacía, debajo del Dialog: `Input field` (414 × 227) y `Tabs` (752 × 264), en el primer nivel de la página.
- Instancias desde Assets: `Input Field` y `Tabs`. **Al arrastrar desde Assets con Claude in Chrome, la instancia cae desplazada** (arriba e izquierda del punto de destino) y queda en el primer nivel. Se corrige arrastrándola después dentro del frame: Figma la convierte en hija.
- **Al abrir Assets, el buscador recibe el foco con el texto seleccionado:** escribir sustituye la búsqueda sin riesgo de atajos.
- La instancia de Tabs trae 6 pestañas «Label»; la story tiene 5. No afecta a `intent.json`: los nombres de las pestañas salen de la capa de texto.

## Tercera excepción: Claude crea las 4 capas `<Frame> | A11y intent` (2026-12-16)

Autorizada por el usuario en el chat, solo para este paso. Esta vez hubo que escribir sobre el canvas, en modo de edición de texto. Las reglas de seguridad fueron estas:

- **Antes de escribir**, se comprueba que hay modo de edición: el cursor (caret) parpadea, así que hacen falta dos zooms seguidos con el ratón apartado. Luego se escribe solo la primera línea y se verifica antes de seguir.
- **Saltos de línea** con Enter, siempre dentro del modo de edición.
- **Para salir**, clic en canvas vacío. Nunca Escape ni Enter fuera de un campo.

**Resultado**

Las 4 capas quedaron en el primer nivel de la página, debajo de los frames, con el texto de `notes/phase3-figma-intent-text.md`, comprobado línea a línea con zoom.

**Cómo se renombran**

Doble clic en la fila de Layers. Se espera a ver el nombre seleccionado y entonces se escribe. Hasta que se renombra, Figma nombra la capa con su contenido (`[component] name.from: …`).

**Cuidado con dónde se hace clic**

Un primer intento, con clic en x ≈ 1005 de pantalla, creó la capa **dentro** de `Dialog | Accessibility Layer | Web › Annotation overlay`. El frame transparente de Include se extiende por debajo de la lista de comprobación visible. Se descartó sin escribir nada y se volvió a crear lejos de esa zona.

**Desplazar el canvas**

La rueda del ratón desplaza el canvas sin modificar nada. Cada paso mueve unos 28 px de pantalla.

## figma-linux no sirve (2026-12-16)

- Al arrancar, Figma muestra «Update or switch browsers» y pide Chrome 122+, Firefox 128+ o Edge 122+. figma-linux lleva su propio Chromium y, según parece, Figma ya no lo acepta.
- `flatpak update` no encuentra nada que actualizar: la app (`io.github.Figma_Linux.figma_linux`) está **retirada de Flathub** («This application has been delisted»). Su runtime, `org.freedesktop.Platform 23.08`, también es end-of-life.
- Conclusión: en Linux no hay app de escritorio para importar un plugin desde su manifest. Se pasa al plan B de `tasks.md`, la app oficial de Figma en Windows.

## Exportación en Windows (2026-12-16)

- La app oficial de Figma para Windows importó el plugin desde `manifest.json` sin problemas. Los archivos pasaron de un sistema a otro por la partición NTFS compartida «Datos». La de Windows (C:) solo se monta en modo lectura porque Windows la deja hibernada.
- Los 4 JSON están en `intent/`. Hay un solo aviso, el esperado en Button: tiene capa de Include, pero ninguna instancia dice `include: yes`.
- Incógnitas de la investigación ya resueltas:
  - `figma.fileKey` está disponible en un plugin de desarrollo.
  - El id del encabezado (`I…;…`) se resuelve con `getNodeByIdAsync`, y su texto coincide con lo que guardó Include.
  - `focusOrder` sale `[Amount, Refund, Cancel, Icon Button]`. Las rutas de la evidencia confirman cada elemento.
- **«Icon Button» es el nombre de la capa en Figma, no el nombre accesible que se busca.** Es lo que se decidió (decisión 3 de `plan.md`): el nombre accesible del botón de cerrar sigue siendo «sin datos». La fase 4 tendrá que enlazar esa parada con el árbol, usando un archivo de enlaces aparte.
- En la app de Windows, «Descargar» guarda el JSON directamente. No hizo falta «Copiar JSON».
