# Tareas

Las fases 0, 1 y 2 no requieren código propio. Cada fase tiene un «hecho cuando».

## Fase 0: Entorno

- [x] Comprobar Node 20 o superior.
- [x] Instalar la extensión de Claude Code en VS Code.
- [x] `git init` en el workspace y primer commit.
- [x] Clonar `figma/sds` en `sds/`, ejecutar `npm i` y `npm run storybook`.
- [x] Actualizar Node a la última LTS (26.x) con nvm y fijarla en `.nvmrc`.
- [x] Actualizar Storybook de SDS a la 11.x con `storybook upgrade` y comprobar que arranca.
- [x] Añadir `@storybook/addon-a11y`, `@storybook/addon-vitest` y `@storybook/addon-mcp`; abrir http://localhost:6006/mcp.
- [x] Aprobar los servidores de `.mcp.json` en Claude Code y comprobarlos con `/mcp`.
- [x] Duplicar el archivo SDS de Figma Community en los borradores.
- [x] Instalar el plugin eBay Include o un kit de anotación en Figma.
- [x] Instalar Orca y probarlo 10 minutos en una story.

**Hecho cuando:** Claude lista componentes de SDS y describe el árbol de accesibilidad de una story.

## Fase 1: Exploración manual

- [x] Elegir 4 componentes (por ejemplo botón, input, diálogo y tabs, si SDS los trae).
- [x] Pedir a Claude, vía Playwright MCP, que describa lo que «ve» de cada uno.
- [x] Ejecutar los tests de accesibilidad vía Storybook MCP y anotar qué detecta axe.
- [x] Escuchar los mismos componentes con Orca y anotar diferencias.
- [x] Anotar en Figma su intención. (Lo que cabe en Include: Dialog. Lo demás queda en `notes/phase1-annotation-sheet.md`; Tabs, aplazado.)
- [x] Rellenar `notes/phase1-findings.md`: intención frente a realidad.
- [x] Decidir: ¿MCP propio o skill con scripts? Actualizar `spec.md`.

**Hecho cuando:** hay una lista escrita de discrepancias que axe no detecta.

## Fase 2: Banco de pruebas

- [x] Revisar `notes/seeded-bugs.md` frente a las discrepancias reales de la fase 1 y separar componente de instancia.
- [x] Crear la rama `seeded-bugs` en `sds/` desde `a11y-intent-diff` (no desde `main`), con un commit por cada uno de los 5 fallos de `notes/seeded-bugs.md`.
- [x] Medir qué detecta axe en la rama: `test-run` en el estado inicial y axe inyectado con Playwright con el diálogo abierto.
- [x] Documentar cada fallo: qué es, dónde está, qué debería detectarse, y el hash y el cambio exacto para reproducirlo (`sds/` está fuera del git del proyecto).

**Hecho cuando:** existe una lista de verdad (5 fallos sembrados + 11 discrepancias reales) para medir el sistema.

## Fase 3: Exportar la intención

- [x] Estudiar cómo Figma Console MCP conecta con Figma y cómo eBay Include estructura sus capas. (`notes/phase3-research.md`)
- [x] Cerrar el formato `intent.json` en `plan.md`, con reglas del componente y valores de instancia por separado. (Decidido el 2026-12-16; también cierra los dos [NEEDS CLARIFICATION] de `spec.md`.)
- [x] Crear un plugin mínimo de Figma que lea las anotaciones del frame seleccionado y descargue el JSON. (`figma-plugin/`)
- [x] Cargarlo en figma-linux; si falla, en Windows. (figma-linux está retirado de Flathub y Figma no acepta su navegador; funcionó en la app oficial de Windows el 2026-12-16)

**Hecho cuando:** existe en `intent/` el JSON de los 4 componentes.

## Fase 4: MCP propio

