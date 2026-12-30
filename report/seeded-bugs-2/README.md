# Informes con fallos sembrados

**Estos informes no miden SDS tal como lo publica Figma.** Miden una copia local en la que rompimos cosas a propósito para ver si el sistema las detecta (rama `seeded-bugs-2`, sin publicar). Los de SDS sin fallos nuestros están en [la carpeta de arriba](../).

10 de las 19 discrepancias las sembramos nosotros:

| Informe | Sembradas por nosotros | Ya estaban |
| --- | --- | --- |
| [button.md](button.md) | #1 botón sin nombre, #2 foco que no se ve | Ninguna |
| [dialog.md](dialog.md) | #2 «Cancel» no cierra, #3 Escape no cierra, #4 foco que no se ve, #6 foco inicial en «Amount», #9 h2 en lugar de h3 | #1, #5, #7, #8, #10 |
| [input-field.md](input-field.md) | #1 contraste, #2 campo sin etiqueta | #3 |
| [tabs.md](tabs.md) | #1 las flechas no activan la pestaña | #2, #3, #4 |

Son 9 fallos en 10 filas: el foco que no se ve sale en Button y también en los botones de Dialog.

**No es la medición a ciegas.** Se generaron el 2026-12-18, ya con las mejoras que salieron de ella, y detectan los 9. A ciegas fueron 3 de 4: [phase4b-generalization.md](../../notes/phase4b-generalization.md). Qué se sembró y cómo: [seeded-bugs.md](../../notes/seeded-bugs.md).
