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

- [ ] Elegir 4 componentes (por ejemplo botón, input, diálogo y tabs, si SDS los trae).
- [ ] Pedir a Claude, vía Playwright MCP, que describa lo que «ve» de cada uno.
- [ ] Ejecutar los tests de accesibilidad vía Storybook MCP y anotar qué detecta axe.
- [ ] Escuchar los mismos componentes con Orca y anotar diferencias.
- [ ] Anotar en Figma su intención.
- [ ] Rellenar `notes/phase1-findings.md`: intención frente a realidad.
- [ ] Decidir: ¿MCP propio o skill con scripts? Actualizar `spec.md`.

**Hecho cuando:** hay una lista escrita de discrepancias que axe no detecta.

## Fase 2: Banco de pruebas

- [ ] Crear la rama `seeded-bugs` en `sds/` con los 5 fallos de `notes/seeded-bugs.md`.
- [ ] Documentar cada fallo: qué es, dónde está y qué debería detectarse.

**Hecho cuando:** existe una lista de verdad para medir el sistema.

## Fase 3: Exportar la intención

- [ ] Estudiar cómo Figma Console MCP conecta con Figma y cómo eBay Include estructura sus capas.
- [ ] Cerrar el formato `intent.json` en `plan.md`.
- [ ] Crear un plugin mínimo de Figma que lea las anotaciones del frame seleccionado y descargue el JSON.
- [ ] Cargarlo en figma-linux; si falla, en Windows.

**Hecho cuando:** existe en `intent/` el JSON de los 4 componentes.

## Fase 4: MCP propio

- [ ] Servidor MCP mínimo con el SDK de TypeScript: `get_intent` y `get_reality`.
- [ ] Skill o prompt de comparación que genera el informe en `report/`.
- [ ] Medir fallos sembrados detectados, falsos positivos y tamaño de cada respuesta.

**Hecho cuando:** el informe detecta los 5 fallos sembrados.

## Fase 5: Opcional

- [ ] Validar el contraste de los tokens a partir de las variables de Figma.
- [ ] Marcar las discrepancias en el canvas de Figma.
- [ ] Pasar la parte determinista a CI.