- [x] Núcleo en scripts TypeScript: leer `intent/`, capturar la realidad con Playwright (pasos para abrir estados, secuencias de teclado, nombre, origen del nombre, descripción, `inert`) y comparar. (`core/` y `links/`, 2026-12-16. Detecta 14 de 16 entradas de la lista de verdad; se escapan S5, fuera de `compare` por diseño, y R10. Detalle en `notes/phase4-core.md`)
- [x] Servidor MCP mínimo con el SDK de TypeScript sobre el núcleo: `get_intent`, `get_reality` y `compare`. (`mcp/server.ts`, registrado en `.mcp.json`, 2026-12-16. Detalle en `notes/phase4-mcp.md`)
- [x] Skill de juicio: candidatas sin intención, severidad e informe en `report/`. (`.claude/skills/a11y-report/` y los 4 informes, 2026-12-16. Recogen las 16 entradas de la lista de verdad; 1 falso positivo explicado, `states:loading`. Generados siguiendo la skill a mano en la sesión que la creó: la medición limpia, en una sesión nueva, es de la tarea siguiente. Detalle en `notes/phase4-skill.md`)
- [x] Medir los fallos de la lista de verdad detectados, los falsos positivos y el tamaño de cada respuesta. (`/a11y-report todos` en una sesión limpia, sin la lista en contexto, 2026-12-16. Detecta las 16 entradas con la misma severidad y nivel que la lista; 1 falso positivo explicado, `states:loading`; Tabs sin falsos positivos. 19 llamadas, 39,3 KB de respuestas, de los que `docs-show` son 20,9; unos 4,5 min. Sigue siendo calibración, no generalización. Detalle en `notes/phase4-skill.md`, «Medición limpia (tarea 4)»)

**Hecho cuando:** el informe detecta la lista de verdad de `notes/seeded-bugs.md`: los 5 fallos sembrados y las discrepancias reales.

## Fase 4b: Generalización

La medición de la fase 4 es una calibración: los criterios de la skill se escribieron después de leer la lista de verdad. Esta fase mide la skill, sin cambiarla, con fallos que no conoce. El protocolo está en `plan.md`, «Prueba de generalización», y la sesión que mide no lo lee.

