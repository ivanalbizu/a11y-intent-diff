# Ficha de anotación de intención (fase 1)

Guía para decidir la intención de accesibilidad de los 4 componentes y después anotarla en Figma con Include. Las decisiones son del usuario. Claude las transcribe desde el chat y no escribe en el canvas (constitución, principio 8).

## Dos niveles de intención

Un componente atómico (Atomic Design) no tiene un texto propio: lo recibe de quien lo usa. Por eso la intención se anota en dos niveles:

| Nivel | Qué es | Ejemplo | Cómo se comprueba | Dónde va en Figma |
| --- | --- | --- | --- | --- |
| **Reglas del componente** | Lo que vale para cualquier uso | «El nombre accesible es el texto visible» | *Determinista*, en cualquier instancia | Página del componente |
| **Valores de la instancia** | Lo concreto de un uso en su contexto | El botón «Refund» dentro del diálogo de reembolso | *Juicio*: ¿se entiende en ese contexto? | El ejemplo o pantalla donde se usa |

Una story aislada de un átomo (por ejemplo `story-button` con «Hello world») no tiene contexto, así que no tiene valores de instancia: solo se comprueban las reglas.

Decide cada valor pensando en **cómo debería ser**, no en lo que hace hoy Storybook. Si la intención copia la realidad, la comparación no encontrará nada.

## Button

**Reglas del componente**

| Campo | Pregunta | Decisión |
| --- | --- | --- |
| Origen del nombre | ¿De dónde sale el nombre accesible? | Texto visible (WCAG 2.5.3) |
| Solo icono | Si no lleva texto visible, ¿`aria-label` obligatorio? | Sí, obligatorio |
| Estados | ¿Qué estados deben anunciarse? | Deshabilitado, pulsado (`aria-pressed`) y cargando |
| Teclado | ¿Con qué teclas se activa? | Enter y Espacio |

**Valores de la instancia** (`story-button`): no aplica, es una story aislada del átomo.

## Input field

**Reglas del componente**

| Campo | Pregunta | Decisión |
| --- | --- | --- |
| Etiqueta | ¿Etiqueta visible obligatoria? | Sí, siempre visible; da el nombre accesible |
| Placeholder | ¿Puede sustituir a la etiqueta? | No, solo es un ejemplo |
| Descripción | Si hay texto de ayuda, ¿se enlaza al campo y se anuncia al entrar? | Sí: `aria-describedby`, se anuncia al entrar |
| Error | ¿Cómo se anuncia un error? | `aria-invalid` + mensaje de texto enlazado (WCAG 3.3.1) |
| Obligatorio | ¿Cómo se indica que es obligatorio? | `required` + indicación visible en texto |

**Valores de la instancia** (`story-input-field`)

| Campo | Pregunta | Decisión |
| --- | --- | --- |
| Tipo de dato | ¿Qué se introduce? (la story usa `type="email"`) | Email |
| Autocompletado | ¿Es un dato del propio usuario (WCAG 1.3.5)? | Sí: `autocomplete="email"` |

## Dialog

**Reglas del componente**

| Campo | Pregunta | Decisión |
| --- | --- | --- |
| Origen del nombre | ¿De dónde sale el nombre del diálogo? | Del título visible (`aria-labelledby` → título) |
| Tipo | ¿Modal, no modal o alerta? | Modal |
| Foco inicial | ¿Dónde cae el foco al abrir? | En el propio diálogo |
| Trampa de foco | ¿El foco queda dentro mientras está abierto? | Sí |
| Cierre | ¿Con qué se cierra? | Escape, clic fuera y botones. Obligatorio: al menos un botón visible que cierre sin ejecutar la acción (cerrar o «Cancel») |
| Retorno del foco | ¿Adónde vuelve el foco al cerrar? | Al botón que lo abrió |
| Descripción | Si hay texto explicativo, ¿se enlaza (`aria-describedby`)? | Sí, enlazada |
| Nivel del título | ¿Fijo o lo decide cada uso? | Lo decide cada uso; el componente debe permitirlo |

**Valores de la instancia** (`story-dialog`, diálogo de reembolso)

| Campo | Pregunta | Decisión |
| --- | --- | --- |
| Nombre | ¿Cómo debe llamarse este diálogo? | «Refund» |
| Nivel del título | ¿h2, h3…? | h3 |
| Orden de foco | Orden de Tab dentro del diálogo | Amount → Refund → Cancel → Cerrar |
| Variantes | ¿Controlled y Body Bleed siguen la misma intención? | Sí, las mismas reglas |

## Tabs

**Reglas del componente**

| Campo | Pregunta | Decisión |
| --- | --- | --- |
| Nombre del grupo | ¿El grupo de pestañas debe llevar nombre siempre? | Sí, siempre |
| Navegación | ¿Qué teclas mueven entre pestañas? | Flechas + Inicio/Fin |
| Activación | ¿El panel cambia al moverse (automática) o al pulsar Enter o Espacio (manual)? | El componente admite las dos; por defecto, automática |
| Bucle | Desde la última, ¿la flecha vuelve a la primera? | Sí, da la vuelta |
| Panel | ¿El panel recibe el foco con Tab? | Sí, si no tiene nada interactivo; si lo tiene, el foco va a ese elemento |

**Valores de la instancia** (`story-tabs`)

| Campo | Pregunta | Decisión |
| --- | --- | --- |
| Nombre del grupo | ¿Cómo se llama este grupo? | «Estados» |
| Textos | Los cinco nombres tal como deben oírse | Default, Danger, Positive, Warning, Neutral |
| Pestaña inicial | ¿Cuál está seleccionada al cargar? | La primera (Default) |

## Campos que faltan

Apunta aquí cualquier dato que hayas querido anotar y no tenga fila. Servirá para cerrar `intent.json` en la fase 3.

- 
