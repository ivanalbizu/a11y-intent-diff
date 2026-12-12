# Banco de fallos sembrados

Fallos introducidos a propósito en la rama `seeded-bugs` de `sds/`. Son la lista de verdad para medir el sistema.

| # | Fallo | Componente / archivo | Qué debería detectarse | ¿Lo detecta axe? | ¿Lo detecta el sistema? |
| --- | --- | --- | --- | --- | --- |
| 1 | Botón de icono sin nombre accesible |  | Elemento sin nombre frente a nombre anotado |  |  |
| 2 | Nombre que no coincide con la anotación |  | Nombre real distinto del esperado |  |  |
| 3 | Orden de foco alterado |  | Orden real distinto del anotado |  |  |
| 4 | Nivel de encabezado saltado |  | Nivel real distinto del anotado |  |  |
| 5 | Contraste insuficiente |  | Ratio por debajo de WCAG AA |  |  |

Previsión: el 1 y el 5 los suele detectar axe; el 2, el 3 y el 4 necesitan conocer la intención.