- [x] Sembrar el banco ciego: rama `seeded-bugs-2` de `sds/`, creada desde `seeded-bugs`, con un commit por fallo. El registro va fuera del repo, en `../a11y-intent-diff-sealed/seeded-bugs-2.md`, y se escribe antes de medir. (2026-12-17. Lo aprendido al sembrar está en el registro y pasa a `notes/` en la tarea 4.)
- [x] Medir en una sesión nueva, que solo lee la constitución y esta fase: `/a11y-report todos` con `sds/` en `seeded-bugs-2`, sin cambiar la skill. Los informes van a la rama `phase4b-measure`. (2026-12-17, commit `afd1d57`, sin abrir el registro. 16 discrepancias por causa, 2 huecos, 1 candidata y 1 J pendiente. 18 llamadas MCP, 38,7 KB de respuestas, de los que `docs-show` son 21,4; unos 4,5 min. Salvedad: Storybook ya estaba en marcha al cambiar de rama y no se reinició. Detalle en `notes/phase4b-generalization.md`)
- [x] Abrir el registro y contar: fallos detectados, perdidos con su causa, falsos positivos y regresión de las 16 entradas de la lista de verdad. Detalle en `notes/phase4b-generalization.md`. (2026-12-17. Detecta 3 de 4; se pierde 2-1, el foco no visible, porque ni el núcleo, ni axe, ni la lista de candidatas lo cubren. Severidad 3 de 3; nivel 1 de 3: en 2-2 y 2-4 manda el nivel de `compare` y la nota J acierta. 0 falsos positivos, aparte de `states:loading`. Regresión: 16 de 16 con la misma severidad y nivel. 18 llamadas, 38,7 KB, 5 min. Detalle en la nota, «Conteo»)
- [x] Pasar el registro a `notes/seeded-bugs.md` y añadirlo a la regla de la skill que prohíbe leer la lista de verdad. (2026-12-17. Tabla y reproducción en `notes/seeded-bugs.md`, «Banco ciego de la fase 4b»; reglas del banco, previsión y lo aprendido al sembrar en `notes/phase4b-generalization.md`, «Siembra». La regla de `SKILL.md` nombra el banco ciego y el registro sellado, que sigue en su sitio)
- [x] Proponer en la spec los cambios de la skill o del núcleo que salgan de la medición, sin aplicarlos. (2026-12-17. 7 propuestas en `plan.md`, «Propuestas que salen de la medición». La 1, prohibir `notes/` en la skill, está decidida y aplicada (opción A). Las 2 a 7 esperan confirmación: nivel provisional en `compare`, severidad y elemento de `dismiss.visibleButton:acción`, evidencia del clic fuera, foco visible en código y `get_reality` con pasos para decidir la severidad)
- [x] Aplicar las propuestas aceptadas de `plan.md`, «Propuestas que salen de la medición», y comprobar cada una con su «Cómo se comprueba». Aceptadas: 2, 3 (A2 y M5), 4 (con la relación con la raíz), 5 (con tres ajustes, en el núcleo), 6 (varios botones en una fila), 7 (con dos límites). (Núcleo aplicado el 2026-12-18: 2, 4 y 5, sin regresión, más un hallazgo real fuera de la lista, el panel de Tabs sin foco visible, que pasa a `notes/seeded-bugs.md` como real #12. Skill aplicada el 2026-12-18: 2 a 7, con tres detalles de la 2 decididos al aplicar (en `plan.md`), y comprobado con grep lo que no necesita ejecutarla. Comprobado el 2026-12-18 con `/a11y-report todos` en `seeded-bugs-2`, informes en la rama `phase4b-verify` (commit `32772fd`): las 7 cumplen su «Cómo se comprueba». Banco ciego 4 de 4, con severidad y nivel 4 de 4 (2-1 ya se detecta); regresión 16 de 16; 0 falsos positivos. 16 llamadas MCP, 38,5 KB de respuestas, de los que `docs-show` son 21,4; unos 5 min. Salvedades: Storybook ya estaba en marcha (cerrada: sirvió `seeded-bugs-2`), y la sesión no era ciega. Sin comprobar en esta ejecución: M5, varios botones en una fila y el tope de 3 llamadas. Detalle en `notes/phase4b-generalization.md`, «Aplicación de las propuestas» y «Comprobación de la skill»)

**Hecho cuando:** hay una medición de la skill con fallos que no conoce: cuántos detecta, por qué pierde los que pierde y cuántos falsos positivos da.

## Fase 5: Opcional

- [x] Validar el contraste de los tokens a partir de las variables de Figma. Diseño en `plan.md`, «Fase 5: contraste de los tokens». *Aceptada el 2026-12-29.*
  - [x] 1. Resolver las preguntas abiertas y aplicar el cambio de `spec.md` (plan.md, e). *Hecho cuando* la historia 5 deja de estar aplazada y el criterio nuevo está escrito. *Hecho el 2026-12-29.*
  - [x] 2. Leer `tokens.json`: resolver alias y modos y calcular el contraste, con pruebas (`node --test`). *Hecho cuando* se resuelven los 136 tokens en claro y oscuro. *Se comprueba* con `#767676` sobre blanco (4,54), negro sobre blanco (21), un color con transparencia y un alias roto, que da «sin datos». *Hecho el 2026-12-29: `core/tokens.ts`, `npm run tokens` y `npm test` (7 pruebas).*
  - [x] 3. Comparar Figma con `theme.css`. *Hecho cuando* da 0 diferencias. *Se comprueba* cambiando un color en una copia: tiene que nombrar el token y los dos valores. *Hecho el 2026-12-29: al cambiar una primitiva nombra los 4 tokens semánticos que la usan, por modo.*
  - [x] 4. Parejas `on-X`, tabla de superficies y `report/tokens/contrast.md`. *Hecho cuando* salen las 5 parejas de plan.md, a. *Se comprueba* que `npm run marks` sigue ignorando la subcarpeta. *Hecho el 2026-12-29: las 5, y `marks` da lo mismo que antes.*
  - [x] 5. Contrastar con el navegador: axe en las stories de Button Danger y Tag. *Hecho cuando* al menos una pareja da la misma cifra en los dos sitios (previsión: 3,74 en Button Danger). Si no coincide, se explica antes de seguir. *Hecho el 2026-12-29: 3,74 y 2,77 en los dos sitios, con los mismos colores.*
  - [x] 6. En Figma, con pasos guiados y capturas: exportar las variables de la copia de SDS con el plugin que trae `sds/scripts/tokens/` y compararlas con `tokens.json`. No escribe en el canvas. *Hecho cuando* se sabe qué ha cambiado, o que no ha cambiado nada, y las notas explican el camino de la variable al CSS. *Hecho el 2026-12-29, con una copia corregida del plugin (`figma-tokens/`): el original falla en un Figma simulado (sin probar en Figma). La copia de SDS tiene 10 primitivas `Blue` más, un modo menos y los `disabled` apuntan a `Gray` en lugar de a `Brand`. Ningún color cambia y las 5 parejas son las mismas. Corregidos en `core/tokens.ts` los alias a grupos con espacios.*
  - [x] 7. Notas en `notes/phase5-token-contrast.md`: qué ve esta comprobación, qué ve axe y qué no ve ninguna. *Hecho el 2026-12-29.*
- [x] Marcar las discrepancias en el canvas de Figma. Diseño en `plan.md`, «Fase 5: marcar discrepancias en el canvas». *Aceptada el 2026-12-19.*
  - [x] 1. `core/cli.ts marks` (`npm run marks -- --ref <rama>`): lee `report/*.md` e `intent/*.json` de la rama con `git show` y escribe `marks/<rama>.json`. Comprueba los conteos contra «Resumen»; si no cuadran, no escribe. Añade `marks/` a `.gitignore`. Sin Figma.
  - [x] 2. Ejecutarlo sobre `phase4b-verify` y revisar la salida: 19 causas en 20 filas, 2 huecos, 1 candidata y 1 J pendiente, con la evidencia recortada y la fuente. Probar un informe alterado (falla sin escribir). Sin Figma.
  - [x] 3. `figma-marks/` sin escritura: manifest sin red, cargar el JSON, comprobar el archivo (`fileKey`), el frame (id y nombre) y la página, y enseñar el anuncio. Todavía no escribe nada.
  - [x] 4. En Figma, con pasos guiados y capturas: importar el plugin y ver el anuncio de Dialog (archivo correcto, frame `3014:276`, 13 capas nuevas). No se escribe nada. *Hecho el 2026-12-21: 4 de 4 listos para anunciar, Dialog en x=2827, y=0.*
  - [x] 5. Código de borrar y escribir: «Borrar marcas» (anuncio con el número, solo el prefijo, recuento a 0) y «Escribir <Componente>» (contenedor, cabecera y tarjetas, huella antes y después, recuento). El borrado está listo antes de la primera escritura. Decidido el 2026-12-19, se aplica en esta subtarea: todo nodo que crea el plugin lleva el prefijo, también los textos (`a11y-diff/dialog/#1a/texto`); Dialog = 13 capas y 25 nodos. Actualizar plan.md, «Cómo se comprueba», punto 2. Decidido el 2026-12-21, tras la subtarea 4: las columnas van en la franja de marcas a la derecha del lienzo (plan.md, b, «Franja de marcas»), con la comprobación de que no se cruzan con nada sin prefijo; previsión: Dialog x=2827, Tabs 3267, Input field 3707, Button 4147. Corregir el plural del anuncio («1 candidatas»). *Hecho el 2026-12-21: probado con un Figma simulado (47 casos) y la ventana en Chromium (15 casos, axe sin violaciones); en Figma no se ha escrito nada.*
  - [x] 6. Primera escritura, anunciada antes en el chat: Dialog. Captura, borrar, volver a escribir (sale lo mismo) y comprobar la huella. *Hecho el 2026-12-29: 25 de 25 nodos, al borrar quedan 0 y la segunda columna es igual que la primera; la huella es `9680c295` (258 nodos) en todos los pasos. Dialog queda escrito.*
  - [x] 7. Button, Input field y Tabs, uno a uno, cada uno anunciado. Decidido el 2026-12-29, se aplica en esta subtarea, antes de escribir: en `figma-marks/ui.html`, la frase gris pasa de `--figma-color-text-secondary` a `--figma-color-text`, porque en Figma da 4,0:1 y AA pide 4,5:1. Se comprueba midiendo el color en una captura de Windows. *Hecho el 2026-12-29: Button 13, Input field 9 y Tabs 11 nodos, cada uno en su puesto y con la misma huella; la frase da 17,4:1 en la captura.*
  - [x] 8. Comprobar «hecho cuando» y «cómo se comprueba» (puntos 1 a 5): volver a exportar Dialog sin cambios, borrar todo y ver 0 capas con el prefijo. *Hecho el 2026-12-29: los cinco puntos se cumplen. El JSON de Dialog solo cambia en `exportedAt`; borrados 58 nodos, quedan 0, y la huella es la de antes de la primera escritura (`9680c295`). La página queda sin marcas.*
  - [x] 9. Notas en `notes/phase5-canvas-marks.md` y `figma-marks/` y `marks/` en «Estructura» de `CLAUDE.md`. *Hecho el 2026-12-29.*
- [ ] Pasar la parte determinista a CI. *Aplazada el 2026-12-29:* con `sds/` fijado solo vigilaría el comparador, que ya se comprueba en local, y enseña poco de MCP o de accesibilidad (principio 1). Retomarla si el núcleo cambia a menudo, si colabora alguien más o si se quiere enseñar el repo con CI. Diseño, mediciones y subtareas en `plan.md`, «Fase 5: parte determinista en CI».

## Fase 6: Publicar

Diseño en `plan.md`, «Fase 6: publicar». *Aceptada el 2026-12-30, con las siete opciones recomendadas.* Cada commit y cada push se piden antes.

- [x] README y el caso en el que se apoya. El caso ya está medido (plan.md, a). *Hecho el 2026-12-30.*
  - [x] 1. Resolver las preguntas abiertas y aplicar el cambio de `spec.md` (plan.md, b). *Hecho cuando* cada pregunta tiene su decisión con fecha y `spec.md` tiene la historia 7 y los dos criterios. *Se comprueba* leyendo el diff. *Hecho el 2026-12-30.*
  - [x] 2. `npm run axe -- <componente>` (pregunta 2): axe en cada story, al cargar y tras los pasos `open` de `links/`, con las mismas reglas que el addon de Storybook. *Hecho cuando*, con el SDS público, Dialog da 0, 0 y 0 al cargar y 0, 1 y 1 abierto (`aria-dialog-name`). *Se comprueba* con dos controles: sin `aria-labelledby`, `story-dialog` falla; sin los pasos `open`, las tres vuelven a 0. *Hecho el 2026-12-30:* las cifras y los dos controles salen con el SDS público, y con Storybook 11 axe da lo mismo que el addon, regla por regla. Detalle en `notes/phase6-dialog-case.md`, «El comando axe».
  - [x] 3. Nota del caso, `notes/phase6-dialog-case.md`: la tabla de plan.md, a, los controles y, para cada dato que irá al README, el comando o el archivo que lo demuestra. *Hecho cuando* ningún dato se queda sin fuente. *Se comprueba* ejecutando cada comando de la nota en una copia limpia. *Hecho el 2026-12-30:* 38 datos con su fuente, 28 con comando y 10 con archivo. Los comandos y los tres controles, sacados del texto de la nota, dan lo que dice. De paso se corrigió `npm run axe`, que daba por buena una regla con elementos que fallan. Faltan los datos que salen de las subtareas 4 a 7.
  - [x] 4. Informes (pregunta 6): `/a11y-report todos` sobre SDS sin sembrar, y los 4 de `phase4b-verify` en `report/seeded-bugs-2/`. Va en una sesión nueva, porque la skill no puede haber leído `notes/`, y dentro de un clon temporal con su propio `sds/`: así no se toca la rama puesta y la cabecera dice la correcta. *Hecho cuando* `report/*.md` no tiene ningún fallo sembrado y la subcarpeta avisa de los suyos. *Se comprueba* cruzando las filas con `notes/seeded-bugs.md` y la previsión de plan.md, e, y con `npm run marks -- --ref <commit>`, que fallaba en `main`. *Preparado el 2026-12-30:* el clon estaba en una carpeta temporal, ya borrada, sin `notes/`, `plan.md`, `tasks.md` ni los informes y capturas anteriores. Allí solo se ejecuta la skill; traer los informes y revisarlos se hace desde este proyecto. *Hecho el 2026-12-30:* salió justo la previsión, 9 causas (4 de SDS y 5 frente a nuestra anotación), 2 huecos, 1 candidata y 1 J pendiente, sin ningún fallo sembrado. `npm run marks` pasa con ellos en una copia desechable. Detalle en `notes/phase6-dialog-case.md`, «Los informes».
  - [x] 4b. *Propuesta y confirmada el 2026-12-30.* Capturas de `reality/` sobre SDS sin sembrar. Las de `main` eran de la rama `seeded-bugs`: guardaban un h2 y «Escape: sigue abierto» como si fueran de SDS. En el clon, `npm run compare -- <componente> --write` con los 4 componentes. La de `story-button-icon-only` se quita, porque esa story no existe en SDS. *Hecho cuando* hay 6 capturas y ninguna tiene un fallo sembrado. *Se comprueba* cruzándolas con `notes/seeded-bugs.md`, como los informes. *Hecho el 2026-12-30:* las únicas sondas que fallan son de SDS, el clic fuera (las 3 de Dialog) y el foco del panel de Tabs.
  - [x] 5. Captura del diálogo abierto (pregunta 4), hecha con Playwright sobre el SDS público, en `docs/`. *Hecho cuando* tiene texto alternativo con el título, el campo, los botones y la X. *Se comprueba* siguiendo la tabla del README solo con ese texto, sin ver la imagen. *Hecho el 2026-12-30:* `docs/dialog-open.png`, y el comando de la nota da el mismo archivo en una copia limpia. El texto alternativo menciona también la descripción, porque sin ella no se entiende la fila 6. Se cruzó con la tabla de la nota, porque el README aún no existe, y lo hizo quien ya había visto la imagen: falta la lectura de alguien que no la haya visto, en la subtarea 6. Detalle en `notes/phase6-dialog-case.md`, «La captura».
  - [x] 6. README nuevo (plan.md, d) y `LICENSE` (pregunta 7). *Hecho cuando* contesta a las cinco preguntas de plan.md, g, en 450 palabras como mucho, sin contar tablas ni código, y cada fallo dice de quién es. *Se comprueba* contando las palabras, cruzando cada dato con la nota de la subtarea 3 y dándoselo a alguien que no conozca el proyecto; si no hay nadie a mano, a una sesión nueva que solo vea el README. *Hecho el 2026-12-30:* `LICENSE` y un README de 449 palabras, contando también el resumen en inglés y el texto alternativo. La nota del caso ya tiene los datos que faltaban, y todos sus comandos salen con el SDS público. Dos pruebas de lectura el mismo día, con dos sesiones nuevas y sin la imagen: 5 de 5 preguntas y 6 de 6 filas en las dos, lo que cierra también la lectura pendiente de la 5. Después de la segunda solo se retocaron frases ambiguas. Detalle en `notes/phase6-dialog-case.md`, «El README».
  - [x] 7. Seguir el README al pie de la letra en una copia limpia, con la carpeta de navegadores vacía. *Hecho cuando* cada comando, copiado del README y no de memoria, termina bien y da las cifras que dice. *Se comprueba* guardando la salida en la nota. *Hecho el 2026-12-30:* los 14 comandos terminan bien y las 6 líneas de salida salen tal cual, con el primer clone desde la copia local. `tabs` e `input-field` funcionan y `button`, a medias. La primera pasada descubrió que el README hacía arrancar Storybook 8.6.18, que tiene fallos de seguridad conocidos. *Confirmado el mismo día:* una línea que pone versiones corregidas y una frase sobre los avisos, y la prueba se repitió entera. El README queda en 450 palabras. Detalle en `notes/phase6-dialog-case.md`, «La prueba desde cero».
  - [x] 8. Revisar lo que se publica antes del primer push: los 18 commits del 2026-12-29 y los de esta fase (autor, mensajes, archivos y enlaces). *Hecho cuando* se ha leído el diff entero por bloques y cada punto dudoso tiene una decisión. *Se comprueba* repitiendo las búsquedas de correos, rutas locales y datos personales sobre el diff y los mensajes: 0 resultados o una decisión escrita. *Hecho el 2026-12-30:* leído el diff entero en siete bloques y buscado en cada uno de los 28 commits. Todos van con la dirección noreply que ya es pública, y no hay correos personales, claves, IP ni datos personales o de una empresa. Ningún enlace interno roto. Detalle en `notes/phase6-dialog-case.md`, «La revisión antes del primer push». Decidido el mismo día:
    - Las rutas locales de `notes/phase5-canvas-marks.md` se quitan. Siguen en commits anteriores, pero son solo el nombre de un disco y dos carpetas, y no compensa reescribir el historial.
    - La clave del archivo de Figma se queda, porque ya es pública desde la fase 3. El archivo estaba abierto a cualquiera con el enlace y se cerró el 2026-12-30: sin sesión, Figma pide registrarse o iniciar sesión. `notes/figma-include-guide.md` avisa de que sus enlaces solo le funcionan a quien tenga acceso.
    - `phase4b-measure` y `phase4b-verify` no se suben. Las notas dicen que esos commits, y los de las ramas de `sds/`, solo existen en local.
    - Lo que ya no era verdad se fecha o se pone en pasado: las preguntas de la CI y la fase 6 en `plan.md`, el clon de la subtarea 4 y `npm run marks` sobre `main`.
    - Cada fallo dice de quién es. `report/tokens/contrast.md` se regenera con el SDS público, los cuatro informes de `report/seeded-bugs-2/` llevan su aviso y `notes/seeded-bugs.md` dice que, de las 12 discrepancias «reales», 5 son fallos de SDS.
    - Del plugin de tokens de SDS se dice cómo se vio el fallo: en su código y en un Figma simulado, no en el real.
    - La IP de red local de `notes/phase0-environment.md` y las menciones a «la empresa» se quedan: ya eran públicas y no identifican a nadie.
  - [x] 9. Primer push, solo cuando se confirme. *Hecho cuando* la tabla, la captura y los enlaces se ven bien en GitHub. *Se comprueba* abriendo cada enlace y repitiendo la subtarea 7 desde el clon de GitHub. *Hecho el 2026-12-30:* 29 commits subidos, hasta `46b31d4`, con `main` como única rama. La tabla y la captura se ven, la subtarea 7 da lo mismo desde el clon de GitHub y 30 de los 31 enlaces externos llevan a lo que dicen. Detalle en `notes/phase6-dialog-case.md`, «Lo publicado, visto en GitHub». Decidido el mismo día:
    - El enlace roto, el de figma-linux en `notes/references.md`, se quita: Flathub retiró la aplicación y `notes/phase3-research.md` ya lo explica. De paso se corrige lo que esa página decía de Figma Console MCP y se cambian dos direcciones que redirigían.
    - Los dos bloques de salida del README pierden la marca `text`, que GitHub convertía en un idioma no válido.
    - Las viñetas de debajo de la tabla del README dicen qué filas son de SDS y cuáles de nuestra anotación, porque en un móvil esa columna no se ve. Se acortan tres frases para seguir en 450 palabras.
    - Las notas, las specs y los informes se quedan sin marcar el idioma: habría que tocar cada archivo y la plantilla de los informes. Las tablas de los informes tampoco cambian.
    - El «About» del repo estaba vacío. Se pone a mano en GitHub: «Compares the accessibility a design asks for with what the component exposes in a real browser».
  - [x] 10. Cerrar: lo aprendido en la nota, `docs/` y `report/seeded-bugs-2/` en «Estructura» de `CLAUDE.md` y los criterios nuevos de `spec.md` marcados. *Hecho cuando* se cumplen los cuatro puntos de plan.md, g. *Se comprueba* uno a uno. *Hecho el 2026-12-30:*
    - **Punto 1:** los comandos y las salidas del README son los mismos que ya se probaron desde cero, así que no se repite la prueba.
    - **Punto 2:** el README, cruzado frase por frase con la nota. Las 40 filas de comandos, repetidas con el SDS público, y los 26 textos de archivos salen igual. Dos frases ciertas no tenían fuente («queda tapado» y «SDS hace lo que escribieron sus autores»): se añade a la nota.
    - **Punto 3:** tercera prueba de lectura, con una sesión nueva, el README publicado y sin la imagen: 5 de 5 preguntas y 6 de 6 filas. El README no cambia.
    - **Punto 4:** revisados `46b31d4` y `7a8a137`, los dos commits que no entraron en la subtarea 8. Nada nuevo.
    - De paso, tres enlaces de `notes/references.md` que redirigían pasan a su dirección actual.
- [x] Falso positivo de `compare`: con el arreglo del issue 67, `type` dice que el diálogo no es modal, y lo es. Regla en `plan.md`, «Ajustes al implementar», `modal`. *Hecho cuando* el diálogo arreglado cumple `type`, una página sin `inert` sigue fallando y, si falla, la evidencia dice qué queda expuesto. *Aceptada el 2026-12-30. Hecha el 2026-12-31.*
  - [x] 1. `modal` en `links/`, opcional: la caja del modal. `background` cuenta solo lo que está fuera de ella; sin esa clave, todo sigue igual. En `links/dialog.yaml`, `.dialog-container`. *Se comprueba* con `node --test` y las siete páginas de `plan.md`, dos modales y cinco que no. Si el enlace no encuentra nada, `type` da «sin datos», nunca «cumple». Al aplicarlo se pone la clave en el ejemplo de `plan.md`, «Archivo local de enlaces», y se quita «sin aplicar». *Hecha el 2026-12-31:*
    - `core/reality/background.test.ts`: las siete páginas, en Chromium y sin Storybook. Con la regla anterior fallan las dos modales.
    - En `seeded-bugs-2`, los cuatro componentes dan lo mismo con el código anterior y con el nuevo. En Dialog, la evidencia de `type` dice ahora «hermanos de la caja».
    - Con un enlace que no encuentra nada, `type` da «sin datos», también con `aria-modal`.
  - [x] 2. Medirlo en SDS. *Se comprueba* que con el SDS público los cuatro componentes dan lo mismo que antes, que en un clon temporal con el arreglo Dialog pasa de 6 fallan y 9 cumplen a 5 y 10, y que en `seeded-bugs-2` siguen saliendo las mismas entradas de la lista de verdad. *Hecha el 2026-12-31:*
    - **SDS público** (`05525f7`): los cuatro componentes dan lo mismo.
    - **Con el arreglo del issue 67:** 5 fallan y 10 cumplen. Con el código anterior, 6 y 9.
    - **Con el arreglo y la página sin `inert`:** `type` falla en las tres stories y nombra `button «Open Dialog»`.
    - **`seeded-bugs-2`:** los mismos 51 resultados, 23 de ellos fallos, en estado y en valor real. Salen las mismas entradas que antes: 19 de las 21. Las otras dos no las ve `compare`: S5 es de axe y R10, de la skill.
  - [x] 3. Nota: en `notes/phase6-dialog-case.md`, quitar «Sin corregir» y apuntar las cifras y lo aprendido. *Hecha el 2026-12-31.*

**Hecho cuando:** alguien de fuera entiende el proyecto con el README en dos minutos y reproduce su ejemplo en su ordenador.
